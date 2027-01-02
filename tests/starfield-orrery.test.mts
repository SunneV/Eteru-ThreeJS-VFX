import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {Color,Scene} from 'three'
import {launch,serve} from '../scripts/cdp.mjs'
import {orrery} from '../src/starfield/orrery.js'
import {skySystems} from '../src/starfield/sky.js'

test('orbit and portrait share the flight atmosphere, tilt and phase without leaving resources in battle',()=>{
  const scene=new Scene(),quality={density:1},chart=orrery(scene,quality)
  const [root]=scene.children,[solar,worlds]=root.children
  const {body,axis,sky}=(worlds as RenderNode).geometry.attributes
  const uniforms=(worlds as RenderNode).material.uniforms
  assert.equal(root.visible,false)
  assert.equal((solar as RenderNode).material.uniforms.grain.value,uniforms.grain.value)
  const sun={x:305,y:290,r:22},portrait={x:808,y:193,r:63}
  const bodies=Array.from({length:8},(_,i)=>({x:44+61*i,y:107,r:14+i}))
  chart.draw({sun,portrait,bodies,selected:5},960,540,2.1)
  assert.equal((worlds as RenderNode).geometry.instanceCount,9)
  assert.deepEqual(uniforms.viewSize.value.toArray(),[960,540])
  assert.deepEqual(uniforms.star.value.toArray(),[305,290,22])
  for(const [i,{x,y,r}] of [...bodies,portrait].entries()){
    const id=i===8?5:i
    const [,,,,air,,tilt,opening]=skySystems[id]
    assert.deepEqual([body.getX(i),body.getY(i),body.getZ(i),body.getW(i)],[x,y,r,id])
    assert.equal(axis.getX(i),Math.fround(Math.cos(tilt)))
    assert.equal(axis.getY(i),Math.fround(Math.sin(tilt)))
    assert.equal(axis.getZ(i),Math.fround(opening))
    assert.deepEqual([sky.getX(i),sky.getY(i),sky.getZ(i)],new Color(air).toArray().map(Math.fround))
    assert.equal(sky.getW(i),Number(i===8))
  }
  assert.equal(axis.getW(8),axis.getW(5))
  const previous=[axis.version,sky.version]
  bodies[4].x+=20
  chart.draw({sun,portrait,bodies,selected:5},960,540,2.2)
  assert.deepEqual([axis.version,sky.version],previous)
  assert.equal(body.getX(4),bodies[4].x)
  chart.draw({sun,portrait,bodies,selected:0},960,540,2.3)
  assert.equal(axis.getW(8),axis.getW(0))
  assert.equal(sky.getY(8),sky.getY(0))
  const version=body.version
  chart.draw(null,960,540,9)
  assert.equal(root.visible,false)
  assert.equal(body.version,version)
  assert.equal(uniforms.clock.value,2.3)
  quality.density=.39
  chart.draw({sun,bodies},320,740,10)
  assert.equal(root.visible,true)
  assert.equal((worlds as RenderNode).geometry.instanceCount,8)
  assert.equal(uniforms.detail.value,.39)
  const released=[]
  for(const resource of [(solar as RenderNode).geometry,(solar as RenderNode).material,(worlds as RenderNode).geometry,(worlds as RenderNode).material,uniforms.grain.value]){
    resource.addEventListener('dispose',()=>released.push(resource))
  }
  chart.dispose()
  chart.dispose()
  assert.equal(released.length,5)
  assert.equal(new Set(released).size,5)
  assert.equal(scene.children.length,0)
})

// Check the actual shaders with a camera facing away from the origin.
// Render at half the CSS dimensions to exercise adaptive resolution.
async function inspectWorlds(){
  const {WebGLRenderer,Scene,PerspectiveCamera}=await import('three')
  const {orrery}=await import('/src/starfield/orrery.js')
  const scene=new Scene(),camera=new PerspectiveCamera()
  const renderer=new WebGLRenderer()
  const chart=orrery(scene,{density:.39})
  const w=768,h=240,gl=renderer.getContext()
  renderer.setSize(w,h)
  camera.position.z=-420
  const bodies=Array.from({length:8},(_,i)=>({x:96+192*i,y:120,r:46}))
  const portrait={x:1192,y:352,r:83},sun={x:593,y:336,r:70}
  const frame={bodies,portrait,sun,selected:5}
  function capture(time){
    chart.draw(frame,w*2,h*2,time)
    renderer.render(scene,camera)
    const pixels=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return pixels
  }
  function light(pixels,x,y){
    const p=(w*(h-1-y)+x)*4
    return pixels[p]+pixels[p+1]+pixels[p+2]
  }
  function sample(point,fn){
    let sum=0
    for(let i=-14;i<14;i++)for(let j=-10;j<10;j++)sum+=fn(point.x/2+i,point.y/2+j,i)
    return sum
  }
  try{
    const a=capture(.2),{calls,triangles}=renderer.info.render,b=capture(5.2)
    const moving=[...bodies,sun,portrait].map(point=>sample(point,
      (x,y)=>Math.abs(light(a,x,y)-light(b,x,y)))>1400)
    function phase(x){
      frame.sun={x,y:120,r:40}
      const data=capture(1)
      const day=sample(bodies[2],(px,py,i)=>light(data,px,py)*(i<0?-1:1))
      const face=sample(portrait,(px,py)=>light(data,px,py))
      return {day,face}
    }
    const left=phase(-512),right=phase(2048)
    chart.draw(null,w,h,8)
    renderer.render(scene,camera)
    chart.dispose()
    return {moving,calls,triangles,lit:left.day<0&&right.day>0,stable:left.face===right.face,
      hidden:renderer.info.render.calls,...renderer.info.memory,ok:gl.getError()===gl.NO_ERROR}
  }finally{chart.dispose();renderer.dispose()}
}

test('browser: all worlds rotate and follow the sun, the portrait keeps its key light, hiding costs no draw', {
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??tmpdir(),'starfield-orrery')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title='+JSON.stringify(process.env.ETERU_TEST_TITLE??'Starfield • Orbital chart'))
  const proof=await page.evaluate('('+inspectWorlds.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.deepEqual(proof,{moving:Array(10).fill(true),calls:2,triangles:20,lit:true,stable:true,
    hidden:0,textures:0,geometries:0,ok:true})
})
