import {clamp} from './load.js'

// Each connected blade is one brush stroke. Keep the same UV tile on both
// sides of a triangle and on both halves of a split layer.
function components(geometry){
  if(geometry.isInstancedBufferGeometry)return i=>i>>2
  const parent=Uint32Array.from({length:geometry.attributes.position.count},(_,i)=>i)
  function find(i){
    while(parent[i]!==i)i=parent[i]=parent[parent[i]]
    return i
  }
  const index=geometry.index.array
  for(let i=0;i<index.length;i+=3){
    const p=find(index[i])
    parent[find(index[i+1])]=p
    parent[find(index[i+2])]=p
  }
  return find
}

function corners(points){
  const values=new Float32Array(12)
  for(let i=0;i<4;i++){
    const offset=i*3
    let weight=0
    for(const {uv,color} of points){
      const w=(i&1?uv.x:1-uv.x)*(i&2?uv.y:1-uv.y)
      weight+=w
      values[offset]+=w*color.x
      values[offset+1]+=w*color.y
      values[offset+2]+=w*color.z
    }
    if(weight)for(let k=0;k<3;k++)values[offset+k]/=weight
    else points[0].color.toArray(values,offset)
  }
  return {points,values}
}

// Median cut over the colour gradients within each species of brush.
// Frequent colours get more tiles, rare flowers retain their own stencil.
function bucket(template,list){
  const low=new Float32Array(12).fill(1),high=new Float32Array(12)
  for(const {values} of list)for(let i=0;i<12;i++){
    low[i]=Math.min(low[i],values[i])
    high[i]=Math.max(high[i],values[i])
  }
  let axis=0,range=0
  for(let i=0;i<12;i++)if(high[i]-low[i]>range){
    axis=i
    range=high[i]-low[i]
  }
  return {axis,template,list,score:range<.049?0:range*Math.pow(list.length,.32)}
}

function swatches(vertices,geometry,capacity){
  const root=components(geometry),pieces=new Map(),templates=new Map()
  vertices.forEach((v,i)=>{
    const id=root(i)
    if(!pieces.has(id))pieces.set(id,[])
    pieces.get(id).push(v)
  })
  for(const points of pieces.values()){
    const key=points[0].shape
    if(!templates.has(key))templates.set(key,[])
    templates.get(key).push(corners(points))
  }
  const result=Array.from(templates,([t,list])=>bucket(t,list))
  while(result.length<capacity){
    let best=0
    for(let i=1;i<result.length;i++)if(result[i].score>result[best].score)best=i
    const {template,list,axis,score}=result[best]
    if(!score)break
    list.sort((a,b)=>a.values[axis]-b.values[axis])
    const b=list.splice(list.length>>1)
    result[best]=bucket(template,list)
    result.push(bucket(template,b))
  }
  return {result,stamps:[...templates.keys()]}
}

function sample(data,at,map,rect,side){
  const [x,y,w,h]=rect,n=map.width
  const step=Math.max(1,Math.floor(w/side))
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const ox=x+Math.min(w-step,Math.floor(clamp((i-1)/(side-3))*w))
    const oy=y+Math.min(h-step,Math.floor(clamp((j-1)/(side-3))*h))
    let covered=0,total=0
    for(let a=0;a<step;a++)for(let b=0;b<step;b++){
      const v=map.pixels[(oy+a)*n+ox+b]
      covered+=Number(v>0)
      total+=v
    }
    data[at++]=covered>=.37*step*step?Math.round(total/covered):0
  }
}

// A transparent MeshPart sorts whole objects, exposing rear leaves. Opaque
// cutouts with SurfaceAppearance write real depth, but bypass vertex ink.
// Store each stencil once and tint its copies from four colour stops on load.
export function colorAtlas(geometry,vertices,map){
  const crown=geometry.isInstancedBufferGeometry
  const side=crown?128:96
  const {result,stamps}=swatches(vertices,geometry,crown?64:36)
  const columns=Math.ceil(Math.sqrt(result.length))
  const width=columns*side,height=Math.ceil(result.length/columns)*side
  const pixels=new Uint8Array(stamps.length*side*side+result.length*13)
  let at=0
  for(const rect of stamps){
    sample(pixels,at,map,rect,side)
    at+=side*side
  }
  for(const [i,{template,list}] of result.entries()){
    const x=i%columns*side,y=Math.floor(i/columns)*side,mean=new Float32Array(12)
    pixels[at++]=stamps.indexOf(template)
    for(const {points,values} of list){
      for(let j=0;j<12;j++)mean[j]+=values[j]
      for(const {uv} of points)uv.set((x+1.5+uv.x*(side-3))/width,(y+1.5+uv.y*(side-3))/height)
    }
    for(const v of mean)pixels[at++]=Math.round(255*clamp(v/list.length))
  }
  return {width,height,pixels,side,stamps:stamps.length,tiles:result.length}
}
