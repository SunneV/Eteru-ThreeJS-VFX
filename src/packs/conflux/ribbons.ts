import * as T from 'three'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {generate,hash} from './score.js'
import {ribbonPass,peelingPass} from './ribbonShader.js'

// Count each path before allocating the paired ribbon and mist buffers. A
// moving three-point window keeps the tangent calculation in double precision.
function buildPaths(s,lod){
  const paths=[]
  const density=Math.min(1.43,(s.density??1)**.68)
  let vertices=0,indices=0,particles=0
  generate(s,spec=>{
    const segments=[84,66,42,27][lod]+(spec.texture===1?10:0)
    const drops=Math.round((spec.width*1.41+.41)*[36,27,17,12][lod]*density)
    paths.push({...spec,segments,drops})
    vertices+=(segments+1)*2
    indices+=segments*6
    particles+=drops
  })
  return {paths,vertices,indices,particles}
}

export function ribbons(add,s,lod){
  const {paths,vertices,indices,particles}=buildPaths(s,lod)
  const geometry=new T.BufferGeometry()
  function attribute(name,size){
    const attribute=new T.Float32BufferAttribute(vertices*size,size)
    geometry.setAttribute(name,attribute)
    return attribute.array
  }
  const pos=attribute('position',3),tangent=attribute('rail',3),uv=attribute('uv',2)
  const stroke=attribute('stroke',4),clock=attribute('cue',4)
  const Index=vertices>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
  geometry.setIndex(new Index(indices,1))
  const index=geometry.index.array
  const motes=new Float32Array(particles*4),marks=new Float32Array(particles*4),pulses=new Float32Array(particles*4)
  let vertex=0,triangle=0,mote=0
  for(const {color,width,start,reach,hold,end,fn,texture,key,segments,drops} of paths){
    const cue=[start,reach,hold,end]
    const trait=[color,width,texture,key]
    for(let j=0;j<drops;j++){
      const d=hash(j*318.78+key)
      motes.set(fn(d),mote)
      motes[mote+3]=d
      marks[mote]=color
      marks[mote+1]=hash(j+key)
      marks[mote+2]=hash(j+313*key)
      marks[mote+3]=width
      pulses.set(cue,mote)
      mote+=4
    }
    let point=fn(0),left=point
    for(let i=0;i<=segments;i++){
      const right=i<segments?fn((i+1)/segments):point
      const first=vertex
      for(let side=-1;side<=1;side+=2){
        pos.set(point,vertex*3)
        tangent[vertex*3]=right[0]-left[0]
        tangent[vertex*3+1]=right[1]-left[1]
        tangent[vertex*3+2]=right[2]-left[2]
        uv[vertex*2]=i/segments
        uv[vertex*2+1]=side
        stroke.set(trait,vertex*4)
        clock.set(cue,vertex*4)
        vertex++
      }
      if(i){
        index[triangle++]=first-2
        index[triangle++]=first-1
        index[triangle++]=first
        index[triangle++]=first
        index[triangle++]=first-1
        index[triangle++]=first+1
      }
      left=point
      point=right
    }
  }
  add('Counterflow',geometry,ribbonPass,4)
  const spray=instancedPlane({count:particles,attributes:{mote:[motes,4],mark:[marks,4],pulse:[pulses,4]}})
  add('Mist peeling from ribbons',spray,peelingPass,5)
}
