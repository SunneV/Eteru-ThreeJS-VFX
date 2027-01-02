import {fixed} from '../structure/load.js'
import {BufferGeometry,CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three'
import {mulberry32} from '../../../../core/rng.js'
import {partSeed} from '../../../../core/formKit/grove.js'

export const vec=a=>new Vector3(...a)
export const up=new Vector3(0,1,0)
export const tau=Math.PI*2
export const ink=(color?)=>color?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255):[-1,0,0]
export const clamp=x=>Math.max(0,Math.min(1,x))
export const stream=(seed,i)=>mulberry32(partSeed(seed,i))

// Merge the geometry of a whole plant into a few material passes.
export function surface(){
  const p=[],n=[],tex=[],paint=[],tint=[],index=[],rig=[]
  function point(at,normal,u,v,kind,shade,flex,load,rgb,support=fixed){
    p.push(at.x,at.y,at.z)
    n.push(normal.x,normal.y,normal.z)
    tex.push(u,v)
    paint.push(kind,shade,flex,load)
    tint.push(...rgb)
    rig.push(...support)
    return p.length/3-1
  }
  function quad(a,b,c,d){index.push(a,b,c,c,b,d)}
  function stitch(at,stride){
    if(at>=stride)quad(at-stride-1,at-stride,at-1,at)
  }
  function build(){
    if(!index.length)return null
    const g=new BufferGeometry()
    for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',tex,2],['pigment',paint,4],['tint',tint,3],['elastic',rig,4]] as const){
      g.setAttribute(name,new Float32BufferAttribute(data,size))
    }
    g.setIndex(index)
    return g
  }
  return {point,quad,stitch,build,triangle:(a,b,c)=>index.push(a,b,c)}
}

export function tangent(axis){
  return Math.abs(axis.y)<.96
    ?new Vector3(axis.z,0,-axis.x).normalize()
    :new Vector3(axis.y,-axis.x,0).normalize()
}

// Parallel transport keeps a curling frond from flipping at the crest.
// Each knot retains its exact position so that forks remain attached.
export function samplePath(path,n,side?){
  const curve=new CatmullRomCurve3(path.map(vec))
  const points=Array.from({length:n+1},(_,i)=>curve.getPoint(i/n))
  let cross=side?vec(side):null
  return points.map((at,i)=>{
    const axis=points[Math.min(n,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    if(axis.lengthSq()<.5)axis.copy(up)
    if(cross)cross=cross.clone().addScaledVector(axis,-cross.dot(axis))
    if(!cross||cross.lengthSq()<1e-6)cross=tangent(axis)
    cross.normalize()
    const face=new Vector3().crossVectors(cross,axis)
    const result={at,axis,cross,face,t:i/n}
    return result as typeof result & {weight?:number[],rig?:number[]}
  })
}
