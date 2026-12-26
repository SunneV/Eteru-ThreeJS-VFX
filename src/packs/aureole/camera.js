// Study rail of the aureole kind: a seal rising from the ground.
import {studyLight} from '../../engine/lenses.js'
import {orbitFrame,setFrameMotion} from '../../engine/cameraFrames.js'

const {min,max,sin,PI}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}

const shots=()=>[[0,'Seal overview'],[.19,'Field rise'],
  [.49,'Surface detail'],[.8,'Release']]
const frontViews=new Set([1,2,5])
function frame(s,p){
  const front=frontViews.has(s.variant)
  const charge=ease(p,.02,.36),detail=ease(p,.47,.68),end=ease(p,.79,.99)
  const close=detail*(1-end)
  const parry=s.variant===5
  const impact=parry?.13:.49
  // Leave the entire rim of the upright buckler in view as it deflects the dart.
  const approach=parry?.97:2.85
  const yaw=-.48+.65*charge+.33*detail+.29*end
  const view=orbitFrame((front?2.54:1.04)+charge*(front?.25:.63)+.43*close,
    front?.18-.09*charge:.59-.23*charge-.235*close+.22*end,
    13.15-1.39*charge-approach*close+2.64*end,yaw*impact/.49,39-1.28*charge+2*end)
  return setFrameMotion(view,.027*sin(tau*p),.32*sin(PI*end))
}
const lamp=(s,p)=>studyLight(s,p,.68+1.09*ease(p,.1,.4),4+12*ease(p,0,.38))
export const aureoleCamera={story:true,study:true,rail:true,shots,frame,light:lamp,cuts:()=>[.56,.8]}
