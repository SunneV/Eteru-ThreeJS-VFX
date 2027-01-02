import * as T from 'three'
import {smooth} from './poseCurve.js'

// Sample only the wind-up and release. A seek never connects the previous
// frame to a new shot, and playback performs no extra pose solves.
const hz=60,lead=24,tail=12,segments=12
const forward=new T.Vector3(0,0,1)

function bake(cue,sample){
  const frames=[]
  for(let i=-lead;i<=tail;i++){
    const t=Math.max(0,cue.start+i/hz)
    const tip=new T.Vector3().fromArray(sample('staff_orb',t))
    const grip=new T.Vector3().fromArray(sample('hand_R',t))
    const speed=i===-lead?0:tip.distanceTo(frames.at(-1).tip)*hz
    frames.push({tip,grip,speed})
  }
  return {...cue,frames}
}

function motionFan(parent){
  const geometry=new T.BufferGeometry(),indices=[]
  // A soft fan and a fine detached line along its outer edge.
  const widths=[.62,.965,1,1.055,1.068],gain=[0,.24,1,0,.68]
  const stride=widths.length
  const buffer=()=>new T.BufferAttribute(new Float32Array((segments+1)*stride*3),3).setUsage(T.DynamicDrawUsage)
  const position=buffer(),color=buffer()
  for(let i=0;i<segments;i++)for(const band of [0,1,3]){
    const a=i*stride+band,b=a+stride
    indices.push(a,b,a+1,b,b+1,a+1)
  }
  geometry.setAttribute('position',position).setAttribute('color',color).setIndex(indices)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
  mesh.name='Staff sweep'
  mesh.frustumCulled=false
  mesh.renderOrder=7
  parent.add(mesh)
  const tip=new T.Vector3(),hand=new T.Vector3(),point=new T.Vector3()
  return (frames,age,hue)=>{
    const frame=lead+age*hz
    let peak=0
    for(let i=0;i<=segments;i++){
      const index=Math.max(0,frame-i)
      const low=Math.min(frames.length-2,Math.floor(index))
      const a=frames[low],b=frames[low+1],u=index-low
      tip.lerpVectors(a.tip,b.tip,u)
      hand.lerpVectors(a.grip,b.grip,u)
      const speed=a.speed+(b.speed-a.speed)*u
      const power=smooth(.6,9,speed)*smooth(0,6,index)*(1-i/segments)**1.5*(1-smooth(.02,tail/hz,age))
      peak=Math.max(peak,power)
      for(let j=0;j<stride;j++){
        const k=i*stride+j,value=power*gain[j]
        point.lerpVectors(hand,tip,widths[j]).toArray(position.array,k*3)
        color.setXYZ(k,hue.r*value,hue.g*value,hue.b*value)
      }
    }
    mesh.visible=peak>.002
    position.needsUpdate=color.needsUpdate=mesh.visible
  }
}

export function castWake(root,cues,sample){
  const traces=cues.map(cue=>bake(cue,sample))
  const group=new T.Group()
  group.name='Casting echoes'
  group.visible=false
  group.matrixAutoUpdate=false
  root.add(group)
  const fan=motionFan(group)
  const hue=new T.Color(),white=new T.Color(0xffffff),direction=new T.Vector3()
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true})
  const pulse=new T.Mesh(new T.RingGeometry(.963,1,56,1,0,5.48),material)
  pulse.name='Release arc'
  pulse.renderOrder=8
  group.add(pulse)
  function update(time){
    const cue=traces.find(c=>time>=c.start-lead/hz&&time<c.start+tail/hz)
    group.visible=!!cue
    if(!cue)return
    // Kinematic samples are in stage space. Cancel just this actor's local
    // transform so the afterimage stays behind while the stage can move.
    group.matrix.copy(root.matrix).invert()
    group.matrixWorldNeedsUpdate=true
    const age=time-cue.start
    hue.set(cue.color).lerp(white,.15)
    fan(cue.frames,age,hue)
    pulse.visible=age>0
    if(!pulse.visible)return
    const {tip,grip}=cue.frames[lead]
    const u=age*hz/tail
    direction.subVectors(tip,grip).normalize()
    pulse.position.copy(tip).addScaledVector(direction,.38*u)
    pulse.quaternion.setFromUnitVectors(forward,direction)
    pulse.rotateZ(1.7*u)
    pulse.scale.setScalar((cue.clash?.54:.38)*(.3+1-(1-u)**3))
    material.color.copy(hue).multiplyScalar(1.8)
    material.opacity=smooth(0,.1,u)*(1-smooth(.1,1,u))
  }
  update.group=group
  return update
}
