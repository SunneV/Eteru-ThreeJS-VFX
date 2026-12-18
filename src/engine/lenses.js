// Subject-space camera paths. Positions are in metres, all cuts in normalized
// effect time. The director applies the user's orbit and then contact recoil.
import {cameraOf} from '../core/registry.js'
import {contacts} from './events/index.js'

const {min,max,sin,cos,PI,exp}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t
export function arc(y,h,d,a,lens=38,bank=0,rush=0,x=0){
  const r=d*cos(h)
  const eye=[x+r*sin(a),y+d*sin(h),r*cos(a)]
  return {eye,aim:[x,y,0],lens,bank,rush,half:d*Math.tan(lens*PI/360)}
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
const rig=(yaw,lift,lens,aim,turn,side,en)=>({yaw,lift,lens,aim,turn,side,labels:en.split('|')})
export const rigs={
  trail:rig(.18,-.82,.208,-.22,.012,.22,'Trail head|Footprint close-up|Trail overview'),
  dust:rig(.46,1.42,.54,-1.79,.024,.19,'Ground view|Dust push-in|Cloud release'),
  surface:rig(.52,2.1,.3,-1.36,.017,.19,'Above the surface|Water profile|Ripple reveal'),
  ground:rig(.51,2.91,.198,-1.15,.036,.14,'Ground plane|Fault line|Overhead reveal'),
  sigil:rig(.375,3.54,.166,-.61,.012,.08,'Sigil layout|Seal overhead|Full inscription'),
  sea:rig(.48,.57,.147,-.37,.028,.32,'Waterline|Crest view|Receding water'),
  cascade:rig(.33,1.21,.154,.08,.019,.24,'Upper ledge|Downstream glide|Cascade base'),
  jet:rig(.45,-1.7,.157,-.19,.021,.14,'Water source|Ascending jet|Crown reveal'),
  vortex:rig(.76,-1.28,.116,-.11,.052,.11,'Vortex axis|Funnel orbit|Vortex release'),
  whirlpool:rig(.76,9.81,-.055,-1.74,.048,.12,'Water surface|Vortex eye|Return to surface'),
  wind:rig(.37,.72,.155,-.17,.029,.42,'Upwind view|Tracking the wind|Wide return'),
  weather:rig(.23,1.7,.141,-.55,.012,.37,'Horizon view|Field detail|Terrain reveal'),
  smoke:rig(.39,1.98,.16,.17,.011,.24,'Smoke source|Plume tracking|Cloud reveal'),
  particles:rig(.48,-1.02,.224,-.25,.025,.32,'Cluster view|Among the particles|Background reveal'),
  crystal:rig(.44,1.33,.183,-.48,.034,.14,'Crystal view|Rim light|Full silhouette'),
  growth:rig(.38,-1.13,.205,-.31,.026,.13,'Root view|Rising growth|Full spread'),
  flame:rig(.41,-1.12,.153,-.54,.029,.17,'Flame base|Flame detail|Ember reveal'),
  electric:rig(.31,.38,.066,.14,.036,.16,'Electric field|Channel tracking|Circuit reveal'),
  beam:rig(.41,-1.08,.156,-.08,.047,.21,'Light source|Along the beam|Flare reveal'),
  sky:rig(.18,1.14,.085,.41,.01,.17,'Horizon line|Camera lift|Sky reveal'),
  field:rig(.32,.48,.166,-.17,.013,.15,'Field outline|Surface detail|Full view'),
  portal:rig(.42,-.88,.313,-.19,.035,.23,'Portal rim|Into the rift|Gate pullback'),
  aura:rig(.29,-1.17,.176,-.17,.016,.11,'Aura outline|Rising detail|Full silhouette'),
  orbit:rig(.585,1.24,.23,.01,.04,.16,'Orbit|Core approach|Orbital release'),
  blast:rig(.48,-1.38,.078,-.23,.049,.18,'Establishing shot|Epicentre approach|Shock radius'),
  edge:rig(.476,.72,.188,-.31,.068,.36,'Wind-up angle|Along the edge|Follow-through'),
  meteor:rig(.574,2.65,.132,-.46,.06,.33,'High view|Downward pursuit|Landing site'),
  flight:rig(.33,.62,.17,-.12,.043,.15,'Launch|Follow flight|Release'),
  formation:rig(.319,.68,.193,-.06,.029,.17,'Deployment|Formation tracking|Wide panorama'),
  elemental:rig(.484,1.32,.131,-.14,.033,.23,'Elemental field|Current pursuit|Reaction view'),
  seal:rig(.253,-.64,.211,-.19,.022,.12,'Seal overview|Incantation detail|Leaving the circle'),
  force:rig(.42,-.58,.133,-.15,.047,.19,'Source view|Curved approach|Wide pullback')
}

const impactNames={
  wave:'Wave crest',splash:'Splash crown',
  cut:'Cut contact',quake:'Ground impact',
  blast:'Blast centre',impact:'Point of contact'
}
const descriptor=s=>rigs[[168,607,559,4541].includes(s.id)?'whirlpool':cameraOf(s).rig]||rigs.force
// Old recipes use continuous staging. A locked shield, a paused animation,
// a manual camera, a layer-only preview and a kind with its own rail
// (camera.rail) must never acquire a shot path.
export function canStage(s){
  return !cameraOf(s).rail&&s.viewMode==='cinema'&&!s.cine&&s.main!==false&&!['still','powered'].includes(s.shieldMode)
}
export function stageList(s){
  const cam=cameraOf(s),own=cam.stages?.(s)
  if(own)return own
  const {labels}=descriptor(s)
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
export function stageMovement(s,p,focus,travel){
  const cam=cameraOf(s),{yaw,lift,lens,aim,turn,side}=descriptor(s)
  const sign=s.id%2===0?-1:1,tempo=ramp(s.duration||3,0,2)
  const amplitude=travel*(.76+.24*tempo),damp=s.smoothing??.68
  const peak=Math.max(.08,Math.min(.91,focus))
  const entry=ramp(p,0,peak),exit=ramp(p,peak,1)
  const swing=sin(tau*p),bend=sin(PI*p)**2
  // Pitch and orbit use different periods, returning with the same
  // velocity at the loop boundary. The slider blends cubic and quintic ease.
  const shape=u=>lerp(u*u*(3-2*u),u*u*u*(10+u*(6*u-15)),damp)
  const drive=s.loop?bend:shape(entry)*(1-shape(exit))
  const gate=s.loop?1:ease(p,0,.15)*(1-ease(p,.84,1))
  const path=s.loop?swing:2*shape(p)-1
  const reach=amplitude*gate,weight=reach*(.15+.85*drive)
  // Falling subjects tilt down (camera.slope -1), rising ones up (+1).
  const slope=(cam.slope??0)*.62
  const crossed=s.loop?.5*swing:shape(entry)-shape(exit)
  const center=aim+(cam.centre??0)+slope*(s.loop?swing:2*drive-1)
  const result={
    yaw:sign*yaw*reach*(path+.27*crossed*(1-damp*.43)),lift:lift*weight,
    zoom:1+lens*weight,aim:center*weight,pan:sign*side*reach*path,
    bank:sign*turn*reach*(s.loop?swing:sin(tau*(p-.15))),
    rush:s.loop?0:Math.min(.52,turn*6.8*drive**3*amplitude)
  }
  cam.move?.(s,result,p,travel,gate,sign,reach,weight,bend,swing)
  return result
}
