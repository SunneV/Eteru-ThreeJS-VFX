import {createHash} from 'node:crypto'

// A fingerprint is a flat list of `path|field` entries in traversal order.
// Floats keep 20 mantissa bits (about six significant digits); magnitudes
// below 2^-30, -0 and every NaN fold into one code each. Shader text is kept
// out of the pass/fail hash and reported as a separate warning digest.
// Numbers in `|node`, `|geometry` and `.meta` entries are exact integers;
// every other number is a float code (see decode).
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer)
const tiny=97<<23
export function code(x){
  f32[0]=x
  const b=u32[0],a=b&0x7fffffff
  if(a<tiny)return 0
  if(a>0x7f800000)return 0x0ff80000
  return ((b+4)>>>3)>>>0
}
export function decode(c){
  if(c===0x0ff80000)return NaN
  u32[0]=(c<<3)>>>0
  return f32[0]
}
const ints=[Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array]
let scratch=new Uint32Array(1<<16)
function codes(array,keep){
  const n=array.length
  if(ints.some(C=>array instanceof C))return keep?array.slice():array
  if(!keep&&scratch.length<n)scratch=new Uint32Array(Math.max(n,scratch.length*2))
  const out=keep?new Uint32Array(n):scratch.subarray(0,n)
  if(array instanceof Float32Array){
    const bits=new Uint32Array(array.buffer,array.byteOffset,n)
    for(let i=0;i<n;i++){
      const b=bits[i],a=b&0x7fffffff
      out[i]=a<tiny?0:a>0x7f800000?0x0ff80000:((b+4)>>>3)
    }
  }else for(let i=0;i<n;i++)out[i]=code(+array[i])
  return out
}
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
export const digest=(...parts)=>{
  const h=createHash('sha1')
  for(const p of parts)h.update(typeof p==='string'?p:bytes(p))
  return h.digest('base64url')
}

const textureData=new WeakMap()
function dataDigest(data,version){
  const hit=textureData.get(data)
  if(hit?.version===version)return hit.value
  const value=digest(data.constructor.name+':'+data.length+':',codes(data,false)).slice(0,12)
  textureData.set(data,{version,value})
  return value
}
function texture(t){
  const img=t.image??{}
  const one=Array.isArray(img)?img[0]??{}:img
  const out={texture:t.constructor.name,w:one.width??null,h:one.height??null,d:one.depth??null,format:t.format,dataType:t.type,
    wrap:[t.wrapS,t.wrapT,t.wrapR??0],filter:[t.magFilter,t.minFilter],mips:t.generateMipmaps,flipY:t.flipY,
    colorSpace:t.colorSpace,offset:value(t.offset),repeat:value(t.repeat),rotation:code(t.rotation),center:value(t.center),
    anisotropy:t.anisotropy,premultiply:t.premultiplyAlpha,unpack:t.unpackAlignment}
  if(ArrayBuffer.isView(one.data))out.data=dataDigest(one.data,t.version)
  if(Array.isArray(img)&&img.some(i=>ArrayBuffer.isView(i?.data)))out.faces=img.map(i=>ArrayBuffer.isView(i?.data)?dataDigest(i.data,t.version):null)
  return out
}
const mathKinds=['isVector2','isVector3','isVector4','isColor','isQuaternion','isEuler','isMatrix3','isMatrix4']
// Canonical, JSON-safe form. Numbers become integer codes.
export function value(v,depth=0){
  if(v===null||v===undefined)return null
  switch(typeof v){
    case 'number':return code(v)
    case 'boolean':case 'string':return v
    case 'bigint':return String(v)
    case 'function':case 'symbol':return undefined
  }
  if(ArrayBuffer.isView(v))return {array:v.constructor.name,n:(v as import('three').TypedArray).length,h:digest(codes(v,false)).slice(0,12)}
  if(v.isTexture)return texture(v)
  for(const k of mathKinds)if(v[k]){
    const a=v.isMatrix3||v.isMatrix4?v.elements:v.toArray()
    return {[k.slice(2)]:a.map(x=>typeof x==='number'?code(x):x)}
  }
  if(v.isObject3D)return {object:v.type,name:v.name}
  if(v.isWebGLRenderTarget||v.isRenderTarget)return {target:v.constructor.name,w:v.width,h:v.height}
  if(Array.isArray(v))return v.map(x=>value(x,depth+1))
  if(depth>4)return {deep:v.constructor?.name??'Object'}
  const out={}
  for(const k of Object.keys(v).sort()){
    const x=value(v[k],depth+1)
    if(x!==undefined)out[k]=x
  }
  return out
}

// Material fields that are bookkeeping or belong to the shader digest.
const skip=new Set(['uuid','id','name','version','userData','_listeners','vertexShader','fragmentShader',
  'uniforms','defines','extensions','glslVersion','index0AttributeName','uniformsNeedUpdate','needsUpdate'])
const shaderText=new Map()
function normalized(text){
  if(!text)return ''
  let hit=shaderText.get(text)
  if(hit)return hit
  hit=digest(text.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/\/\/[^\n]*/g,' ').replace(/\s+/g,' ').trim()).slice(0,16)
  if(shaderText.size>4096)shaderText.clear()
  shaderText.set(text,hit)
  return hit
}
export function shaderDigest(m){
  return [m.type,normalized(m.vertexShader),normalized(m.fragmentShader),m.glslVersion??'',
    JSON.stringify(value(m.defines??{})),JSON.stringify(value(m.extensions??{})),
    m.onBeforeCompile?normalized(String(m.onBeforeCompile)):'',m.customProgramCacheKey?normalized(String(m.customProgramCacheKey())):''].join('/')
}

// Only what the renderer can read counts: the draw range, the vertices an
// index range references and the live instances. Pools keep stale slots past
// these limits, and those slots depend on history, not on the pose.
function drawnPart(a,{from=0,to=Infinity,mask=null}={}){
  const n=a.count,size=a.itemSize
  if(mask&&mask.length!==n)mask=null
  const lo=mask?0:Math.max(0,from),hi=mask?n:Math.min(n,to)
  if(a.isInterleavedBufferAttribute||mask){
    let k=0
    for(let i=lo;i<hi;i++)if(!mask||mask[i])k++
    const out=new (a.isInterleavedBufferAttribute?Float32Array:a.array.constructor)(k*size)
    let j=0
    for(let i=lo;i<hi;i++)if(!mask||mask[i])for(let c=0;c<size;c++)out[j++]=a.isInterleavedBufferAttribute?a.getComponent(i,c):a.array[i*size+c]
    return out
  }
  if(hi<=lo)return a.array.subarray(0,0)
  return lo===0&&hi*size===a.array.length?a.array:a.array.subarray(lo*size,hi*size)
}
function attribute(emit,key,a,keep,range){
  if(!a){emit(key,null);return}
  const array=drawnPart(a,range)
  emit(key+'.meta',[a.constructor.name,array.constructor.name,a.itemSize,array.length/a.itemSize,!!a.normalized,a.meshPerAttribute??null])
  emit(key,codes(array,keep),true)
}
// Returns false when nothing of the geometry is drawn.
function geometry(emit,p,o,g,keep){
  const index=g.index,start=Math.max(0,g.drawRange.start),end=g.drawRange.start+g.drawRange.count
  const live=o.isInstancedMesh?o.count:g.isInstancedBufferGeometry&&Number.isFinite(g.instanceCount)?g.instanceCount:Infinity
  const perVertex=g.attributes.position??Object.values<import('../../src/core/renderNode.js').RenderAttribute>(g.attributes).find(a=>!a.isInstancedBufferAttribute)
  let vertex:{from?:number,to?:number,mask?:Uint8Array}={from:start,to:end},span=[start,Math.min(end,perVertex?.count??0)]
  if(index){
    span=[start,Math.min(end,index.count)]
    vertex={}
    if((span[0]>0||span[1]<index.count)&&perVertex){
      const mask=new Uint8Array(perVertex.count)
      for(let i=span[0];i<span[1];i++)mask[index.getX(i)]=1
      vertex={mask}
    }
  }
  const drawn=span[1]>span[0]&&live>0
  emit(p+'geometry',[g.type,drawn?span:null,live===Infinity?null:live,g.groups.map(x=>[x.start,x.count,x.materialIndex??0]),!!g.morphTargetsRelative])
  if(!drawn)return false
  if(index)attribute(emit,p+'index',index,keep,{from:span[0],to:span[1]})
  for(const name of Object.keys(g.attributes).sort()){
    const a=g.attributes[name]
    attribute(emit,p+'attr.'+name,a,keep,a.isInstancedBufferAttribute?{to:Math.ceil(live/(a.meshPerAttribute||1))}:vertex)
  }
  for(const name of Object.keys(g.morphAttributes).sort())
    g.morphAttributes[name].forEach((a,i)=>attribute(emit,p+'morph.'+name+'.'+i,a,keep,vertex))
  return true
}
function material(emit,p,m,shaders){
  const fields={}
  for(const k of Object.keys(m).sort()){
    if(skip.has(k))continue
    const x=value(m[k])
    if(x!==undefined)fields[k]=x
  }
  emit(p,fields)
  emit(p+'.defines',value(m.defines??{}))
  for(const k of Object.keys(m.uniforms??{}).sort())emit(p+'.u.'+k,value(m.uniforms[k]?.value)??null)
  shaders?.add(shaderDigest(m))
}
const lightFields=['color','groundColor','intensity','distance','decay','angle','penumbra','width','height']

// Visit the tree in child order. `emit(key, value, binary)` receives every
// entry; the default sink hashes them and an optional dump keeps them.
export function fingerprint(root,{dump=false,shaders=null}={}){
  root.updateMatrixWorld(true)
  const h=createHash('sha1'),entries=dump?new Map():null
  const emit=(key,v,binary=false)=>{
    if(binary){h.update(key+'=#'+v.length+'\n');h.update(bytes(v))}
    else h.update(key+'='+JSON.stringify(v)+'\n')
    entries?.set(key,v)
  }
  const visit=(o,path)=>{
    const p=path+'|'
    emit(p+'node',[o.type,o.visible,o.renderOrder,o.frustumCulled,o.castShadow,o.receiveShadow,o.layers.mask])
    // Hidden subtrees are not rendered, so their contents do not count.
    if(!o.visible)return
    emit(p+'matrixWorld',Array.from(o.matrixWorld.elements,code))
    if(o.isInstancedMesh){
      attribute(emit,p+'instanceMatrix',o.instanceMatrix,dump,{to:o.count})
      attribute(emit,p+'instanceColor',o.instanceColor,dump,{to:o.count})
    }
    if(o.morphTargetInfluences)emit(p+'morphInfluences',o.morphTargetInfluences.map(code))
    if(o.isSprite)emit(p+'center',value(o.center))
    if(o.isLight){
      const fields={}
      for(const k of lightFields)if(k in o)fields[k]=value(o[k])
      emit(p+'light',fields)
    }
    const drawn=o.geometry?geometry(emit,p,o,o.geometry,dump):true
    if(o.material&&drawn)[].concat(o.material).forEach((m,i)=>material(emit,p+'mat'+i,m,shaders))
    o.children.forEach((c,i)=>visit(c,path+'/'+i+':'+c.name))
  }
  visit(root,root.name)
  return {hash:h.digest('base64url').slice(0,8),entries}
}
