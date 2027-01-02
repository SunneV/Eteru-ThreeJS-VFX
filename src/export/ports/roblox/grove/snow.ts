import {smooth} from './load.js'

// Clip the original snow shells at the shader's coverage threshold.
// Adjacent triangles reuse each crossing. Rounding the lip hides the
// straight intersection of a shelf with the needles beneath it.
export function snowRim(geometry,read,height){
  const n=geometry.attributes.position.count
  const points=Array.from({length:n},(_,i)=>read(i)),index=geometry.index.array
  const margin=points.map(({at:p,cover})=>{
    const a=31.7/height,b=93.4/height
    const fleck=Math.sin(p.x*a+p.y*b)*Math.cos(p.z*b-p.x*a)
    return cover+.09*fleck*smooth(0,.32,cover)-.54
  })
  const crossings=new Map(),faces=[]
  function cut(i,j){
    const key=Math.min(i,j)*n+Math.max(i,j)
    if(crossings.has(key))return crossings.get(key)
    const a=points[i],b=points[j],t=margin[i]/(margin[i]-margin[j])
    const v={...a}
    for(const k of ['at','normal','tint','uv','rig','color'])v[k]=a[k].clone().lerp(b[k],t)
    v.flex=a.flex+t*(b.flex-a.flex)
    v.cover=a.cover+t*(b.cover-a.cover)
    v.at.y-=height*.0032
    v.normal.y-=.53;v.normal.normalize()
    const id=points.push(v)-1
    crossings.set(key,id)
    return id
  }
  for(let f=0;f<index.length;f+=3){
    const ids=[]
    for(let k=0;k<3;k++){
      const i=index[f+k],j=index[f+(k+1)%3]
      if(margin[i]>0)ids.push(i)
      if((margin[i]>0)!==(margin[j]>0))ids.push(cut(i,j))
    }
    if(ids.length>=3)faces.push(ids[0],ids[1],ids[2])
    if(ids.length===4)faces.push(ids[0],ids[2],ids[3])
  }
  return {faces,point:i=>points[i]}
}
