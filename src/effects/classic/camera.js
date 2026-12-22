// The projectile camera follows the rendered arrow head.
import {takeOf} from '../../core/forms.js'
import {air} from '../../engine/battleCamera.js'

const {sin,PI,max,min,abs}=Math,tau=2*PI
const clip=u=>min(1,max(0,u))
const ease=(t,a,b)=>{const u=clip((t-a)/(b-a));return u*u*(3-2*u)}

// A tall weapon needs room for its handle above the descending head.
// Reach is the seventh argument in the public stage camera hook.
export function meteorMove(_state,frame,phase,_travel,_gate,_sign,reach){
  const overhead=(1-ease(phase,.16,.51))*reach
  frame.aim+=1.38*overhead
  frame.zoom-=.12*overhead
}

function arrowNoise(seed,sample){
  const value=sin(68.138*sample+seed*.671)*31337.375
  return value-Math.floor(value)
}

// The numbers of one flight: seconds of a clock turn, share of it before the
// contact and the height of the arc.
export function flightNumbers(s){
  const seed=s.seed??s.id
  return {...takeOf(s),period:2.32+arrowNoise(seed,47)*.44,hit:s.earlyContact?.42:.79,arc:1.12+.55*arrowNoise(seed,7)}
}

// A legacy arrow's scene node is only updated at the effect cadence. Evaluate
// its exact analytical path for the camera between poses. The parent applies
// all editor transforms and the caller's own object hierarchy.
export function arrowAnchor(s,subject,seconds,target){
  if(!subject.parent||subject.name!=='Flight anchor')return subject.getWorldPosition(target)
  const {period,hit,arc,lead,reach}=flightNumbers(s),clock=min(max(0,seconds-lead)/period,reach>1?hit:9)
  const bounce=!!s.reboundPath
  const u=clip(clock/hit)
  const f=bounce?(clock<.19666667?clock/.59:clock<.86333333?1/3+(clock-.19666667)*.5:2/3+(clock-.86333333)/.41):
    (u*.82+.18*u*u)*.89+max(clock-hit,0)*1.3
  const [wx,wz]=air(s,seconds/((s.rate??1)*(s.energy??1)))
  const height=bounce?abs(sin(tau*f*1.5))*(2.99-.89*f)-.9:sin(PI*f)*arc
  target.set((f-.5)*6.92*reach,1.31+height+.018*wx*f,.41*sin(tau*f)+wz*f*.11)
  return subject.parent.localToWorld(target)
}
