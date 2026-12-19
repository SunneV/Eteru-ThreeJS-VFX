import * as T from 'three'

const main=/\bvoid\s+main\s*\(\s*(?:void)?\s*\)\s*\{/
const keys=['onBeforeCompile','customProgramCacheKey','blending','blendSrc','blendDst','blendEquation',
  'blendSrcAlpha','blendDstAlpha','blendEquationAlpha','colorWrite']

function counter(material){
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  const channel=material.transparent?'1.':'0.'
  // Reuse the material to retain its uniforms, vertex deformation, vertex
  // colors, alpha tests, texture masks, user compilation hooks and discards.
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    const source=shader.fragmentShader
    // Built-in lit materials write gl_FragColor via ShaderChunk expansion,
    // which takes place after onBeforeCompile.
    const legacy=source.includes('gl_FragColor')||source.includes('#include <opaque_fragment>')
    const output=legacy?'gl_FragColor':source.match(/\bout\s+(?:highp\s+)?vec4\s+(\w+)\s*;/)?.[1]
    if(!main.test(source)||!output)throw Error('Unsupported fragment output in '+(material.name||material.type))
    shader.fragmentShader=source.replace(main,'void vfxCountSurface(){')+
      '\nvoid main(){vfxCountSurface();'+output+'=vec4(1.,'+channel+',0.,1.)/255.;}\n'
  }
  material.customProgramCacheKey=()=>key+'|vfx-fragments|'+channel
  material.blending=T.CustomBlending
  material.blendSrc=material.blendSrcAlpha=T.OneFactor
  material.blendDst=material.blendDstAlpha=T.OneFactor
  material.blendEquation=material.blendEquationAlpha=T.AddEquation
  material.needsUpdate=true
}

function countWithDepth(scene,roots){
  const materials=new Set(),restore=[]
  for(const root of roots)root.traverseVisible(node=>{
    if(node.material)for(const m of [].concat(node.material))if(m?.colorWrite)materials.add(m)
  })
  const touched=new Set()
  scene.traverseVisible(node=>{
    if(!node.material)return
    for(const material of [].concat(node.material)){
      if(!material||touched.has(material))continue
      touched.add(material)
      const state=keys.map(k=>[k,material[k],Object.hasOwn(material,k)])
      restore.push(()=>{
        for(const [k,v,own] of state){
          if(own)material[k]=v
          else delete material[k]
        }
        if(materials.has(material))material.needsUpdate=true
      })
      // Non-VFX meshes still test/write depth, but cannot add to the map.
      if(materials.has(material))counter(material)
      else material.colorWrite=false
    }
  })
  return ()=>{for(const undo of restore)undo()}
}

export function counts(bytes){
  let fragments=0,transparent=0,pixels=0,peak=0,saturated=0,overlap=0
  for(let i=0;i<bytes.length;i+=4){
    const hits=bytes[i]
    if(!hits)continue
    pixels++
    if(hits>1)overlap++
    if(hits===255)saturated++
    fragments+=hits
    transparent+=bytes[i+1]
    peak=Math.max(peak,hits)
  }
  const n=bytes.length/4
  return {fragments,transparent,pixels,peak,saturated,overlap,
    coverage:pixels/n,mean:fragments/n,onCovered:pixels?fragments/pixels:0}
}

// Stable bins allow comparison across different clips, times and runs.
const colors=[[9,14,24],[41,102,181],[14,191,191],[252,183,67],[240,72,48],[221,71,165],[255,237,255]]
export function paintHeatmap(bytes,width,height){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const hits=bytes[((height-y-1)*width+x)*4]
    const b=hits===0?0:hits===1?1:hits<4?2:hits<8?3:hits<16?4:hits<32?5:6
    const i=(y*width+x)*4
    image.data.set(colors[b],i)
    image.data[i+3]=255
  }
  ctx.putImageData(image,0,0)
  return canvas.toDataURL('image/png').split(',')[1]
}

export function coveragePass(stage,{renderer,roots},width,height){
  const {scene}=stage
  const target=new T.WebGLRenderTarget(width,height,{depthBuffer:true,stencilBuffer:false,
    type:T.UnsignedByteType,format:T.RGBAFormat,generateMipmaps:false,
    minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const bytes=new Uint8Array(width*height*4)
  const camera=new T.PerspectiveCamera()
  const effects=new Set(roots)
  function isEffect(node){
    for(let n=node;n;n=n.parent)if(effects.has(n))return true
    return false
  }
  function run(batch,time,compare){
    // The director restores the editor camera after frame(). Snapshot the
    // camera while the actual stage is being rendered, before post processing.
    const before=scene.onBeforeRender,draw=renderer.renderBufferDirect
    let drawCalls=0,triangles=0
    renderer.renderBufferDirect=function(...args){
      if(args[1]!==scene||args[0]!==stage.camera||!isEffect(args[4]))return draw.apply(this,args)
      const stats=this.info.render
      const start=stats.calls,faces=stats.triangles
      const result=draw.apply(this,args)
      drawCalls+=stats.calls-start
      triangles+=stats.triangles-faces
      return result
    }
    let captured=false
    scene.onBeforeRender=function(...args){
      before.apply(this,args)
      camera.copy(args[2])
      captured=true
    }
    try{
      const frame=batch.frame(time)
      if(compare)compare(frame)
    }finally{
      scene.onBeforeRender=before
      renderer.renderBufferDirect=draw
    }
    if(!captured)throw Error('Profile could not capture the stage camera')
    const oldTarget=renderer.getRenderTarget(),oldColor=renderer.getClearColor(new T.Color())
    const oldAlpha=renderer.getClearAlpha(),bg=scene.background,clear=renderer.autoClear
    const restore=countWithDepth(scene,roots)
    try{
      scene.background=null
      renderer.setRenderTarget(target)
      renderer.setClearColor(0,0)
      renderer.autoClear=true
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,0,0,width,height,bytes)
      return {...counts(bytes),drawCalls,triangles}
    }finally{
      restore()
      scene.background=bg
      renderer.setRenderTarget(oldTarget)
      renderer.setClearColor(oldColor,oldAlpha)
      renderer.autoClear=clear
    }
  }
  return {run,bytes,dispose:()=>target.dispose()}
}
