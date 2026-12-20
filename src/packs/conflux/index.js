import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {hash} from './score.js'
import {ribbons} from './ribbons.js'
import {pressurePass,horizonPass} from './impactShader.js'
import {mineralPass} from './mineralShader.js'
import {sprayPass} from './sprayShader.js'

function fracture(add){
  const g=new T.PlaneGeometry(16,16)
  add('Reflected pressure',g,pressurePass,1)
}

// Interlocking crystal planes, hexagonal irregular basalt and ballistically
// thrown chips share a single faceted mesh. The base is exactly y=0.
function minerals(add,s,lod){
  const src=s.sourceMotion,dst=s.reaction
  const p=[]
  const edge=(i,r,h)=>[Math.cos(i*Math.PI/3)*r,h,Math.sin(i*Math.PI/3)*r]
  for(let i=0;i<6;i++){
    const a=edge(i,.74,0),b=edge(i+1,.74,0)
    const c=edge(i,1,.68+hash(i)*.15),d=edge(i+1,1,.68+hash((i+1)%6)*.15)
    p.push(...a,...c,...d,...a,...d,...b,...c,.16,1,.06,...d,...b,0,0,0,...a)
  }
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.computeVertexNormals()
  const data=[]
  function append(type,n){
    for(let i=0;i<n;i++)data.push(type,i/n,hash(i+type*43+(s.seed??s.id)),hash(47*(i+type)+(s.seed??s.id)*.6))
  }
  if(src===1)append(1,13)
  if(src===2)append(2,17)
  if(src===3)append(3,18)
  if(src===6)append(4,6)
  if(dst===1)append(5,25)
  if(dst===6)append(6,8)
  append(0,Math.floor([93,64,43,32][lod]*Math.min(1.45,s.density??1)))
  g.setAttribute('info',new T.InstancedBufferAttribute(new Float32Array(data),4))
  g.instanceCount=data.length/4
  add('Faults and shards',g,mineralPass,3,{blending:T.NormalBlending,depthWrite:true})
}

function spray(add,s,lod){
  const budget=Math.min(1.7,(s.density??1)**.7)
  const amount=Math.max(43,Math.floor([863,592,390,235][lod]*budget))
  const data=new Float32Array(amount*4)
  for(let i=0;i<amount;i++){
    const seed=i+.18*(s.seed??s.id)
    data[i*4]=i<4?i+1:i<amount*.136?5:i<amount*.29?6:7
    data[i*4+1]=hash(seed)
    data[i*4+2]=hash(seed*4.6971)
    data[i*4+3]=hash(seed*1.3812+3)
  }
  const g=instancedPlane({count:amount,attributes:{info:[data,4]}})
  add('Bloom, vapour and ballistic embers',g,sprayPass,6)
}

// A compact absorbing nucleus cuts a silhouette into the intersecting
// ribbons. Its rim closes exactly as the secondary burst is released.
function gravity(add){
  add('Event horizon',new T.PlaneGeometry(2,2),horizonPass,7,{blending:T.NormalBlending})
}

export function conflux(group,r){
  const u=value=>({value}),lod=Math.max(0,Math.min(3,r.lod|0))
  const [cold,hot,light]=r.colors.map(c=>new T.Color(c))
  const {launch,hit,wave,focus}=r.cine
  const uniforms={
    seconds:u(0),phase:u(0),launch:u(launch),hit:u(hit),wave:u(wave),
    hot:u(hot),cold:u(cold),light:u(light),center:u(new T.Vector3(...focus)),
    air:u(new T.Vector2()),salt:u(r.seed??r.id),chaos:u(r.turbulence??1),
    look:u(({cinematic:0,natural:1,stylized:2,toon:3})[r.style]??0),recipe:u(r.sourceMotion),reaction:u(r.reaction)
  }
  function add(name,geometry,shader,order,{blending=T.AdditiveBlending,depthWrite=false}={}){
    const material=fxMaterial({uniforms,chunks:['sat','rot','hash21_g','noise2d','fbm3'],
      ...shader,
      transparent:true,blending,depthWrite,side:T.DoubleSide,forceSinglePass:true})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name;mesh.renderOrder=order;mesh.frustumCulled=false
    group.add(mesh)
  }
  fracture(add)
  minerals(add,r,lod)
  ribbons(add,r,lod)
  spray(add,r,lod)
  if(r.reaction===7)gravity(add)
  return (t,wx=0,wz=0)=>{
    uniforms.seconds.value=t
    uniforms.phase.value=Math.min(1,t/r.duration)
    uniforms.air.value.set(wx,wz)
  }
}
