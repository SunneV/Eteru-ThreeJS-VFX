import {variantId} from './catalog.js'
// Stage shots of the electric kind: per-variant shot lists and movement.
const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}

function stages(s){
  const v=s.variant
  if(v===variantId.lichtenberg)return [[0,'Above the conductor'],[.17,'Ground plan'],[.32,'Branch orbit'],[.64,'Scorch reveal']]
  if(v===variantId.pulse)return [[0,'Pulse centre'],[.21,'Charge detail'],[.36,'Wave from above'],[.81,'Pullback']]
  if(v===variantId.ionBeam)return [[0,'Both terminals'],[.23,'Emitter close-up'],[.39,'Beam pursuit'],[.55,'Receiver close-up'],[.76,'Pullback']]
  if(v===variantId.chain)return [[0,'Conductor layout'],[.22,'Spark tracking'],[.74,'Final jump'],[.8,'Full circuit']]
  if(v===variantId.barrage)return [[0,'Left flank'],[.22,'Initial strike'],[.33,'Sweep right'],[.79,'Final strike']]
  if(v===variantId.contactSpark)return [[0,'Terminal detail'],[.32,'Spark profile'],[.49,'Return']]
  if(v===variantId.ladder)return [[0,'Electrode base'],[.07,'Rising arc'],[.87,'Return to base']]
}

// An expanding ground discharge needs space beyond the near rim.
function groundDischarge(variant,frame,phase,push,reach,signedReach){
  const branches=variant===variantId.lichtenberg
  const charge=branches?.17:.36,spread=branches?.54:.64
  const roll=ease(phase,0,charge)*(1-ease(phase,.85,1))
  const raise=ease(phase,charge-.07,spread)
  frame.lift=push*(4.68+roll*(3.46+4.06*raise))
  frame.aim=-push*(1.71+.56*roll)
  frame.zoom=1+push*(.61+roll*(.61-.49*raise))
  frame.yaw=signedReach*(.52-.92*ease(phase,.12,.87))
  frame.rush=.24*reach*sin(PI*raise)
}

// A beam crosses in 16% of its cycle. The relay and the seven staggered
// strikes use a slower lateral pan through the same tracking window.
const tracks=new Map([
  [variantId.ionBeam,{from:.39,to:.55,lockIn:.28,lockOut:.68,span:4.7,zoom:.37,aim:-.12,lift:-1.1,rush:.54}],
  [variantId.chain,{from:.22,to:.74,lockIn:.19,lockOut:.79,span:3.74,zoom:.13,aim:-.12,lift:2.45,rush:.22}],
  [variantId.barrage,{from:.15,to:.82,lockIn:.19,lockOut:.79,span:3.74,zoom:.032,aim:.15,lift:.18,rush:.22}]
])
function followChannel(track,frame,phase,travel){
  const t=ease(phase,track.from,track.to)
  const lock=ease(phase,0,track.lockIn)*(1-ease(phase,track.lockOut,1))
  const weight=lock*min(1.18,travel/.74)
  frame.pan=(t-.5)*weight*track.span
  frame.yaw=weight*(t-.5)*.51
  frame.zoom+=weight*track.zoom
  frame.aim=weight*track.aim
  frame.lift=weight*track.lift
  frame.rush=weight*sin(PI*t)*track.rush
}

const orbiting=new Set([variantId.helix,variantId.tesla,variantId.ballLightning,
  variantId.aura,variantId.cage,variantId.cyclone])
function orbitField(variant,frame,signedReach,swing,weight){
  const tower=variant===variantId.tesla||variant===variantId.cage
  frame.yaw+=signedReach*swing*(tower?.66:.43)
  frame.lift+=weight*(tower?3.2:-1.25)
  frame.zoom+=weight*(variant===variantId.ballLightning?.28:.045)
}

// This is the positional camera hook used by stageMovement and extensions.
function move(state,frame,phase,travel,gate,sign,reach,weight,bend,swing){
  const variant=state.variant
  const track=tracks.get(variant)
  if(track)return followChannel(track,frame,phase,travel)
  if(variant===variantId.lichtenberg||variant===variantId.pulse){
    groundDischarge(variant,frame,phase,min(1.13,travel/.74)*gate,reach,sign*reach)
  }else if(variant===variantId.contactSpark){
    frame.zoom+=reach*1.6
    frame.aim=-.27*reach
  }else if(variant===variantId.ladder){
    frame.aim=reach*(phase-.5)*3.81*bend
    frame.zoom+=weight*.54
    frame.lift=-weight*.95
  }else if(orbiting.has(variant)){
    orbitField(variant,frame,sign*reach,swing,weight)
  }else if(variant===variantId.overload){
    frame.zoom+=reach*(.32*ease(phase,.18,.53)-.49*ease(phase,.54,.73))
    frame.rush=.33*reach*sin(PI*ease(phase,.47,.74))
  }else if(!state.loop){
    // Keep cloud electrodes and grounding points visible during contact.
    const upward=variant===variantId.upwardLeader
    const path=upward?ease(phase,.19,.59):ease(phase,.16,variant===variantId.skyStrike?.41:.62)
    frame.aim=reach*(upward?1:-1)*(.68*path-.78)
    frame.zoom-=.137*weight
  }
}
export const electricCamera={rig:'electric',stages,move}
