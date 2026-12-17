import {onRoll,displayedCue} from './retime.js'
import {contacts} from './events/index.js'
import {poseRate} from './clock.js'

// Non-musical sound effects only. Air pressure, turbulent wakes and debris
// use filtered noise. The event list is also used by the camera and the HUD.
const {max,min,sqrt,exp,round}=Math
export function renderFoley(s,sampleRate=24000){
  const events=contacts(s),c=s.cine
  if(!events.length||s.main===false||s.shieldMode==='still')return null
  const duration=s.duration
  const n=Math.ceil(duration*sampleRate)
  if(n<=0||n>sampleRate*40)return null
  const left=new Float32Array(n),right=new Float32Array(n)
  let seed=(s.seed??s.id)>>>0
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  }
  function puff(start,length,amp,lo,hi,attack,pan=0,tail=5){
    const from=max(0,round(start*sampleRate)),to=min(n,round((start+length)*sampleRate))
    if(from>=to)return
    const a=1-exp(-6.283*lo/sampleRate),b=1-exp(-6.283*hi/sampleRate)
    let low=0,high=0,body=0
    const gain=amp*sqrt(1/b),rise=1/max(1,sampleRate*attack),damp=exp(-tail/max(1,to-from))
    const l=sqrt(.5-.42*pan),r=sqrt(.5+.42*pan)
    let vol=gain
    for(let i=from;i<to;i++){
      const v=noise()
      low+=(v-low)*a;high+=(v-high)*b
      body+=(high-low-body)*b
      const x=body*vol*min(1,rise*(i-from))*min(1,(to-i)/128)
      left[i]+=x*l;right[i]+=x*r;vol*=damp
    }
  }
  if(c){
    const launch=onRoll(s,c.launch)*duration,hit=onRoll(s,c.hit)*duration
    const flight=hit-launch,rock=c.rig==='bolide'
    puff(launch*.12,launch*.88,.21,rock?27:185,rock?115:720,launch*.82,0,.4)
    puff(launch-.25,.57,.24,420,3600,.23,-.33,1.9)
    puff(launch,flight,.31,38,rock?156:900,flight*.69,0,.19)
    puff(launch+.08,flight-.08,.21,310,1750,flight*.65,.35,.32)
    if(rock)puff(hit-.85,.93,.58,25,206,.77,-.32,.2)
  }
  const fps=poseRate(s)
  for(const event of events){
    const t=displayedCue(s,event.at,fps)*duration
    const power=min(1.42,event.power)*.9
    const pan=max(-1,min(1,(event.point?.[0]??event.x??0)*.24))
    const heavy=event.type==='blast'||event.type==='quake'
    if(event.type==='wave'||event.type==='splash'){
      puff(t,.9,.42*power,34,214,.084,pan,3)
      puff(t,.75,.19*power,480,4250,.09,-pan,3.8)
    }else if(event.type==='cut'){
      puff(t,.48,.42*power,300,3100,.019,pan)
    }else{
      puff(t,heavy?1.82:.68,(heavy?1.32:.81)*power,29,heavy?101:169,.004,pan,6.4)
      puff(t,heavy?.87:.42,.62*power,150,730,.003,pan)
      puff(t,heavy?.42:.155,.51*power,730,7010,.002,pan)
      if(heavy){
        puff(t+.061,2.4,.51*power,24,139,.11,-pan,4.35)
        for(let i=0;i<36;i++){
          const delay=.07+.85*noise()**2
          puff(t+delay,.074,.21*power*(1-delay),580,1300+noise()**2*4300,.002,noise(),6)
        }
      }
    }
  }
  // Diffuse reflections diminish across stereo channels without feedback
  // outside the take. The final taper prevents a click at the seam.
  const a=round(.137*sampleRate),b=round(.183*sampleRate)
  for(let i=0;i<n;i++){
    const fade=min(1,(n-i)/(.046*sampleRate))
    const l=left[i]+(i>a?right[i-a]*.38:0)
    const r=right[i]+(i>b?left[i-b]*.35:0)
    left[i]=Math.tanh(l)*.84*fade;right[i]=Math.tanh(r)*.84*fade
  }
  return [left,right]
}
