import {BufferAttribute,BufferGeometry,InstancedBufferGeometry} from 'three'

// Camera-facing emitter grids can have a third or fourth column for
// evaluating the radiance across each stroke. Only accept a single full
// strip with two triangles per cell and an explicitly computed side axis.
export function luminousGrid(src,material){
  const {position,uv,normal,skinWeight}=src.attributes,idx=src.index?.array
  const n=position.count,shader=material.vertexShader
  const stroke=!normal&&shader.includes('vec3 surface(vec2')&&/cross\([^;]+,\s*toEye\)/.test(shader)
  const lance=shader.includes('pos.xy+=normal*width*uv0.y')&&shader.includes('uv0=vec2(u,(uv.y-.5)*2.)')
  if(!idx||!uv||uv.count!==n||skinWeight||src.drawRange.start||
    src.drawRange.count<idx.length||!stroke&&!lance)return null
  for(const columns of [3,4]){
    const h=n/columns
    if(h%1||h<8||idx.length!==6*(columns-1)*(h-1))continue
    for(let i=0;i<idx.length;i+=6){
      const cell=i/6,start=cell+Math.floor(cell/(columns-1))
      let mask=0
      for(let j=i;j<i+6;j++){
        const d=idx[j]-start
        if(d!==0&&d!==1&&d!==columns&&d!==columns+1)return null
        mask+=1<<((d<2?d:2+d-columns)*3)
      }
      if(mask!==1+2*8+2*64+512&&mask!==2+8+64+2*512)return null
    }
    return {ends:[h],rows:false,columns}
  }
  return null
}

// Recognize a two-row plane or disjoint runs of adjacent pairs. Reject
// general indexed meshes, gaps within a run and faces shared across runs.
export function stripLayout(src){
  const n=src.attributes.position.count,w=n/2,index=src.index?.array
  if(n<6||n%2||!index?.length||index.length%6||src.attributes.skinWeight||
    src.drawRange.start||src.drawRange.count<index.length)return null
  // A single row of cylinder, cone or tube quads can have the same indices
  // as a flat band. Preserve a changing normal field and the authored seam.
  const norm=src.attributes.normal
  if(norm){
    const x=norm.getX(0),y=norm.getY(0),z=norm.getZ(0)
    for(let i=1;i<n;i++)if(Math.abs(norm.getX(i)-x)+Math.abs(norm.getY(i)-y)+Math.abs(norm.getZ(i)-z)>.0001)return null
  }
  if(index.length===6*(w-1)&&src.attributes.uv&&index[1]===w){
    const row=[0,w,1,w,w+1,1]
    if(index.every((v,i)=>v===Math.floor(i/6)+row[i%6]))return {ends:[w],rows:true}
  }
  if(index.length>6*(w-1)||index.length<=6*w/2)return null
  const ends=[]
  let last=-2
  for(let j=0;j<index.length;j+=6){
    const first=index[j]
    if(first===last+4&&j)ends.push(first/2)
    else if(first!==last+2)return null
    if(first%2||first+3>=n)return null
    let mask=0
    for(let k=j;k<j+6;k++){
      const x=index[k]-first
      if(x<0||x>3)return null
      mask+=1<<(x*3)
    }
    // The shared diagonal is 1-2 or 0-3. Every station is a contiguous pair.
    if(mask!==1+2*8+2*64+512&&mask!==2+8+64+2*512)return null
    last=first
  }
  if(last+4!==n)return null
  ends.push(w)
  return {ends,rows:false}
}

// Sample all original attributes at the centre, where emissive strokes
// carry most of their visible energy. Keep instance attributes untouched.
export function stripGrid(src,{ends,rows,columns=2}){
  const n=src.attributes.position.count/columns
  const g:BufferGeometry & Partial<Pick<InstancedBufferGeometry,'instanceCount'|'isInstancedBufferGeometry'>>=src.isInstancedBufferGeometry?new InstancedBufferGeometry():new BufferGeometry()
  for(const [name,a] of Object.entries<import('../../../../../core/renderNode.js').RenderAttribute>(src.attributes)){
    if(a.isInstancedBufferAttribute||a.data?.isInstancedInterleavedBuffer){g.setAttribute(name,a);continue}
    const size=a.itemSize,values=new Float32Array(3*n*size)
    for(let i=0;i<n;i++)for(let j=0;j<size;j++){
      const left=a.getComponent(rows?i:columns*i,j),right=a.getComponent(rows?i+n:columns*i+columns-1,j)
      const k=3*i*size+j
      values[k]=left
      values[k+size]=columns===2?(left+right)*.5:(a.getComponent(columns*i+1,j)+a.getComponent(columns*i+columns-2,j))*.5
      values[k+size*2]=right
    }
    g.setAttribute(name,new BufferAttribute(values,size))
  }
  const faces=[]
  let start=0
  for(const end of ends){
    for(let i=start;i<end-1;i++)for(let k=i*3;k<i*3+2;k++)faces.push(k,k+1,k+3,k+3,k+1,k+4)
    start=end
  }
  g.setIndex(faces)
  if(src.isInstancedBufferGeometry)g.instanceCount=src.instanceCount
  return g
}
