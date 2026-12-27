import * as T from 'three'
import {bearing,clamp,wrap} from './tactics.js'
import {classes} from '../combat/space/classes.js'
import {jumpDuration} from './transit.js'
import {actionShot,groupShot,needsInsert,sternSpine,wreckShot} from './framing.js'

const {sin,cos}=Math
const easing=(s,dt)=>1-Math.exp(-s*dt)

// The optical centre follows the clear part of the screen. A tall menu
// or a narrow monitor must not put a flagship behind the order panel.
export function director(){
  const camera=new T.PerspectiveCamera(36,1,.08,1200)
  const focus=new T.Vector3(),desired=new T.Vector3(),ray=new T.Raycaster()
  const floor=new T.Plane(new T.Vector3(0,1,0),0),pick=new T.Vector3(),hits=[]
  const cursor=new T.Vector2(),point=new T.Vector3(),safe={top:0,bottom:0,side:0}
  let width=1,height=1,clearWidth=1,clearHeight=1
  let yaw=.56,pitch=.3,boom=20,shake=0,snap=true,zoom=1
  let spin=.52,elevation=.352,free=false,cinema=false,overview=false,take=-1
  let wreck=null,insert=false

  function resize(w,h,frame){
    width=w;height=h
    safe.top=frame.y
    safe.bottom=frame.y+frame.height
    safe.side=Math.min(w*.27,frame.side??0)
    clearWidth=Math.max(frame.width,150)
    clearHeight=Math.max(frame.height,145)
    camera.setViewOffset(w,h,w/2-frame.x-frame.width/2,h/2-frame.y-frame.height/2,w,h)
    snap=true
  }
  function position(time,dt,azimuth,tilt,range,response){
    const t=snap?1:easing(response,dt)
    snap=false
    yaw+=wrap(azimuth-yaw)*t
    pitch+=(tilt-pitch)*t
    boom+=(range/zoom-boom)*t
    focus.lerp(desired,t)
    const radius=boom*cos(pitch)
    camera.position.set(sin(yaw)*radius,boom*sin(pitch),cos(yaw)*radius).add(focus)
    camera.position.x+=shake*.37*sin(time*67)
    camera.position.y+=shake*.28*sin(time*49)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    shake*=Math.exp(-dt*7)
  }
  function harbor(time,dt,actor,departure=0,close=false){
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
    const depth=cos(spin)*size.z+sin(spin)*size.x
    const vertical=size.y*Math.abs(cos(elevation))+Math.abs(depth*sin(elevation))
    const across=size.x*Math.abs(cos(spin))+size.z*Math.abs(sin(spin))
    const span=Math.max(across*height/clearWidth,vertical*height/clearHeight)
    const range=Math.max((close?6.85:7.8)+span*1.32,span*2.08,size.length()*1.12)
    const rear=Math.max(actor.radii.x*4.4,actor.radii.z*5.45,actor.radii.y*6.7)
    desired.y-=Math.min(.25,actor.unit.rise*.17)
    desired.x+=rear*.19*run
    position(time,dt,angle,lift,T.MathUtils.lerp(range,rear,blend),10)
  }
  // Positive X is the bow. Keep the ship on the lower third while
  // yaw crosses north or the captain cuts the throttle mid-turn.
  function chase(ship,target,time,dt,intro){
    const [length,rise,span]=classes[ship.key].radii
    const vertical=clearHeight/height
    const across=clearWidth/height
    const high=rise/length,spine=sternSpine(high)
    // At a steeper pitch a vertical hull occupies less screen height.
    const scale=Math.max(length*3.98,span*7.7/Math.min(1.62,across),rise*(7.8-1.4*spine))
    const power=clamp(ship.velocity/ship.spec.speed,0,1.3)
    const entry=clamp(intro/jumpDuration,0,1)
    const base=scale*Math.max(1,.65/vertical)*(1+.058*power+.33*entry)
    const t=snap?1:easing(8.5,dt)
    // On portrait screens keep a forward contact clear of the battery
    // column. The camera stays in the stern cone and ignores aft contacts.
    const narrow=clamp((.9-across)*1.8,0,1)
    const targetAngle=bearing(ship,target)
    const forward=1-T.MathUtils.smoothstep(Math.abs(targetAngle),.38,.9)
    const shoulder=spine*(.234-.077*narrow)
    const look=narrow*forward*clamp(targetAngle*.76,-.22,.22)*(1-entry)
    yaw+=wrap(-Math.PI*.5-ship.heading-look+shoulder-yaw)*t
    const gap=Math.hypot(target.x-ship.x,target.z-ship.z)
    const close=clamp(base/Math.max(1,gap)-.44,0,1.2)
    // Look down the spine of the titan so the docking rim does not
    // eclipse every forward battery in the stern view.
    const tower=ship.key==='meridian'
    const deck=tower?.156+.058*close:0
    const beta=Math.atan(vertical*(tower?.104:.081))
    const level=(.205+.08*Math.min(1.35,high)+close*.143+deck)*vertical+.049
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
    const margin=Math.atan(.258*vertical),low=slope-margin
    const aperture=Math.sin(beta+margin)
    const fit=(tip*cos(low)+lead*sin(low)+target.radius*Math.abs(sin(low)))/aperture
    const extend=clamp(fit-base,0,base*.97)*weight
    const distance=(base+extend*(tower?.94:.8))/clamp(zoom,.65,1.35)
    boom+=(distance-boom)*(snap?1:easing(3.2,dt))
    // A tall bow can still cross the safe top edge at full extension.
    // Solve the tangent to the nearer or farther top corner in camera space.
    const z=Math.max(1,lead+(tip>boom*aperture?-1:1)*target.radius)
    const limit=margin+Math.asin(Math.min(1,boom*aperture/Math.hypot(z,tip)))-Math.atan2(tip,z)
    const adjust=clamp(slope-limit,0,Math.max(0,slope-.085))*weight
    const targetPitch=slope-.08*entry-Math.max(adjust,.081*extend/base)
    pitch+=(targetPitch-pitch)*(snap?1:easing(4.5,dt))
    snap=false
    const tilt=pitch+beta
    const heightAbove=boom*sin(tilt),behind=boom*cos(tilt)
    const ahead=heightAbove/Math.tan(pitch)-behind
    const rearX=sin(yaw),rearZ=cos(yaw)
    const kick=Math.min(boom*.025,shake*.32)
    camera.position.set(ship.x+behind*rearX+kick*sin(time*67),
      ship.y+heightAbove+kick*.68*sin(time*49),ship.z+behind*rearZ+kick*sin(time*61))
    focus.set(ship.x-ahead*rearX,ship.y,ship.z-ahead*rearZ)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    shake*=Math.exp(-dt*8)
  }
  function tactical(battle,dt,intro){
    const {units,target,time}=battle
    const player=units[0],victim=units[target]
    const end=battle.done?(battle.done==='lost'?player:victim):null
    if(wreck!==end){
      wreck=end
      insert=!!end&&(cinema||overview||end===player||
        needsInsert(end,camera.position,project(end.x,end.y,end.z,{}),width,height))
      if(insert)snap=true
    }
    if(insert){
      const other=end===player?units[battle.finisher?.source]??victim:player
      const {yaw,tilt,range}=wreckShot(end,other,time,desired)
      position(time,dt,yaw,tilt,range*zoom*height/Math.min(clearHeight,clearWidth),8)
      return
    }
    if(end||!cinema&&!overview)return chase(player,victim,time,dt,intro)
    const dx=victim.x-player.x,dz=victim.z-player.z
    const extent=victim.radius+player.radius
    desired.set((victim.x+player.x)*.5,0,(victim.z+player.z)*.5)
    const shot=cinema?actionShot(time):null
    let azimuth=shot?.yaw??0
    let tilt=shot?.tilt??1.03
    if(shot&&take!==shot.take){snap=true;take=shot.take}
    const side=dx*cos(azimuth)-dz*sin(azimuth)
    const along=dx*sin(azimuth)+dz*cos(azimuth)
    const wide=(Math.abs(side)+extent*1.39+6)*height/clearWidth
    const tall=(Math.abs(along)*sin(tilt)+extent*1.48+4)*height/clearHeight
    let range=Math.max(wide,tall,15)*1.84+Math.abs(along)*.42
    if(!cinema)range=groupShot(units,desired,tilt,clearWidth-safe.side*2,clearHeight,height)
    if(intro>0){
      const a=clamp(intro/jumpDuration,0,1),k=a*a*(3-2*a)
      desired.x+=(player.x-desired.x)*k
      desired.z+=(player.z-desired.z)*k
      azimuth-=1.09*k
      tilt+=(.144-tilt)*k
      range+=(Math.max(14,3.8*player.radius)-range)*k
    }
    position(time,dt,azimuth,tilt,range,intro>0?16:cinema?3.7:6.5)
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
      return {heading:Math.atan2(dz,dx),range:Math.min(96,Math.hypot(dx,dz))}
    }
    if(cinema||overview)return null
    // At and above the horizon the ray never crosses the grid. Its
    // azimuth still follows the lens through view offsets and banks.
    const {direction}=ray.ray
    return {heading:Math.atan2(direction.z,direction.x),range:96}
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
  return {camera,safe,resize,harbor,tactical,world,project,courseAt,occluded,
    get cinema(){return cinema},
    get overview(){return overview},
    get chasing(){return !cinema&&!overview},
    get yaw(){return yaw},
    get zoom(){return zoom},
    toggle(){cinema=!cinema;zoom=1;take=-1;snap=true},
    chart(){overview=!overview;cinema=false;zoom=1;take=-1;snap=true},
    shake(power){shake=Math.max(shake,Math.min(1.35,power))},
    drag(dx,dy){free=true;spin-=dx*.009;elevation=clamp(elevation+dy*.009,-1.47,1.47)},
    scale(factor){zoom=clamp(zoom*factor,.65,2.25)},
    reset(){zoom=1;free=false;shake=0;elevation=.352;spin=.52;snap=true;take=-1;overview=cinema=insert=false;wreck=null}
  }
}
