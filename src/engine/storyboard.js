import {vaultPhases} from '../packs/vault/score.js'
import {vaultFrame,vaultLight} from '../packs/vault/direction.js'
import {cameraPhase} from './cameraClock.js'
export {cameraTime,cameraPhase,cameraRate,cameraCue} from './cameraClock.js'
import {isBattle,battleFrame,battleShots,battleLight} from './battleCamera.js'
import {isStudy} from '../catalog/restored.js'
import {studyShots,studyFrame,studyLight,canStage,stageList} from './lenses.js'
// Shots use normalized simulation time. Evaluation has no history: scrub,
// replay, single-frame capture and the game module all get the same camera.
import {headAt as beam} from '../packs/judgment/motion.js'
import {headAt as meteor} from '../packs/bolide/motion.js'
import {sampleTime} from './clock.js'

const {sin,cos,min,max,PI,exp}=Math
const clamp=x=>min(1,max(0,x))
const ramp=(x,a,b)=>clamp((x-a)/(b-a))
const ease=(x,a,b)=>{const u=ramp(x,a,b);return u*u*(3-2*u)}
const mix=(x,y,k)=>x+(y-x)*k
const lerp=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k))
const add=(a,b)=>a.map((v,i)=>v+b[i])
const around=(a,h,r)=>[r*sin(a),h,r*cos(a)]
export const isAutomatic=s=>s.viewMode!=='normal'&&(!s.shot||s.shot==='auto')&&s.main!==false
export function phaseAt(s,seconds){
  const t=max(0,seconds*(s.rate??1)*(s.energy??1))
  const d=s.duration||1
  const u=(s.repeat??s.loop)?t%d:min(d,t)
  return sampleTime(s,u)/d
}
export function shotList(s){
  if(!isAutomatic(s))return []
  if(isBattle(s))return battleShots(s)
  if(s.kind==='vault')return s.id===2733?stageList(s):(s.phases??vaultPhases(s.variant,s.loop)).map(([at],i)=>[at,['Establish','Track','Focus','Withdraw'][i]])
  if(isStudy(s))return studyShots(s)
  if(!s.cine)return canStage(s)?stageList(s):[]
  const {rig,launch:a,hit:b,wave:w}=s.cine
  const finish=[[b,'Impact cut'],[w,'Pullback']]
  if(rig==='judgment')return [[0,'Seal from below'],[a*.51,'Core push-in'],[a,'Beam pursuit'],...finish]
  if(rig==='bolide')return [[0,'Orbit'],[a,'Atmospheric entry'],[mix(a,b,.55),'Plunge'],...finish]
  return [[0,'Wide shot'],[a,'Tracking'],...finish]
}
function frame(eye,aim,lens,bank,half,rush=0){
  return {eye,aim,lens,bank,half,rush}
}
// Normal mode fits the entire flight between the emitter and the contact
// plane. It leaves all orbit input available, even for tall effects.
function overview(c){
  if(c.rig==='judgment')return frame([5,12,20],[0,6.65,0],54,0,11.85)
  if(c.rig==='bolide')return frame([2,20,29],[(c.drift||0)*.39,13,0],65,0,18.3)
  return frame([0,5.2,14.7],[0,2.7,0],39,0,5.22)
}
function descent(s,p,intensity){
  const c=s.cine,{height:H,launch:a,hit:b}=c
  const q=ramp(p,0,a),f=ramp(p,a,b)
  const turn=(s.variant%2?-1:1)*intensity
  if(p<a){
    // Establish the seal before the snap zoom. Starting well below the
    // disc preserves the negative space between the ring and the core.
    const u=ease(q,.51,.85),lock=ease(q,.84,1)
    const v=ease(q,.12,.58)
    const eye=around((-.63+.8*q+u*.44)*turn,1.14+.33*v+8.52*u-.64*lock,6.65-1.6*v-1.48*u)
    return frame(eye,[0,H-.22-u*.14,0],53+.6*v-10.6*u+6*lock,
      turn*(.075-.132*q+.081*u),6.37-.38*v-3.1*u+.6*lock,.7*sin(PI*u))
  }
  // The cut takes place on release. Keep the beam head in frame even
  // on the curved and braided trajectories or with stepped animation.
  const h=beam(s,p)
  const eye=add(h,around(turn*(1.08-.86*f),1.08+3*f,6.68+1.65*f))
  return frame(eye,[h[0],max(.85,h[1]-.65+1.65*f),h[2]],48+11*f,
    turn*(.12-.18*f),3.7+1.3*f,.36+.45*f)
}
function orbit(s,p,intensity){
  const c=s.cine,{launch:a,hit:b}=c
  const h=meteor(s,p),q=ramp(p,0,a),u=ramp(p,a,b)
  const sign=c.drift>0?-1:1
  if(p<a){
    const approach=ease(q,.08,.91)
    const eye=add(h,around(sign*(.34-.28*q)*intensity,1.39-.83*q,9.5-3.41*approach+c.radius*.22))
    const aim=add(h,[sign*(.76-.49*q),-1.07+.74*q,0])
    return frame(eye,aim,43-2.7*approach,sign*(.042-.09*q),3.94-1.34*approach)
  }
  const brake=ease(u,.78,1)
  const bank=sign*intensity
  if(u<.55){
    const side=ease(u,0,.55)
    return frame(add(h,around(bank*(.55+side*.87),.47+2.7*side,6.77+3.46*side)),
      add(h,[sign*.53,-.85-.88*side,0]),45+4*side,bank*(-.085+.15*side),3.35+1.48*side,.39*side)
  }
  const down=ease(u,.55,1)
  return frame(add(h,around(bank*(-.58+.71*down),6.87-3.25*brake,6.38+2.75*down)),
    add(h,[.55*sign*(1-down),-1.61+2.1*brake,0]),51+6*u,bank*(.115-.19*down),
    4.52+.89*down,.33+.5*down)
}
function track(s,p,intensity){
  const c=s.cine,{origin=[-3,2,0],focus=[0,2.6,0],launch,hit,rig}=c
  const release=ease(p,launch,hit),pre=ease(p,0,launch)
  const travel=sin(PI*release),direction=(s.variant%2?-1:1)*intensity
  const wide=[0,2.68,0]
  const start=lerp(wide,origin,.35*pre)
  const aim=lerp(start,focus,release)
  const focusIn=pre*(1-.38*release)
  const distance=15.9-3.88*focusIn
  const angle=direction*(rig==='fracture'?.44-.61*pre-.4*release:.29-.22*pre-.24*release)
  const elevation=rig==='fracture'?4.5-3.7*pre+2*release:2+3.4*travel
  return frame(add(aim,around(angle,elevation,distance)),aim,41+2*travel,
    direction*.073*travel,5.69-1.96*focusIn,.45*travel)
}
function reveal(s,p,intensity){
  const {rig,hit:b,wave:w}=s.cine
  const big=rig==='bolide'||rig==='judgment'
  const f=ramp(p,b,1),v=ramp(p,b,w),tail=ease(p,w,1)
  const lift=ease(p,b+.017,min(.98,w+.145))
  const pull=1-exp(-max(0,p-b)*10.7)
  const sign=(s.variant%2?-1:1)*intensity
  const focus=s.cine.focus??[0,1.18,0]
  const wide=big?[0,2.8,0]:[0,2.46,0]
  const aim=lerp(focus,wide,pull)
  const offset=rig==='bolide'?-.64:rig==='judgment'?.72:rig==='conflux'?-.39:-.35
  const angle=sign*(offset*(1-.55*lift)+.24*f)
  const distance=big?7.2+10.42*pull+3.7*tail:8.81+5.73*pull+1.15*tail
  const height=big?1.12+5.34*lift+2.23*tail:1.04+2.8*lift+(rig==='fracture'?2.1:0)*tail
  return frame(add(aim,around(angle,height,distance)),aim,(big?55.5:49.5)-7.2*lift-1.6*tail,
    -.054*sign*(1-lift),big?3.7+4.4*pull+1.15*tail:3.9+1.61*pull,.76*sin(PI*v))
}
// The authored rail supplies the framing. Adjust angular travel around the
// subject without altering contact coordinates or moving a cut in time.
function tune(s,path,p){
  const extra=max(0,(s.travel??.74)-.74),damping=(s.smoothing??.68)-.68
  if(!extra&&!damping)return path
  const side=(s.id%2===0?-1:1)*sin(2*PI*p)
  const angle=(extra*.34-damping*.097)*side
  const x=path.eye[0]-path.aim[0],z=path.eye[2]-path.aim[2]
  path.eye[0]=path.aim[0]+x*cos(angle)+z*sin(angle)
  path.eye[2]=path.aim[2]+z*cos(angle)-x*sin(angle)
  path.bank*=1+.34*extra-.46*damping
  path.rush=min(1,path.rush*(1+.27*extra-.31*damping))
  return path
}
export function frameAt(s,t){
  if(s.kind==='vault'||isStudy(s)||isBattle(s)&&s.kind!=='siege'){
    if(!isAutomatic(s)||s.travel===0)return null
    const p=cameraPhase(s,t)
    const path=s.kind==='vault'?vaultFrame(s,p):isStudy(s)?studyFrame(s,p):battleFrame(s,p,p*s.duration/((s.rate??1)*(s.energy??1)))
    const weight=min(1,(s.travel??.74)/.74)
    if(weight<1){
      path.aim=lerp([0,2.68,0],path.aim,weight);path.eye=lerp([0,4.52,13.16],path.eye,weight)
      path.lens=mix(37,path.lens,weight);path.bank*=weight;path.rush*=weight;path.half=mix(4.5,path.half,weight)
    }
    return tune(s,path,p)
  }
  if(!s.cine)return null
  const c=s.cine
  const wide=overview(c)
  if(!isAutomatic(s)||s.travel===0)return wide
  const p=cameraPhase(s,t),k=min(1.38,(s.travel??.74)/.74)
  const shot=c.rig==='siege'?battleFrame(s,p,p*s.duration/((s.rate??1)*(s.energy??1))):p>=c.hit?reveal(s,p,k):c.rig==='judgment'?descent(s,p,k):c.rig==='bolide'?orbit(s,p,k):track(s,p,k)
  if(c.rig==='breaker'){
    const overhead=[6,10,13].includes(s.variant)
    const lead=ease(p,0,c.hit),recoil=ease(p,c.hit,c.wave)
    const height=overhead?5.8-3.1*lead+2.7*recoil:2.35+1.26*lead
    const radius=14.9+(s.variant===7||s.variant===8?1.39:0)-1.2*lead+1.7*recoil
    const angle=(s.variant%2?1:-1)*(.49-.86*lead+.4*recoil)
    shot.aim=[0,2.65-.98*recoil,0]
    shot.eye=add(shot.aim,around(angle,height,radius))
    shot.lens=41
    shot.half=radius*.374
  }
  // At low travel, widen each shot around its own subject. Never lerp
  // through the subject during a change from low angle to high angle.
  const amount=clamp(k)
  if(amount<1){
    const v=1-amount
    shot.aim=lerp(shot.aim,wide.aim,v)
    shot.eye=lerp(shot.eye,wide.eye,v)
    shot.lens=mix(shot.lens,wide.lens,v)
    shot.half=mix(shot.half,wide.half,v)
    shot.rush*=amount
    shot.bank*=amount
  }
  return tune(s,shot,p)
}
// Local position of the moving source and its footprint on the terrain.
export function lightAt(s,t){
  const p=phaseAt(s,t),c=s.cine
  if(s.kind==='vault'&&s.main!==false)return vaultLight(s,p)
  if(isStudy(s)&&s.main!==false)return studyLight(s,p)
  if(s.main!==false&&['siege','volley','bastion'].includes(s.kind))return battleLight(s,p,t)
  if(!c||s.main===false)return null
  const age=(p-c.hit)*s.duration
  const focus=c.focus??[0,1,0]
  if(age>=0){
    const n=(p-c.hit)/(1-c.hit)
    const energy=1-ease(n,.46,1)
    return {point:[focus[0],max(1.05,focus[1]),focus[2]],power:(48*exp(-2.2*age)+12)*energy,reach:12}
  }
  const point=c.rig==='bolide'?meteor(s,p):c.rig==='judgment'?beam(s,p):
    lerp(c.origin??[0,2,0],focus,ease(p,c.launch,c.hit))
  return {point,power:4+17*ease(p,0,c.launch),reach:8}
}
