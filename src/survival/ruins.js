import * as T from 'three'
import {SITE_CAPACITY,SHRINE_RADIUS} from './districts.js'
import {ash,crypt,graves,shrine,verge} from './landmarks.js'
import {createEpitaphs} from './epitaphs.js'
import {createRubble} from './rubble.js'
import {createBatch,createModel} from './enemies/batch.js'
import {createMarkers} from './enemies/markers.js'

const stone=0x46546b,dark=0x22273b,light=0x637084,brass=0xb48b52
const lantern=new T.Color(3.2,1.34,.4)
const capacity=SITE_CAPACITY

function spire(m,x,h,z,scale){
  m.box(dark,x,h*.5,z,scale*.76,h,scale*.76)
  for(const s of [-1,1]){
    m.box(stone,x+s*scale*.245,h*.5,z,scale*.18,h,scale*.84)
    m.box(stone,x,h*.5,z+s*scale*.245,scale*.84,h,scale*.18)
  }
  for(const [dy,w,depth,color] of [[.12,1,.24,stone],[.265,.87,.073,light],
    [h-.32,.93,.06,brass],[h-.22,.92,.16,light],[h-.09,1,.15,stone]]){
    m.box(color,x,dy,z,scale*w,depth,scale*w)
  }
  m.part(new T.CylinderGeometry(.13,.62,.3,4),dark,x,h+.13*scale,z,scale,scale,scale,0,Math.PI/4)
  m.part(new T.OctahedronGeometry(.15),lantern,x,h+.39*scale,z,scale,scale*1.6,scale)
  m.part(new T.ConeGeometry(.19,.21,4),brass,x,h+.68*scale,z,scale,scale,scale,0,Math.PI/4)
}

function fence(){
  const m=createModel()
  m.box(dark,0,.24,0,3.22,.5,.5)
  for(let i=0;i<5;i++)m.box(stone,(i-2)*.61,.3,0,.59,.32,.55)
  m.box(light,0,.52,0,3.14,.12,.59)
  for(const x of [-1.32,1.32])spire(m,x,1.54,0,.66)
  for(let i=-3;i<=3;i++){
    const x=i*.28,h=i%2===0?1.39:1.55
    m.box(dark,x,h/2,0,.054,h,.059)
    m.part(new T.OctahedronGeometry(.087),brass,x,h,0,1,2.1,1)
  }
  m.box(stone,0,1.13,0,2.42,.09,.07)
  m.box(brass,0,.89,0,.53,.53,.12,0,Math.PI/4)
  m.box(dark,0,.89,0,.38,.38,.15,0,Math.PI/4)
  m.box(lantern,0,.89,0,.15,.15,.19,0,Math.PI/4)
  return m.build()
}

// Lobby-only architecture, behind the loadout turntable.
export function createArcade(){
  const m=createModel()
  for(let i=-4;i<=4;i++){
    const x=(i+.5)*3.85
    spire(m,x,6.12,-6,1.24)
    if(i===4)break
    for(const s of [-1,1]){
      const mid=x+1.925
      for(let j=0;j<7;j++){
        const a=(j+.5)*.178
        const dx=2.28*Math.cos(a)-.45
        const y=2.66+2.55*Math.sin(a)
        m.box(stone,mid+s*dx,y,-6,.62,.49,.74,0,s*a)
        m.box(brass,mid+s*dx,y,-5.61,.071,.48,.06,0,s*a)
      }
    }
  }
  for(let i=0;i<4;i++){
    m.box(i%2?stone:dark,0,.06+.155*i,-4.5-.43*i,28,.15,1)
  }
  for(const s of [-1,1]){
    spire(m,s*2.08,1.3,-1.62,.65)
    spire(m,s*3.1,2.2,-2.74,.81)
    for(let i=0;i<6;i++)spire(m,s*(6.4+.68*i),4+i*1.1,-10-1.6*i,1.72)
  }
  const mesh=new T.Mesh(m.build(),new T.MeshLambertMaterial({vertexColors:true}))
  mesh.rotation.y=Math.PI/4
  mesh.name='Hall of vows'
  return mesh
}

export function createRuins(root){
  const catalog={gate:fence,graves,ash,shrine,crypt}
  const batches={}
  for(const [id,build] of Object.entries(catalog)){
    batches[id]=createBatch(root,'District · '+id,build(),capacity)
  }
  const marks=createEpitaphs(root),rubble=createRubble(root)
  const plants=createBatch(root,'Lichen and fallen leaves',verge(),capacity)
  const layers=Object.values(batches)
  const ground=createMarkers(root,capacity*5)
  const transform=new T.Object3D()
  const spent=new T.Color(.39,.45,.58),bright=new T.Color(1,1,1)

  function site(run,w,lod,clearance){
    const dx=w.x-run.x,dz=w.z-run.z
    const front=(dx+dz)*.7071,side=Math.abs(dx-dz)*.7071
    const tree=w.site==='ash',well=w.site==='shrine'
    const fade=T.MathUtils.smoothstep(front,0,.68)*
      (1-T.MathUtils.smoothstep(front,w.height*1.14,w.height*1.69))*
      (1-T.MathUtils.smoothstep(side,tree?1.55:.88,tree?2.36:1.88))
    transform.rotation.y=w.turn?Math.PI*.5:0
    transform.position.set(w.x,0,w.z)
    transform.scale.set(1,(1-fade*(tree?.83:.61))*clearance,1)
    const active=well&&!run.spentShrines.has(w.id)
    batches[w.site].put(transform,well&&!active?spent:bright)
    if((w.site==='crypt'||w.site==='graves')&&dx*dx+dz*dz<680)marks.place(w,transform.scale.y,clearance)
    const long=w.hx!==w.hz
    const n=long?3:1
    for(let i=0;i<n;i++){
      const d=long?i-1:0
      ground.put(w.x+(w.turn?0:d),w.z+(w.turn?d:0),long?1.26:tree?2:1.82,0,dark,.91*clearance)
    }
    if(active)ground.put(w.x,w.z,SHRINE_RADIUS/.74,1,0x33e8ed,.67*clearance)
    if(lod===0||dx*dx+dz*dz>(lod===1?150:390))return
    transform.scale.set(long?1.52:1.07,clearance,long?.71:1.02)
    plants.put(transform)
  }

  function sync(run,portrait,lod=2,view){
    for(const w of run.walls){
      if((w.x-run.x)**2+(w.z-run.z)**2>37*37)continue
      if(view&&!view.visible(w.x,w.height*.5,w.z,3.8))continue
      // Ease foreground cover out with the dolly and back with its return.
      // Keep the collision field and every object's world position intact.
      const c=run.arrival
      let clearance=1
      if(c?.blend){
        const x=w.x-c.x,z=w.z-c.z
        const front=x*c.dx+z*c.dz,side=Math.abs(x*c.dz-z*c.dx)
        if(front>0&&side<3.12+Math.max(w.hx,w.hz)){
          clearance=1-T.MathUtils.smoothstep(c.blend,.08,.72)
          if(clearance<.001)continue
        }
      }
      site(run,w,lod,clearance)
    }
    for(const b of layers)b.flush()
    rubble.show(run,lod,view)
    marks.flush()
    plants.flush()
    ground.flush(run.elapsed)
  }
  return {sync}
}
