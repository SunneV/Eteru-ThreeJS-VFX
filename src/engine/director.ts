import {isFilm} from './look.js'
import {cameraTime,cameraPhase} from './cameraClock.js'
import {isBattle} from './battleCamera.js'
import {canStage,stageMovement} from './lenses.js'
import {cameraOf} from '../core/registry.js'
import {frameAt,isAutomatic} from './storyboard.js'
import {contacts} from './events/index.js'
import {hasView} from './formViews.js'
import {poseRate} from './clock.js'
import {Vector3,Quaternion} from 'three'

const {sin,cos,PI,exp,max,min}=Math
const tau=2*PI
const still=Object.freeze({yaw:0,lift:0,zoom:1,sway:0,heave:0,roll:0,hit:0})
const cutoff=(x,a,b)=>min(1,max(0,(x-a)/(b-a)))
const smooth=x=>x*x*(3-2*x)
export function autoShot(s){
  if(s.viewMode==='normal'||s.shieldMode==='still')return 'fixed'
  if(hasView(s))return contacts(s).length?'impact':'fixed'
  if(isBattle(s)&&s.main!==false)return 'story'
  if(s.shieldMode==='powered')return 'fixed'
  // A kind's camera says whether it has a story rail, a lead shot, holds
  // still under contacts (calm) or prefers a shot once it has contacts.
  const cam=cameraOf(s)
  if(s.cine||cam.story)return 'story'
  if(canStage(s))return 'stage'
  if(cam.lead)return cam.lead
  const events=contacts(s)
  if(!events.length)return 'fixed'
  if(s.loop||cam.calm)return 'impact'
  if(cam.shot)return cam.shot
  if(events.some(e=>e.type==='blast'&&e.power>=.82))return 'push'
  return 'impact'
}
export function strike(s){return contacts(s)[0]?.at??null}

// Distinct responses for directional cutting, tidal fronts, recoil and
// explosions. The finite window has a zero value at both ends.
export function response(e,age,softness=.68){
  const u=age/e.span
  if(u<0||u>=1)return null
  const k=tau*u,attack=min(1,u*19),weight=attack*(1-u)**1.85
  const v=1.05-.23*softness,dx=e.x,dy=e.y
  let x=0,y=0,roll=0,z=0,light=0
  if(e.type==='wave'){
    const swell=sin(PI*u)**2
    x=.075*dx*swell*sin(k*.76)
    y=.184*swell*(.47+.53*cos(k*.73-1.6))
    roll=.018*dx*swell*sin(k)
    z=.039*swell*cos(k*.61)
    light=.12*swell
  }else if(e.type==='cut'){
    const flick=weight*sin(k*1.54)
    x=-.238*dx*flick;y=-.201*dy*flick
    roll=(dx||.5)*.032*weight*cos(k*1.4)
    z=-.021*weight;light=.28*weight
  }else if(e.type==='splash'){
    x=.076*dx*weight*sin(k*1.3);y=.2*weight*sin(k*1.45)
    z=.019*weight*cos(k);roll=.005*weight*sin(k*2.35)
    light=.23*weight
  }else if(e.type==='quake'){
    x=.13*weight*(sin(k*4.6*v)+.49*cos(k*8.46*v))
    y=.227*weight*(cos(k*3.1*v)+.39*sin(k*7.9*v))
    roll=.016*weight*sin(k*3.4*v);z=-.029*weight;light=.32*weight
  }else if(e.type==='blast'){
    const shock=weight*cos(k*1.12)
    z=-.118*shock
    x=weight*(.11*sin(k*4.9*v)+dx*.14);y=weight*(.124*cos(k*3.5*v)+dy*.19)
    roll=weight*.021*sin(k*2.7*v);light=1.04*weight
  }else{
    const recoil=weight*cos(k*1.65*v)
    x=-.236*dx*recoil+.021*weight*sin(3.7*k)
    y=-.188*dy*recoil+.071*weight*sin(k*2.33*v)
    roll=-.014*dx*recoil;z=-.055*recoil;light=.56*weight
  }
  return {x,y,z,roll,light}
}
// Sample the first *visible* pose at or past a collision. Quantized styles
// must not kick between two frames before the projectile actually connects.
export function motionAt(s,seconds){
  const shot=!s.shot||s.shot==='auto'?autoShot(s):s.shot
  if(s.viewMode==='normal'||shot==='fixed')return still
  const span=s.duration||5
  const elapsed=max(0,seconds*(s.rate??1)*(s.energy??1))
  const repeats=s.repeat??s.loop
  if(!repeats&&elapsed>=span)return still
  if(shot==='story'&&isAutomatic(s)){
    const track=cameraOf(s).impactTrack?.(s)
    if(track)return {...still,...track.sample(s,cameraPhase(s,seconds)),contact:track.point}
  }
  const cycle=repeats?Math.floor(elapsed/span):0
  const local=cameraTime(s,seconds),f=local/span
  const events=contacts(s)
  const travel=s.travel??.74,smoothing=s.smoothing??.68,force=s.shake??.46
  const fade=s.loop?1:smooth(cutoff(f,0,.106))*(1-smooth(cutoff(f,.84,1)))
  const fps=poseRate(s)
  const offset=s.loop&&repeats?cycle*span:0
  let hit=0,dx=0,dy=0,roll=0,kick=0
  if(force>0)for(const e of events){
    let start=e.at*span
    if(fps>0)start=Math.ceil((start+offset)*fps-1e-7)/fps-offset
    let age=local-start
    if(age<0&&s.loop&&repeats&&cycle>0)age+=span
    if(age<0||age>=e.span)continue
    const sample=response(e,age,smoothing)
    if(!sample)continue
    const gain=e.power*force*(s.cine?1.39:1)*(s.loop?1:1-smooth(cutoff(f,.96,1)))
    dx+=sample.x*gain;dy+=sample.y*gain;roll+=sample.roll*gain
    kick+=sample.z*gain;hit+=sample.light*gain
  }
  const cap=(n,limit)=>limit*Math.tanh(n/limit)
  const focus=events.length?events.reduce((a,b)=>a.power>=b.power?a:b).at:.5
  const e=sin(PI*f)**2
  const approach=cutoff(f,0,Math.max(.09,focus))
  const ramp=(1-smoothing)*approach+smoothing*smooth(approach)
  const release=smooth(cutoff(f,focus,1))
  const dolly=(ramp-release)*travel
  const drift=travel*fade
  let yaw=0,lift=0,zoom=1,aim=0,bank=0,pan=0,rush=0
  if(shot==='stage'){
    const move=stageMovement(s,f,focus,travel)
    yaw=move.yaw;lift=move.lift;zoom=move.zoom;aim=move.aim;bank=move.bank;pan=move.pan;rush=move.rush
  }
  if(shot==='orbit'){
    yaw=.44*drift*sin(tau*f)
    lift=.66*drift*(1-cos(tau*f))
    zoom+=.044*drift*(1-cos(tau*f))
  }else if(shot==='track'){
    const crossing=cameraOf(s).crossing?.(f)??ramp
    yaw=drift*(.355*crossing-.177)
    lift=.31*drift*e
    zoom+=.077*dolly
  }else if(shot==='rise'){
    lift=drift*(-1.05+3.45*ramp)
    yaw=-.16*dolly
    zoom+=.09*dolly-.087*drift*release
  }else if(shot==='push'){
    const custom=cameraOf(s).push?.(s,local,drift,smooth,cutoff)
    if(custom){
      zoom+=custom.zoom
      yaw=custom.yaw
    }else{
      zoom+=.163*dolly
      yaw=.065*drift*sin(tau*f)
      lift=-.47*dolly
    }
  }
  // Shape the dolly and follow-through around the strongest physical event.
  // Empty timelines keep their quiet orbit. Multi-hit salvos retain a single
  // continuous camera move, with a damped response at each actual contact.
  if(shot!=='story'&&!s.cine&&isAutomatic(s)&&events.length&&!s.loop&&shot!=='impact'){
    const strongest=events.reduce((a,b)=>a.power>=b.power?a:b)
    const pre=smooth(cutoff(f,focus*.44,focus))
    const after=smooth(cutoff(f,focus,min(.96,focus+.23)))
    const away=smooth(cutoff(f,min(.959,focus+.23),1))
    const close=(pre-after)*drift
    const retreat=(after-away)*drift
    const thrust=strongest.type==='cut'?.17:strongest.type==='blast'?.23:.123
    zoom+=close*thrust-.095*retreat
    yaw+=close*(strongest.x||.4)*.111
    lift+=retreat*(strongest.type==='quake'?1.68:.78)-close*.32
  }
  return {yaw,lift,aim,bank,pan,rush,zoom:zoom+cap(kick,.12),sway:cap(dx,.256),heave:cap(dy,.256),roll:cap(roll,.03),hit:cap(hit,1.32)}
}
// A narrow screen gets a wider lens, or a camera farther back where a kind
// asks for it. `back` keeps the size when the lens reaches its limit.
function fitted(s,frame,aspect){
  const lens=frame.lens*PI/360,shape=max(.2,aspect)
  // A rig with an authored lens fits narrow screens by backing up, as far as its
  // `reach` allows. The lens takes the rest: behind the clearing stand mountains.
  const wanted=frame.fitAspect?max(1,frame.fitAspect/shape):1
  const away=frame.reach?Math.hypot(frame.eye[0]-frame.aim[0],frame.eye[2]-frame.aim[2])*(s.size||1)*(s.scale||1):0
  const fit=away?min(wanted,max(1,frame.reach/away)):wanted
  // A rig in the open world keeps its place and takes a wider lens.
  const portrait=frame.fitAspect?wanted/fit:max(1,(frame.fitLens??(s.cine?.height?1.13:1.43))/shape)
  const vfov=min(1.08,Math.atan(Math.tan(lens)*portrait))
  return {fit,vfov,back:max(1,Math.tan(lens)*portrait/Math.tan(vfov))}
}
// The view an effect has of itself, for a shot of a scene that hands over to
// it: the same rail and the same answers to its hits, without the user's orbit.
export function effectView(settings,t,aspect=16/9,side=false){
  const s={...settings,viewMode:side?'normal':'cinema',shot:'auto'}
  const m=side?still:motionAt(s,t)
  const frame=side?cameraOf(s).side?.(s,cameraPhase(s,t)):frameAt(s,t,m)
  if(!frame)return null
  const scale=(s.size||1)*(s.scale||1),{fit,vfov,back}=fitted(s,frame,aspect)
  const aim=new Vector3().fromArray(frame.aim),way=new Vector3().fromArray(frame.eye).sub(aim)
  way.applyAxisAngle(new Vector3(0,1,0),m.yaw).multiplyScalar(scale*fit/m.zoom*back)
  aim.multiplyScalar(scale)
  aim.x+=m.pan||0
  aim.y+=(s.height||0)+(m.aim||0)
  way.y=max(.12-aim.y,way.y+m.lift)
  return {eye:way.add(aim).toArray(),aim:aim.toArray(),fov:vfov*360/PI,roll:(frame.bank||m.bank||0)*180/PI,
    kick:{x:m.sway,y:m.heave,z:m.dolly??0,pitch:m.pitch??0,yaw:0,roll:m.roll*180/PI}}
}
// Position and lens are restored together. Camera cuts never alter the user's
// orbit pose, including when a capture or render callback is interrupted.
export function createDirector(camera){
  const base=new Vector3(),rotation=new Quaternion(),offset=new Vector3(),up=new Vector3(0,1,0)
  const look=new Vector3(),orbit=new Vector3(),right=new Vector3()
  const destination=new Vector3()
  return function directed(s,t,target,render,subject=null){
    const m=motionAt(s,t),frame=frameAt(s,t,m)
    if(m===still&&!frame)return render(m)
    base.copy(camera.position);rotation.copy(camera.quaternion)
    const fov=camera.fov,far=camera.far
    try{
      look.copy(target)
      if(frame){
        const scale=(s.size||1)*(s.scale||1)
        const studio=isFilm(s.style)
        const stand=studio?Math.hypot(13.16,1.84):Math.hypot(13,4.52)
        const pitch=studio?Math.atan2(1.84,13.16):Math.atan2(4.52,13)
        orbit.copy(base).sub(target)
        const yaw=Math.atan2(orbit.x,orbit.z)
        const delta=Math.atan2(orbit.y,Math.hypot(orbit.x,orbit.z))-pitch
        const {fit,vfov,back}=fitted(s,frame,camera.aspect)
        camera.fov=vfov*360/PI
        camera.far=max(far,scale*96)
        camera.updateProjectionMatrix()
        look.fromArray(frame.aim).multiplyScalar(scale)
        look.y+=s.height||0
        offset.fromArray(frame.eye).sub(orbit.fromArray(frame.aim))
        offset.applyAxisAngle(up,yaw+m.yaw)
        right.crossVectors(offset,up).normalize()
        offset.applyAxisAngle(right,delta)
        offset.multiplyScalar(scale*fit*base.distanceTo(target)/stand/m.zoom*back)
      }else offset.copy(base).sub(target).applyAxisAngle(up,m.yaw).multiplyScalar(1/m.zoom)
      // Follow the rendered head in scene space. Its actual transform
      // already contains wind, seed, height, cadence and projectile speed.
      const follow=subject&&cameraOf(s).follow
      if(follow&&isAutomatic(s)&&!s.loop&&s.travel!==0){
        const seconds=cameraTime(s,t),p=seconds/(s.duration||1)
        const lock=smooth(cutoff(p,.05,.29))*(1-smooth(cutoff(p,.67,.91)))
        const strength=min(1,(s.travel??.74)/.74)*lock
        follow(s,subject,seconds,destination)
        look.lerp(destination,.93*strength)
        offset.multiplyScalar(1-.48*strength)
      }
      look.y+=m.aim||0
      look.x+=m.pan||0
      offset.y=max(.12-look.y,offset.y+m.lift)
      camera.position.copy(look).add(offset)
      camera.lookAt(look)
      if(m.dolly)camera.translateZ(m.dolly)
      camera.translateX(m.sway);camera.translateY(m.heave);camera.rotateZ(m.roll+(frame?.bank||m.bank||0))
      if(m.pitch)camera.rotateX(m.pitch)
      camera.updateMatrixWorld()
      return render(frame?{...m,rush:frame.rush}:m)
    }finally{
      if(frame){camera.fov=fov;camera.far=far;camera.updateProjectionMatrix()}
      camera.position.copy(base);camera.quaternion.copy(rotation)
      camera.updateMatrixWorld()
    }
  }
}
