// Coordinates are in the authored shield frame. A plate protects -Z,
// a dome contains the caster, and siege shields face the firing battery.
const staffReach=1.1
// Minimum depth behind the origin, including the secondary skin, in the
// central lane occupied by the caster. Unlisted shapes enclose that lane.
const bastionPanels=new Map([
  [0,.18],[1,.1],[2,.18],[6,.2],[7,.18],[9,.65],[19,.1],[21,.6],
  [27,1.08],[32,.22],[33,.46],[35,1.26],[37,.18],[38,.05],[39,1.18]
])
const baseWall={back:1.37}
const wall:typeof baseWall & {yaw?:number,fit?:number}=baseWall
const battery={x:2.31,yaw:-.77,back:.68}
interface GuardProfile {back?:number,lift?:number,x?:number,yaw?:number,fit?:number}
interface GuardForm {variant?:number,discShield?:boolean,shieldCopies?:number,aureoleWard?:boolean,wardRestore?:boolean}
const profiles=new Map<string,(s:GuardForm)=>GuardProfile|null>([
  ['wall',()=>wall],
  ['elemental',()=>({back:.95})],
  ['siege',s=>s.variant<5?battery:null],
  ['shield',s=>s.discShield&&(s.shieldCopies??1)===1
    ?{back:s.aureoleWard?0:.35}
    :{lift:s.aureoleWard&&s.wardRestore?.58:0,fit:s.aureoleWard?1.18:1}],
  ['aureole',s=>s.variant===5?{back:0}:{lift:s.variant===1?.58:0,fit:1.18}],
  ['bastion',s=>{
    const form=s.variant??0
    if(bastionPanels.has(form))return {back:bastionPanels.get(form)}
    // Narrow throats need clearance for the entire staff and both hands.
    if(form===13)return {fit:.9}
    if(form===14)return {lift:.58,fit:1}
    if(form===25)return {fit:.71}
    if(form===24)return {lift:.92,fit:1} // Diamond closes to a point at its base.
    if(form===4||form===17)return {lift:.28,fit:1}
    return {fit:1}
  }]
])
const profileOf=(s):GuardProfile|null=>profiles.get(s.kind)?.(s)??(s.energyWall?wall:null)
export const guardYaw=s=>profileOf(s)?.yaw??0

export function guardScale(s,scale=s.scale??1){
  const fit=profileOf(s)?.fit
  if(!fit)return scale
  const space=(s.size??1)*Math.min(s.girth??1,s.stretch??1)
  return scale*Math.min(1,fit*space)
}

export function guardPlacement(s,scale=s.scale??1){
  const k=scale*(s.size??1),width=k*(s.girth??1),height=k*(s.stretch??1)
  const {back,lift=0,x=0,yaw=0}=profileOf(s)??{}
  const distance=back==null?0:staffReach*scale+back*width
  return [x*width-Math.sin(yaw)*distance,(s.height??0)+lift*height,distance?-Math.cos(yaw)*distance:0]
}

// Full-stage bursts and rings need to be fitted to a handheld shield.
const contactProfiles=new Map([
  ['nova',{scale:.14,center:1.94}],
  ['burst',{scale:.24,center:.4}],
  ['blade',{scale:.25,center:1.2}]
])

// The emitter already owns its height, radius and impact coordinates. Moving
// it with the animated wrist would drag wall impacts through a stationary hero.
export function updateGuardPreview(s,fx,glow,actor,scale,physical=false){
  if(physical){
    const contact=contactProfiles.get(s.kind)
    const size=(contact?.scale??.3)*scale
    fx.setTransform(size,s.height??0,s.rate??1,s.girth??1,s.stretch??1)
    actor.sockets.weapon_base.localToWorld(fx.group.position.set(0,.04,.0425))
    fx.group.position.y-=(contact?.center??0)*size*(s.size??1)*(s.stretch??1)
  }else{
    fx.group.position.set(0,0,0)
    fx.group.children[0]?.children[0]?.userData.setGuarded?.()
  }
  // Place the point light on the shield side of the actor, outside the body.
  const yaw=actor.group.rotation.y
  glow.position.copy(actor.group.position)
  glow.position.x+=Math.sin(yaw)*1.48*scale
  glow.position.y+=1.88*scale
  glow.position.z+=Math.cos(yaw)*1.48*scale
  glow.intensity=Math.min(glow.intensity,1.28*(s.lightingPower??1)*scale**1.5)
}
