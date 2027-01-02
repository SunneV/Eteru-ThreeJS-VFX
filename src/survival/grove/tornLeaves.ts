import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {tornFragment,tornVertex} from './shaders.js'

// Leaves knocked off by a blow. A leaf is written once, at the moment it
// comes loose, and the shader carries it from there. The oldest ones make
// room when the arena is full of them.
const LIMIT=360,LIFE=3.4

export function createTornLeaves(root,uniforms){
  const geometry=instancedPlane({width:1,height:1,count:0,attributes:{
    origin:[new Float32Array(4*LIMIT),4,true],fling:[new Float32Array(4*LIMIT),4,true],kind:[new Float32Array(2*LIMIT),2,true]
  }})
  const {origin,fling,kind}=geometry.attributes
  const mesh=new T.Mesh(geometry,fxMaterial({vertex:tornVertex,fragment:tornFragment,side:T.DoubleSide,
    uniforms:{...uniforms,life:{value:LIFE}}}))
  mesh.name='Torn leaves'
  mesh.userData.warmBatch=true
  mesh.frustumCulled=mesh.visible=false
  root.add(mesh)
  let next=0,used=0,first=LIMIT,last=0,latest=-Infinity,seed=1
  // Only looks depend on these numbers, so they stay out of the run's dice.
  const random=()=>((seed=Math.imul(seed,48271)%2147483647)&65535)/65536

  // `count` leaves around a point, thrown along (dx, dz) with some spread.
  function tear(now,x,y,z,spread,dx,dz,power,count,leaves){
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2,r=spread*Math.sqrt(random()),out=.35+random()*.9
      origin.setXYZW(next,x+Math.cos(a)*r,y+(random()-.35)*spread*.8,z+Math.sin(a)*r,now+random()*.07)
      fling.setXYZW(next,(dx*1.5+Math.cos(a)*out)*power,(.5+random()*1.5)*power,(dz*1.5+Math.sin(a)*out)*power,.15+random()*.12)
      kind.setXY(next,leaves,random())
      first=Math.min(first,next)
      last=Math.max(last,next)
      next=(next+1)%LIMIT
      used=Math.min(LIMIT,Math.max(used,next||LIMIT))
    }
    latest=now
  }
  function flush(now){
    if(first<=last)for(const attribute of [origin,fling,kind]){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(first*attribute.itemSize,(last-first+1)*attribute.itemSize)
      attribute.needsUpdate=true
    }
    first=LIMIT
    last=0
    geometry.instanceCount=used
    mesh.visible=used>0&&now-latest<LIFE+.1&&now>=latest-.1
  }
  function clear(){
    next=used=0
    latest=-Infinity
  }
  return {tear,flush,clear}
}
