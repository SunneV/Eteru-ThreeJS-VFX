// Camera rail of the bastion kind: a struck or growing barrier.
import {contacts} from '../../engine/events/index.js'
import {ease} from '../../engine/battleCamera.js'
import {railFrame} from '../../engine/cameraFrames.js'

const {sin,PI}=Math,tau=2*PI
const tallForms=new Set([1,2,6,9,10,11,15,21,24,30,37])

function bastionShots(s){
  if(s.shieldMode==='raise')return [[0,'Shield base'],[.24,'Full silhouette'],[.8,'Fade-out']]
  if(s.shieldMode==='powered'||!contacts(s).length)return [[0,'Full shield'],[.33,'Surface glide'],[.72,'Return']]
  return [[0,'Shield profile'],[.19,'Target approach'],[.36,'Impact close-up'],
    [.54,s.shieldMode==='break'?'Shattering glass':'Pulse propagation'],[.8,'Pullback']]
}
function bastionFrame(s,p){
  const sign=(s.variant%2?-1:1)
  const impact=contacts(s).length>0
  const build=s.shieldMode==='raise'
  const shape=tallForms.has(s.variant)
  const arc=sin(PI*p)**2
  const approach=impact?ease(p,.19,.36)*(1-ease(p,.405,.68)):0
  const close=build?ease(p,.015,.24)*(1-ease(p,.7,.98)):arc
  const dome=s.variant===3||s.variant===34,seal=s.variant===0
  // A hemisphere projects the impact several metres in front of its
  // centre. Frame that curved surface and keep the pressure ring in view.
  const aim=[approach*(s.impactX??0)*1.32,
    2.66+approach*((s.impactY??0)*1.36+(dome||seal?.16:0)),dome?1.09*approach:0]
  if(build)aim[1]-=1.57*(1-ease(p,0,.22))
  const height=shape?3.1:dome&&impact?3.47:1.18
  return railFrame(aim,.33*sign*sin(tau*p)*(impact?1.21:.71),1.91+(height-1.91)*close-(dome?.54:1.32)*approach,
    13.12-1.37*close-(dome?.97:seal?2.36:3.46)*approach,38+.86*close)
}
export const bastionSource=s=>contacts(s).length?{point:[2*(s.impactX||0),2.73+2*(s.impactY||0),1],power:5}:null
export const bastionCamera={battle:s=>s.viewMode==='cinema'&&s.shieldMode!=='still'&&s.shieldMode!=='powered',rail:true,
  shots:bastionShots,frame:bastionFrame,source:bastionSource,cuts:()=>[.36]}
