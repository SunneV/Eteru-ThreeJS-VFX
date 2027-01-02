// Subject-space camera paths. Positions are in metres, all cuts in normalized
// effect time. The director applies the user's orbit and then contact recoil.
import {cameraOf} from '../core/registry.js'
import {contacts} from './events/index.js'
import {orbitFrame,setFrameMotion} from './cameraFrames.js'

const {min,max,sin,PI,exp}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t

// Positional interface retained for independently authored camera paths.
export function arc(targetY,elevation,distance,azimuth,lens=38,bank=0,rush=0,targetX=0){
  return setFrameMotion(orbitFrame(targetY,elevation,distance,azimuth,lens,targetX),bank,rush)
}

// Default shots of a study: a loop orbits, a single take follows its phases.
export function studyShots(s){
  if(s.loop)return [[0,'Wide shot'],[.25,'Profile'],[.5,'Detail'],[.75,'Return']]
  return s.phases.slice(0,5).map(([v,label])=>[v,label])
}
// A study's light: the kind's lamp height and power, contact flashes and the
// fade at both ends (`hold` keeps a repeating hero lit).
export function studyLight(s,p,y,power,fade=.88,hold=false){
  let x=0,z=.26
  for(const hit of contacts(s)){
    const a=(p-hit.at)*s.duration
    if(a<0||a>1.3)continue
    const flash=exp(-a*6)
    if(hit.point){x+=flash*hit.point[0];z+=flash*hit.point[2]}
    power+=32*flash*hit.power
  }
  if(!s.loop&&!hold)power*=ease(p,0,.062)*(1-ease(p,fade,1))
  return {point:[x,y,z],power,reach:10.7}
}
// Yaw, elevation and optical push are authored separately. Ground-level
// effects have a lower pivot. Flat surfaces retain a readable face angle.
// A kind picks its profile by name (camera.rig); others use 'force'.
const rig=(pose,labels)=>({...pose,labels:labels.split('|')})
export const rigs={
  trail:rig({yaw:.18,lift:-.82,lens:.208,aim:-.22,turn:.012,side:.22},'Trail head|Footprint close-up|Trail overview'),
  dust:rig({yaw:.46,lift:1.42,lens:.54,aim:-1.79,turn:.024,side:.19},'Ground view|Dust push-in|Cloud release'),
  surface:rig({yaw:.52,lift:2.1,lens:.3,aim:-1.36,turn:.017,side:.19},'Above the surface|Water profile|Ripple reveal'),
  ground:rig({yaw:.51,lift:2.91,lens:.198,aim:-1.15,turn:.036,side:.14},'Ground plane|Fault line|Overhead reveal'),
  sigil:rig({yaw:.375,lift:3.54,lens:.166,aim:-.61,turn:.012,side:.08},'Sigil layout|Seal overhead|Full inscription'),
  sea:rig({yaw:.48,lift:.57,lens:.147,aim:-.37,turn:.028,side:.32},'Waterline|Crest view|Receding water'),
  cascade:rig({yaw:.33,lift:1.21,lens:.154,aim:.08,turn:.019,side:.24},'Upper ledge|Downstream glide|Cascade base'),
  jet:rig({yaw:.45,lift:-1.7,lens:.157,aim:-.19,turn:.021,side:.14},'Water source|Ascending jet|Crown reveal'),
  vortex:rig({yaw:.76,lift:-1.28,lens:.116,aim:-.11,turn:.052,side:.11},'Vortex axis|Funnel orbit|Vortex release'),
  whirlpool:rig({yaw:.76,lift:9.81,lens:-.055,aim:-1.74,turn:.048,side:.12},'Water surface|Vortex eye|Return to surface'),
  wind:rig({yaw:.37,lift:.72,lens:.155,aim:-.17,turn:.029,side:.42},'Upwind view|Tracking the wind|Wide return'),
  weather:rig({yaw:.23,lift:1.7,lens:.141,aim:-.55,turn:.012,side:.37},'Horizon view|Field detail|Terrain reveal'),
  smoke:rig({yaw:.39,lift:1.98,lens:.16,aim:.17,turn:.011,side:.24},'Smoke source|Plume tracking|Cloud reveal'),
  particles:rig({yaw:.48,lift:-1.02,lens:.224,aim:-.25,turn:.025,side:.32},'Cluster view|Among the particles|Background reveal'),
  crystal:rig({yaw:.44,lift:1.33,lens:.183,aim:-.48,turn:.034,side:.14},'Crystal view|Rim light|Full silhouette'),
  growth:rig({yaw:.38,lift:-1.13,lens:.205,aim:-.31,turn:.026,side:.13},'Root view|Rising growth|Full spread'),
  flame:rig({yaw:.41,lift:-1.12,lens:.153,aim:-.54,turn:.029,side:.17},'Flame base|Flame detail|Ember reveal'),
  electric:rig({yaw:.31,lift:.38,lens:.066,aim:.14,turn:.036,side:.16},'Electric field|Channel tracking|Circuit reveal'),
  beam:rig({yaw:.41,lift:-1.08,lens:.156,aim:-.08,turn:.047,side:.21},'Light source|Along the beam|Flare reveal'),
  sky:rig({yaw:.18,lift:1.14,lens:.085,aim:.41,turn:.01,side:.17},'Horizon line|Camera lift|Sky reveal'),
  field:rig({yaw:.32,lift:.48,lens:.166,aim:-.17,turn:.013,side:.15},'Field outline|Surface detail|Full view'),
  portal:rig({yaw:.42,lift:-.88,lens:.313,aim:-.19,turn:.035,side:.23},'Portal rim|Into the rift|Gate pullback'),
  aura:rig({yaw:.29,lift:-1.17,lens:.176,aim:-.17,turn:.016,side:.11},'Aura outline|Rising detail|Full silhouette'),
  orbit:rig({yaw:.585,lift:1.24,lens:.23,aim:.01,turn:.04,side:.16},'Orbit|Core approach|Orbital release'),
  blast:rig({yaw:.48,lift:-1.38,lens:.078,aim:-.23,turn:.049,side:.18},'Establishing shot|Epicentre approach|Shock radius'),
  edge:rig({yaw:.476,lift:.72,lens:.188,aim:-.31,turn:.068,side:.36},'Wind-up angle|Along the edge|Follow-through'),
  meteor:rig({yaw:.574,lift:2.65,lens:.132,aim:-.46,turn:.06,side:.33},'High view|Downward pursuit|Landing site'),
  flight:rig({yaw:.33,lift:.62,lens:.17,aim:-.12,turn:.043,side:.15},'Launch|Follow flight|Release'),
  formation:rig({yaw:.319,lift:.68,lens:.193,aim:-.06,turn:.029,side:.17},'Deployment|Formation tracking|Wide panorama'),
  elemental:rig({yaw:.484,lift:1.32,lens:.131,aim:-.14,turn:.033,side:.23},'Elemental field|Current pursuit|Reaction view'),
  seal:rig({yaw:.253,lift:-.64,lens:.211,aim:-.19,turn:.022,side:.12},'Seal overview|Incantation detail|Leaving the circle'),
  force:rig({yaw:.42,lift:-.58,lens:.133,aim:-.15,turn:.047,side:.19},'Source view|Curved approach|Wide pullback')
}

const impactNames={
  wave:'Wave crest',splash:'Splash crown',
  cut:'Cut contact',quake:'Ground impact',
  blast:'Blast centre',impact:'Point of contact'
}
const descriptor=(s,cam)=>rigs[s.whirlpoolRig?'whirlpool':cam.rig]||rigs.force
// Old recipes use continuous staging. A locked shield, a paused animation,
// a manual camera, a layer-only preview and a kind with its own rail
// (camera.rail) must never acquire a shot path.
export function canStage(s){
  return !cameraOf(s).rail&&s.viewMode==='cinema'&&!s.cine&&s.main!==false&&s.shieldMode!=='still'&&s.shieldMode!=='powered'
}
export function stageList(s){
  const cam=cameraOf(s),own=cam.stages?.(s)
  if(own)return own
  const {labels}=descriptor(s,cam)
  const events=contacts(s),hit=events.reduce((a,b)=>a&&a.power>b.power?a:b,null)
  const list=[[0,labels[0]]]
  if(cam.follow&&!s.loop&&!hit)return [...list,[.29,labels[1]],[.67,labels[2]]]
  if(hit&&!s.loop){
    const first=events[0]
    if(first.at>.17)list.push([first.at*.54,labels[1]])
    if(first.at>.01&&hit.at-first.at>.17)list.push([first.at,impactNames[first.type]||impactNames.impact])
    if(hit.at>.01)list.push([hit.at,impactNames[hit.type]||impactNames.impact])
    if(hit.at<.93)list.push([hit.at+.45*(1-hit.at),labels[2]])
    return list
  }
  return [...list,[.31,labels[1]],[.74,labels[2]]]
}
// The smoothing slider blends cubic and quintic ease.
function shape(u,damp){
  return lerp(u*u*(3-2*u),u*u*u*(10+u*(6*u-15)),damp)
}
export function stageMovement(s,p,focus,travel){
  const cam=cameraOf(s),{yaw,lift,lens,aim,turn,side}=descriptor(s,cam)
  const sign=s.id%2===0?-1:1,tempo=ramp(s.duration||3,0,2)
  const amplitude=travel*(.76+.24*tempo),damp=s.smoothing??.68
  // Pitch and orbit have different periods and equal boundary velocities.
  const swing=sin(tau*p),bend=sin(PI*p)**2
  let drive=bend,gate=1,path=swing,crossed=.5*swing
  if(!s.loop){
    const peak=max(.08,min(.91,focus))
    const entry=shape(ramp(p,0,peak),damp),exit=shape(ramp(p,peak,1),damp)
    drive=entry*(1-exit)
    gate=ease(p,0,.15)*(1-ease(p,.84,1))
    path=2*shape(p,damp)-1
    crossed=entry-exit
  }
  const reach=amplitude*gate,weight=reach*(.15+.85*drive)
  // Falling subjects tilt down (camera.slope -1), rising ones up (+1).
  const slope=(cam.slope??0)*.62
  const center=aim+(cam.centre??0)+slope*(s.loop?swing:2*drive-1)
  const result={
    yaw:sign*yaw*reach*(path+.27*crossed*(1-damp*.43)),lift:lift*weight,
    zoom:1+lens*weight,aim:center*weight,pan:sign*side*reach*path,
    bank:sign*turn*reach*(s.loop?swing:sin(tau*(p-.15))),
    rush:s.loop?0:Math.min(.52,turn*6.8*drive**3*amplitude)
  }
  // Authored camera hooks can read all ten values and their camera as this.
  cam.move?.(s,result,p,travel,gate,sign,reach,weight,bend,swing)
  return result
}
