// The projectile camera follows the rendered arrow head.
import {air} from '../../engine/battleCamera.js'

const {sin,PI,max,min,abs}=Math,tau=2*PI
const clip=u=>min(1,max(0,u))
const ease=(t,a,b)=>{const u=clip((t-a)/(b-a));return u*u*(3-2*u)}

// A tall weapon needs room for its handle above the descending head.
export function meteorMove(s,result,p,travel,gate,sign,reach){
  const overhead=(1-ease(p,.16,.51))*reach
  result.aim+=1.38*overhead
  result.zoom-=.12*overhead
}

// A legacy arrow's scene node is only updated at the effect cadence. Evaluate
// its exact analytical path for the camera between poses. The parent applies
// all editor transforms and the caller's own object hierarchy.
export function arrowAnchor(s,subject,seconds,target){
  if(!subject.parent||subject.name!=='Flight anchor')return subject.getWorldPosition(target)
  const seed=s.seed??s.id
  function hash(x){const value=sin(68.138*x+seed*.671)*31337.375;return value-Math.floor(value)}
  const clock=seconds/(2.32+hash(47)*.44)
  const bounce=[378,392,484,686].includes(s.id)
  const hit=[361,380,401,403,511,530,554,582,601,774].includes(s.id)?.42:.79
  const u=clip(clock/hit)
  const f=bounce?(clock<.19666667?clock/.59:clock<.86333333?1/3+(clock-.19666667)*.5:2/3+(clock-.86333333)/.41):
    (u*.82+.18*u*u)*.89+max(clock-hit,0)*1.3
  const [wx,wz]=air(s,seconds/((s.rate??1)*(s.energy??1)))
  const height=bounce?abs(sin(tau*f*1.5))*(2.99-.89*f)-.9:sin(PI*f)*(1.12+.55*hash(7))
  target.set((f-.5)*6.92,1.31+height+.018*wx*f,.41*sin(tau*f)+wz*f*.11)
  return subject.parent.localToWorld(target)
}
