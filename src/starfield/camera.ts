import * as T from 'three'
import {clamp,wrap} from './tactics.js'
import {classes} from '../combat/space/classes.js'
import {jumpDuration} from './transit.js'
import {actionRange,actionShot,breakingHull,craneAngle,groupShot,needsInsert,sternSpine,wreckShot,wreckView} from './framing.js'
import {contactLead,coverAngle,pursuit} from './pursuit.js'
import {lensResponse} from './combatImpulse.js'
import {freeLook} from './freeLook.js'
import {planeLevel,ringRadius} from './sectorRings.js'

const {sin,cos}=Math
const easing=(s,dt)=>1-Math.exp(-s*dt)

// The optical centre follows the clear part of the screen. A tall menu
// or a narrow monitor must not put a flagship behind the order panel.
export function director(){
  const camera=new T.PerspectiveCamera(36,1,.08,1200)
  const rig=pursuit(),response=lensResponse(camera),orbit=freeLook(camera)
  const focus=new T.Vector3(),desired=new T.Vector3(),ray=new T.Raycaster()
  const floor=new T.Plane(new T.Vector3(0,1,0),0),pick=new T.Vector3(),hits=[]
  const cursor=new T.Vector2(),point=new T.Vector3(),baseSafe={top:0,bottom:0,side:0},safe:typeof baseSafe & {layout?:ReturnType<typeof import('./touchFrame.js').labelLayout>,meters?:number,thumb?:boolean}=baseSafe
  let width=1,height=1,clearWidth=1,clearHeight=1,horizonRange=96
  let yaw=.56,pitch=.3,boom=20,snap=true,zoom=1
  let spin=.52,elevation=.352,free=false,cinema=false,overview=false,take=-1
  let wreck=null,insert=null,shoulderOffset=0

  function setFov(fov){
    if(Math.abs(camera.fov-fov)<.00001)return
    camera.fov=fov
    camera.updateProjectionMatrix()
  }

  function resize(w,h,frame){
    const side=frame.layout?frame.side:Math.min(w*.27,frame.side??0)
    const changed=width!==w||height!==h||clearWidth!==Math.max(frame.width,150)||
      clearHeight!==Math.max(frame.height,145)||safe.top!==frame.y||safe.side!==side
    width=w;height=h
    safe.top=frame.y
    safe.bottom=frame.y+frame.height
    safe.layout=frame.layout
    safe.meters=frame.meters
    safe.thumb=frame.thumb
    safe.side=side
    clearWidth=Math.max(frame.width,150)
    clearHeight=Math.max(frame.height,145)
    camera.setViewOffset(w,h,w/2-frame.x-frame.width/2,h/2-frame.y-frame.height/2,w,h)
    // HUD notices also cause resize callbacks. A notification must not
    // bypass the turn gate or reset the spring on a desktop.
    if(changed)snap=true
  }
  function aim(dt){
    camera.lookAt(focus)
    response.apply(dt)
    camera.updateMatrixWorld()
  }
  function position(dt,azimuth,tilt,range,rate){
    setFov(36)
    const t=snap?1:easing(rate,dt)
    snap=false
    yaw+=wrap(azimuth-yaw)*t
    pitch+=(tilt-pitch)*t
    boom+=(range/zoom-boom)*t
    focus.lerp(desired,t)
    const radius=boom*cos(pitch)
    camera.position.set(sin(yaw)*radius,boom*sin(pitch),cos(yaw)*radius).add(focus)
    aim(dt)
  }
  function harbor(time,dt,actor,departure=0,close=false,showcase=false){
    if(!free)spin=.55+.15*sin(time*.23)
    const blend=T.MathUtils.smoothstep(departure,.08,.72)
    const run=T.MathUtils.smoothstep(departure,.48,.97)
    const angle=spin+wrap(-Math.PI/2-spin)*blend
    const lift=elevation+(.38-elevation)*blend-.18*run
    desired.set(0,0,0)
    const shape=actor.armor.geometry
    if(!shape.boundingBox)shape.computeBoundingBox()
    shape.boundingBox.getCenter(desired)
    const size=shape.boundingBox.getSize(point)
    const depth=Math.abs(cos(spin))*size.z+Math.abs(sin(spin))*size.x
    const vertical=size.y*Math.abs(cos(elevation))+Math.abs(depth*sin(elevation))
    const across=size.x*Math.abs(cos(spin))+size.z*Math.abs(sin(spin))
    const span=Math.max(across*height/clearWidth,vertical*height/clearHeight)
    let range=Math.max((close?6.85:7.8)+span*1.32,span*2.08,size.length()*1.12)
    if(showcase){
      // A closer berth shot, bounded by the nearest corners of the hull.
      // Vertical command ships need their full headroom when turned.
      const fit=height/(Math.tan(Math.PI/10)*.94)
      range*=.846
      for(let i=0;i<8;i++){
        const x=size.x*(i&1?.5:-.5),y=size.y*(i&2?.5:-.5),z=size.z*(i&4?.5:-.5)
        const along=x*sin(spin)+z*cos(spin)
        const toward=along*cos(lift)+y*sin(lift)
        const h=Math.abs(x*cos(spin)-z*sin(spin))/clearWidth
        const v=Math.abs(y*cos(lift)-along*sin(lift))/clearHeight
        range=Math.max(range,toward+fit*Math.max(h,v))
      }
    }
    const rear=Math.max(actor.radii.x*4.4,actor.radii.z*5.45,actor.radii.y*6.7)
    desired.y-=Math.min(.25,actor.unit.rise*.17)
    desired.x+=rear*.19*run
    position(dt,angle,lift,T.MathUtils.lerp(range,rear,blend),10)
  }
  // Positive X is the bow. Keep the ship on the lower third while
  // yaw crosses north or the captain cuts the throttle mid-turn.
  function chase(battle,ship,target,dt,intro,viewDt){
    const tracking=battle.acquired||battle.cruise||battle.standoff
    const {mass,radii:[length,rise,span]}=classes[ship.key]
    const vertical=clearHeight/height
    const across=clearWidth/height
    const high=rise/length,spine=sternSpine(high)
    // At a steeper pitch a vertical hull occupies less screen height.
    const slim=safe.layout?clamp((.59-across)/.28,0,1)*clamp((2.3-mass)*1.5,0,1):0
    const scale=Math.max(length*3.98,span*(7.7-1.68*slim)/Math.min(1.62,across),rise*(7.8-1.4*spine))
    const power=clamp(ship.velocity/ship.spec.speed,0,1.3)
    const entry=clamp(intro/jumpDuration,0,1)
    const base=scale*Math.max(1,.65/vertical)*(1+.058*power+.33*entry)
    const narrow=clamp((.9-across)*1.8,0,1)
    const shoulder=spine*(.234-.077*narrow)
    const gap=Math.hypot(target.x-ship.x,target.z-ship.z)
    const rear=rig.stern(ship,mass,dt,snap)
    const look=contactLead(ship,target,gap,narrow,tracking,slim,rig.course)*(1-entry)
    const drift=rig.follow(ship,mass,power,entry,zoom,look,dt,snap)
    setFov(drift.fov)
    const swing=drift.bank*(.078+.042*power)*(1-.66*spine)
    yaw=-Math.PI*.5-rear+shoulder+swing-drift.lead
    const close=clamp(base/Math.max(1,gap)-.44,0,1.2)
    // Look down the spine of the titan so the docking rim does not
    // eclipse every forward battery in the stern view.
    const tower=ship.key==='meridian'
    const deck=tower?.156+.058*close:0
    const field=Math.tan(drift.fov*Math.PI/360)/Math.tan(Math.PI/10)
    // At high magnification, long keels need more room aft. Raise the
    // hull towards the optical centre as the camera travels in.
    const keel=clamp((length/span-1)*1.6,0,1)
    const trim=(.033+.025*keel+(tower?.012:0)+(safe.layout?.061:.064*drift.close))*drift.close
    const beta=Math.atan(vertical*field*((tower?.104:.081)-trim)*(safe.layout?.78:1))
    // At cruising distance frame the lanes beside the ship as well as
    // the bow. Ease back to the tight optical view on a deliberate zoom.
    const tactical=(1-drift.close)*(1-.24*entry)
    // The inspection and maximum survey views keep their old endpoints.
    // Reserve the long boom for a deliberate pull-back with the wheel.
    const survey=tactical*(1-entry)*(.215+.785*T.MathUtils.smoothstep(1-zoom,0,.74))
    const level=(.205+.08*Math.min(1.35,high)+close*.126+deck+.125*tactical+.105*survey)*vertical+.049
    const cruise=level+spine*Math.max(0,.81-beta-level)
    const lead=-(target.x-ship.x)*sin(yaw)-(target.z-ship.z)*cos(yaw)
    const weight=clamp(3*(lead/Math.max(1,gap)-.62),0,1)*(1-entry)
    // When traffic passes below our bow, lift the lens just enough to
    // keep the contact above the hull. The arm always remains astern.
    const delta=target.y-ship.y
    const radius=Math.max(1,Math.hypot(lead,delta))
    const clearance=Math.atan(Math.min(.208,(rise+.43*target.rise)/base))
    const lift=Math.asin(Math.min(1,base*sin(clearance)/radius))+clearance-beta-Math.atan2(delta,Math.max(1,lead))
    const slope=cruise+weight*clamp(lift-cruise,0,.857-cruise)
    // The top of a tall contact must clear the command bar even when
    // we bank under it. Ease the boom out before lowering the pitch.
    const tip=delta+target.rise
    const margin=Math.atan(.258*vertical*field),low=slope-margin
    const aperture=Math.sin(beta+margin)
    const fit=(tip*cos(low)+lead*sin(low)+target.radius*Math.abs(sin(low)))/aperture
    // The standard view shows the whole firing lane. Preserve the close
    // inspection view at full zoom, and a readable deck on narrow phones.
    const setback=1+(1.33-.82*narrow+.052*power)*tactical
    // A formation should read as a formation even from the first fighter.
    // Give the light hulls more space, while keeping readable deck detail
    // on a phone. A deliberate close zoom still reaches the inspection view.
    const extra=(.56+.58/(1+base*.052))*(1-.51*narrow)
    const horizon=Math.max(0,35-1.6*base)*(1-.55*narrow)
    const retreat=base*setback*(1+extra*survey)+horizon*survey
    const extend=clamp(fit-retreat,0,base*.97)*weight
    // Keep an oversized far contact from reducing the flagship to an
    // escort. Spend more of the fit on pitch for the broad capital deck.
    const pull=tower?.39:.8-.16*clamp(mass-2.55,0,1)*(1-spine)
    let distance=(retreat+extend*pull)/zoom**(zoom>1?.56-.17*keel:.61)
    if(safe.layout){
      // Solve for the rear edge of the shield on the actual grid plane,
      // including traffic separation and a deliberate pinch to zoom.
      const m=(clearHeight-12+16*drift.close)/height*field*Math.tan(Math.PI/10)
      const depth=ringRadius(ship),drop=ship.y-planeLevel(ship)
      const fitRear=(depth*(sin(slope)+m*cos(slope))+drop*(cos(slope)-m*sin(slope)))/(m*cos(beta)-sin(beta))
      distance=Math.max(distance,Math.min(base*1.6,fitRear))
    }
    // Leave the near edge of a banked wing clear of the helm.
    distance*=1+(.16+.075*narrow)*drift.close*drift.close
    boom=rig.arm(Math.min(distance,770),8-.45*mass,dt,snap)
    // A tall bow can still cross the safe top edge at full extension.
    // Solve the tangent to the nearer or farther top corner in camera space.
    const z=Math.max(1,lead+(tip>boom*aperture?-1:1)*target.radius)
    const limit=margin+Math.asin(Math.min(1,boom*aperture/Math.hypot(z,tip)))-Math.atan2(tip,z)
    const adjust=clamp(slope-limit,0,Math.max(0,slope-.085))*weight
    const targetPitch=slope-.08*entry-Math.max(adjust,.081*extend/base)
    pitch=rig.elevation(targetPitch,9-.5*mass,dt,snap)
    const offset=coverAngle(ship,target,battle.rocks,yaw,boom*cos(pitch+beta),boom*sin(pitch+beta),across,snap?0:shoulderOffset)
    shoulderOffset=snap?offset:shoulderOffset+clamp(offset-shoulderOffset,-dt*1.6,dt*1.6)
    yaw+=rig.avoid(shoulderOffset*(1-entry)*(1-spine),5.75,dt,snap)
    snap=false
    astern(ship,drift,field,beta)
    orbit.apply(ship,focus,viewDt)
    aim(dt)
  }
  function astern(ship,drift,field,beta){
    const tilt=pitch+beta
    const heightAbove=boom*sin(tilt),behind=boom*cos(tilt)
    const aimDistance=heightAbove/Math.max(.05,sin(pitch))
    const ahead=aimDistance*cos(pitch)-behind
    const rearX=sin(yaw),rearZ=cos(yaw)
    const sway=aimDistance*(drift.bank*.069+drift.lead*(.118+.035*Math.min(1,clearWidth/height)))*Math.min(1,clearWidth/height)*field*(1-.88*drift.close)
    // Let the eye catch up sooner than the boom. A contact, lane
    // change or brake can move the ship without jerking the horizon.
    const lag=Math.min(1,boom*.095/Math.max(.01,Math.hypot(drift.x,drift.y,drift.z)))
    const heave=boom*clearHeight/height*.039
    camera.position.set(ship.x+drift.x*lag+behind*rearX,
      ship.y+heave*Math.tanh(drift.y*lag/heave)+heightAbove,
      ship.z+drift.z*lag+behind*rearZ)
    focus.set(ship.x+drift.x*lag*.46-ahead*rearX+sway*rearZ,ship.y,
      ship.z+drift.z*lag*.46-ahead*rearZ-sway*rearX)
  }
  function tactical(battle,dt,intro,viewDt=dt){
    const {units,target,time}=battle
    horizonRange=Math.max(96,(battle.boundary??0)*2)
    const player=units[0],victim=units[target]
    const end=battle.done?(battle.done==='lost'?player:victim):null
    if(end||intro||overview||cinema)orbit.reset()
    const subject=end??(cinema&&!intro?breakingHull(battle,wreck):null)
    if(wreck!==subject){
      if(insert)snap=true
      wreck=subject
      insert=null
      if(wreck&&(cinema||overview||wreck===player||
        needsInsert(wreck,camera.position,project(wreck.x,wreck.y,wreck.z,{}),width,height))){
        const other=wreck===player?units[battle.finisher?.source]??victim:player
        insert=wreckView(wreck,other,battle,height/Math.min(clearHeight,clearWidth))
        snap=true
      }
    }
    if(insert){
      const {yaw,tilt,range}=wreckShot(wreck,insert,time,desired)
      position(dt,yaw,tilt,range*zoom*height/Math.min(clearHeight,clearWidth),8)
      return
    }
    if(end||!cinema&&!overview)return chase(battle,player,victim,dt,intro,viewDt)
    const dx=victim.x-player.x,dz=victim.z-player.z
    const extent=victim.radius+player.radius
    desired.set((victim.x+player.x)*.5,0,(victim.z+player.z)*.5)
    const shot=cinema?actionShot(time):null
    let azimuth=shot?.yaw??0
    let tilt=shot?.tilt??1.19
    if(shot&&take!==shot.take){snap=true;take=shot.take}
    let range
    if(shot){
      const across=clearWidth/height,vertical=clearHeight/height
      range=actionRange(dx,dz,extent,azimuth,tilt,across,vertical)
      const lift=!intro&&craneAngle(battle,desired,azimuth,tilt,range/zoom)
      if(lift){
        tilt+=lift
        range=actionRange(dx,dz,extent,azimuth,tilt,across,vertical)
      }
    }else{
      const width=safe.layout?clearWidth:clearWidth-safe.side*2
      const fit=groupShot(units,desired,tilt,width,clearHeight,height,battle.rocks)
      range=Math.min(820*zoom,fit*1.07)
    }
    if(intro>0){
      const a=clamp(intro/jumpDuration,0,1),k=a*a*(3-2*a)
      desired.x+=(player.x-desired.x)*k
      desired.z+=(player.z-desired.z)*k
      azimuth-=1.09*k
      tilt+=(.144-tilt)*k
      range+=(Math.max(14,3.8*player.radius)-range)*k
    }
    position(dt,azimuth,tilt,range,intro>0?16:cinema?3.7:6.5)
  }
  function project(x,y,z,out){
    point.set(x,y,z).project(camera)
    out.x=(point.x+1)*.5*width
    out.y=(1-point.y)*.5*height
    out.visible=point.z>=-1&&point.z<=1
    return out
  }
  function world(x,y,level=0){
    floor.constant=-level
    cursor.set(x/width*2-1,1-y/height*2)
    ray.setFromCamera(cursor,camera)
    return ray.ray.intersectPlane(floor,pick)
  }
  function courseAt(ship,x,y,level){
    const point=world(x,y,level)
    if(point){
      const dx=point.x-ship.x,dz=point.z-ship.z
      return {heading:Math.atan2(dz,dx),range:Math.min(horizonRange,Math.hypot(dx,dz))}
    }
    if(cinema||overview)return null
    // At and above the horizon the ray never crosses the grid. Its
    // azimuth still follows the lens through view offsets and banks.
    const {direction}=ray.ray
    return {heading:Math.atan2(direction.z,direction.x),range:horizonRange}
  }
  function occluded(armor,x,y,level){
    const at=world(x,y,level)
    if(!at)return true
    ray.far=ray.ray.origin.distanceTo(at)
    ray.intersectObject(armor,false,hits)
    const blocked=hits.length>0
    hits.length=0
    ray.far=Infinity
    return blocked
  }
  return {camera,safe,resize,harbor,tactical,world,project,courseAt,occluded,orbit,
    get cinema(){return cinema},
    get overview(){return overview},
    get chasing(){return !cinema&&!overview},
    get yaw(){
      const m=camera.matrixWorld.elements
      return Math.atan2(m[8],m[10])
    },
    get zoom(){return zoom},
    toggle(){orbit.reset();response.reset();cinema=!cinema;zoom=1;take=-1;snap=true},
    chart(){orbit.reset();response.reset();overview=!overview;cinema=false;zoom=1;take=-1;snap=true},
    shake(power,direction){if(!overview)response.shake(power,direction)},
    drag(dx,dy){free=true;spin-=dx*.009;elevation=clamp(elevation+dy*.009,-1.47,1.47)},
    scale(factor){zoom=clamp(zoom*factor,.26,2.25)},
    reset(){orbit.reset();response.reset();zoom=1;free=false;elevation=.352;spin=.52;snap=true;take=-1;overview=cinema=false;insert=wreck=null}
  }
}
