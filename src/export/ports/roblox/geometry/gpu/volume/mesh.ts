import {BufferGeometry,Float32BufferAttribute,IcosahedronGeometry,InstancedBufferGeometry} from 'three'

function geometry(source,xyz,uv,indices){
  const g:BufferGeometry & Partial<Pick<InstancedBufferGeometry,'instanceCount'|'isInstancedBufferGeometry'>>=source.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  for(const [name,attribute] of Object.entries<import('../../../../../../core/renderNode.js').RenderAttribute>(source.attributes)){
    if(attribute.isInstancedBufferAttribute||attribute.data?.isInstancedInterleavedBuffer)g.setAttribute(name,attribute)
  }
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  if(g.isInstancedBufferGeometry)g.instanceCount=source.instanceCount
  return g
}

// Icosahedral directions have no polar pinch. Weld the input UV seams
// before adding layers so each contour is a closed connected surface.
export function lobes(source,levels){
  const xyz=[],uv=[],triangles=[]
  for(const [band,detail] of levels.entries()){
    const ico=new IcosahedronGeometry(1,detail)
    ico.rotateY(band*2.399963).rotateX(band*.754878)
    const coords=ico.attributes.position.array
    const ids=new Map()
    for(let i=0;i<coords.length;i+=3){
      const x=coords[i],y=coords[i+1],z=coords[i+2]
      const key=[x,y,z].map(v=>Math.round(v*1e5)).join('/')
      if(!ids.has(key)){
        ids.set(key,xyz.length/3)
        xyz.push(x,y,z)
        uv.push(band,0)
      }
      triangles.push(ids.get(key))
    }
    ico.dispose()
  }
  return geometry(source,xyz,uv,triangles)
}

// Each band has its own connected surface and a fixed seam throughout
// the take. The field decides the actual radius at each height and angle.
export function shells(source,steps,levels,bands){
  const xyz=[],uv=[],triangles=[]
  for(let b=0;b<bands.length;b++)for(let j=0;j<levels;j++)for(let i=0;i<steps;i++){
    const a=2*Math.PI*(i+b*.381966+j*.36)/steps
    const h=j/(levels-1),k=xyz.length/3
    const next=i===steps-1?k+1-steps:k+1
    xyz.push(Math.cos(a)*bands[b],h,Math.sin(a)*bands[b])
    uv.push(b,h)
    if(j+1<levels)triangles.push(k,k+steps,next,next,k+steps,next+steps)
  }
  return geometry(source,xyz,uv,triangles)
}
