import type {RenderNode} from '../../src/core/renderNode.js'
// Run from the repository root with node scripts/measure/spells.mjs.
import {mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {launch,serve} from '../cdp.mjs'

async function measure(){
  const T=await import('three')
  const {createFilm}=await import('/src/engine/film.js')
  const {installSoftParticles,particlePass}=await import('/src/engine/particleDepth.js')
  const {makeHighlands}=await import('/src/engine/highlands.js')
  const {createVFX}=await import('/src/engine/engine.js')
  const {defaultState}=await import('/src/api/state.js')
  const {Batch,Y}=await import('/src/packs/legends/art/mesh.js')
  const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,powerPreference:'high-performance'})
  const gl=renderer.getContext(),pixel=new Uint8Array(4)
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  function probe(camera){
    const target=new T.WebGLRenderTarget(32,32,{depthTexture:new T.DepthTexture(32,32,T.UnsignedIntType)})
    const pass=particlePass(renderer,target),scene=new T.Scene()
    const cover=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({color:0}))
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
    material.userData.softDistance=.12
    const smoke=new T.Mesh(cover.geometry,material)
    scene.add(cover,smoke)
    installSoftParticles(smoke)
    camera.position.z=3
    renderer.setRenderTarget(target)
    const result=[-.1,0,.06,.15,null].map(gap=>{
      cover.visible=gap!==null
      smoke.position.z=gap??-.1
      pass.render(scene,camera)
      renderer.readRenderTargetPixels(target,16,16,1,1,pixel)
      return pixel[0]
    })
    renderer.setRenderTarget(null)
    pass.dispose();target.dispose();cover.geometry.dispose();cover.material.dispose();material.dispose()
    if(result.some((v,i)=>Math.abs(v-[0,0,128,255,255][i])>3))throw Error('Depth response '+result)
    return result
  }
  const depth={
    perspective:probe(new T.PerspectiveCamera(54,1,.05,110)),
    orthographic:probe(new T.OrthographicCamera(-1,1,1,-1,.05,110))
  }
  renderer.setSize(1920,1080)
  renderer.info.autoReset=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,16/9,.035,260)
  const world=makeHighlands(scene),film=createFilm(renderer)
  world.setMood('night');world.setPlatform(false);world.update(1)
  camera.position.set(0,3.8,9.5);camera.lookAt(0,1.4,0)
  const full=Batch.prototype.flare
  // Same art and contact shader. Reference uses square flares and bypasses culling.
  const square=function(this:InstanceType<typeof Batch>,at,r,tone,gain,style=1){
    if(r<.001||gain<.001)return
    this.quad(this.vertices,2)
    for(let i=0;i<4;i++)this.vertex(at,Y,i%2*2-1,i<2?-1:1,tone,gain,style,r)
  }
  const base=defaultState(4824)
  const layers=[],meshes=[]
  for(let i=0;i<10;i++)for(let j=0;j<6;j++){
    const s=defaultState([4817,4818,4820,4823,4824,4819][j])
    const fx=createVFX({...s,seed:174+i*6+j,lod:1,scale:.66})
    fx.group.position.set(((i%5)-2)*5.6,(j%3)*.07,i<5?2:-2)
    scene.add(fx.group)
    fx.group.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
    layers.push({fx,phase:[.32,.48,.44,.44,.3,.43][j]+.012*(i%3)})
  }
  const block=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
  function run(optimized){
    Batch.prototype.flare=optimized?full:square
    for(const {fx,phase} of layers){
      fx.update(0);fx.update(phase*3)
    }
    for(const mesh of meshes)mesh.frustumCulled=optimized
    const before=performance.now()
    renderer.info.reset()
    film.draw(scene,camera,1,base)
    block()
    return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,ms:performance.now()-before}
  }
  for(const mode of [false,true,false,true])run(mode)
  const results=[[],[]]
  for(let i=0;i<24;i++)for(const k of i%2?[1,0]:[0,1])results[k].push(run(Boolean(k)))
  const read=()=>{const p=new Uint8Array(1920*1080*4);gl.readPixels(0,0,1920,1080,gl.RGBA,gl.UNSIGNED_BYTE,p);return p}
  run(false);const previous=read()
  run(true);const current=read()
  let changed=0
  for(let i=0;i<current.length;i+=4){
    if(Math.abs(current[i]-previous[i])>4||Math.abs(current[i+1]-previous[i+1])>4||
      Math.abs(current[i+2]-previous[i+2])>4)changed++
  }
  const picture=renderer.domElement.toDataURL()
  const summarize=rows=>({frames:rows.length,calls:rows[0].calls,triangles:rows[0].triangles,
    medianMs:rows.map(r=>r.ms).sort((a,b)=>a-b)[rows.length>>1]})
  for(const {fx} of layers)fx.dispose()
  film.dispose()
  const err=gl.getError()
  renderer.dispose()
  if(err)throw Error('WebGL '+err)
  return {gpu,depth,reference:summarize(results[0]),optimized:summarize(results[1]),changed,picture}
}
const out=path.resolve(process.argv[2]||'build/reports/spells')
await mkdir(out,{recursive:true})
const server=await serve()
let browser
try{
  browser=await launch({profile:path.join(out,'profile-'+Date.now())})
  const page=await browser.page()
  await page.goto(server.origin+'/tests/pixels.html')
  const {picture,...data}=await page.evaluate('('+measure.toString()+')()')
  if(page.errors.length)throw Error(page.errors.join('\n'))
  await writeFile(path.join(out,'battle.png'),Buffer.from(picture.split(',')[1],'base64'))
  await writeFile(path.join(out,'battle.json'),JSON.stringify(data,null,2))
  console.log(data)
  if(data.changed>1920*1080*.001||data.optimized.calls>=data.reference.calls)throw Error('Check clipping or culling')
}finally{
  await browser?.close()
  server.close()
}
