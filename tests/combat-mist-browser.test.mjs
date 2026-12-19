import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'

const browser=process.env.VFX_BROWSER_TESTS==='1'
test('browser: GPU mist restores a later impact after a seek or a toggle', {
  skip:!browser&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:path.resolve('build','mist-'+randomUUID())})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.call('Emulation.setDeviceMetricsOverride',{width:960,height:600,mobile:false,deviceScaleFactor:1})
  await page.goto(server.origin+'/?combat=beam&variant=vortex&motion=dash&seed=179&mist=0')
  for(let i=0;i<600;i++){
    if(page.errors.length)assert.fail(page.errors.join('\n'))
    if(await page.evaluate('document.querySelector("[data-battle=mist]")?.hasAttribute("aria-pressed")'))break
    await sleep(50)
  }
  const result=await page.evaluate(`(async()=>{
    const button=document.querySelector('[data-battle=mist]')
    const view=document.querySelector('#view'),gl=view.getContext('webgl2')
    const slider=document.querySelector('#scrub')
    const canvas=document.createElement('canvas')
    canvas.width=240;canvas.height=150
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const frame=async seconds=>{
      slider.value=seconds
      for(const type of ['input','change'])slider.dispatchEvent(new Event(type,{bubbles:true}))
      await new Promise(resolve=>requestAnimationFrame(resolve))
      ctx.drawImage(view,0,0,240,150)
      return ctx.getImageData(0,0,240,150).data
    }
    const diff=(a,b)=>a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0)/a.length
    const dry=await frame(1.48)
    if(button.disabled)return {unsupported:true}
    button.click()
    const active=await frame(1.48)
    await frame(.1)
    const rewind=await frame(1.48)
    button.click()
    const disabled=await frame(1.48)
    return {effect:diff(dry,active),rewind:diff(active,rewind),disabled:diff(dry,disabled),
      time:slider.value,err:gl.getError(),state:button.getAttribute('aria-pressed')}
  })()`)
  assert.deepEqual(page.errors,[])
  if(result.unsupported)return t.skip('Floating-point render targets unavailable')
  assert.equal(result.err,0)
  assert.equal(result.state,'false')
  assert.equal(Number(result.time),1.48)
  assert.ok(result.effect>1,JSON.stringify(result))
  assert.ok(result.rewind<.5&&result.disabled<.5,JSON.stringify(result))

  const {domes:[broken,intact],flight:[high,low],err}=await page.evaluate('('+sampleFlow.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.equal(err,0)
  assert.ok(intact.outer[1]>.3,'the expanding dome pushes the outer rim along +Z')
  assert.equal(intact.before[2],0)
  assert.equal(intact.after[2],0,'the shielded region stays empty through the strike')
  assert.equal(broken.before[2],0)
  assert.ok(broken.after[2]>.01,'mist returns after a breach')
  assert.ok(high.at[5]>.2&&high.at[5]>high.at[4]&&high.at[5]>high.at[6])
  assert.ok(high.after[3]>high.at[3]&&high.after[3]<high.after[5],'a delayed weaker wake travels down')
  assert.ok(Math.max(...low.at)<.01,'the same bolt passes above a low bank')
})

// Read the projected flow before volume shading so bloom, camera and the
// translucent shell cannot mask a leak. The test only uses the source server.
async function sampleFlow(){
  const T=await import('three')
  const {createCombat}=await import('./src/combat/runtime.js')
  const {missilePoint}=await import('./src/combat/flight.js')
  const renderer=new T.WebGLRenderer()
  let target
  const render=renderer.render.bind(renderer)
  renderer.render=(mesh,camera)=>{
    render(mesh,camera)
    if(mesh.material?.uniforms?.unprojected&&mesh.material.fragmentShader.includes('uniform sampler2D unprojected'))target=renderer.getRenderTarget()
  }
  function sample(x,z,i=0){
    const n=target.width,buffer=new Uint16Array(4)
    renderer.readRenderTargetPixels(target,Math.floor((x/40+.5)*n),Math.floor((z/40+.5+i)*n),1,1,buffer)
    return Array.from(buffer,T.DataUtils.fromHalfFloat)
  }
  function run(options,check){
    const fx=createCombat({type:'orb',motion:'dash',count:1,enemies:1,defenses:['hit'],seed:179,...options})
    try{
      fx.attachRenderer(renderer,'eco')
      return check(fx,fx.plan.events[0])
    }finally{fx.dispose()}
  }
  const domes=[1,12].map(fortitude=>run({protector:1,fortitude},(fx,e)=>{
    const {center:{x,z},radius}=fx.plan.groupWard
    fx.update(.23)
    const outer=sample(x,z+radius+.24)
    fx.update(e.contact-.1)
    const before=sample(x,z+1.24)
    fx.update(e.contact+.65)
    const after=sample(x,z+1.24)
    return {before,after,outer}
  }))
  const flight=[100,40].map(mistHeight=>run({type:'crossbow',variant:'direct',mistHeight},(fx,e)=>{
    e.origin.y=e.end.y=1.665
    const time=Math.floor(30*(e.launch+e.contact)*.5)/30
    const p=missilePoint(e,'crossbow',time-.01,new T.Vector3())
    const heat=()=>Array.from({length:8},(_,i)=>sample(p.x,p.z,i)[3])
    fx.update(time)
    const at=heat()
    fx.update(time+2/30)
    return {at,after:heat()}
  }))
  const err=renderer.getContext().getError()
  renderer.dispose()
  return {domes,flight,err}
}
