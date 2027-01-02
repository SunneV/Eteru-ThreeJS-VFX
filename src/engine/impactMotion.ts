const {sin,cos,hypot,exp,min,max,PI}=Math
const tau=2*PI
const clamp=u=>min(1,max(0,u))
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
export const travelGain=s=>{
  const k=(s.travel??.74)/.74
  return k<=1?k:1+.55*(k-1)
}

// Sample the same three-second take for the inspector and the director.
// All offsets are absolute, so seeking through a tremor has no history.
export function impactMotion(s,phase){
  const at=s.at??.26
  const t=phase<=at ? .78*clamp(phase/at) : .78+2.22*clamp((phase-at)/(1-at))
  const age=max(0,t-.78),snap=ease(t,.77,.78)
  const lift=clamp((t-.08)/.69)**2*(1-snap)
  const damping=(s.smoothing??.68)-.68
  const recoil=snap*exp(-(5.9+3*damping)*age)*cos(13*age)*(1-ease(t,1.4,1.92))
  const travel=travelGain(s)
  const fovDeg=(8.5*lift-10.7*recoil)*travel
  const kick=ease(t,.78,.91)*(1-ease(t,.91,1.13))
  const tail=ease(t,.84,.93)*(1-ease(t,.93,2.99))*exp(-1.9*age)
  const tremor=.012*lift*sin(tau*11*t)+.031*tail*sin(tau*7.3*age)
  const force=(s.shake??.54)/.54
  const sway=(.034*kick+tremor)*force
  const heave=(-.084*kick+tremor*cos(tau*2.1*age))*force
  const dolly=-.038*kick*force
  const pitch=-.033*recoil*travel+.16*tremor*force
  const roll=(.020*recoil+.26*tremor)*force
  const flash=snap*(1-ease(t,.82,.96))
  const echo=ease(t,1.2,1.28)*(1-ease(t,1.28,1.45))
  const blur=(flash+.075*echo)*clamp(s.impactBlur??1)
  return {fovDeg,shiftM:hypot(sway,heave,dolly),blur,sway,heave,dolly,pitch,roll}
}

export function compositionShot(doc){
  const anchor=doc.beats?.find(b=>b.id==='impact')??doc.beats?.find(b=>/contact|impact|collision|strike/i.test(b.label||''))
  const defaults={at:Math.max(.01,Math.min(.99,anchor?.at??.5)),travel:.74,shake:.54,impactBlur:1,holdMs:0,fov:37}
  return {...defaults,...doc.cameraTrack}
}

export function compositionTrack(shot,seconds){
  const hold=Math.min((1-shot.at)*.8,shot.holdMs*.001/seconds)
  return {at:shot.at,hold,sample:impactMotion}
}

// The lens runs on display time while the clip pauses at contact.
export function heldTime(shot,seconds,duration){
  const {at,hold}=compositionTrack(shot,duration)
  const p=seconds/duration
  if(!hold||p<=at||p>=1)return seconds
  return duration*(at+Math.max(0,p-at-hold)*(1-at)/(1-at-hold))
}
