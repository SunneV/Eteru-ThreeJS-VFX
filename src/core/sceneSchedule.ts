// Compile the simulated timeline without creating scene or GPU objects.
import {motionRails} from './rails.js'
import {buildTimeWarp} from './warpClock.js'
import {clamp,sceneSpawnPaths} from './ballistics.js'
import {clipClock} from './clipClock.js'
import {holdClock,impactActors,impactPlan} from './impacts.js'

function collectEvents(actors,resolveActorAnchor,{duration,seed,actorSolver}){
  const spawns=[],events=[]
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
        const second=ev.at*(rec.doc.duration??4)
        if(rec.clock&&!rec.clock.shows(second))continue
        const part=rec.clock?rec.clock.when(second):ev.at/rec.speed
        const mappedNorm=clamp(a0+part*(a1-a0),0,1)
        events.push({...ev,at:mappedNorm,t:+(mappedNorm*duration).toFixed(4),actor:rec.as,point:ev.point??[rec.position[0],rec.position[1]+1.2,rec.position[2]]})
      }
    }
  }
  events.sort((a,b)=>(a.at-b.at)||((a.projectileIndex??0)-(b.projectileIndex??0)))
  return {events,spawns}
}

function resolveOutcome(doc,duration,actorMap,events,resolveActorAnchor){
  // Outcome evaluation in chronological order
  const outcomeSpec=doc.outcome??{rule:'none'}
  const barrierName=outcomeSpec.barrier
  const barrierActor=barrierName?actorMap.get(barrierName):null
  const outcome={rule:outcomeSpec.rule??'none',barrier:barrierName??null,result:'protect',breakAt:null,breakNorm:null,maxDamage:0,integrityTimeline:[{at:0,integrity:1}] as {at:number,t?:number,integrity:number,hitPoint?:number[]}[]}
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
      // The input can be frozen or shared by several actors and by Undo.
      const source=barrierActor.doc
      const p={...source.render.params}
      barrierActor.doc={...source,render:{...source.render,params:p}}
      p.shieldMode=barrierActor.resolvedMode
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
  return outcome
}

function scheduleLinks(doc,actorMap,events,resolveActorAnchor){
  // Evaluate links into chronological fired actions & link-spawned effects
  const linksFired=[]
  const linkSpawns=[]
  if(!doc.links?.length)return {linksFired,linkSpawns}
  // Keep the original link order and the chronological order within each
  // link. A second link on the same actor reuses the event bucket.
  const byActor=new Map()
  for(const ev of events){
    let types=byActor.get(ev.actor)
    if(!types)byActor.set(ev.actor,types=new Map())
    if(!types.has(ev.type))types.set(ev.type,[])
    types.get(ev.type).push(ev)
  }
  for(const [li,l] of doc.links.entries()){
    const [srcActor,srcEvent]=l.on.split('.')
    const matches=byActor.get(srcActor)?.get(srcEvent)
    if(!matches)continue
    const targetDo=l.do?.split('.')
    const spawnedDoc=l.spawn?.effect
    for(const ev of matches){
      if(targetDo?.length===2){
        const target=actorMap.get(targetDo[0])
        target?.actionsScheduled.push({at:ev.at,t:ev.t,action:targetDo[1],with:l.with,fromEvent:ev})
      }
      if(spawnedDoc){
        const pt=l.spawn.at==='$event.point'?(ev.point??[0,1.2,0]):resolveActorAnchor(l.spawn.at,ev.point??[0,1.2,0])
        linkSpawns.push({id:li+'_'+linksFired.length,atNorm:ev.at,tStart:ev.t,point:pt,doc:spawnedDoc,duration:spawnedDoc.duration??2.0})
      }
      linksFired.push({linkIndex:li,on:l.on,do:l.do??null,at:ev.at,t:ev.t,point:ev.point,spawn:Boolean(l.spawn)})
    }
  }
  return {linksFired,linkSpawns}
}

export function compileScene(doc,{actorSolver}:{actorSolver?:typeof import('../actors/index.js').actorSolver}={}){
  const duration=doc.duration??6
  const seed=(doc.seed??1)>>>0
  const timeWarp=buildTimeWarp(doc.timeWarp,duration)
  const impacts=impactPlan(doc,duration),held=holdClock(impacts)
  const rails=motionRails(doc),{shots}=rails
  const rawActors=impacts.length?[...rails.actors,...impactActors(impacts,duration)]:rails.actors
  const hasSolo=rawActors.some(a=>a.solo)
  const actorMap=new Map()
  const actors=[]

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
      rig:a.rig??null,spawn:a.spawn??null,doc:subDoc,clock:clipClock(a.retime,(at[1]-at[0])*duration),impact:a.impact??null,actionsScheduled:[],resolvedMode:null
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

  const {events,spawns}=collectEvents(actors,resolveActorAnchor,{duration,seed,actorSolver})
  const outcome=resolveOutcome(doc,duration,actorMap,events,resolveActorAnchor)
  const {linksFired,linkSpawns}=scheduleLinks(doc,actorMap,events,resolveActorAnchor)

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
    impacts,held,
    displayToSim:held?t=>timeWarp.displayToSim(held(t)):timeWarp.displayToSim,
    // The same for the clock of the effects, which already carries the hold.
    clockToSim:timeWarp.displayToSim,
    rateAt:timeWarp.rateAt
  }
}
