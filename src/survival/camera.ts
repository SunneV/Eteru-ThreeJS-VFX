import type {FilmFrame} from '../core/frameTypes.js'
import * as T from 'three'
import {DASH_HOLD} from './data.js'
import {heading,hallYaw} from './passage.js'
import {chapterShot,chapterBank} from './passageCamera.js'
import {approachBank,approachCamera} from './count/camera.js'
import {createSkyCamera} from './ultimateFx/skyCamera.js'
import {sat,smooth} from '../combat/math.js'
import {clamp} from '../core/ballistics.js'

const {PI}=Math
const mix=T.MathUtils.lerp
const elevation=.615
const normalDistance=19.2
const low=12,high=36
const halfFov=Math.tan(17*PI/180)
const sn=Math.sin(elevation),cs=Math.cos(elevation)
const rightX=Math.cos(heading),rightZ=-Math.sin(heading)

// Project head and feet onto the fixed play camera axes. The upper and
// lower margins leave room for the Count's timer and the player's belt.
function fitActor(side,depth,top,aspect,margin){
  const head=top-.78,feet=-.78
  const headDepth=depth*cs+head*sn
  const across=Math.abs(side)/(halfFov*aspect*(1-2*margin))
  const above=(head*cs-depth*sn)/(2*halfFov*.314)
  const below=(depth*sn-feet*cs)/(2*halfFov*.304)
  return Math.max(headDepth+Math.max(across,above),depth*cs+feet*sn+below)
}

// Pan only at the rim for a pointer. Feeding the ray's world position
// back into the camera would make a stationary cursor drift on long jumps.
function edgeDrag(x){
  return Math.sign(x)*smooth((Math.abs(x)-.54)/.4)
}

export function portraitPose(run){
  return hallYaw+run.hero.facing+Math.sin(run.elapsed*.51)*.095
}

export function createSurvivalCamera(){
  const camera=new T.PerspectiveCamera(34,1,.18,155)
  const focal=new T.Vector3()
  const target=new T.Vector3(),shake=new T.Vector3(),direction=new T.Vector3()
  const raycaster=new T.Raycaster(),uv=new T.Vector2(),point=new T.Vector3()
  const ground=new T.Plane(new T.Vector3(0,1,0),0)
  const post:FilmFrame={}
  const skyCamera=createSkyCamera()
  let width=1,height=1,clock=0,force=0,zoom=normalDistance,distance=zoom
  let peak=0,nextX=0,nextZ=0,age=1,busy=0
  let x=0,z=0,offsetX=0,offsetY=0,duel=0,widen=0,wide=0
  function aimAt(input){
    raycaster.setFromCamera(uv,camera)
    if(!raycaster.ray.intersectPlane(ground,point))return
    input.tx=point.x
    input.tz=point.z
  }
  function pointer(px,py){
    uv.set(px/width*2-1,1-py/height*2)
  }
  function project(x,y,z){
    point.set(x,y,z).project(camera)
    point.x=(.5+.5*point.x)*width
    point.y=(.5-.5*point.y)*height
    return point
  }
  // Many simultaneous hits make one impulse. Continuous attacks spend
  // their motion budget quickly, leaving the camera still between groups.
  function kick(amount,dx,dz){
    if(amount<=peak)return
    peak=amount;nextX=dx;nextZ=dz
  }
  function recoil(dt,enabled){
    age+=dt
    busy*=Math.exp(-dt*2.7)
    if(!enabled){peak=force=busy=0;age=1;return 0}
    const cinematic=peak>=.99
    const major=peak>=.45
    if(peak>0&&(cinematic||age>=(major?.14:.24))){
      direction.set(nextX,.12,nextZ).normalize()
      force=cinematic?.74:major?Math.min(.38,peak*.58):Math.min(.185,peak*.68)/(1+busy*2.5)
      age=0
    }
    if(peak>0)busy=Math.min(1,busy+Math.min(1,peak*2)*dt*15)
    peak=0
    return force*Math.exp(-age*17)
  }
  function resize(w,h){
    width=w;height=h
    camera.aspect=w/h
    // An upright phone is narrow. Flying back would end in the fog, so the
    // lens opens until the sides show what comes.
    wide=w<h?clamp(.68*h/w-1,0,.5):0
    offsetX=offsetY=NaN
  }
  function frameAt(u,v){
    if(offsetX===u&&offsetY===v)return
    offsetX=u;offsetY=v
    camera.setViewOffset(width,height,(.5-u)*width,(.5-v)*height,width,height)
  }
  function setZoom(value=normalDistance){
    zoom=clamp(value,low,high)
  }
  let owner,held
  function reset(run,mode){
    if(mode==='preview'){
      if(owner&&!held)held={x,z,distance,duel,widen,clock,force,age,busy,direction:direction.clone()}
    }else{
      const restore=held&&owner===run&&mode==='play'
      owner=mode==='play'?run:null
      if(restore){
        x=held.x;z=held.z
        distance=held.distance;clock=held.clock
        duel=held.duel;widen=held.widen
        age=held.age;busy=held.busy;peak=0
        force=held.force;direction.copy(held.direction)
        held=null
        return
      }
      held=null
    }
    x=run.x;z=run.z
    distance=zoom
    duel=widen=0
    peak=force=busy=0
    age=1
  }
  function update(run,dt,mode,shakeEnabled,preview?,angelCamera?){
    clock+=dt
    const portrait=mode==='portrait'
    const demo=mode==='preview'
    // A phone on its side keeps the wide layout of the lobby.
    const compact=width<850&&(height>500||width<height*1.4)
    const tall=height>width
    let yaw=heading,tilt=elevation,focus=.78
    let u=.5,v=.485
    let radius=distance,lens=0
    post.portraitPull=0
    if(portrait||run.entry){
      yaw=hallYaw
      x=run.x;z=run.z
      focus=1.1
      tilt=.185+Math.sin(clock*.41)*.017
      // Keep the hood between the second navigation row and hero cards.
      const headroom=compact?Math.min(.235,108/height):0
      radius=compact?Math.max(9.3,3.54/(.49-headroom)):6.5
      u=compact?.5:.478
      v=compact?.25+headroom*.53:.49
      if(run.trip){
        const {offset,swell,arc}=run.trip
        x-=Math.SQRT1_2*offset
        z+=Math.SQRT1_2*offset
        yaw+=arc*.073
        tilt+=swell*.055
        const pull=compact?Math.max(1.55,7.8/camera.aspect-radius):Math.max(4,10.6/camera.aspect)
        post.portraitPull=swell*pull
        radius+=post.portraitPull
      }
      if(run.entry){
        lens=wide*run.entry.lift
        const reveal=smooth(run.entry.age/.67)
        u=mix(u,.5,reveal)
        v=mix(v,.485,reveal)
      }
    }else if(demo){
      x=preview.x;z=preview.z
      radius=preview.distance
      tilt=preview.tilt??(run.gift?.27:.445)
      u=.5
      v=run.gift?.51:.47
      focus=preview.focus??(run.gift?1.43:1.08)
      radius*=Math.max(1.02,1.32/camera.aspect)
    }else{
      const boss=run.boss
      const returning=boss?0:duel
      const k=1-Math.exp(-dt*(run.dash?17:11-8.5*returning))
      const ease=1-Math.exp(-dt*(5.7-3.7*returning))
      duel+=(Number(!!boss)-duel)*(1-Math.exp(-dt*5.7))
      const d=run.dashPreview
      const held=d?smooth((run.holdTime-DASH_HOLD)/.34):0
      const scale=tall?1.18:1
      let tx=run.x+run.vx*.052,tz=run.z+run.vz*.052
      let framing=zoom,extra=0
      if(boss){
        const dx=boss.x-run.x,dz=boss.z-run.z
        const side=dx*rightX+dz*rightZ,depth=dz*rightX-dx*rightZ
        const reach=smooth((Math.hypot(dx,dz)-2.3)/5)
        const lead=.21+reach*(.238+.062*clamp(depth/7,-1,1))
        tx+=dx*lead*duel*(1-held)
        tz+=dz*lead*duel*(1-held)
        const margin=clamp(87/width,.13,.28)
        const fit=Math.max(
          fitActor(-side*lead,-depth*lead,2.1,camera.aspect,margin),
          fitActor(side*(1-lead),depth*(1-lead),3.7,camera.aspect,.16)
        )
        // Beyond the close fog, widen the lens instead of flying back
        // through it. Keep the saved zoom and held-dash framing independent.
        const rest=Math.max(zoom,Math.min(24,zoom*1.17))
        const range=Math.max(rest*scale,Math.min(33,fit))
        const front=Math.min(10,Math.abs(depth)*.6+1.7)
        extra=clamp((fit-range)/(range-front),0,1.48)*duel*(1-held)
        framing=mix(zoom,mix(range/scale,rest,held),duel)
      }
      if(held){
        const span=run.profiles.dash.distance
        const reach=span+Math.min(1.6,d.aftershock?.range||d.radius)
        const fit=reach*Math.max(1.93,2.24/camera.aspect)/scale/(1+wide)
        framing=mix(framing,Math.max(framing,Math.min(50,fit)),held)
        const pan=held*.45
        if(run.input.hasPointer&&!run.input.swipe){
          const side=edgeDrag(uv.x),near=-edgeDrag(uv.y)
          const swing=pan*span*Math.SQRT1_2
          tx+=swing*(side+near)
          tz+=swing*(near-side)
        }else{
          tx+=pan*(d.bx-run.x)
          tz+=pan*(d.bz-run.z)
        }
      }
      if(run.dash&&run.holdTime>DASH_HOLD&&run.profiles.dash.transfer){
        // Keep the hold framing across the instant change of position.
        // Settle onto the destination as the exit portal brightens.
        const u=smooth(run.dash.age/run.dash.duration)
        tx=mix(x,run.dash.bx,u)
        tz=mix(z,run.dash.bz,u)
        framing=mix(distance,framing,u)
      }
      x+=(tx-x)*k
      z+=(tz-z)*k
      distance+=(framing-distance)*ease
      widen+=(extra-widen)*(extra>widen?1-Math.exp(-dt*8.2):ease)
      v=mix(.485,.54,duel)
      radius=distance*scale
      lens=Math.max(wide,widen)
    }
    const c=run.cast
    let flash=0
    if(c&&!c.flight&&c.id!=='meteors'){
      const enter=smooth(c.age/.73)
      const release=smooth((c.age-c.impact+.24)/.62)
      const blend=enter*(1-smooth((c.age-c.duration+.78)/.78))
      x=mix(x,c.x,blend);z=mix(z,c.z,blend)
      lens*=1-blend
      const showSpire=demo&&c.id==='pillar'
      const hammer=c.id==='gravity'
      tilt=mix(tilt,mix(.37,showSpire?.35:.78,release),blend)
      yaw+=Math.sin(c.age*2.7)*.14*blend
      focus=mix(focus,c.radius*mix(hammer?.439:.32,showSpire?.93:.08,release),blend)
      const margin=demo?Math.max(1,1.14/camera.aspect):tall?1.28:1
      radius=mix(radius,c.radius*mix(hammer?2.78:2.15,showSpire?5.05:3.3,release)*margin,blend)
      flash=sat(1-Math.abs(c.age-c.impact-.016)/.14)
    }
    frameAt(u,v)
    const power=recoil(dt,shakeEnabled&&!demo&&!portrait)
    shake.copy(direction).multiplyScalar(Math.sin(age*52)*power*.24)
    shake.y+=Math.sin(age*67)*power*.081
    const across=power*Math.sin(age*59)*.058
    shake.x+=across;shake.z-=across
    target.set(x,focus,z).add(shake)
    camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
    camera.position.multiplyScalar(radius).add(target)
    let fov=34+(run.trip?.swell??0)*(compact?9:11),roll=0
    if(run.entry){
      roll=chapterBank(run.entry)
      fov=chapterShot(run.entry,camera.position,target,camera.aspect,radius,tilt,distance*(tall?1.18:1))
    }else if(run.arrival){
      fov=approachCamera(run.arrival,camera.position,target,focal,camera.aspect,shakeEnabled)
      lens*=1-run.arrival.blend
      roll=approachBank(run.arrival)
      flash=run.arrival.roar*.37
    }else if(c?.id==='meteors'){
      const shot=skyCamera(c,camera.aspect,heading)
      target.lerp(shot.aim,shot.blend)
      camera.position.lerp(shot.eye,shot.blend)
      fov=mix(fov,shot.fov,shot.blend)
      lens*=1-shot.blend
      roll=shot.roll*shot.blend
      flash=sat(1-Math.abs(c.age-c.impact-.016)/.14)
    }else if(c?.flight&&angelCamera){
      const blend=smooth(c.age/.39)*(1-smooth((c.age-c.duration+.68)/.68))
      const shot=angelCamera(c,camera.aspect,shakeEnabled)
      target.lerp(focal.fromArray(shot.aim),blend)
      camera.position.lerp(focal.fromArray(shot.eye),blend)
      fov=mix(fov,shot.fov,blend)
      lens*=1-blend
      roll=shot.roll*blend*Math.PI/180
      flash=sat(1-Math.abs(c.age-c.impact-.016)/.14)
    }
    if(lens>.00001)fov=360/PI*Math.atan(Math.tan(fov*PI/360)*(1+lens))
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.lookAt(target)
    if(roll)camera.rotateZ(roll)
    camera.updateMatrixWorld(true)
    post.impact=Math.min(.48,power*.43)
    post.bloomSpike=flash*.29
    post.whiteout=flash*.23
    post.rush=run.dash?.28:0
  }
  return {camera,post,resize,update,kick,pointer,aimAt,project,setZoom,reset,zoomBy(delta){setZoom(zoom+delta)},pinch(ratio){setZoom(zoom*ratio)}}
}
