import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import * as T from 'three'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {stripSegment} from './geometry.js'
import * as passes from './surfaceShaders.js'
import {wake} from './response.js'

const orbitalSet=new Set([34,70,71,72,75,78,97])

export function surfaces(group,r){
  const {sin:S,min,max}=Math,tau=2*Math.PI
  const k=r.variant??0,film=r.style==='cinematic',ink=r.style==='toon',paint=r.style==='stylized',real=r.style==='natural'
  const lod=max(0,min(3,r.lod|0)),steps=[52,38,26,18][lod],detail=lod<2
  const density=r.density??1,U=x=>({value:x})
  const [base,mid,tip]=r.colors.map(c=>new T.Color(c))
  const uni:Record<string,import('three').IUniform>={low:U(base),gold:U(mid),shine:U(tip),now:U(0),periodic:U(r.loop?1:0),phase:U(0),life:U(1),spark:U(new T.Vector3()),force:U(new T.Vector2()),noise:U(r.turbulence??1),mode:U(ink?3:paint?2:real?1:0)}
  const lunar=k===72,orbital=orbitalSet.has(k)
  if(orbital)uni.shadow=U(lunar?1:0)
  wake(group,uni)
  function draw(geometry,{name,order,vertex,fragment,add}){
    const material=fxMaterial({uniforms:uni,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      depthWrite:order===5,blending:add?T.AdditiveBlending:T.NormalBlending,chunks:['sat','hash11_vault'],
      vertex,fragment})
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Vault · '+name;mesh.renderOrder=order;mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  }
  const lines=new T.BufferGeometry(),stone=new T.BufferGeometry()
  const capacity=[8704,7168,6144,5632][lod]
  const triCap=(k===48?[65536,51072,26880,20736]:[45312,38912,26368,23808])[lod]
  const positions=new Float32Array(capacity*6),offset=new Float32Array(capacity*6),amount=new Float32Array(capacity*8),indices=new Uint16Array(capacity*6)
  const verts=new Float32Array(triCap*3),types=new Float32Array(triCap*2)
  function dyn(g,key,arr,n){g.setAttribute(key,new T.BufferAttribute(arr,n).setUsage(T.DynamicDrawUsage))}
  dyn(lines,'position',positions,3);dyn(lines,'tangent3',offset,3);dyn(lines,'amount',amount,4)
  dyn(stone,'position',verts,3);dyn(stone,'shading',types,2)
  for(let i=0;i<capacity;i++)stripSegment(indices,i)
  lines.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage))
  const rays=draw(lines,passes.filigree)
  const relics=draw(stone,passes.relief)
  // Project the same animated relief onto the floor. High surfaces cast a
  // weaker shadow, so a moving link can be seen separating from the ground.
  if(detail){
    draw(stone,passes.shadow)
  }
  const n=Math.max(42,Math.round((film?418:ink?117:243)*density))
  const rng=lcg(r.seed??2701)
  const drift=instancedPlane({count:n,attributes:{props:[Float32Array.from({length:4*n},rng),4]}})
  draw(drift,passes.sparks)

  // Large pearls and moons retain a spherical silhouette at every angle.
  // Their microrelief, eclipsed hemisphere and corona are all seekable.
  let orb,corona
  if(orbital){
    orb=draw(new T.SphereGeometry(1,[80,56,40,28][lod],[48,36,26,18][lod]),passes.globe)
    if(lunar)corona=draw(new T.PlaneGeometry(2,2),passes.halo)
  }
  function globe(p,R){
    orb.position.set(...p);orb.scale.setScalar(R)
    orb.rotation.y=r.loop?tau*uni.phase.value:uni.now.value*.26
    orb.rotation.z=.21*S(uni.now.value)
  }

  const strokes=Object.values(lines.attributes),triangles=Object.values(stone.attributes)
  function upload(points,vertices,firstChanged,lastChanged){
    lines.setDrawRange(0,points*6);stone.setDrawRange(0,vertices)
    if(lastChanged>=firstChanged){
      const start=firstChanged*6,end=(lastChanged+1)*6
      // Several seeks may run between draws. Keep every pending index edit.
      const pending=lines.index.updateRanges[0]
      if(pending){
        const stop=max(end,pending.start+pending.count)
        pending.start=min(start,pending.start)
        pending.count=stop-pending.start
      }else lines.index.addUpdateRange(start,end-start)
      lines.index.needsUpdate=true
    }
    refresh(strokes,points*2);refresh(triangles,vertices)
    rays.visible=points>0;relics.visible=vertices>0
  }
  return {uni,steps,detail,globe,corona,capacity,triCap,lines,stone,positions,offset,amount,indices,verts,types,upload}
}

function refresh(attributes,count){
  if(count===0)return
  for(const attr of attributes){
    const range=attr.updateRanges[0]
    if(range)range.count=count*attr.itemSize
    else attr.addUpdateRange(0,count*attr.itemSize)
    attr.needsUpdate=true
  }
}
