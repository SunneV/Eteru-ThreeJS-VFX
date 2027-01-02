import {BONE_NAMES,solvePose} from '../actors/clips.js'

// Share the space between two swings. A fast dodge must land before the
// next sidestep begins, even if the usual recovery would run past it.
export function guardWindows(events){
  return events.map((e,i)=>{
    const start=i?(events[i-1].contact+e.contact)*.5:-Infinity
    const end=events[i+1]?(events[i+1].contact+e.contact)*.5:Infinity
    const enter=Math.max(1,.62/(e.contact-start))
    const leave=Math.max(1,.58/(end-e.contact))
    return {beat:e.beat,end,local:t=>(t-e.contact)*(t<e.contact?enter:leave)}
  })
}

// Blend the existing shield and dodge stances over a continuous idle pose.
// The movement and torso are sampled at the same time as the held shield.
export function swordGuard(){
  const peak=(clip,at)=>solvePose([{clip,at:[0,1]}],at)
  const raised=.37,guard=peak('guard_raise',raised),slip=peak('beam_duck_evade',.43)
  let weight,dodge
  function adjust(pose){
    if(!weight&&!dodge)return
    for(const bone of BONE_NAMES){
      const a=pose.bones[bone]
      for(let i=0;i<3;i++){
        a[i]+=(guard.bones[bone][i]-a[i])*weight
        a[i]+=(slip.bones[bone][i]-a[i])*dodge
      }
    }
    if(weight){
      pose.clip='guard_raise'
      pose.clipPhase=raised*weight
    }
  }
  const options={deferWorld:true,adjust}
  return (o,phase,pos,yaw,evade,cover)=>{
    const idle=.5-.5*Math.cos(Math.PI*2*phase)
    dodge=evade
    weight=Math.max(cover,o.defending||o.defense==='guard'?o.guardWeight:0)
    // The torso and head breathe on the rig's own clock.
    o.pose('idle_ready',idle+(raised-idle)*cover,pos,yaw,options)
  }
}
