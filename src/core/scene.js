// Two-phase deterministic Scene Compiler & Runtime (spec §3, Step 7 + anime scenes).
// Phase 1: compileScene(resolvedDoc) -> pure static ResolvedSchedule.
// Phase 2: instantiateScene(schedule, opts) -> pure playback f(tDisplay) with zero drift.
import * as T from 'three'
import {clamp,positionAt,sceneSpawnPaths} from './ballistics.js'
import {createComposition} from './compose.js'
import {disposeTree} from '../engine/engine.js'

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
  let simAcc=0
  for(let i=0;i<sorted.length-1;i++){
    const a=sorted[i],b=sorted[i+1],mid=(a+b)*.5
    if(b-a<1e-6)continue
    const active=list.find(w=>mid>=w.at[0]&&mid<=w.at[1])
    const rate=active?active.rate:1
    const dtSim=(b-a)*duration*rate
    segments.push({a,b,rate,simA:simAcc,simB:simAcc+dtSim,label:active?.label})
    simAcc+=dtSim
  }
  const displayToSim=tDisplay=>{
    const d=Math.max(0,tDisplay)
    if(d>=duration)return simAcc+(d-duration)
    const p=d/duration
    for(const seg of segments){
      if(p<=seg.b+1e-8){
        const frac=clamp((p-seg.a)/Math.max(1e-8,seg.b-seg.a),0,1)
        return seg.simA+(seg.simB-seg.simA)*frac
      }
    }
    return simAcc
  }
  const rateAt=tDisplay=>{
    const p=clamp(tDisplay/duration,0,1)
    const seg=segments.find(s=>p>=s.a&&p<=s.b+1e-8)
    return seg?seg.rate:1
  }
  return {simDuration:simAcc,displayToSim,rateAt,segments}
}

export function compileScene(doc,{actorSolver}={}){
  const duration=doc.duration??6
  const seed=(doc.seed??1)>>>0
  const timeWarp=buildTimeWarp(doc.timeWarp,duration)
  const rawActors=doc.actors??[]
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
    const local=actor.doc?.anchors?.[anchorName]??(anchorName==='impact'?[0,1.4,0]:anchorName==='ground'?[0,0,0]:[0,1.2,0])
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
    shots:(doc.shots??[]).slice(),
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
  const actorInsts=[]
  const spawnVisuals=[]
  const triggeredInsts=[]
  const socketCache=new Map()
  const dynamicLights=[]
  const postState={whiteout:0,bloomSpike:0,exposureBoost:1}
  let curT=0

  // Helper so blocks (e.g. blk-ribbon-slash) can query live or historical actor sockets deterministically
  const resolveAnchorPoint=(ref,tSample=curT)=>{
    if(!ref||typeof ref!=='string')return null
    const [actorName,socketName]=ref.split('.')
    const rig=rigActors.get(actorName)
    if(rig)return rig.sampleSocket?rig.sampleSocket(socketName,tSample):rig.getSocket?.(socketName)??null
    const ai=actorInsts.find(x=>x.spec.as===actorName)
    if(!ai)return null
    const local=ai.comp?.anchors?.[socketName]??[0,1.2,0]
    const p=ai.spec.position
    return [p[0]+local[0]*ai.spec.scale,p[1]+local[1]*ai.spec.scale,p[2]+local[2]*ai.spec.scale]
  }
  const anchorApi={
    get:(ref)=>resolveAnchorPoint(ref,curT),
    sample:(ref,tSample)=>resolveAnchorPoint(ref,tSample),
    set:()=>{}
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
        const c=f.position??[0,1.5,0],r=f.radius??6,dx=(pos?.[0]??0)-c[0],dy=(pos?.[1]??0)-c[1],dz=(pos?.[2]??0)-c[2]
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
    if(spec.muted)continue
    if(spec.rig){
      const rig=opts.createActor?opts.createActor(spec,{...opts,duration:schedule.duration}):null
      if(rig){
        rigActors.set(spec.as,rig)
        if(rig.group)root.add(rig.group)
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
      actorInsts.push({spec,node,comp})
    }
  }

  for(const ls of schedule.linkSpawns){
    const comp=createComposition(ls.doc,{...opts,anchors:anchorApi,fields:fieldsApi})
    const node=new T.Group()
    node.name='link_'+ls.id
    node.position.set(ls.point[0],ls.point[1],ls.point[2])
    node.add(comp.group)
    root.add(node)
    triggeredInsts.push({...ls,node,comp})
  }

  function update(tDisplay,wind=[0,0]){
    curT=Math.max(0,tDisplay)
    const tSim=schedule.displayToSim(curT)
    const p=clamp(curT/Math.max(1e-5,schedule.duration),0,1)
    dynamicLights.length=0
    postState.whiteout=0;postState.bloomSpike=0;postState.exposureBoost=1

    // 1. Update stage (pillar fracture, floor cracks, chandelier)
    stageCtrl?.update?.(tSim,schedule.outcome,schedule.events)

    // 2. Update procedural actors first so sockets are live for attached blocks
    for(const rig of rigActors.values())rig.update?.(tSim,schedule.duration)

    // 3. Update non-spawn actors
    for(const ai of actorInsts){
      const {spec,node,comp}=ai
      const [a0,a1]=spec.at
      const inWin=p>=a0-1e-6&&p<=a1+1e-6
      node.visible=inWin
      if(!inWin)continue
      if(spec.anchor&&!spec.anchor.includes('..')){
        const pt=resolveAnchorPoint(spec.anchor,tSim)
        if(pt)node.position.set(pt[0],pt[1],pt[2])
      }
      const winNorm=clamp((p-a0)/Math.max(1e-5,a1-a0),0,1)*spec.speed
      const localSec=(spec.doc?.loop?winNorm%1:clamp(winNorm,0,1))*comp.duration
      comp.update(localSec,wind,{anchorRef:spec.anchor,tScene:tSim,outcome:schedule.outcome,schedule})
      for(const l of comp.getLights?.()??[])dynamicLights.push(l)
      const pf=comp.getPostFx?.()
      if(pf){
        postState.whiteout=Math.max(postState.whiteout,pf.whiteout??0)
        postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike??0)
      }
    }

    // 4. Update volley spawns deterministically along Bezier flight curves
    for(const sv of spawnVisuals){
      const [a0,a1]=sv.at
      const winSec=Math.max(1e-5,(a1-a0)*schedule.duration)
      const tInWin=curT-a0*schedule.duration
      const {path:pt,node,comp}=sv
      const active=tInWin>=pt.delay&&tInWin<=pt.hit+0.45&&p<=a1+0.05
      node.visible=active
      if(!active)continue
      const uFlight=clamp((tInWin-pt.launch)/Math.max(1e-5,pt.hit-pt.launch),0,1)
      const worldPos=positionAt(pt,uFlight,wind[0],wind[1],1)
      node.position.set(worldPos[0],worldPos[1],worldPos[2])
      const localSec=clamp((tInWin-pt.delay)/Math.max(1e-5,pt.hit-pt.delay+0.35),0,1)*comp.duration
      comp.update(localSec,wind,{tScene:tSim})
      for(const l of comp.getLights?.()??[])dynamicLights.push(l)
    }

    // 5. Update link-triggered effects (e.g. barrier.break shatter & sparks)
    for(const tr of triggeredInsts){
      const age=curT-tr.tStart
      const active=age>=0&&age<=tr.duration
      tr.node.visible=active
      if(!active)continue
      tr.comp.update(age,wind,{tScene:tSim})
      for(const l of tr.comp.getLights?.()??[])dynamicLights.push(l)
    }

    // 6. Scene postFx keyframes
    for(const pf of schedule.postFx){
      if(p>=pf.at[0]&&p<=pf.at[1]){
        const u=(p-pf.at[0])/Math.max(1e-5,pf.at[1]-pf.at[0])
        const env=Math.sin(Math.PI*clamp(u,0,1))
        if(pf.whiteout!=null)postState.whiteout=Math.max(postState.whiteout,pf.whiteout*env)
        if(pf.bloomSpike!=null)postState.bloomSpike=Math.max(postState.bloomSpike,pf.bloomSpike*env)
        if(pf.exposure!=null)postState.exposureBoost=1+(pf.exposure-1)*env
      }
    }
  }

  function getCamera(tDisplay=curT){
    if(!schedule.shots.length)return null
    const p=clamp(tDisplay/Math.max(1e-5,schedule.duration),0,1)
    const shot=schedule.shots.find(s=>p>=s.at[0]&&p<=s.at[1])??schedule.shots[0]
    const u=clamp((p-shot.at[0])/Math.max(1e-5,shot.at[1]-shot.at[0]),0,1)
    const smooth=u*u*(3-2*u)
    const eye=shot.dolly?[shot.eye[0]+shot.dolly[0]*smooth,shot.eye[1]+shot.dolly[1]*smooth,shot.eye[2]+shot.dolly[2]*smooth]:shot.eye.slice()
    const aim=typeof shot.aim==='string'?(resolveAnchorPoint(shot.aim,curT)??[0,1.4,0]):shot.aim.slice()
    const shake=shot.shake??0
    if(shake>0){
      eye[0]+=Math.sin(curT*47.3)*shake*0.09
      eye[1]+=Math.cos(curT*53.1)*shake*0.07
    }
    return {eye,aim,fov:shot.fov??38,shot}
  }

  update(0)

  return {
    group:root,
    schedule,
    get duration(){return schedule.duration},
    get events(){return schedule.events},
    get outcome(){return schedule.outcome},
    anchors:anchorApi,
    update,
    getCamera,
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
      stageCtrl?.dispose?.()
      for(const r of rigActors.values())r.dispose?.()
      for(const a of actorInsts)a.comp.dispose()
      for(const s of spawnVisuals)s.comp.dispose()
      for(const t of triggeredInsts)t.comp.dispose()
      disposeTree(root)
    }
  }
}
