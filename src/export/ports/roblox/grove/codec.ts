import {Box3,Vector3} from 'three'

// One static copy of each surface. Geometry, byte pigments, local normals,
// UV and four bone influences occupy 24 bytes, independent of clip length.
const STRIDE=24
function writeVertex(view,offset,v,mid,step,uv){
  const put=(n,value)=>view.setInt16(offset+n,Math.round(value),true)
  for(let i=0;i<3;i++){
    put(2*i,(v.at.getComponent(i)-mid.getComponent(i))/step)
    view.setUint8(offset+6+i,Math.round(v.color.getComponent(i)*255))
    view.setInt8(offset+9+i,Math.round(v.normal.getComponent(i)*127))
  }
  put(12,v.uv.x*uv);put(14,v.uv.y*uv)
  let left=255
  for(let i=0;i<v.weights.length;i++){
    const [bone,weight]=v.weights[i],n=i+1===v.weights.length?left:Math.min(left,Math.round(255*weight))
    view.setUint8(offset+16+i,bone)
    view.setUint8(offset+20+i,n)
    left-=n
  }
  if(!v.weights.length)view.setUint8(offset+20,255)
}

export function pack({parts,maps,box,motion,air,reduced},spec){
  const textures=maps.map(({width,height,side=0,stamps=0,tiles=0})=>({width,height,side,stamps,tiles}))
  const texels=maps.reduce((n,m)=>n+m.pixels.length,0)
  const vertices=parts.reduce((n,p)=>n+p.points.length,0)
  const triangles=parts.reduce((n,p)=>n+p.faces.length/3,0)
  const bytes=texels+vertices*STRIDE+triangles*6+motion.data.length+(air?.info.bytes??0)
  const stream=new Uint8Array(bytes),view=new DataView(stream.buffer)
  let offset=0
  for(const {pixels} of maps){stream.set(pixels,offset);offset+=pixels.length}
  const layers=parts.map(({name,map,points,faces})=>{
    const bounds=new Box3()
    for(const v of points)bounds.expandByPoint(v.at)
    const center=bounds.getCenter(new Vector3())
    const step=Math.max(...bounds.getSize(new Vector3()).toArray())/65520
    const uv=name==='Wood'||name==='Cliff'?4096:32760
    if(!Number.isFinite(step)||step<=0)throw Error('Invalid plant layer '+name)
    for(const v of points){
      writeVertex(view,offset,v,center,step,uv)
      offset+=STRIDE
    }
    for(const i of faces){view.setUint16(offset,i,true);offset+=2}
    const skinned=points.some(v=>v.weights.length>0)
    return {name,map,center:center.toArray(),step,uv,skinned,vertices:points.length,triangles:faces.length/3}
  })
  stream.set(motion.data,offset)
  const motionOffset=offset
  offset+=motion.data.length
  if(air)for(const data of air.sequence){stream.set(data,offset);offset+=data.length}
  if(offset!==bytes)throw Error('Unexpected plant data length')
  return {stream,spec:{...spec,box,layers,textures,vertices,triangles,bytes,reduced,
    tracks:motion.tracks,motionStep:motion.step,motionOffset,drift:air?.info??null}}
}
