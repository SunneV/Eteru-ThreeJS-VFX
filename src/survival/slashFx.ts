import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {smooth} from '../combat/math.js'
import {sparks,strip} from '../combat/surfaces.js'
import {swingFraction} from './swings.js'
import {stroke} from './slashFx/stroke.js'
import {temperBlade} from './slashFx/temper.js'
import {physicalWake} from './slashFx/wake.js'

const capacity=6

// Only the newest attack owns the sword sockets. Older cuts can finish
// their follow-through without being dragged back to the new hand pose.
function weaponLight(root,emit){
  const blade=temperBlade()
  const aura=strip(root,blade.colors,0,24)
  const wake=physicalWake(root,blade.colors,emit)
  aura.mesh.name='Live sword edge'
  const grip=new T.Vector3(),point=new T.Vector3(),edge=new T.Vector3()
  const across=new T.Vector3(),axis=new T.Vector3(),center=new T.Vector3()
  let width,reach
  function section(u,a,b){
    const t=Math.min(1,u*(1+reach))
    center.lerpVectors(grip,point,t)
    if(t===1&&reach)center.lerp(edge,(u*(1+reach)-1)/reach)
    const w=width*Math.sin(Math.PI*u)**.5
    a.copy(center).addScaledVector(across,-w)
    b.copy(center).addScaledVector(across,w)
  }
  return (swing,head,base,tip,origin,lod)=>{
    aura.mesh.visible=false
    if(!swing||!base||!tip)return wake(null)
    const phase=swing.age/swing.profile.swingDuration
    const glow=smooth(phase/.34)*(1-smooth((phase-.6)/.2))
    blade.set(swing.profile)
    grip.subVectors(base,origin)
    point.subVectors(tip,origin)
    wake(swing,grip,point,lod)
    if(!glow)return
    axis.subVectors(point,grip)
    if(axis.lengthSq()<.001)return
    axis.normalize()
    across.set(axis.z,0,-axis.x)
    if(across.lengthSq()<.01)across.set(1,0,0)
    across.normalize()
    reach=0
    if(head&&phase<.64){
      center.subVectors(head,point).normalize()
      if(center.dot(axis)>.42){
        reach=.53*smooth((center.dot(axis)-.42)/.26)
        edge.copy(point).lerp(head,Math.min(1,reach*2))
      }
    }
    const gain=glow*blade.energy
    width=(.048+.036*blade.level)*Math.sqrt(swing.profile.sizeMult)
    aura.draw(swing.age,gain,section)
    emit(point,axis,width*.54,.32,blade.colors[3],gain*2.7)
    if(lod>0)emit(point,across,width*.34,.24,blade.colors[2],gain*2.3)
  }
}

export function createSlashFx(parent){
  const root=new T.Group()
  root.name='Eteru Slash'
  parent.add(root)
  const pool=sparks(root,768)
  const light=weaponLight(root,pool.emit)
  const slots=Array.from({length:capacity},()=>{
    const blade=temperBlade()
    return {blade,cut:stroke(root,blade,pool.emit),echo:stroke(root,blade,pool.emit)}
  })
  let disposed=false
  function reset(){
    root.visible=false
    pool.clear()
    pool.flush()
    for(const slot of slots)slot.cut.root.visible=slot.echo.root.visible=false
  }
  reset()
  function sync(run,base,tip,lod=2){
    if(disposed)return
    if(!run.swings.length){
      if(root.visible)reset()
      return
    }
    root.visible=true
    root.position.set(run.x,0,run.z)
    pool.clear()
    let newest,head,active=0
    for(let i=0;i<capacity;i++){
      const swing=run.swings[i]
      if(!swing||swing.age<0||swing.age>=swing.profile.swingDuration)continue
      active++
      if(!newest||swing.age<newest.age)newest=swing
    }
    const density=1/Math.sqrt(1+Math.max(0,active-1)*.52)
    for(let i=0;i<capacity;i++){
      const {blade,cut,echo}=slots[i]
      const swing=run.swings[i]
      cut.root.visible=echo.root.visible=false
      if(!swing||swing.age<0||swing.age>=swing.profile.swingDuration)continue
      const phase=swing.age/swing.profile.swingDuration
      const progress=swingFraction(swing)
      const fade=smooth(progress/.18)*(1-smooth((phase-.67)/.33))*density
      if(fade>.001){
        const detail=active>3&&swing!==newest?0:lod
        blade.set(swing.profile)
        cut.sample(swing,progress,fade,detail)
        if(swing.pattern.cross||swing.pattern.overhead)echo.sample(swing,progress,fade,detail,true)
      }
      if(swing===newest){
        head=cut.root.visible?(swing.pattern.overhead?echo:cut).head:null
      }
    }
    light(newest,head,base,tip,root.position,lod)
    pool.flush()
  }
  function dispose(){
    if(disposed)return
    disposed=true
    disposeTree(root)
  }
  return {sync,reset,dispose}
}
