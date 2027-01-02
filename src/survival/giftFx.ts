import * as T from 'three'
import {seal,sparks} from '../combat/surfaces.js'
import {smooth} from '../combat/math.js'
import {disposeTree} from '../core/dispose.js'
import {PASSIVES} from './data.js'
import {TAU} from './arena.js'

const up=new T.Vector3(0,1,0),white=new T.Color(1,1,1)
const footprint=new T.Vector3(0,.072,0)
const heading=Math.PI*.25

function crystalHeart(){
  const profile=new T.Shape()
  profile.moveTo(0,-.96)
  profile.bezierCurveTo(-.34,-.61,-1,.01,-1,.41)
  profile.bezierCurveTo(-1,1.08,-.32,1.15,0,.62)
  profile.bezierCurveTo(.32,1.15,1,1.08,1,.41)
  profile.bezierCurveTo(1,.01,.34,-.61,0,-.96)
  return new T.ExtrudeGeometry(profile,{depth:.19,bevelSize:.08,bevelThickness:.14,
    bevelSegments:1,curveSegments:5}).center()
}

// A preview illustrates the passive itself. No strike, shield, dash or
// projectile enters the preview just because it benefits from the stat.
export function createGiftFx(parent){
  const root=new T.Group()
  root.name='Passive attunement'
  parent.add(root)
  const palette=Array.from({length:4},()=>new T.Color())
  const circle=seal(root,palette,1)
  const field=sparks(root,208)
  const p=new T.Vector3(),v=new T.Vector3()
  const gem=new T.MeshStandardMaterial({roughness:.36,metalness:.16,flatShading:true})
  const pose=new T.Object3D()
  function batch(geometry){
    const mesh=new T.InstancedMesh(geometry,gem,24)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.visible=false
    root.add(mesh)
    return mesh
  }
  const heart=batch(crystalHeart())
  const medal=batch(new T.CylinderGeometry(1,1,.28,12).rotateX(Math.PI*.5))
  const armor=batch(new T.CylinderGeometry(1,1,.23,6).rotateX(Math.PI*.5))
  const ring=batch(new T.TorusGeometry(.8,.073,7,32))
  const crystal=batch(new T.OctahedronGeometry(1))
  const shape={vital_heart:heart,gilded_mask:medal,coins:medal,warden_plate:armor,
    iron_band:ring,echo_duplicator:ring,crimson_candelabra:ring}
  let active,last
  function select(id){
    if(active)active.visible=false
    active=shape[id]||crystal
    active.visible=true
    const base=palette[0].set(PASSIVES[id]?.accent||'#ffd15c')
    palette[1].copy(base).multiplyScalar(1.34)
    palette[2].copy(base).lerp(white,.33)
    palette[3].copy(white)
    gem.color.copy(base).multiplyScalar(.93)
    gem.emissive.copy(base).multiplyScalar(.38)
    last=id
  }
  function put(x,y,z,s,sy=s,tilt=0,yaw=heading,roll=0){
    pose.position.set(x,y,z)
    pose.rotation.set(tilt,yaw,roll,'YXZ')
    pose.scale.set(s,sy,s)
    pose.updateMatrix()
    active.setMatrixAt(active.count++,pose.matrix)
  }
  function vitality(t,beat){
    put(0,2.77+.069*Math.sin(t*3.1),0,.29+.078*beat,undefined,-.27,heading+Math.sin(t*2.7)*.34)
    for(let i=0;i<8;i++){
      const u=(i*.382+.43*t)%1
      const a=i*2.4+t*.58,r=.9+.28*Math.sin(u*Math.PI)
      const s=.109*Math.sin(u*Math.PI)
      p.set(Math.cos(a)*r,u*2.18+.09,Math.sin(a)*r)
      field.emit(p,up,s*.37,s,palette[1],1.85)
      field.emit(p,v.set(1,0,-1),s*.37,s,palette[2],1.32)
    }
  }
  function tokens(id,t,beat){
    const echo=id==='echo_duplicator',focus=id==='crimson_candelabra'
    if(active===ring){
      const size=focus?1.32-.46*Math.cos(t*3.9):1.24
      for(let i=0;i<(echo?2:1);i++){
        const d=echo?(i-.5)*.84:.0
        put(d,.52+.12*Math.sin(t*3.6),-d,size,size,Math.PI*.5+.24*Math.cos(t*2.5+i*3),t,.08)
      }
    }else if(active===armor){
      for(let i=0;i<7;i++){
        const a=i*TAU/7+t*.62
        put(Math.sin(a)*1.24,.89+.34*Math.cos(2*a+t*2),Math.cos(a)*1.24,.32,.41,.06,a)
      }
    }else if(id==='silver_wings'){
      for(const sign of [-1,1])for(let i=0;i<6;i++){
        const a=i*.125+.18*Math.cos(t*3.5)
        const d=sign*(1.07-i*.098)
        put(d,1.12+.79*Math.cos(a)-.11*i,-d,.083,.73-i*.058,0,heading,sign*(a-1.24))
      }
    }else if(id==='lucky_clover'){
      for(let i=0;i<4;i++){
        const a=i*TAU*.25+.1*Math.sin(t*2.1),d=Math.cos(a)*.143
        put(d,2.7+.2*Math.sin(a),-d,.144,.211,-.17,heading,a-Math.PI*.5)
      }
    }else{
      const coin=active===medal,pull=id==='soul_magnet',swift=id==='quick_tome'
      const n=coin?11:swift?12:9
      for(let i=0;i<n;i++){
        const u=(t*.59+i*.382)%1,a=i*TAU/n+t*(swift?4.7:1.28)
        const r=pull?2.36*(1-smooth(u))+.21:1.23+.22*beat
        const height=swift?.73+.21*Math.sin(a*2):pull?.43+u*.36:.16+2.35*u
        const s=(coin?.165:swift?.069:.118)*(swift?1:Math.sin(u*Math.PI))
        put(Math.sin(a)*r,height,Math.cos(a)*r,s,coin?s:2.1*s,-.22,coin?t*4.8+i:heading,swift?a:0)
      }
    }
  }
  function sync(run,lod){
    const id=run.gift
    root.visible=!!id
    if(!id)return
    if(id!==last)select(id)
    field.clear()
    active.count=0
    const t=run.elapsed,beat=(.5+.5*Math.cos(t*5.4))**4
    circle(footprint,up,1.6+.16*beat,.62+.29*beat,t)
    if(id==='vital_heart')vitality(t,beat)
    else tokens(id,t,beat)
    active.instanceMatrix.needsUpdate=true
    const n=24+lod*25
    for(let i=0;i<n;i++){
      const u=(.59*t+i*.618)%1
      const a=i*2.4+t+u*1.41
      const r=(.8+(i*.482)%1)*(id==='soul_magnet'?1.5-u:1-u*.31)
      p.set(r*Math.cos(a),.12+u*2.72,r*Math.sin(a))
      v.set(-.42*Math.sin(a),1,.42*Math.cos(a))
      field.emit(p,v,.016,.047+.05*beat,palette[1+i%3],1.5*Math.sin(Math.PI*u))
    }
    field.flush()
  }
  function reset(){root.visible=false}
  reset()
  return {sync,reset,dispose:()=>disposeTree(root)}
}
