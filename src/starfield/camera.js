import * as T from 'three'
import {clamp,wrap} from './tactics.js'
import {classes} from '../combat/space/classes.js'
import {jumpDuration} from './transit.js'
import {actionShot,groupShot} from './framing.js'

const {sin,cos}=Math
const easing=(s,dt)=>1-Math.exp(-s*dt)

// The optical centre follows the clear part of the screen. A tall menu
// or a narrow monitor must not put a flagship behind the order panel.
export function director(){
  const camera=new T.PerspectiveCamera(36,1,.08,1200)
  const focus=new T.Vector3(),desired=new T.Vector3(),ray=new T.Raycaster()
  const floor=new T.Plane(new T.Vector3(0,1,0),0),pick=new T.Vector3()
  const cursor=new T.Vector2(),point=new T.Vector3(),safe={top:0,bottom:0,side:0}
  let width=1,height=1,clearWidth=1,clearHeight=1
  let yaw=.56,pitch=.3,boom=20,shake=0,snap=true,zoom=1
  let spin=.52,elevation=.29,free=false,cinema=false,overview=false,take=-1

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
  function harbor(time,dt,actor){
    if(!free)spin=.53+.21*sin(time*.27)
    desired.set(0,0,0)
    const shape=actor.armor.geometry
    if(!shape.boundingBox)shape.computeBoundingBox()
    shape.boundingBox.getCenter(desired)
    const size=shape.boundingBox.getSize(point)
    const depth=cos(spin)*size.z+sin(spin)*size.x
    const vertical=size.y*Math.abs(cos(elevation))+Math.abs(depth*sin(elevation))
    const across=size.x*Math.abs(cos(spin))+size.z*Math.abs(sin(spin))
    const span=Math.max(across*height/clearWidth,vertical*height/clearHeight)
    const range=Math.max(span*1.95,size.length()*1.14)
    position(time,dt,spin,elevation,range,10)
  }
  // Positive X is the bow. Keep the ship on the lower third while
  // yaw crosses north or the captain cuts the throttle mid-turn.
  function chase(ship,target,time,dt,intro){
    const [length,rise,span]=classes[ship.key].radii
    const vertical=clearHeight/height
    const across=clearWidth/height
    const scale=Math.max(length*3.98,span*7.7/Math.min(1.62,across),rise*7.8)
    const power=clamp(ship.velocity/ship.spec.speed,0,1.3)
    const entry=clamp(intro/jumpDuration,0,1)
    const base=scale*Math.max(1,.65/vertical)*(1+.058*power+.33*entry)
    const t=snap?1:easing(8.5,dt)
    yaw+=wrap(-Math.PI*.5-ship.heading-yaw)*t
    const high=rise/length
    const gap=Math.hypot(target.x-ship.x,target.z-ship.z)
    const close=clamp(base/Math.max(1,gap)-.44,0,1.2)
    // Look down the spine of the titan so the docking rim does not
    // eclipse every forward battery in the stern view.
    const tower=ship.key==='meridian'
    const deck=tower?.156+.058*close:0
    const cruise=(.205+.08*Math.min(1.35,high)+close*.143+deck)*vertical+.049
    const lead=-(target.x-ship.x)*sin(yaw)-(target.z-ship.z)*cos(yaw)
    const weight=clamp(3*(lead/Math.max(1,gap)-.62),0,1)*(1-entry)
    // When traffic passes below our bow, lift the lens just enough to
    // keep the contact above the hull. The arm always remains astern.
    const delta=target.y-ship.y
    const radius=Math.max(1,Math.hypot(lead,delta))
    const beta=Math.atan(vertical*(tower?.132:.112))
    const clearance=Math.atan(Math.min(.208,(rise+.43*target.rise)/base))
    const lift=Math.asin(Math.min(1,base*sin(clearance)/radius))+clearance-beta-Math.atan2(delta,Math.max(1,lead))
    const slope=cruise+weight*clamp(lift-cruise,0,.857-cruise)
    // The top of a tall contact must clear the command bar even when
    // we bank under it. Ease the boom out before lowering the pitch.
    const tip=target.y-ship.y+target.rise
    const low=slope-Math.atan(.274*vertical)
    const aperture=Math.sin(slope+beta-low)
    const fit=(tip*cos(low)+(lead+target.radius)*sin(low))/aperture
    const extend=clamp(fit-base,0,base*.78)*weight
    const distance=(base+extend*(tower?.92:.7))/clamp(zoom,.65,1.35)
    boom+=(distance-boom)*(snap?1:easing(3.2,dt))
    pitch+=(slope-.08*entry-.081*extend/base-pitch)*(snap?1:easing(4.5,dt))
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
    if(!cinema&&!overview&&battle.done!=='lost')return chase(player,victim,time,dt,intro)
    const end=battle.done?(battle.done==='lost'?player:victim):null
    if(end){
      const age=time-end.deadAt
      desired.set(end.x+cos(end.heading)*end.velocity*age*.33,end.y,end.z+sin(end.heading)*end.velocity*age*.33)
      const reach=Math.max(15,end.radius*3.1)
      position(time,dt,.42+.19*age,.29,reach*height/Math.min(clearHeight,clearWidth),2.6)
      return
    }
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
  return {camera,safe,resize,harbor,tactical,world,project,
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
    reset(){zoom=1;free=false;shake=0;elevation=.29;spin=.52;snap=true;take=-1;overview=cinema=false}
  }
}
