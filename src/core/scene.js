import {motionRails} from './rails.js'
import {warpClock} from './warpClock.js'
import {moonstone} from './moonstone.js'
// Two-phase deterministic Scene Compiler & Runtime (spec §3, Step 7 + anime scenes).
// Phase 1: compileScene(resolvedDoc) -> pure static ResolvedSchedule.
// Phase 2: instantiateScene(schedule, opts) -> pure playback f(tDisplay) with zero drift.
import * as T from 'three'
import {prepareCasts} from './castPlan.js'
import {sceneFocus} from './sceneFocus.js'
import {blockOf} from './blocks.js'
import {clamp,positionAt,sceneSpawnPaths} from './ballistics.js'
import {createComposition} from './compose.js'
import {disposeTree} from '../engine/engine.js'

const GAUSS_7=[0.06,0.11,0.17,0.22,0.20,0.15,0.09]
const smooth01=x=>{const c=clamp(x,0,1);return c*c*(3-2*c)}
const vecLerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
function easeOf(name,u){
  const x=clamp(u,0,1)
  if(name==='linear')return x
  if(name==='smooth')return x*x*(3-2*x)
  if(name==='cubicInOut')return x<0.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2
  if(name==='cubicOut')return 1-Math.pow(1-x,3)
  if(name==='quintOut')return 1-Math.pow(1-x,5)
  if(name==='expoOut')return x>=1?1:1-Math.pow(2,-10*x)
  if(name==='sineInOut')return -(Math.cos(Math.PI*x)-1)/2
  return x*x*x*(x*(x*6-15)+10)
}
function catmullPoint(pts,u){
  const n=pts.length
  if(n<2)return pts[0]?.slice()??[0,2,8]
  const f=clamp(u,0,1)*(n-1),i=Math.min(n-2,Math.floor(f)),t=f-i,t2=t*t,t3=t2*t
  const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[Math.min(n-1,i+1)],p3=pts[Math.min(n-1,i+2)]
  const out=[0,0,0]
  for(let k=0;k<3;k++)out[k]=0.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)
  return out
}

function buildTimeWarp(warps,duration){
  const list=(warps??[]).slice().sort((a,b)=>a.at[0]-b.at[0])
  if(!list.length){
    return {
      simDuration:duration,
      displayToSim:t=>Math.max(0,t),
      rateAt:()=>1,
      segments:[{a:0,b:1,rate:1,simA:0,simB:duration}]
    }
  }
  const cuts=new Set([0,1])
  for(const w of list){cuts.add(clamp(w.at[0],0,1));cuts.add(clamp(w.at[1],0,1))}
  const sorted=[...cuts].sort((a,b)=>a-b)
  const segments=[]
  const ramps=[]
  let simAcc=0
  for(let i=0;i<sorted.length-1;i++){
    const a=sorted[i],b=sorted[i+1],mid=(a+b)*.5
    if(b-a<1e-6)continue
    const active=list.find(w=>mid>=w.at[0]&&mid<=w.at[1])
    const rate=active?active.rate:1
    const dtSim=(b-a)*duration*rate
    segments.push({a,b,rate,simA:simAcc,simB:simAcc+dtSim,label:active?.label})
    ramps.push(active?.rampSeconds??0)
    simAcc+=dtSim
  }
  return {simDuration:simAcc,...warpClock(segments,ramps,duration),segments}
}

export function compileScene(doc,{actorSolver}={}){
  const duration=doc.duration??6
  const seed=(doc.seed??1)>>>0
  const timeWarp=buildTimeWarp(doc.timeWarp,duration)
  const {actors:rawActors,shots}=motionRails(doc)
  const hasSolo=rawActors.some(a=>a.solo)
  const actorMap=new Map()
  const actors=[]
  const spawns=[]
  const events=[]

  for(const [idx,a] of rawActors.entries()){
    const muted=Boolean(a.mute)||(hasSolo&&!a.solo)
    const pos=a.position??[0,0,0]
    const rot=a.rotation??[0,0,0]
    const scale=a.scale??1
    const at=a.at??[0,1]
    const speed=a.speed??1
    const subDoc=a.effect??a.composition??null
    const rec={
      // Editor Solo masks drawing. Keep unmuted dependencies available to
      // socket sampling, even when only their dependent layer is selected.
      supportOnly:hasSolo&&!a.solo&&!a.mute,
      as:a.as,index:idx,muted,position:pos,rotation:rot,scale,at,speed,anchor:a.anchor??null,
      rig:a.rig??null,spawn:a.spawn??null,doc:subDoc,actionsScheduled:[],resolvedMode:null
    }
    actorMap.set(a.as,rec)
    actors.push(rec)
  }

  const resolveActorAnchor=(ref,fallback=[0,1.2,0])=>{
    if(Array.isArray(ref))return ref
    if(typeof ref!=='string')return fallback
    const [actorName,anchorName]=ref.split('.')
    const actor=actorMap.get(actorName)
    if(!actor)return fallback
    const base=actor.position
    const local=actor.doc?.anchors?.[anchorName]??(anchorName==='impact'?[0,1.4,0]:anchorName==='ground'||anchorName==='origin'?[0,0,0]:[0,1.2,0])
    return [base[0]+local[0]*actor.scale,base[1]+local[1]*actor.scale,base[2]+local[2]*actor.scale]
  }

  // Extract spawn trajectories & events
  for(const rec of actors){
    if(rec.muted)continue
    const [a0,a1]=rec.at
    const winSec=(a1-a0)*duration
    if(rec.spawn){
      const fromPt=rec.spawn.from?resolveActorAnchor(rec.spawn.from,rec.position):rec.position
      const toPt=resolveActorAnchor(rec.spawn.to,[0,1.4,3])
      const targetName=typeof rec.spawn.to==='string'?rec.spawn.to.split('.')[0]:null
      const dmgPerHit=rec.doc?.render?.params?.damagePerHit??rec.doc?.inputs?.damagePerHit?.value??0.35
      const paths=sceneSpawnPaths({...rec.spawn,from:fromPt,to:toPt,duration:winSec,seed:seed+rec.index*37})
      spawns.push({actor:rec.as,target:targetName,paths,at:rec.at})
      for(const p of paths){
        const hitNorm=clamp(a0+(p.hit/Math.max(1e-5,winSec))*(a1-a0),0,1)
        const launchNorm=clamp(a0+(p.launch/Math.max(1e-5,winSec))*(a1-a0),0,1)
        events.push({at:launchNorm,t:+(launchNorm*duration).toFixed(4),type:'launch',actor:rec.as,target:targetName,power:dmgPerHit,span:0.15,point:p.p0,projectileIndex:p.i})
        events.push({at:hitNorm,t:+(hitNorm*duration).toFixed(4),type:'contact',actor:rec.as,target:targetName,power:dmgPerHit,span:0.28,point:p.end,projectileIndex:p.i})
      }
    }else if(rec.rig){
      for(const m of rec.rig.motions??[]){
        const peakFrac=actorSolver?.clipPeak?.(m.clip)??0.48
        const hitNorm=clamp(m.at[0]+(m.at[1]-m.at[0])*peakFrac,0,1)
        events.push({at:hitNorm,t:+(hitNorm*duration).toFixed(4),type:'contact',actor:rec.as,clip:m.clip,power:0.55,span:0.22,point:rec.position})
      }
    }else if(rec.doc){
      for(const ev of rec.doc.events??[]){
        const mappedNorm=clamp(a0+(ev.at/rec.speed)*(a1-a0),0,1)
        events.push({...ev,at:mappedNorm,t:+(mappedNorm*duration).toFixed(4),actor:rec.as,point:ev.point??[rec.position[0],rec.position[1]+1.2,rec.position[2]]})
      }
    }
  }
  events.sort((a,b)=>(a.at-b.at)||((a.projectileIndex??0)-(b.projectileIndex??0)))

  // Outcome evaluation in chronological order
  const outcomeSpec=doc.outcome??{rule:'none'}
  const barrierName=outcomeSpec.barrier
  const barrierActor=barrierName?actorMap.get(barrierName):null
  let outcome={rule:outcomeSpec.rule??'none',barrier:barrierName??null,result:'protect',breakAt:null,breakNorm:null,maxDamage:0,integrityTimeline:[{at:0,integrity:1}]}
  if(barrierActor&&outcome.rule==='integrity'){
    const params=barrierActor.doc?.render?.params??{}
    const inputs=barrierActor.doc?.inputs??{}
    const strength=params.strength??inputs.strength?.value??inputs.strength?.default??1.0
    const barrierAt=barrierActor.at
    const barrierEndSec=barrierAt[1]*duration
    const linkedSources=new Set((doc.links??[]).filter(l=>l.do===barrierName+'.impact').map(l=>l.on.split('.')[0]))
    let damageSum=0
    let broken=false
    for(const ev of events){
      if(ev.type!=='contact')continue
      if(ev.target!==barrierName&&!linkedSources.has(ev.actor))continue
      const stepDmg=(ev.power??0.35)/Math.max(0.1,strength)
      damageSum+=stepDmg
      const remaining=Math.max(0,1-damageSum)
      outcome.integrityTimeline.push({at:ev.at,t:ev.t,integrity:+remaining.toFixed(4),hitPoint:ev.point})
      if(!broken&&damageSum>=1-1e-6&&outcomeSpec.result!=='protect'){
        broken=true
        outcome.result='break'
        outcome.breakAt=ev.t
        outcome.breakNorm=ev.at
      }
    }
    if(outcomeSpec.result==='break'&&!broken){
      const fallbackEv=events.find(e=>e.type==='contact')
      outcome.result='break'
      outcome.breakNorm=fallbackEv?.at??0.5
      outcome.breakAt=+(outcome.breakNorm*duration).toFixed(4)
    }else if(outcomeSpec.result==='protect'){
      outcome.result='protect';outcome.breakAt=null;outcome.breakNorm=null
    }
    outcome.maxDamage=+damageSum.toFixed(4)
    if(outcome.result==='break'&&outcome.breakNorm!=null){
      events.push({at:outcome.breakNorm,t:outcome.breakAt,type:'break',actor:barrierName,power:1,span:0.4,point:resolveActorAnchor(barrierName+'.impact',barrierActor.position)})
      events.sort((a,b)=>a.at-b.at)
    }
    barrierActor.resolvedMode=outcome.result==='break'?'break':'impact'
    // Align bastion barrier doc params cleanly with outcome & first hit
    if(barrierActor.doc?.level==='effect'&&barrierActor.doc.render?.params){
      const p=barrierActor.doc.render.params
      p.shieldMode=outcome.result==='break'?'break':'impact'
      p.damage=outcome.result==='break'?1.0:Math.min(0.85,outcome.maxDamage*0.7)
      p.force=outcome.result==='break'?2.2:1.2
      if(outcome.result==='break'&&outcome.breakNorm!=null){
        // Bastion break contact is ~0.415 of its own duration; phase-align barrier window start if auto
        const dur=barrierActor.doc.duration??barrierEndSec
        barrierActor.doc.loop=false
        barrierActor.doc.duration=dur
      }
    }
  }

  // Evaluate links into chronological fired actions & link-spawned effects
  const linksFired=[]
  const linkSpawns=[]
  for(const [li,l] of (doc.links??[]).entries()){
    const [srcActor,srcEvent]=l.on.split('.')
    for(const ev of events){
      if(ev.actor!==srcActor||ev.type!==srcEvent)continue
      const targetDo=l.do?.split('.')
      if(targetDo?.length===2){
        const target=actorMap.get(targetDo[0])
        target?.actionsScheduled.push({at:ev.at,t:ev.t,action:targetDo[1],with:l.with,fromEvent:ev})
      }
      let spawnedDoc=null
      if(l.spawn){
        spawnedDoc=l.spawn.effect??null
      }
      if(l.spawn&&spawnedDoc){
        const pt=l.spawn.at==='$event.point'?(ev.point??[0,1.2,0]):resolveActorAnchor(l.spawn.at,ev.point??[0,1.2,0])
        linkSpawns.push({id:li+'_'+linksFired.length,atNorm:ev.at,tStart:ev.t,point:pt,doc:spawnedDoc,duration:spawnedDoc.duration??2.0})
      }
      linksFired.push({linkIndex:li,on:l.on,do:l.do??null,at:ev.at,t:ev.t,point:ev.point,spawn:Boolean(l.spawn)})
    }
  }

  const phases=doc.phases?.length?doc.phases:(actors.slice(0,4).map(a=>[a.at[0],a.as]).sort((a,b)=>a[0]-b[0]))
  return {
    format:'eteru-scene-schedule/1',
    name:doc.name||'Scene',
    duration,
    simDuration:timeWarp.simDuration,
    seed,
    stage:doc.stage??null,
    actors,
    spawns,
    linkSpawns,
    events,
    linksFired,
    outcome,
    shots:shots.slice(),
    fields:(doc.fields??[]).slice(),
    postFx:(doc.postFx??[]).slice(),
    curves:doc.curves??{},
    timeWarp:timeWarp.segments,
    phases,
    displayToSim:timeWarp.displayToSim,
    rateAt:timeWarp.rateAt
  }
}

export function instantiateScene(schedule,opts={}){
  const root=new T.Group()
  root.name=schedule.name||'Scene'
  const stageCtrl=schedule.stage&&opts.createStage?opts.createStage(schedule.stage,opts):null
  if(stageCtrl?.group)root.add(stageCtrl.group)

  const rigActors=new Map()
  const rigWindows=[]
  const actorInsts=[]
  const staffFrames=new Map([['blk-charge-orb',[0,1,0]],['blk-shockwave-ring',[0,0,1]]])
  const shaft=new T.Vector3(),hand=new T.Vector3()
  function socketRotation(a,time,anchor,rotation){
    const grip=resolveAnchorPoint(a.handRef,time)
    if(!grip||!anchor)return rotation.identity()
    shaft.fromArray(anchor).sub(hand.fromArray(grip)).normalize()
    return rotation.setFromUnitVectors(a.localAxis,shaft)
  }
  const spawnVisuals=[]
  const triggeredInsts=[]
  const dynamicLights=[]
  const postState={whiteout:0,bloomSpike:0,exposureBoost:1,impactInk:0,fadeBlack:0,rush:0,impact:0}
  let curT=0

  // Helper so blocks (e.g. blk-ribbon-slash) can query live or historical actor sockets deterministically
  const resolveAnchorPoint=(ref,tSample=curT,depth=0)=>{
    if(depth>actorInsts.length)return null
    if(!ref||typeof ref!=='string')return null
    const [actorName,socketName]=ref.split('.')
    if(actorName==='stage')return stageCtrl?.getAnchor?.(socketName,tSample)??[0,1.2,0]
    const rig=rigActors.get(actorName)
    if(rig)return rig.sampleSocket?rig.sampleSocket(socketName,tSample):rig.getSocket?.(socketName)??null
    const ai=actorInsts.find(x=>x.spec.as===actorName)
    if(!ai)return null
    const local=ai.comp?.anchors?.[socketName]??(socketName==='origin'?[0,0,0]:[0,1.2,0])
    // Sample the parent at the requested time even when the child is currently
    // invisible. A previously rendered transform would make seeking order-dependent.
    const parent=ai.spec.anchor?resolveAnchorPoint(ai.spec.anchor,tSample,depth+1):null
    const p=parent??ai.spec.position
    if(parent&&ai.localAxis){
      const offset=new T.Vector3().fromArray(local).sub(ai.origin).multiplyScalar(ai.spec.scale)
      const q=socketRotation(ai,tSample,parent,new T.Quaternion())
      return offset.applyQuaternion(q).add(new T.Vector3().fromArray(parent)).toArray()
    }
    const v=new T.Vector3().fromArray(local).multiplyScalar(ai.spec.scale).applyQuaternion(ai.node.quaternion)
    if(parent&&ai.offset)v.sub(ai.offset)
    return [p[0]+v.x,p[1]+v.y,p[2]+v.z]
  }
  const anchorApi={
    get:(ref)=>resolveAnchorPoint(ref,schedule.displayToSim(curT)),
    sample:(ref,tSample)=>resolveAnchorPoint(ref,tSample),
    set:()=>{}
  }
  const fieldCenter=(field,simTime)=>
    (field.anchor&&resolveAnchorPoint(field.anchor,simTime))||field.position||[0,1.5,0]
  // Sample the hand once per update. Released debris must keep its launch
  // point even if the actor keeps moving or we seek straight past release.
  const gravityField=schedule.fields.find(f=>f.type==='attractor'&&f.as===schedule.stage?.params?.gravityField)
  const gravityWindow=gravityField?.at?.map(u=>schedule.displayToSim(u*schedule.duration))
  function stageGravity(tSim){
    if(!gravityWindow)return null
    const [pullAt,releaseAt]=gravityWindow
    return {pullAt,releaseAt,center:tSim<pullAt?null:fieldCenter(gravityField,Math.min(tSim,releaseAt))}
  }
  const fieldsApi=pos=>{
    const wind=[0,0],gravity=[0,-9.81,0],attractors=[],sphereColliders=[]
    let vortex=null,curl=null,floorBounce=null
    const p=curT/Math.max(1e-5,schedule.duration)
    for(const f of schedule.fields){
      if(f.at&&(p<f.at[0]||p>f.at[1]))continue
      if(f.type==='wind'){wind[0]+=(f.direction?.[0]??1)*(f.strength??1);wind[1]+=(f.direction?.[2]??0)*(f.strength??1)}
      else if(f.type==='gravity'){gravity[1]=f.strength??-9.81}
      else if(f.type==='vortex'){vortex={position:f.position??[0,1.5,0],radius:f.radius??6,strength:f.strength??1,pos}}
      else if(f.type==='attractor'){
        const c=fieldCenter(f,schedule.displayToSim(curT)),r=f.radius??6,dx=(pos?.[0]??0)-c[0],dy=(pos?.[1]??0)-c[1],dz=(pos?.[2]??0)-c[2]
        const dist=Math.hypot(dx,dy,dz),q=clamp(1-dist/Math.max(0.01,r),0,1)
        const falloff=q*q*(3-2*q)/Math.sqrt(dist*dist+0.04*r*r)
        attractors.push({position:c,radius:r,strength:f.strength??1,falloff})
      }
      else if(f.type==='curl'||f.type==='turbulence'){curl={strength:f.strength??1,radius:f.radius??6}}
      else if(f.type==='floorBounce'){floorBounce={floorY:f.floorY??0,bounce:f.bounce??0.55,friction:f.friction??0.2}}
      else if(f.type==='sphereCollider'){sphereColliders.push({position:f.position??[0,1.5,0],radius:f.radius??1.2,bounce:f.bounce??0.55,friction:f.friction??0.15})}
    }
    return {wind,gravity,vortex,attractors,curl,floorBounce,sphereColliders}
  }

  for(const spec of schedule.actors){
    if(spec.muted&&!spec.supportOnly)continue
    if(spec.rig){
      const rig=opts.createActor?opts.createActor(spec,{...opts,duration:schedule.duration}):null
      if(rig){
        rigActors.set(spec.as,rig)
        if(rig.group){
          root.add(rig.group)
          rigWindows.push({group:rig.group,at:spec.at,visible:!spec.supportOnly&&rig.group.visible})
        }
      }
      continue
    }
    if(spec.spawn){
      const sp=schedule.spawns.find(s=>s.actor===spec.as)
      if(!sp||!spec.doc)continue
      for(const p of sp.paths){
        const comp=createComposition(spec.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
        const node=new T.Group()
        node.name=spec.as+'_'+p.i
        node.add(comp.group)
        root.add(node)
        spawnVisuals.push({spec,path:p,node,comp,at:sp.at})
      }
      continue
    }
    if(spec.doc){
      const comp=createComposition(spec.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
      const node=new T.Group()
      node.name=spec.as
      node.position.set(spec.position[0],spec.position[1],spec.position[2])
      node.rotation.set(spec.rotation[0],spec.rotation[1],spec.rotation[2])
      node.scale.setScalar(spec.scale)
      node.add(comp.group)
      root.add(node)
      // Some effects are authored above the floor. Align their declared local
      // origin with the socket, including any actor rotation and scale.
      const origin=spec.anchor&&spec.doc?.anchors?.origin
      const offset=origin?new T.Vector3().fromArray(origin).multiplyScalar(spec.scale).applyQuaternion(node.quaternion):null
      const axis=spec.anchor?.endsWith('.staff_orb')&&origin&&staffFrames.get(spec.doc.render?.kind)
      actorInsts.push({spec,node,comp,offset,...(axis?{
        localAxis:new T.Vector3().fromArray(axis),origin:new T.Vector3().fromArray(origin),
        handRef:spec.anchor.split('.')[0]+'.hand_R'
      }:{})})
    }
  }

  const stageParams=schedule.stage?.params
  const shaded=stageParams?.materialPass==='moonstone'
  const finish=shaded||typeof stageParams?.classicActors==='boolean'
    ?moonstone(shaded?stageCtrl:null,rigActors,stageParams.classicActors??true):null
  for(const ls of schedule.linkSpawns){
    const comp=createComposition(ls.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
    const node=new T.Group()
    node.name='link_'+ls.id
    node.position.set(ls.point[0],ls.point[1],ls.point[2])
    node.add(comp.group)
    root.add(node)
    triggeredInsts.push({...ls,node,comp})
  }

  const mergeCompPost=pf=>{
    if(!pf)return
    postState.whiteout=Math.max(postState.whiteout,pf.whiteout??0)
    postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike??0)
    if(pf.exposureBoost&&pf.exposureBoost!==1)postState.exposureBoost=pf.exposureBoost
    postState.impactInk=Math.max(postState.impactInk,pf.impactInk??0)
    postState.fadeBlack=Math.max(postState.fadeBlack,pf.fadeBlack??0)
    postState.rush=Math.max(postState.rush,pf.rush??0)
    postState.impact=Math.max(postState.impact,pf.impact??0)
  }

  prepareCasts(schedule,rigActors,resolveAnchorPoint)

  // Keep the entire socket graph alive. Muting the characters would silently
  // detach beams and trails, especially when scrubbing backwards.
  let isolated=null,focus=null
  const stageVisible=stageCtrl?.group?.visible
  function isolate(as){
    const spec=as?schedule.actors.find(a=>!a.muted&&a.doc&&a.as===as):null
    if(as&&!spec)throw Error('Unknown scene effect '+as)
    isolated=spec
    focus=spec?sceneFocus(spec,schedule,resolveAnchorPoint):null
    if(stageCtrl?.group)stageCtrl.group.visible=stageVisible&&(!spec||Boolean(blockOf(spec.doc.render?.kind)?.previewSurface))
    return spec?.at??null
  }

  function update(tDisplay,wind=[0,0]){
    curT=Math.max(0,tDisplay)
    const tSim=schedule.displayToSim(curT)
    const p=clamp(curT/Math.max(1e-5,schedule.duration),0,1)
    dynamicLights.length=0
    postState.whiteout=0;postState.bloomSpike=0;postState.exposureBoost=1
    postState.impactInk=0;postState.fadeBlack=0;postState.rush=0;postState.impact=0

    // 1. Update stage (pillar fracture, floor cracks, chandelier)
    stageCtrl?.update?.(tSim,schedule.outcome,schedule.events,stageGravity(tSim))
    if(!isolated)for(const l of stageCtrl?.getLights?.()??[])dynamicLights.push(l)

    // 2. Update procedural actors first so sockets are live for attached blocks
    const windMag=Math.min(1.6,Math.hypot(wind[0]||0,wind[1]||0)*0.45+0.35)
    for(const rig of rigActors.values())rig.update?.(tSim,schedule.duration,windMag)
    for(const {group,at,visible} of rigWindows){
      group.visible=visible&&!isolated&&p>=at[0]-1e-6&&p<=at[1]+1e-6
    }

    const mist=isolated?undefined:opts.mist?.begin(tSim,rigActors)
    // 3. Update non-spawn actors
    for(const ai of actorInsts){
      const {spec,node,comp,offset}=ai
      const [a0,a1]=spec.at
      const inWin=!spec.supportOnly&&(!isolated||isolated===spec)&&p>=a0-1e-6&&p<=a1+1e-6
      node.visible=inWin
      if(!inWin)continue
      if(spec.anchor&&!spec.anchor.includes('..')){
        const pt=resolveAnchorPoint(spec.anchor,tSim)
        if(pt){
          if(ai.localAxis){
            socketRotation(ai,tSim,pt,node.quaternion)
            offset.copy(ai.origin).multiplyScalar(spec.scale).applyQuaternion(node.quaternion)
          }
          node.position.fromArray(pt)
          if(offset)node.position.sub(offset)
        }
      }
      const winNorm=clamp((p-a0)/Math.max(1e-5,a1-a0),0,1)*spec.speed
      const localSec=(spec.doc?.loop?winNorm%1:clamp(winNorm,0,1))*comp.duration
      comp.update(localSec,wind,{actor:spec,anchorRef:spec.anchor,tScene:tSim,tDisplay:curT,outcome:schedule.outcome,schedule,mist})
      for(const l of comp.getLights?.()??[]){
        if(offset&&l.position){
          const pos=new T.Vector3().fromArray(l.position).multiplyScalar(spec.scale).applyQuaternion(node.quaternion).add(node.position)
          dynamicLights.push({...l,position:pos.toArray()})
        }else dynamicLights.push(l)
      }
      mergeCompPost(comp.getPostFx?.())
    }

    // 4. Update volley spawns deterministically along Bezier flight curves
    for(const sv of spawnVisuals){
      const [a0,a1]=sv.at
      const winSec=Math.max(1e-5,(a1-a0)*schedule.duration)
      const tInWin=curT-a0*schedule.duration
      const {path:pt,node,comp}=sv
      const active=(!isolated||isolated===sv.spec)&&tInWin>=pt.delay&&tInWin<=pt.hit+0.45&&p<=a1+0.05
      node.visible=active
      if(!active)continue
      const uFlight=clamp((tInWin-pt.launch)/Math.max(1e-5,pt.hit-pt.launch),0,1)
      const worldPos=positionAt(pt,uFlight,wind[0],wind[1],1)
      node.position.set(worldPos[0],worldPos[1],worldPos[2])
      const localSec=clamp((tInWin-pt.delay)/Math.max(1e-5,pt.hit-pt.delay+0.35),0,1)*comp.duration
      comp.update(localSec,wind,{tScene:tSim})
      for(const l of comp.getLights?.()??[])dynamicLights.push(l)
      mergeCompPost(comp.getPostFx?.())
    }

    // 5. Update link-triggered effects (e.g. barrier.break shatter & sparks)
    for(const tr of triggeredInsts){
      const age=curT-tr.tStart
      const active=!isolated&&age>=0&&age<=tr.duration
      tr.node.visible=active
      if(!active)continue
      tr.comp.update(age,wind,{tScene:tSim})
      for(const l of tr.comp.getLights?.()??[])dynamicLights.push(l)
      mergeCompPost(tr.comp.getPostFx?.())
    }

    finish?.update(tSim)
    // 6. Scene postFx keyframes
    if(isolated)return
    opts.mist?.update(curT,actorInsts,spawnVisuals,anchorApi)
    for(const pf of schedule.postFx){
      if(p>=pf.at[0]&&p<=pf.at[1]){
        const u=clamp((p-pf.at[0])/Math.max(1e-5,pf.at[1]-pf.at[0]),0,1)
        const env=Math.sin(Math.PI*u)
        const fadeEnv=pf.at[1]>=0.99?smooth01(clamp(u*2.2,0,1)):env
        if(pf.whiteout!=null)postState.whiteout=Math.max(postState.whiteout,pf.whiteout*env)
        if(pf.bloomSpike!=null)postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike*env)
        if(pf.exposure!=null)postState.exposureBoost=1+(pf.exposure-1)*env
        if(pf.impactInk!=null)postState.impactInk=Math.max(postState.impactInk,pf.impactInk*env)
        if(pf.fadeBlack!=null)postState.fadeBlack=Math.max(postState.fadeBlack,pf.fadeBlack*fadeEnv)
        if(pf.rush!=null)postState.rush=Math.max(postState.rush,pf.rush*env)
        if(pf.impact!=null)postState.impact=Math.max(postState.impact,pf.impact*env)
      }
    }
  }

  function resolveShotAim(targetSpec,tQ,smoothWindow,aimOffset){
    let res
    if(typeof targetSpec==='string'){
      if(smoothWindow>0){
        let ax=0,ay=0,az=0
        for(let i=0;i<7;i++){
          const ts=Math.max(0,tQ-smoothWindow*(1-i/6))
          const pt=resolveAnchorPoint(targetSpec,schedule.displayToSim(ts))??[0,1.4,0]
          const w=GAUSS_7[i]
          ax+=pt[0]*w;ay+=pt[1]*w;az+=pt[2]*w
        }
        res=[ax,ay,az]
      }else{
        res=(resolveAnchorPoint(targetSpec,schedule.displayToSim(tQ))??[0,1.4,0]).slice()
      }
    }else if(Array.isArray(targetSpec)){
      res=targetSpec.slice()
    }else{
      res=[0,1.4,0]
    }
    if(aimOffset){res[0]+=aimOffset[0];res[1]+=aimOffset[1];res[2]+=aimOffset[2]}
    return res
  }

  function resolveShotEye(anchorSpec,offsetVec,tQ,space){
    if(!anchorSpec||typeof anchorSpec!=='string')return offsetVec.slice()
    const [actorName,socketName]=anchorSpec.split('.')
    const tSim=schedule.displayToSim(tQ)
    const rig=rigActors.get(actorName)
    if(space!=='world'&&rig?.sampleSocketOffset)return rig.sampleSocketOffset(socketName,offsetVec,tSim)
    const base=resolveAnchorPoint(anchorSpec,tSim)
    if(base)return [base[0]+offsetVec[0],base[1]+offsetVec[1],base[2]+offsetVec[2]]
    return offsetVec.slice()
  }

  function evalShotPose(shot,p,tSample){
    const u=clamp((p-shot.at[0])/Math.max(1e-5,shot.at[1]-shot.at[0]),0,1)
    const e=easeOf(shot.ease||'smoother',u)
    const smoothWin=shot.aimSmooth??0
    const aimA=resolveShotAim(shot.aim,tSample,smoothWin,shot.aimOffset)
    const aim=shot.aimTo?vecLerp(aimA,resolveShotAim(shot.aimTo,tSample,smoothWin,shot.aimOffset),e):aimA
    let eye
    if(shot.path?.length>=2){
      eye=catmullPoint(shot.path,e)
    }else if(shot.orbit){
      const [d0,d1,rad,elevOff=0]=shot.orbit
      const ang=(d0+(d1-d0)*e)*Math.PI/180
      const y0=shot.eye?.[1]??(aim[1]+1.2)
      const y1=shot.eyeTo?.[1]??(y0+elevOff)
      eye=[aim[0]+Math.sin(ang)*rad,y0+(y1-y0)*e,aim[2]+Math.cos(ang)*rad]
    }else if(shot.eyeAnchor){
      const eyeA=resolveShotEye(shot.eyeAnchor,shot.eye,tSample,shot.eyeSpace)
      if(shot.eyeTo){
        const eyeB=resolveShotEye(shot.eyeToAnchor??shot.eyeAnchor,shot.eyeTo,tSample,shot.eyeSpace)
        eye=vecLerp(eyeA,eyeB,e)
      }else{
        eye=eyeA
      }
    }else if(shot.eyeTo){
      eye=vecLerp(shot.eye,shot.eyeTo,e)
    }else if(shot.dolly){
      eye=[shot.eye[0]+shot.dolly[0]*e,shot.eye[1]+shot.dolly[1]*e,shot.eye[2]+shot.dolly[2]*e]
    }else{
      eye=shot.eye.slice()
    }
    const baseFov=shot.fov??38
    const fov=shot.fovTo!=null?baseFov+(shot.fovTo-baseFov)*e:baseFov
    const baseRoll=shot.roll??0
    const roll=shot.rollTo!=null?baseRoll+(shot.rollTo-baseRoll)*e:baseRoll
    return {eye,aim,fov,roll,u,e}
  }

  function getCamera(tDisplay=curT){
    if(focus)return focus
    if(!schedule.shots.length)return null
    const p=clamp(tDisplay/Math.max(1e-5,schedule.duration),0,1)
    let shotIdx=schedule.shots.findIndex(s=>p>=s.at[0]&&p<=s.at[1])
    // A gap (including rounded cut times) holds the preceding shot.
    if(shotIdx<0)shotIdx=Math.max(0,schedule.shots.findLastIndex(s=>p>s.at[1]))
    const shot=schedule.shots[shotIdx]
    const prevShot=shotIdx>0?schedule.shots[shotIdx-1]:null
    let pose=evalShotPose(shot,p,tDisplay)
    if(shot.blendIn>0&&pose.u<shot.blendIn&&prevShot){
      const prevEnd=evalShotPose(prevShot,prevShot.at[1],prevShot.at[1]*schedule.duration)
      const b=easeOf('smoother',pose.u/shot.blendIn)
      pose={
        ...pose,
        eye:vecLerp(prevEnd.eye,pose.eye,b),
        aim:vecLerp(prevEnd.aim,pose.aim,b),
        fov:prevEnd.fov+(pose.fov-prevEnd.fov)*b,
        roll:prevEnd.roll+(pose.roll-prevEnd.roll)*b
      }
    }
    const eye=pose.eye.slice()
    let roll=pose.roll
    const drift=shot.drift??0
    if(drift>0){
      eye[0]+=Math.sin(tDisplay*1.15)*0.045*drift
      eye[1]+=Math.cos(tDisplay*0.87)*0.032*drift
      eye[2]+=Math.sin(tDisplay*0.63+1.1)*0.025*drift
    }
    const shake=shot.shake??0
    if(shake>0){
      const amp=shake*Math.exp(-pose.u*(shot.shakeDecay??2.2))
      eye[0]+=(Math.sin(tDisplay*47.3)*0.6+Math.sin(tDisplay*29.7)*0.4)*amp*0.09
      eye[1]+=(Math.cos(tDisplay*53.1)*0.6+Math.cos(tDisplay*33.4)*0.4)*amp*0.07
      eye[2]+=(Math.sin(tDisplay*41.9+0.8)*0.5+Math.cos(tDisplay*23.1)*0.5)*amp*0.04
      roll+=Math.sin(tDisplay*37.9)*amp*1.4
    }
    return {eye,aim:pose.aim,fov:pose.fov,roll,shot}
  }

  update(0)

  return {
    group:root,
    schedule,
    get duration(){return schedule.duration},
    get events(){return schedule.events},
    get outcome(){return schedule.outcome},
    anchors:anchorApi,
    get atmosphere(){return isolated?undefined:opts.mist?.volume},
    get mistEnabled(){return opts.mist&&!isolated?Boolean(opts.mist.volume):undefined},
    setMist(enabled){opts.mist?.set(enabled)},
    get classicActors(){return finish?.classic},
    setClassicActors(classic){finish?.setClassic(classic)},
    update,
    getCamera,isolate,
    getLights:()=>dynamicLights.slice(0,6),
    getPostFx:()=>({...postState}),
    getDiagnostics:()=>({
      tDisplay:curT,
      tSim:schedule.displayToSim(curT),
      timeWarpRate:schedule.rateAt(curT),
      activeActors:actorInsts.filter(a=>a.node.visible).map(a=>a.spec.as),
      firedEvents:schedule.events.filter(e=>e.t<=curT+1e-5),
      firedLinks:schedule.linksFired.filter(l=>l.t<=curT+1e-5),
      outcome:schedule.outcome
    }),
    setLOD:n=>{
      for(const a of actorInsts)a.comp.setLOD(n)
      for(const s of spawnVisuals)s.comp.setLOD(n)
      for(const t of triggeredInsts)t.comp.setLOD(n)
    },
    setDistance:d=>{
      for(const a of actorInsts)a.comp.setDistance(d)
    },
    dispose(){
      opts.mist?.dispose()
      finish?.setClassic(true)
      stageCtrl?.dispose?.()
      for(const r of rigActors.values())r.dispose?.()
      for(const a of actorInsts)a.comp.dispose()
      for(const s of spawnVisuals)s.comp.dispose()
      for(const t of triggeredInsts)t.comp.dispose()
      disposeTree(root)
    }
  }
}
