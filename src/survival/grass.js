import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {uploadChanged} from '../combat/uploads.js'
import {grassFragment,grassVertex,PACKED_ROOTS,ROOT_GAP,TILE_CELLS} from './grassShader.js'
import {createTracks} from './tracks.js'

// The last two lattices share a single-triangle blade and a draw call.
export const meadowRadii=[[0,11,21,36],[7,15,28,46],[11.3,21,34,58]]
const width=[1.54,1.15,1]
// Joints of a blade per sheet. On a phone a blade is one or two pixels wide
// and nobody sees it bend.
const JOINTS=[4,2,1],PHONE_JOINTS=[2,1,1]

// All roots of a tile in one mesh, numbered in z. A GPU fills its vertex
// batches from one instance at a time, so an instance per blade would leave
// them nearly empty.
function makeTile(segments,roots){
  const vertices=[],indices=[],size=segments*2+1
  for(let root=0;root<roots;root++){
    for(let i=0;i<segments;i++){
      const j=root*size+i*2,t=i/segments
      vertices.push(-1,t,root,1,t,root)
      indices.push(j,j+1,j+2)
      if(i+1<segments)indices.push(j+2,j+1,j+3)
    }
    vertices.push(0,1,root)
  }
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.instanceCount=0
  return geometry
}

// One instanced draw per nested grid. Only visible tiles enter the instance
// buffer.
function createSheet(parent,uniforms,flow,index,joints){
  const rings=index===2?[2,3]:[index]
  const capacity=rings.reduce((n,i)=>{
    const tiles=Math.ceil(meadowRadii[2][i]/(ROOT_GAP*TILE_CELLS*2**i))+1
    return n+(2*tiles+1)**2
  },0)
  const roots=index<2?PACKED_ROOTS:TILE_CELLS**2
  const origin=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4)
  origin.setUsage(T.DynamicDrawUsage)
  const geometry=makeTile(joints[index],roots)
  geometry.setAttribute('tileOrigin',origin)
  const mat=fxMaterial({
    uniforms:{...uniforms,...flow},
    defines:{MIST_FLOW:!!flow,PACKED_ROOTS:index<2},vertexChunks:['hash21_a','noise2d'],
    vertex:grassVertex,fragment:grassFragment,side:T.DoubleSide,depthWrite:false
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Meadow clipmap '+index
  mesh.frustumCulled=false
  // Keep the depth buffer available for ground warnings and range markings.
  mesh.renderOrder=5-index
  parent.add(mesh)
  function sync(x,z,lod,view){
    let used=0
    for(const ring of rings){
      const r=lod<0?0:meadowRadii[lod][ring]
      if(!r)continue
      const step=2**ring,tileSize=ROOT_GAP*TILE_CELLS*step
      const size=Math.ceil(r/tileSize)+1
      const cx=Math.floor(x/tileSize),cz=Math.floor(z/tileSize)
      const limit=(r+tileSize*.71+.1)**2
      for(let j=cz-size;j<=cz+size;j++){
        const tz=(j+.5)*tileSize
        for(let i=cx-size;i<=cx+size;i++){
          const tx=(i+.5)*tileSize
          if((tx-x)**2+(tz-z)**2>limit||view&&!view.visible(tx,.28,tz,tileSize*.71+.69))continue
          origin.setXYZW(used++,i*TILE_CELLS,j*TILE_CELLS,step,r)
        }
      }
    }
    uploadChanged(origin,used)
    geometry.instanceCount=used
    mesh.visible=used>0
  }
  return {sync}
}

export function createMeadow(parent,field,flow,phone=false){
  const play=createTracks()
  let preview,tracks=play
  const contactField={value:tracks.texture},seconds={value:0},lodScale={value:1}
  const uniforms={...field,contactField,seconds,lodScale}
  const levels=Array.from({length:3},(_,i)=>createSheet(parent,uniforms,flow,i,phone?PHONE_JOINTS:JOINTS))
  function update(run,lod,portrait,view){
    seconds.value=run.airTime
    lodScale.value=width[lod]
    if(!portrait)tracks.update(run,lod)
    for(const level of levels)level.sync(run.x,run.z,portrait?-1:lod,view)
  }
  function reset(mode='play'){
    const returning=mode==='play'&&tracks===preview
    tracks=mode==='preview'?preview??=createTracks():play
    if(!returning)tracks.clear()
    contactField.value=tracks.texture
  }
  function dispose(){
    play.dispose()
    preview?.dispose()
  }
  return {contact:contactField,reset,update,dispose}
}
