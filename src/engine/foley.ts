import {lcg} from '../core/rng.js'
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
  const next=lcg(s.seed??s.id)
  const noise=()=>next()*2-1
  function puff(start,length,amplitude,{lowHz,highHz,attack,pan=0,tail=5}){
    const from=max(0,round(start*sampleRate)),to=min(n,round((start+length)*sampleRate))
    if(from>=to)return
    const a=1-exp(-6.283*lowHz/sampleRate),b=1-exp(-6.283*highHz/sampleRate)
    let low=0,high=0,body=0
    const gain=amplitude*sqrt(1/b),rise=1/max(1,sampleRate*attack),damp=exp(-tail/max(1,to-from))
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
    puff(launch*.12,launch*.88,.21,{lowHz:rock?27:185,highHz:rock?115:720,attack:launch*.82,pan:0,tail:.4})
    puff(launch-.25,.57,.24,{lowHz:420,highHz:3600,attack:.23,pan:-.33,tail:1.9})
    puff(launch,flight,.31,{lowHz:38,highHz:rock?156:900,attack:flight*.69,pan:0,tail:.19})
    puff(launch+.08,flight-.08,.21,{lowHz:310,highHz:1750,attack:flight*.65,pan:.35,tail:.32})
    if(rock)puff(hit-.85,.93,.58,{lowHz:25,highHz:206,attack:.77,pan:-.32,tail:.2})
  }
  const fps=poseRate(s)
  for(const event of events){
    const t=displayedCue(s,event.at,fps)*duration
    const power=min(1.42,event.power)*.9
    const pan=max(-1,min(1,(event.point?.[0]??event.x??0)*.24))
    const heavy=event.type==='blast'||event.type==='quake'
    if(event.type==='wave'||event.type==='splash'){
      puff(t,.9,.42*power,{lowHz:34,highHz:214,attack:.084,pan,tail:3})
      puff(t,.75,.19*power,{lowHz:480,highHz:4250,attack:.09,pan:-pan,tail:3.8})
    }else if(event.type==='cut'){
      puff(t,.48,.42*power,{lowHz:300,highHz:3100,attack:.019,pan})
    }else{
      puff(t,heavy?1.82:.68,(heavy?1.32:.81)*power,{lowHz:29,highHz:heavy?101:169,attack:.004,pan,tail:6.4})
      puff(t,heavy?.87:.42,.62*power,{lowHz:150,highHz:730,attack:.003,pan})
      puff(t,heavy?.42:.155,.51*power,{lowHz:730,highHz:7010,attack:.002,pan})
      if(heavy){
        puff(t+.061,2.4,.51*power,{lowHz:24,highHz:139,attack:.11,pan:-pan,tail:4.35})
        for(let i=0;i<36;i++){
          const delay=.07+.85*noise()**2
          puff(t+delay,.074,.21*power*(1-delay),{lowHz:580,highHz:1300+noise()**2*4300,attack:.002,pan:noise(),tail:6})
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
