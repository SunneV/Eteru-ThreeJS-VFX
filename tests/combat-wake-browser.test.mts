import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'

// Keep the fragment shader identical in both passes except for the early
// rejection. A ray that starts inside the wake must still reach the exit.
async function compareWake(){
  const T=await import('three')
  const {createCombat}=await import('../src/combat/runtime.js')
  const take=createCombat({type:'meteor',variant:'comet',count:1,seed:55,enemies:4})
  const renderer=new T.WebGLRenderer()
  const target=new T.WebGLRenderTarget(192,192)
  const camera=new T.PerspectiveCamera(42,1,.01,420)
  const scene=new T.Scene()
  const wake:RenderNode=take.group.getObjectByName('Meteor wake')
  const bounded=wake.material,reference=bounded.clone()
  reference.uniforms=bounded.uniforms
  reference.fragmentShader=bounded.fragmentShader.replace(/float along=clamp\([^;]+;\s*vec2 closest=[^;]+;\s*if\(dot\(closest,closest\)[^;]+;/,'')
  const mesh=new T.Mesh(wake.geometry,bounded)
  scene.add(mesh)
  const pixels=material=>{
    mesh.material=material
    renderer.render(scene,camera)
    const data=new Uint8Array(target.width*target.height*4)
    renderer.readRenderTargetPixels(target,0,0,target.width,target.height,data)
    return data
  }
  try{
    if(reference.fragmentShader===bounded.fragmentShader)throw Error('Missing analytic wake bound')
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    const [event]=take.plan.events
    let pairs=0,painted=0,different=0
    for(const time of [.42,.75,.93]){
      take.update(event.launch+(event.strike-event.launch)*time)
      if(!wake.visible)throw Error('Expected a visible meteor wake')
      for(const eye of [[3,.1,0],[.00001,0,-2.5],[1,-2,2],[-.65,.3,.2],[0,0,3.8]]){
        camera.position.fromArray(eye)
        camera.lookAt(0,0,0)
        const a=pixels(reference),b=pixels(bounded)
        pairs++
        if(a.some(Boolean))painted++
        if(a.some((value,i)=>value!==b[i]))different++
      }
    }
    return {pairs,painted,different,error:renderer.getContext().getError()}
  }finally{
    reference.dispose()
    take.dispose()
    target.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

test('browser: rejecting rays outside the meteor wake keeps side, axial and interior views identical',{
  skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:90000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const browser=await launch({profile:path.resolve(process.env.VFX_WORKSPACE||'build','wake-test')})
  t.after(()=>browser.close())
  const page=await browser.page()
  await page.goto(server.origin+'/tests/pixels.html')
  const result=await page.evaluate('('+compareWake.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.deepEqual(result,{pairs:15,painted:15,different:0,error:0})
})
