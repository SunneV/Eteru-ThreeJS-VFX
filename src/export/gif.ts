// GIF89a. Each complete frame is compressed immediately. The recorder retains
// only encoded chunks, an index plane and reusable work buffers between calls.
const extent=33,plane=extent*extent,cells=plane*extent
const bin=(r,g,b)=>((r>>3)+1)*plane+((g>>3)+1)*extent+(b>>3)+1

// Three 1D cumulative sums form a summed-volume table. Box limits use
// half-open intervals on the 5-bit lattice with a zero guard at each axis.
function integrate(field){
  for(let i=1;i<extent;i++){
    for(let j=1;j<extent;j++){
      const row=plane*i+extent*j
      let line=0
      for(let k=row+1;k<row+extent;k++){
        line+=field[k]
        field[k]=line+field[k-extent]+field[k-plane]-field[k-plane-extent]
      }
    }
  }
}
function sum(f,lo,hi){
  const ll=lo[0]*plane+lo[1]*extent,lh=lo[0]*plane+hi[1]*extent
  const hl=hi[0]*plane+lo[1]*extent,hh=hi[0]*plane+hi[1]*extent
  const a=lo[2],b=hi[2]
  return f[hh+b]-f[hh+a]-f[hl+b]+f[hl+a]-f[lh+b]+f[lh+a]+f[ll+b]-f[ll+a]
}
const norm=(r,g,b)=>2*r*r+3*g*g+b*b

// Rank the actual error reduction at every possible plane, with extra
// weight on greens. Only the two children of the winning cut need rescoring.
function analyze([count,red,green,blue],lo,hi){
  const n=sum(count,lo,hi),r=sum(red,lo,hi),g=sum(green,lo,hi),b=sum(blue,lo,hi)
  let gain=0,axis=0,cut=0
  for(let d=0;d<3;d++){
    const end=hi[d]
    for(let position=lo[d]+1;position<end;position++){
      hi[d]=position
      const w=sum(count,lo,hi)
      if(!w||w===n)continue
      const x=sum(red,lo,hi),y=sum(green,lo,hi),z=sum(blue,lo,hi)
      const score=norm(x*n-r*w,y*n-g*w,z*n-b*w)/(w*(n-w)*n)
      if(score>gain){gain=score;axis=d;cut=position}
    }
    hi[d]=end
  }
  return {lo,hi,gain,axis,cut,r:Math.round(r/n),g:Math.round(g/n),b:Math.round(b/n)}
}
function palette(work,rgba,table,first){
  const {fields}=work
  const [count,red,green,blue]=fields
  for(const f of fields)f.fill(0)
  for(let i=0;i<rgba.length;i+=4){
    if(first&&rgba[i+3]<128)continue
    const r=rgba[i],g=rgba[i+1],b=rgba[i+2],key=bin(r,g,b)
    count[key]++;red[key]+=r;green[key]+=g;blue[key]+=b
  }
  for(const f of fields)integrate(f)
  const boxes=[analyze(fields,[0,0,0],[32,32,32])]
  while(boxes.length<256-first){
    let best=0
    for(let i=1;i<boxes.length;i++)if(boxes[i].gain>boxes[best].gain)best=i
    const {lo,hi,axis,cut,gain}=boxes[best]
    if(gain===0)break
    const left=hi.slice(),right=lo.slice()
    left[axis]=right[axis]=cut
    boxes[best]=analyze(fields,lo,left)
    boxes.push(analyze(fields,right,hi))
  }
  for(let i=0;i<boxes.length;i++){
    const c=boxes[i],p=(first+i)*3
    table[p]=c.r;table[p+1]=c.g;table[p+2]=c.b
  }
  return boxes.length+first
}

// Squared distance to a bin centre is separable. Each table row covers
// the whole palette. Half-integer centres are exact in Float32 here.
function paletteDistances(work,table,first,used){
  const costs=work.costs??=new Float32Array(3*32*256)
  for(let bin=0;bin<32;bin++){
    const value=bin*8+3.5
    for(let i=first;i<used;i++){
      const index=bin*256+i,j=i*3
      costs[index]=2*(value-table[j])**2
      costs[index+8192]=3*(value-table[j+1])**2
      costs[index+16384]=(value-table[j+2])**2
    }
  }
  return costs
}
function nearest(costs,first,used,r,g,b){
  const red=(r>>3)*256,green=(g>>3)*256+8192,blue=(b>>3)*256+16384
  let distance=Infinity,best=first
  for(let i=first;i<used;i++){
    const score=costs[red+i]+costs[green+i]+costs[blue+i]
    if(score<distance){best=i;distance=score}
  }
  return best
}

// A bounded serpentine error diffuser keeps gradients in smoke and halos.
// Transparent texels absorb residuals, keeping distant sparks independent.
function reduce(work,rgba,table,first,used){
  const {indices,cache,errors,width,height}=work
  const costs=paletteDistances(work,table,first,used)
  cache.fill(-1);errors.fill(0)
  const pitch=(width+2)*3
  for(let y=0;y<height;y++){
    const dir=(y&1)?-1:1,step=dir*3,start=(y&1)?width-1:0
    const row=(y&1)*pitch,below=pitch-row
    errors.fill(0,below,below+pitch)
    let e0=0,e1=0,e2=0
    for(let x=start;x>=0&&x<width;x+=dir){
      const offset=y*width+x,p=offset*4,k=(x+1)*3
      if(first&&rgba[p+3]<128){indices[offset]=0;e0=e1=e2=0;continue}
      const r=Math.max(0,Math.min(255,Math.round(rgba[p]+errors[row+k]+e0)))
      const g=Math.max(0,Math.min(255,Math.round(rgba[p+1]+errors[row+k+1]+e1)))
      const b=Math.max(0,Math.min(255,Math.round(rgba[p+2]+errors[row+k+2]+e2)))
      const key=bin(r,g,b)
      let chosen=cache[key]
      if(chosen<0)cache[key]=chosen=nearest(costs,first,used,r,g,b)
      indices[offset]=chosen
      const c=3*chosen
      e0=Math.min(24,Math.max(-24,r-table[c]))*.053
      e1=Math.min(24,Math.max(-24,g-table[c+1]))*.053
      e2=Math.min(24,Math.max(-24,b-table[c+2]))*.053
      const n=below+k
      errors[n-step]+=3*e0;errors[n-step+1]+=3*e1;errors[n-step+2]+=3*e2
      errors[n]+=5*e0;errors[n+1]+=5*e1;errors[n+2]+=5*e2
      errors[n+step]+=e0;errors[n+step+1]+=e1;errors[n+step+2]+=e2
      e0*=7;e1*=7;e2*=7
    }
  }
}
function quantize(work,rgba,table,first){
  // Preserve small palettes exactly, including distinct nearly-black tones.
  const seen=new Map()
  let used=first
  for(let p=0;p<rgba.length;p+=4){
    if(first&&rgba[p+3]<128){work.indices[p>>2]=0;continue}
    const key=(rgba[p]<<16)|(rgba[p+1]<<8)|rgba[p+2]
    let i=seen.get(key)
    if(i===undefined){
      if(used===256){
        used=palette(work,rgba,table,first)
        reduce(work,rgba,table,first,used)
        return used
      }
      i=used++;seen.set(key,i)
      table[3*i]=rgba[p];table[3*i+1]=rgba[p+1];table[3*i+2]=rgba[p+2]
    }
    work.indices[p>>2]=i
  }
  return used
}

// GIF emits codes least-significant bit first in sub-blocks of 255 bytes.
// The decoder is one entry behind the producer until it reads the last
// prefix. Increase the code width after emitting that prefix, including EOI.
function encode(indices,dict,minBits){
  const clear=1<<minBits,end=clear+1
  const bytes=new Uint8Array(2*indices.length+32)
  bytes[0]=minBits
  let sizeAt=1,length=2,bitCount=0,pack=0
  let next=end+1,bits=minBits+1
  function put(b){
    bytes[length++]=b
    if(length-sizeAt===256){bytes[sizeAt]=255;sizeAt=length++}
  }
  function emit(code){
    pack|=code<<bitCount
    bitCount+=bits
    while(bitCount>=8){
      put(pack&255)
      pack>>>=8;bitCount-=8
    }
  }
  dict.fill(0);emit(clear)
  let prefix=indices[0]
  for(let i=1;i<indices.length;i++){
    const c=indices[i],key=(prefix<<8)|c
    let pos=Math.imul(key,0x9e3779b1)>>>19
    while(dict[pos]&&dict[pos]>>>12!==key)pos=(pos+1)&8191
    if(dict[pos]){prefix=dict[pos]&4095;continue}
    emit(prefix)
    if(next===(1<<bits)&&bits<12)bits++
    if(next<4096)dict[pos]=(key<<12)|next++
    else{
      emit(clear);dict.fill(0);next=end+1;bits=minBits+1
    }
    prefix=c
  }
  emit(prefix)
  if(next===(1<<bits)&&bits<12)bits++
  emit(end)
  if(bitCount)put(pack)
  bytes[sizeAt]=length-sizeAt-1
  if(bytes[sizeAt])bytes[length++]=0
  return bytes.slice(0,length)
}

export function createGif(width,height,{loop=true,transparent=false}={}){
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1&&n<=65535))
    throw new RangeError('GIF dimensions must be integers between 1 and 65535')
  const count=width*height,first=transparent?1:0
  const header=[71,73,70,56,57,97,width,width>>8,height,height>>8,0xf0,0,0,0,0,0,255,255,255]
  const credit=new TextEncoder().encode("Eteru VFX by SunneV")
  header.push(0x21,0xfe,credit.length,...credit,0)
  if(loop)header.push(0x21,0xff,11,78,69,84,83,67,65,80,69,50,46,48,3,1,0,0,0)
  const chunks=[Uint8Array.from(header)]
  let work,blob
  function add(pixelsRGBA:Uint8Array|Uint8ClampedArray,delayCs:number){
    if(blob)throw new Error('GIF already finished')
    if(!ArrayBuffer.isView(pixelsRGBA)||pixelsRGBA.BYTES_PER_ELEMENT!==1||pixelsRGBA.length!==4*count)
      throw new RangeError('Expected width × height × 4 bytes of RGBA data')
    if(!Number.isFinite(delayCs))throw new RangeError('GIF delay must be finite')
    const delay=Math.max(1,Math.min(65535,Math.round(delayCs)))
    work??={width,height,indices:new Uint8Array(count),dict:new Uint32Array(8192),cache:new Int16Array(cells),
      errors:new Float32Array(6*(width+2)),fields:Array.from({length:4},()=>new Float64Array(cells))}
    const table=new Uint8Array(3*256)
    const used=quantize(work,pixelsRGBA,table,first)
    const bits=Math.max(1,Math.ceil(Math.log2(used)))
    const descriptor=Uint8Array.from([
      0x21,0xf9,4,transparent?9:4,delay,delay>>8,0,0,
      0x2c,0,0,0,0,width,width>>8,height,height>>8,0x80|(bits-1)
    ])
    chunks.push(descriptor,table.subarray(0,3<<bits),encode(work.indices,work.dict,Math.max(2,bits)))
  }
  function finish(){
    if(blob)return blob
    if(!work)throw new Error('GIF needs at least one frame')
    chunks.push(Uint8Array.of(0x3b))
    blob=new Blob(chunks,{type:'image/gif'})
    work=null;chunks.length=0
    return blob
  }
  return {add,finish}
}
