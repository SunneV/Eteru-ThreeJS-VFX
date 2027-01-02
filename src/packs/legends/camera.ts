import {onRoll} from '../../engine/retime.js'

import {impactMotion,travelGain} from '../../engine/impactMotion.js'

const {sin,cos,min,max,PI}=Math
const contact=.26
const isHoshi=s=>s.variant===7
const automatic=s=>s.viewMode!=='normal'&&(!s.shot||s.shot==='auto')&&s.main!==false
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export function legendShot(s,phase){
  return impactMotion({...s,at:contact},automatic(s)&&isHoshi(s)?phase:0)
}

// Hold is measured on the edited roll. Leave time to complete the release
// even if the whole clip was shortened to a fraction of a second.
function impactTrack(s,rate=s.rate){
  if(!isHoshi(s)||s.main===false)return null
  const seconds=(s.duration||3)/((rate??1)*(s.energy??1))
  const hold=min((1-onRoll(s,contact))*.8,max(0,min(500,s.holdMs??135))*.001/seconds)
  return {at:contact,hold,sample:legendShot,point:s.contacts?.[0]?.point??[0,.07,0]}
}

// Height of the subject, azimuth and elevation, in catalog order.
const staging=[
  [1.60,-.18,.23],[1.70,.31,.25],[1.75,-.12,.21],
  [1.80,.16,.22],[1.87,-.08,.20],[1.85,.32,.26],
  [1.05,-.33,.38],[1.55,.25,.23],[1.36,-.24,.27]
]
function frame(s,p,seconds?,shot?){
  let [y,yaw,elevation]=staging[s.variant]??staging[0]
  const travel=automatic(s)?travelGain(s):0
  let lens=42
  if(isHoshi(s)){
    // Leave room above the meteor's head before the lens opens.
    y+=.46*(1-ease(p,.08,.23))*travel
    const down=ease(p,.253,contact)*(1-ease(p,.36,.78))*travel
    y-=.56*down
    elevation+=.13*down
    lens+=shot?.fovDeg??legendShot(s,p).fovDeg
  }else{
    const arc=sin(PI*p)**2*travel
    yaw+=(s.variant%2?1:-1)*.19*arc
    elevation+=.046*arc
    lens-=2.2*arc
  }
  const distance=7.65*max(1,s.girth??1,s.stretch??1)
  const radius=distance*cos(elevation)
  const eye=[radius*sin(yaw),y+distance*sin(elevation),radius*cos(yaw)]
  return {eye,aim:[0,y,0],lens,bank:0,rush:0,half:distance*Math.tan(lens*PI/360),fitAspect:1.2}
}
export const legendsCamera={
  story:true,rail:true,frame,impactTrack,
  overview:s=>s.main===false?null:frame(s,0),
  shots:s=>s.phases??[[0,'Establish']],
  cuts:s=>isHoshi(s)?[contact]:[]
}
