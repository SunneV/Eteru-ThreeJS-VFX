// Evaluate camera rails and blended shots at arbitrary display times.
import {clamp} from './ballistics.js'
import {catmullRom3} from './spline.js'
import {cameraKick,hitPlace} from './impacts.js'

const GAUSS_7=[0.06,0.11,0.17,0.22,0.20,0.15,0.09]
const vecLerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
function easeOf(name,u){
  const x=clamp(u,0,1)
  if(name==='linear')return x
  if(name==='smooth')return x*x*(3-2*x)
  if(name==='cubicInOut')return x<0.5?4*x*x*x:1-(-2*x+2)**3/2
  if(name==='cubicOut')return 1-(1-x)**3
  if(name==='quintOut')return 1-Math.pow(1-x,5)
  if(name==='expoOut')return x>=1?1:1-Math.pow(2,-10*x)
  if(name==='sineInOut')return -(Math.cos(Math.PI*x)-1)/2
  return x*x*x*(x*(x*6-15)+10)
}

// The lens that shows this many degrees across on a screen of this shape.
function lensAcross(widths,u,aspect){
  const x=u*(widths.length-1),i=Math.min(Math.floor(x),Math.max(widths.length-2,0)),a=widths[i],b=widths[i+1]??a
  return Math.atan(Math.tan((a+(b-a)*(x-i))*Math.PI/360)/aspect)*360/Math.PI
}

export function sceneCamera(schedule,rigActors,resolveAnchorPoint,viewOf?){
  const {impacts=[]}=schedule,placeOf=hitPlace(schedule,resolveAnchorPoint)
  function resolveShotAim(targetSpec,tQ,smoothWindow,aimOffset){
    let res
    if(typeof targetSpec==='string'){
      if(smoothWindow>0){
        let ax=0,ay=0,az=0
        for(let i=0;i<7;i++){
          const ts=Math.max(0,tQ-smoothWindow*(1-i/6))
          const pt=resolveAnchorPoint(targetSpec,schedule.displayToSim(ts))??[0,1.4,0]
          const w=GAUSS_7[i]
          ax+=pt[0]*w;ay+=pt[1]*w;az+=pt[2]*w
        }
        res=[ax,ay,az]
      }else{
        res=(resolveAnchorPoint(targetSpec,schedule.displayToSim(tQ))??[0,1.4,0]).slice()
      }
    }else if(Array.isArray(targetSpec)){
      res=targetSpec.slice()
    }else{
      res=[0,1.4,0]
    }
    if(aimOffset){res[0]+=aimOffset[0];res[1]+=aimOffset[1];res[2]+=aimOffset[2]}
    return res
  }

  function resolveShotEye(anchorSpec,offsetVec,tQ,space){
    if(!anchorSpec||typeof anchorSpec!=='string')return offsetVec.slice()
    const [actorName,socketName]=anchorSpec.split('.')
    const tSim=schedule.displayToSim(tQ)
    const rig=rigActors.get(actorName)
    if(space!=='world'&&rig?.sampleSocketOffset)return rig.sampleSocketOffset(socketName,offsetVec,tSim)
    const base=resolveAnchorPoint(anchorSpec,tSim)
    if(base)return [base[0]+offsetVec[0],base[1]+offsetVec[1],base[2]+offsetVec[2]]
    return offsetVec.slice()
  }

  function evalShotPose(shot,p,tSample,aspect){
    const u=clamp((p-shot.at[0])/Math.max(1e-5,shot.at[1]-shot.at[0]),0,1)
    const e=easeOf(shot.ease||'smoother',u)
    // The actor itself takes this shot.
    const own=shot.camera&&viewOf?.(shot.camera,tSample,aspect)
    if(own)return {...own,u,e}
    const smoothWin=shot.aimSmooth??0
    const aimA=shot.aimPath?.length>=2?catmullRom3(shot.aimPath,e):resolveShotAim(shot.aim??[0,1.4,0],tSample,smoothWin,shot.aimOffset)
    const aim=shot.aimTo&&!shot.aimPath?vecLerp(aimA,resolveShotAim(shot.aimTo,tSample,smoothWin,shot.aimOffset),e):aimA
    let eye
    if(shot.path?.length>=2){
      eye=catmullRom3(shot.path,e)
    }else if(shot.orbit){
      const [d0,d1,rad,elevOff=0]=shot.orbit
      const ang=(d0+(d1-d0)*e)*Math.PI/180
      const y0=shot.eye?.[1]??(aim[1]+1.2)
      const y1=shot.eyeTo?.[1]??(y0+elevOff)
      eye=[aim[0]+Math.sin(ang)*rad,y0+(y1-y0)*e,aim[2]+Math.cos(ang)*rad]
    }else if(shot.eyeAnchor){
      const eyeA=resolveShotEye(shot.eyeAnchor,shot.eye,tSample,shot.eyeSpace)
      if(shot.eyeTo){
        const eyeB=resolveShotEye(shot.eyeToAnchor??shot.eyeAnchor,shot.eyeTo,tSample,shot.eyeSpace)
        eye=vecLerp(eyeA,eyeB,e)
      }else{
        eye=eyeA
      }
    }else if(shot.eyeTo){
      eye=vecLerp(shot.eye,shot.eyeTo,e)
    }else if(shot.dolly){
      eye=[shot.eye[0]+shot.dolly[0]*e,shot.eye[1]+shot.dolly[1]*e,shot.eye[2]+shot.dolly[2]*e]
    }else{
      eye=(shot.eye??[0,2,9]).slice()
    }
    const baseFov=shot.fov??38
    const lens=shot.fovTo!=null?baseFov+(shot.fovTo-baseFov)*e:baseFov
    const fov=shot.viewWidth&&aspect>0?Math.max(lens,lensAcross(shot.viewWidth,e,aspect)):lens
    const baseRoll=shot.roll??0
    const roll=shot.rollTo!=null?baseRoll+(shot.rollTo-baseRoll)*e:baseRoll
    return {eye,aim,fov,roll,u,e}
  }

  return function getCamera(tDisplay,aspect?){
    if(!schedule.shots.length)return null
    const p=clamp(tDisplay/Math.max(1e-5,schedule.duration),0,1)
    let shotIdx=schedule.shots.findIndex(s=>p>=s.at[0]-1e-6&&(p<s.at[1]-1e-6||s.at[1]>=1))
    // A gap (including rounded cut times) holds the preceding shot.
    if(shotIdx<0)shotIdx=Math.max(0,schedule.shots.findLastIndex(s=>p>=s.at[1]-1e-6))
    const shot=schedule.shots[shotIdx]
    const prevShot=shotIdx>0?schedule.shots[shotIdx-1]:null
    let pose=evalShotPose(shot,p,tDisplay,aspect)
    if(shot.blendIn>0&&pose.u<shot.blendIn&&prevShot){
      const prevEnd=evalShotPose(prevShot,prevShot.at[1],prevShot.at[1]*schedule.duration,aspect)
      const b=easeOf('smoother',pose.u/shot.blendIn)
      pose={
        ...pose,
        eye:vecLerp(prevEnd.eye,pose.eye,b),
        aim:vecLerp(prevEnd.aim,pose.aim,b),
        fov:prevEnd.fov+(pose.fov-prevEnd.fov)*b,
        roll:prevEnd.roll+(pose.roll-prevEnd.roll)*b
      }
    }
    const eye=pose.eye.slice()
    let roll=pose.roll
    const drift=shot.drift??0
    if(drift>0){
      eye[0]+=Math.sin(tDisplay*1.15)*0.045*drift
      eye[1]+=Math.cos(tDisplay*0.87)*0.032*drift
      eye[2]+=Math.sin(tDisplay*0.63+1.1)*0.025*drift
    }
    const shake=shot.shake??0
    if(shake>0){
      const amp=shake*Math.exp(-pose.u*(shot.shakeDecay??2.2))
      eye[0]+=(Math.sin(tDisplay*47.3)*0.6+Math.sin(tDisplay*29.7)*0.4)*amp*0.09
      eye[1]+=(Math.cos(tDisplay*53.1)*0.6+Math.cos(tDisplay*33.4)*0.4)*amp*0.07
      eye[2]+=(Math.sin(tDisplay*41.9+0.8)*0.5+Math.cos(tDisplay*23.1)*0.5)*amp*0.04
      roll+=Math.sin(tDisplay*37.9)*amp*1.4
    }
    const view={eye,aim:pose.aim,fov:pose.fov,roll,shot}
    // The path of a shot stays smooth, a hit shakes the lens on top of it.
    const kick=impacts.length?cameraKick(impacts,tDisplay,view,placeOf):pose.kick
    return kick?{...view,kick}:view
  }
}
