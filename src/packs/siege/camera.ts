// Camera rail of the siege kind. Always a battle; its frame runs inside the
// cinematic rail (cine.rig 'siege') of the storyboard.
import {score} from './score.js'
import {air,blend,center,ease,mix,rows,step} from '../../engine/battleCamera.js'
import {railFrame,setFrameMotion} from '../../engine/cameraFrames.js'

const {sin,cos,PI,max,min,exp,abs}=Math,tau=2*PI

const scores=new Map()
function readScore(s){
  if(!scores.has(s.variant))scores.set(s.variant,score(s.variant))
  return scores.get(s.variant)
}
// Match the flight() curve in the siege shader, including its world-space
// wind displacement. Concurrent trajectories share a weighted centre.
function siegeFocus(s,p,time){
  const {paths}=readScore(s),[wx,wz]=air(s,time)
  let total=0,x=0,y=0,z=0
  for(let i=0;i<paths.length;i++){
    const line=paths[i],{from,to,a,b,arc,curl,bank}=line
    const delay=max(from-p,p-to,0)
    if(delay>.14)continue
    const k=step(p,from,to),weight=exp(-delay*38)*Math.sqrt(line.width)
    const e=4*k*(1-k),angle=tau*(k*curl+.195*i)
    x+=weight*(mix(a[0],b[0],k)+wx*.023*.49*e)
    y+=weight*(mix(a[1],b[1],k)+e*(arc+sin(angle)*abs(curl)*.63))
    z+=weight*(mix(a[2],b[2],k)+e*(bank+cos(angle)*abs(curl)*.63+wz*.027*.48))
    total+=weight
  }
  return total>.001?[x/total,y/total,z/total]:s.cine.origin
}
const siegeMoves=[
  'Shield interception','Battery crossing',
  'Overhead target','Mirror relay',
  'Seal puncture','Relay tracking',
  'Through the gate','Core approach'
]
function siegeShots(s){
  const {cine,hinge}=readScore(s)
  return rows([[0,'Establishing shot'],[cine.launch,'Payload pursuit'],
    [hinge,siegeMoves[Math.floor(s.variant/5)]],[cine.hit,'Impact cut'],[cine.wave,'Pullback']])
}
function siegeFrame(s,p,seconds){
  const {cine:c,hinge}=readScore(s)
  const group=Math.floor(s.variant/5)
  const setup=ease(p,0,c.launch),leg=step(p,c.launch,hinge),transfer=ease(p,hinge,c.hit)
  const flip=s.variant%2?-1:1
  const centerShot=group===1||group===3||group===5||group===7
  const track=siegeFocus(s,p,seconds)
  const start=blend(center,track,(centerShot?.36:.68)*setup)
  const speed=sin(PI*leg)**2
  if(p<hinge){
    const high=group===2?3.68:group===4?-.5:1.45
    const view=railFrame(start,flip*(-.34-.18*setup+.43*leg),2.52+(high-2.52)*setup+.47*speed,
      15.26-(centerShot?1.82:4.08)*setup,39+4*leg)
    return setFrameMotion(view,.05*flip*speed,.46*speed)
  }
  if(p<c.hit){
    const lock=ease(p,max(hinge,c.hit-.09),c.hit)
    const switchBack=group===0||group===4
    const aim=blend(blend(center,track,switchBack?.74:.4),c.focus,lock*.65)
    const tilt=[-.76,.41,.69,-.27,-.54,.18,.52,-.65][group]
    const height=group===2||group===5?4.7:group===6?-.12:1.71
    const view=railFrame(aim,tilt*(1-transfer*.66),height+2*sin(PI*transfer),
      (switchBack?8.66:12.81)+2.38*transfer,44-.8*transfer)
    return setFrameMotion(view,flip*.039*(1-transfer),.48*sin(PI*transfer))
  }
  const pull=1-exp(-(p-c.hit)*9.3),rise=ease(p,c.hit,c.wave+.11),tail=ease(p,c.wave,1)
  const aim=blend(c.focus,center,pull)
  aim[1]=max(1.25,aim[1])
  const view=railFrame(aim,flip*(.48-.34*rise+.16*tail),1.16+4.03*rise+1.38*tail,
    8.17+6.6*pull+1.36*tail,51-10*rise)
  return setFrameMotion(view,-.051*flip*(1-rise),.71*sin(PI*rise))
}
export function siegeSource(s,p,seconds){
  return {point:siegeFocus(s,p,seconds),power:(5+13*ease(p,0,s.cine.launch))*(1-ease(p,s.cine.hit,.92))}
}
export const siegeCamera={battle:()=>true,shots:siegeShots,frame:siegeFrame,source:siegeSource,
  cuts:s=>[s.cine.launch,s.phases?.[2]?.[0],s.cine.hit]}
