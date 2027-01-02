import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {buildWeaponMesh} from '../actors/weapons.js'
import {smooth} from '../combat/math.js'
import {sparks,strip} from '../combat/surfaces.js'
import {disposeTree} from '../core/dispose.js'
import {TAU} from './arena.js'
import {temperScythe} from './heroes/equipment.js'
import {scytheFade} from './scythe.js'

const {sin,cos,PI}=Math
const dyes=[0x370c75,0x9720ea,0xe29cff,0xffeeff].map(c=>new T.Color(c))
const moon=[0x460797,0x8233ed,0x60efef,0xfcffff].map(c=>new T.Color(c))

function spectre(root){
  const {group}=buildWeaponMesh('scythe',['#170d4c','#7321db','#e8c1ff'])
  temperScythe(group)
  group.traverse((mesh:RenderNode)=>{
    if(!mesh.material)return
    mesh.material.transparent=true
    mesh.material.depthWrite=false
    mesh.material.emissive.add(dyes[1]).multiplyScalar(.69)
    mesh.material.opacity=.88
    mesh.renderOrder=4
  })
  group.name='Summoned scythe'
  root.add(group)
  return {group,heel:group.getObjectByName('weapon_base'),point:group.getObjectByName('weapon_tip')}
}

export function createScytheFx(parent){
  const root=new T.Group()
  root.name='Soul Scythe'
  parent.add(root)
  const {group:ghost,heel,point:hookTip}=spectre(root)
  const pigment=dyes.map(c=>c.clone())
  const edge=strip(root,pigment,0,52),rim=strip(root,pigment,0,52)
  const core=strip(root,pigment,2,24),whorl=strip(root,pigment,5,32)
  const motes=sparks(root,104)
  const point=new T.Vector3(),dir=new T.Vector3(),anchor=new T.Vector3(),tip=new T.Vector3()
  let range,bearing,sweep,turn,rank,phase,fade

  function height(a){
    return .87+.34*cos(a*1.14+turn*.72)+.16*sin(phase*PI)
  }
  function section(u,a,b){
    const t=(1-u)*sweep,v=bearing+t
    const r=range*(1-.017*sin(t*5))
    const y=height(v),w=Math.pow(u,.82)*(.26+rank*.14)*fade
    b.set(sin(v)*r,y,cos(v)*r)
    a.set(sin(v+t*.07)*r*(1-w),y-.27*u,cos(v+t*.07)*r*(1-w))
  }
  function bevel(u,a,b){
    const v=bearing+(1-u)*sweep
    const y=height(v)+.02,r=range*(1-.017*sin((v-bearing)*5))
    b.set(sin(v)*r,y,cos(v)*r)
    const w=(.14+.09*rank)*u*fade
    a.set(b.x-sin(v)*w,y-.06*u,b.z-cos(v)*w)
  }
  function hook(u,a,b){
    const v=bearing+(1-u)*.62
    const leaf=sin(PI*u)
    const r=range*(.7+.3*u+.135*leaf)
    const y=height(bearing)
    b.set(sin(v)*r,y+.12*leaf,cos(v)*r)
    a.copy(b).multiplyScalar(1-.17*leaf)
    a.y=y-.18*leaf
    a.lerp(anchor,1-smooth(u/.86))
    b.lerp(tip,1-smooth(u/.82))
  }
  function echo(u,a,b){
    const v=bearing+(1-u)*sweep*1.3
    const y=height(v)*.46+.33*sin(v*1.8-9*phase)
    const r=range*(.74+.12*u+.057*cos(v*3))
    b.set(sin(v)*r,y,cos(v)*r)
    a.copy(b).multiplyScalar(1-.05*u)
    a.y-=.13*u
  }
  function scatter(lod){
    motes.clear()
    const n=14+lod*28+14*turn
    for(let i=0;i<n;i++){
      const u=(i*.618034+phase*.47)%1
      const angle=bearing+u*sweep
      const width=sin(i*8063.73)
      const r=range*(.92+width*.13)
      const y=height(angle)+u*(.24+.52*cos(i*83.12))
      const x=sin(angle),z=cos(angle)
      point.set(x*r,y,z*r)
      dir.set(-z+.33*x,width*.34,x+.33*z)
      const gain=Math.pow(1-u,.6)
      motes.emit(point,dir,.012+.028*gain,.12*gain+.09*width*width,pigment[1+i%3],gain*fade*2.7)
    }
    motes.flush()
  }
  function reset(){root.visible=false}
  function sync(run,base,end,lod){
    const g=run.reap
    root.visible=g.active&&!run.cast
    if(!root.visible)return
    root.position.set(run.x,0,run.z)
    const {profile,progress,age}=g
    bearing=g.bearing
    turn=g.turn
    phase=progress
    rank=profile.level/8
    range=profile.range
    sweep=Math.min((progress+turn)*TAU,PI*(1.12+.27*rank))
    fade=1-smooth((age-profile.duration)/scytheFade)
    const gain=fade*(.84+.24*rank+.16*turn)
    for(let i=0;i<4;i++)pigment[i].copy(turn?moon[i]:dyes[i])
    ghost.visible=run.hero.startWeapon!=='aura'||!!run.dash
    if(ghost.visible){
      const theta=bearing+.64
      ghost.position.set(.66*sin(theta),height(bearing),.66*cos(theta))
      ghost.rotation.set(0,theta,PI+.2*sin(phase*TAU),'YXZ')
      ghost.scale.setScalar(Math.max(.01,(range-.66)*.87*fade))
      ghost.updateMatrixWorld(true)
      anchor.setFromMatrixPosition(heel.matrixWorld)
      tip.setFromMatrixPosition(hookTip.matrixWorld)
    }else{
      anchor.copy(base)
      tip.copy(end)
    }
    anchor.sub(root.position)
    tip.sub(root.position)
    edge.draw(age,gain,section)
    rim.draw(age,1.27*gain,bevel)
    core.draw(age,1.34*gain,hook)
    whorl.draw(age,lod?gain*.58:0,echo)
    scatter(lod)
  }
  reset()
  return {sync,reset,dispose:()=>disposeTree(root)}
}
