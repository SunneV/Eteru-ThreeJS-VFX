// Subject-space camera paths. Positions are in metres, all cuts in normalized
// effect time. The director applies the user's orbit and then contact recoil.
import {isStudy} from '../catalog/restored.js'
import {contacts} from './events/index.js'

const {min,max,sin,cos,PI,exp}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t
function arc(y,h,d,a,lens=38,bank=0,rush=0,x=0){
  const r=d*cos(h)
  const eye=[x+r*sin(a),y+d*sin(h),r*cos(a)]
  return {eye,aim:[x,y,0],lens,bank,rush,half:d*Math.tan(lens*PI/360)}
}
export function studyShots(s){
  if(s.id===4767)return [[0,'Side arc'],[2.34/10.4,'Overhead sweep'],
    [3.47/10.4,'Water vault'],[4.64/10.4,'Whirlpool'],
    [6.07/10.4,'Droplet close-up'],[7.29/10.4,'Splash cut'],[7.85/10.4,'Pullback']]
  if(s.kind==='aureole')return [[0,'Seal overview'],[.19,'Field rise'],
    [.49,'Surface detail'],[.8,'Release']]
  if(s.loop)return [[0,'Wide shot'],[.25,'Profile'],[.5,'Detail'],[.75,'Return']]
  if(s.kind==='current')return [[0,'Condensation'],[s.cine.hit,'Spray'],[s.cine.wave,'Recession']]
  return s.phases.slice(0,5).map(([v,label])=>[v,label])
}
function breakers(s,p){
  const age=(p-s.cine.hit)*s.duration
  const peak=s.id===4772,pre=ease(p,0,s.cine.hit)
  if(age<0)return arc(2.18-.7*pre,.28-.16*pre,10.2-3.1*pre,.3-.47*pre,39)
  const rise=ease(age,0,.92),out=ease(age,.54,2.38)
  return arc(1.22+1.01*rise-1.11*out,.105+.38*rise+.34*out,8.52+4.41*rise+2.42*out+(peak?1.31:0),
    -.26+.38*rise+.18*out,46-6*rise,-.043*(1-rise),.48*exp(-age*3.1))
}
function water(s,p){
  const t=p*s.duration
  if(s.id===4767){
    if(t<2.34){
      const u=ease(t,0,2.34)
      return arc(2.1+.61*u,.52-.35*u,12.41-.33*u,-.51+.7*u,38,.037*sin(PI*u))
    }
    if(t<3.47){
      const u=ease(t,2.34,3.47)
      return arc(2.39,1.08-.35*u,12.26-.32*u,.43+.65*u,38,.042*(1-u))
    }
    if(t<4.64){
      const u=ease(t,3.47,4.64)
      return arc(2.82-1.1*u,.108+.29*u,12.14+.6*u,-.098+.26*u,37)
    }
    if(t<6.07){
      const u=ease(t,4.64,6.07)
      return arc(.7+.43*u,1.24-.51*u,13.43-1.73*u,-.62+.77*u,41,.048*(1-u))
    }
    if(t<7.29){
      const focus=ease(t,6.07,6.93),fall=ramp(t,6.97,7.29)**2
      return arc(1.82+.64*focus-1.71*fall,.147+.13*fall,10.72-4.05*focus+.95*fall,-.25+.41*focus,39-5*focus,0,.63*fall)
    }
    return breakers(s,p)
  }
  if(!s.loop)return breakers(s,p)
  const a=sin(p*tau),k=.5-.5*cos(p*tau),pool=s.id===4769
  return arc(pool?.74:2.72,pool?1.03+.23*k:.14+.32*k,pool?14.51:12-.58*k,a*.37,38)
}
export function studyFrame(s,p){
  if(s.kind==='current')return water(s,p)
  if(s.kind==='aureole'){
    const front=[1,2,5].includes(s.variant)
    const charge=ease(p,.02,.36),detail=ease(p,.47,.68),end=ease(p,.79,.99)
    const close=detail*(1-end)
    const impact=s.variant===5?.13:.49
    const yaw=-.48+.65*charge+.33*detail+.29*end
    return arc((front?2.54:1.04)+charge*(front?.25:.63)+.43*close,
      front?.18-.09*charge:.59-.23*charge-.235*close+.22*end,
      13.15-1.39*charge-2.85*close+2.64*end,yaw*impact/.49,39-1.28*charge+2*end,
      .027*sin(tau*p),.32*sin(PI*end))
  }
  const fire=s.id>=4779
  const centre=[1.93,2.9,2.58,2.42,2.37,2.74,2.46,2.72,2.52,1.43,2.44,2.28][s.variant]
  const flat=s.id===4778||s.id===4782
  const wide=[4775,4777,4781,4784].includes(s.id)
  const q=sin(p*PI)**2
  const aim=centre+sin(p*tau)*(fire?.17:.09)
  const height=flat?.61+.36*q:fire?.19-.082*q:.38-.23*q
  const distance=(wide?14.05:12.41)-q*(fire?1.36:1.59)
  const angle=s.loop?.46*sin(tau*p):lerp(-.52,.62,ease(p,0,1))
  const hit=s.id===4776?.93*ease(p,.48,.64)*(1-ease(p,.64,.78)):0
  return arc(aim,height,distance-hit*2.7,angle,37.5,.015*sin(tau*p),hit*.35)
}
export function studyLight(s,p){
  const t=p*s.duration
  let y=1.5,x=0,z=.26,power=12
  if(s.kind==='current'){
    y=s.id===4769?.86:s.id===4767?2.1-1.3*ease(t,4,5)+1.62*ease(t,5.9,6.87)-1.51*ease(t,6.96,7.29):1.55
    power=6+14*exp(-((y-1)**2)*3)
    if(s.id===4767)power+=23*ease(t,5.97,6.82)*(1-ease(t,7.25,8.12))
  }else if(s.kind==='aureole'){
    y=.68+1.09*ease(p,.1,.4)
    power=4+12*ease(p,0,.38)
  }else{
    y=s.id<4779?1.72:1.08
    power=(s.id<4779?25:16)*(1+.086*sin(t*9.74)+.069*cos(t*7.19))
  }
  for(const hit of contacts(s)){
    const a=(p-hit.at)*s.duration
    if(a<0||a>1.3)continue
    const flash=exp(-a*6)
    if(hit.point){x+=flash*hit.point[0];z+=flash*hit.point[2]}
    power+=32*flash*hit.power
  }
  if(!s.loop)power*=ease(p,0,.062)*(1-ease(p,s.kind==='current'?.84:.88,1))
  return {point:[x,y,z],power,reach:10.7}
}
// Old recipes use continuous staging. A locked shield, a paused animation,
// a manual camera and a layer-only preview must never acquire a shot path.
const profiles=new Map()
function rig(kinds,yaw,lift,lens,aim,turn,side,en){
  const labels=en.split('|')
  const descriptor={yaw,lift,lens,aim,turn,side,labels}
  for(const name of kinds.split(' '))profiles.set(name,descriptor)
}
// Yaw, elevation and optical push are authored separately. Ground-level
// effects have a lower pivot. Flat surfaces retain a readable face angle.
rig('steps tracks',.18,-.82,.208,-.22,.012,.22,'Trail head|Footprint close-up|Trail overview')
rig('dust',.46,1.42,.54,-1.79,.024,.19,'Ground view|Dust push-in|Cloud release')
rig('ripple splash',.52,2.1,.3,-1.36,.017,.19,'Above the surface|Water profile|Ripple reveal')
rig('crack quake',.51,2.91,.198,-1.15,.036,.14,'Ground plane|Fault line|Overhead reveal')
rig('runes ritual',.375,3.54,.166,-.61,.012,.08,'Sigil layout|Seal overhead|Full inscription')
rig('tide wave',.48,.57,.147,-.37,.028,.32,'Waterline|Crest view|Receding water')
rig('waterfall',.33,1.21,.154,.08,.019,.24,'Upper ledge|Downstream glide|Cascade base')
rig('fountain',.45,-1.7,.157,-.19,.021,.14,'Water source|Ascending jet|Crown reveal')
rig('vortex',.76,-1.28,.116,-.11,.052,.11,'Vortex axis|Funnel orbit|Vortex release')
rig('whirlpool',.76,9.81,-.055,-1.74,.048,.12,'Water surface|Vortex eye|Return to surface')
rig('wind flag leaves',.37,.72,.155,-.17,.029,.42,'Upwind view|Tracking the wind|Wide return')
rig('rain snow mist',.23,1.7,.141,-.55,.012,.37,'Horizon view|Field detail|Terrain reveal')
rig('smoke plumes',.39,1.98,.16,.17,.011,.24,'Smoke source|Plume tracking|Cloud reveal')
rig('motes fireflies sparks stars',.48,-1.02,.224,-.25,.025,.32,'Cluster view|Among the particles|Background reveal')
rig('shards crystals prism',.44,1.33,.183,-.48,.034,.14,'Crystal view|Rim light|Full silhouette')
rig('vines biome',.38,-1.13,.205,-.31,.026,.13,'Root view|Rising growth|Full spread')
rig('flame pyre',.41,-1.12,.153,-.54,.029,.17,'Flame base|Flame detail|Ember reveal')
rig('electric',.31,.38,.066,.14,.036,.16,'Electric field|Channel tracking|Circuit reveal')
rig('beam bolt laser',.41,-1.08,.156,-.08,.047,.21,'Light source|Along the beam|Flare reveal')
rig('rainbow aurora eclipse',.18,1.14,.085,.41,.01,.17,'Horizon line|Camera lift|Sky reveal')
rig('web shield wall',.32,.48,.166,-.17,.013,.15,'Field outline|Surface detail|Full view')
rig('portal rift',.42,-.88,.313,-.19,.035,.23,'Portal rim|Into the rift|Gate pullback')
rig('aura heal empower celestia',.29,-1.17,.176,-.17,.016,.11,'Aura outline|Rising detail|Full silhouette')
rig('orb implosion curse',.585,1.24,.23,.01,.04,.16,'Orbit|Core approach|Orbital release')
rig('burst nova cataclysm',.48,-1.38,.078,-.23,.049,.18,'Establishing shot|Epicentre approach|Shock radius')
rig('slash blade trail gesture spirit breath',.476,.72,.188,-.31,.068,.36,'Wind-up angle|Along the edge|Follow-through')
rig('meteor',.574,2.65,.132,-.46,.06,.33,'High view|Downward pursuit|Landing site')
rig('projectile',.33,.62,.17,-.12,.043,.15,'Launch|Follow flight|Release')
rig('vault babylon',.319,.68,.193,-.06,.029,.17,'Deployment|Formation tracking|Wide panorama')
rig('elemental tempest duel',.484,1.32,.131,-.14,.033,.23,'Elemental field|Current pursuit|Reaction view')
rig('umbra grimoire',.253,-.64,.211,-.19,.022,.12,'Seal overview|Incantation detail|Leaving the circle')
rig('frontier psyche mythos',.42,-.58,.133,-.15,.047,.19,'Source view|Curved approach|Wide pullback')

const impactNames={
  wave:'Wave crest',splash:'Splash crown',
  cut:'Cut contact',quake:'Ground impact',
  blast:'Blast centre',impact:'Point of contact'
}
const descriptor=s=>profiles.get([168,607,559,4541].includes(s.id)?'whirlpool':s.kind)||profiles.get('frontier')
export function canStage(s){
  return s.viewMode==='cinema'&&!s.cine&&!isStudy(s)&&s.main!==false&&!['still','powered'].includes(s.shieldMode)&&s.kind!=='bastion'&&s.kind!=='volley'
}
export function stageList(s){
  if(s.kind==='electric'){
    const v=s.variant
    if(v===13)return [[0,'Above the conductor'],[.17,'Ground plan'],[.32,'Branch orbit'],[.64,'Scorch reveal']]
    if(v===17)return [[0,'Pulse centre'],[.21,'Charge detail'],[.36,'Wave from above'],[.81,'Pullback']]
    if(v===6)return [[0,'Both terminals'],[.23,'Emitter close-up'],[.39,'Beam pursuit'],[.55,'Receiver close-up'],[.76,'Pullback']]
    if(v===7)return [[0,'Conductor layout'],[.22,'Spark tracking'],[.74,'Final jump'],[.8,'Full circuit']]
    if(v===18)return [[0,'Left flank'],[.22,'Initial strike'],[.33,'Sweep right'],[.79,'Final strike']]
    if(v===9)return [[0,'Terminal detail'],[.32,'Spark profile'],[.49,'Return']]
    if(v===16)return [[0,'Electrode base'],[.07,'Rising arc'],[.87,'Return to base']]
  }
  if(s.id===2733)return [[0,'Above the core'],[1.26/5.2,'Contact'],[1.72/5.2,'Crown orbit'],
    [3.26/5.2,'Blade pursuit'],[3.9/5.2,'Explosion view']]
  const {labels}=descriptor(s)
  const events=contacts(s),hit=events.reduce((a,b)=>a&&a.power>b.power?a:b,null)
  const list=[[0,labels[0]]]
  if(s.kind==='projectile'&&!s.loop&&!hit)return [...list,[.29,labels[1]],[.67,labels[2]]]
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
  const {yaw,lift,lens,aim,turn,side}=descriptor(s)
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
  const fall=s.kind==='waterfall'||s.kind==='meteor'
  const rise=s.kind==='fountain'||s.kind==='plumes'||s.kind==='smoke'
  const slope=(fall?-1:rise?1:0)*.62
  const crossed=s.loop?.5*swing:shape(entry)-shape(exit)
  const center=aim+(s.kind==='trail'?-.79:0)+slope*(s.loop?swing:2*drive-1)
  const result={
    yaw:sign*yaw*reach*(path+.27*crossed*(1-damp*.43)),lift:lift*weight,
    zoom:1+lens*weight,aim:center*weight,pan:sign*side*reach*path,
    bank:sign*turn*reach*(s.loop?swing:sin(tau*(p-.15))),
    rush:s.loop?0:Math.min(.52,turn*6.8*drive**3*amplitude)
  }
  if(s.kind==='electric'){
    const k=s.variant
    // Orbit a ground discharge from above. Its expanding edge gets more
    // negative space as it grows. Do not lose the centre behind the near rim.
    if(k===13||k===17){
      const pre=k===13?.17:.36,spread=k===13?.54:.64
      const roll=ease(p,0,pre)*(1-ease(p,.85,1)),raise=ease(p,pre-.07,spread)
      const push=Math.min(1.13,travel/.74)*gate
      result.lift=push*(4.68+roll*(3.46+4.06*raise))
      result.aim=-push*(1.71+.56*roll)
      result.zoom=1+push*(.61+roll*(.61-.49*raise))
      result.yaw=sign*reach*(.52-.92*ease(p,.12,.87))
      result.rush=.24*reach*sin(PI*raise)
    }else if(k===6||k===7||k===18){
      // A beam moves in 16% of its cycle. The slower relay and the seven
      // staggered ground strikes instead share a continuous lateral pan.
      const t=k===6?ease(p,.39,.55):k===7?ease(p,.22,.74):ease(p,.15,.82)
      const lock=ease(p,0,k===6?.28:.19)*(1-ease(p,k===6?.68:.79,1))
      const weight=lock*Math.min(1.18,travel/.74)
      result.pan=(t-.5)*weight*(k===6?4.7:3.74)
      result.yaw=weight*(t-.5)*.51
      result.zoom+=weight*(k===6?.37:k===7?.13:.032)
      result.aim=k===18?weight*.15:-weight*.12
      result.lift=weight*(k===7?2.45:k===18?.18:-1.1)
      result.rush=weight*sin(PI*t)*(k===6?.54:.22)
    }else if(k===9){
      result.zoom+=reach*1.6
      result.aim=-.27*reach
    }else if(k===16){
      result.aim=reach*(p-.5)*3.81*bend
      result.zoom+=weight*.54
      result.lift=-weight*.95
    }else if([4,8,11,12,15,19].includes(k)){
      result.yaw+=sign*reach*swing*(k===8||k===15?.66:.43)
      result.lift+=weight*(k===8||k===15?3.2:-1.25)
      result.zoom+=weight*(k===11?.28:.045)
    }else if(k===10){
      result.zoom+=reach*(.32*ease(p,.18,.53)-.49*ease(p,.54,.73))
      result.rush=.33*reach*sin(PI*ease(p,.47,.74))
    }else if(!s.loop){
      const upward=k===3
      const path=upward?ease(p,.19,.59):ease(p,.16,k===2?.41:.62)
      result.aim=reach*(upward?1:-1)*(.68*path-.78)
      // Counter the close contact dolly for full-height channels, keeping
      // both the cloud electrodes and the grounding points in the frame.
      result.zoom-=.137*weight
    }
  }
  if(s.kind==='meteor'){
    // A tall weapon needs room for its handle above the descending head.
    const overhead=(1-ease(p,.16,.51))*reach
    result.aim+=1.38*overhead
    result.zoom-=.12*overhead
  }
  if(s.id===2733){
    const t=p*5.2,prism=ease(t,.87,1.6)*(1-ease(t,3.26,3.94))
    result.yaw+=.34*reach*sin(PI*ease(t,1.26,3.26))
    result.aim+=.71*reach*prism
    result.zoom-=.16*reach*prism
    result.rush=.46*reach*sin(PI*ease(t,3.26,3.9))
  }
  return result
}
