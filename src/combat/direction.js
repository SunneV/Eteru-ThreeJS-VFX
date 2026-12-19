import * as T from 'three'
import {meteorPoint,meteorRadius} from './meteor.js'
import {sat,smooth,mix} from './plan.js'

// The director and the timeline use identical display-time cut boundaries.
export function combatCameraCuts(beat,event){
  const impact=event.strike??event.contact
  return {follow:beat.release-.13,landing:event.launch+.84*(impact-event.launch),impact}
}

// World-space framing only. The VFX, collision and stage clocks keep running
// unchanged between cuts, during scrubbing and when switching to side view.
export function directCombat(t,b,e,cast,framing,aspect,wide){
  const n=Math.max(.56,Math.min(framing.height*1.23,aspect*framing.width*.87))
  const face=cast.hero.point('head').toArray()
  const lead=cast.hero.point('staff_orb').toArray()
  const pose=(aim,delta,fov,roll=0)=>({eye:aim.map((x,i)=>x+delta[i]/n),aim,fov,roll})
  const cuts=combatCameraCuts(b,e)
  if(t<cuts.follow){
    const u=smooth((t-b.start)/(b.release-b.start))
    const aim=mix(face,lead,.4+.14*u)
    return pose(aim,[4.33-1.8*u,.74-1.19*u,5.25-.82*u],39,-2.8*u)
  }
  if(!e.landing){
    const f=smooth((t-b.release)/(e.contact-e.launch+.31))
    const aim=mix(lead,e.end.toArray(),.39+.55*f)
    const zoom=e.blastRadius?smooth((t-e.contact+.11)/.47)*e.blastRadius:0
    const close=pose(aim,[-3.9-1.5*f-zoom,1.9+zoom*.4,6.1+zoom],43,1.8-3*f)
    const reset=smooth((t-e.contact-e.hold-.02)/.58)
    return {eye:mix(close.eye,wide.eye,reset),aim:mix(close.aim,wide.aim,reset),fov:43-5*reset,roll:close.roll*(1-reset)}
  }
  const u=sat((t-e.launch)/(e.strike-e.launch))
  if(t<cuts.landing){
    const center=meteorPoint(e,t,new T.Vector3()).toArray()
    const size=meteorRadius(e)
    const a=1.04-1.75*u
    const radius=(6.1+size*2.7)*(1-.18*Math.sin(Math.PI*u))
    center[1]+=size*(.15+.42*u)
    return pose(center,[Math.sin(a)*radius,radius*(-.58+1.54*smooth((u-.17)/.62)),Math.cos(a)*radius],44+u*6,7-13*u)
  }
  const age=t-cuts.impact,after=smooth(age/1.76)
  const p=e.landing
  const impulse=age<0?0:Math.exp(-age*5.15)*Math.sin(age*68)
  const aim=[p.x,1.38+Math.max(0,p.y*.79)*(1-after)+Math.max(0,-age)*11.3,p.z]
  const shot=pose(aim,[-7.6+after*3.1,2.1+after*4.8+.28*impulse,12.2+after*3.1+Math.max(0,-age)*18],45+after*3,1.15*impulse)
  if(framing.tracks){
    // Fit the incoming body and the foot of the shield above the editor.
    const top=Math.max(5,meteorPoint(e,t,new T.Vector3()).y+1.35*meteorRadius(e))
    const center=top*.5-.4
    const delta=new T.Vector3().fromArray(shot.eye).sub(new T.Vector3().fromArray(aim))
    const distance=(top-center+1.3)/(Math.tan(shot.fov*Math.PI/360)*framing.height)+2
    if(delta.length()<distance)delta.setLength(distance)
    aim[1]=center*(1-after)+aim[1]*after
    shot.eye=delta.add(new T.Vector3().fromArray(aim)).toArray()
  }
  return shot
}
