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
    const state=button.getAttribute('aria-pressed'),time=slider.value
    button.click()
    const select=type=>document.querySelector('[data-battle="type:'+type+'"]').click()
    select('bow')
    const arrow=await frame(1.16)
    select('orb')
    const fire=await frame(1.55)
    const create=gl.createTexture
    let textures=0
    gl.createTexture=function(){textures++;return create.call(this)}
    try{select('bow')}finally{gl.createTexture=create}
    const back=await frame(1.16)
    return {effect:diff(dry,active),rewind:diff(active,rewind),disabled:diff(dry,disabled),
      time,state,err:gl.getError(),textures,changed:diff(arrow,fire),restored:diff(arrow,back)}
  })()`)
  assert.deepEqual(page.errors,[])
  if(result.unsupported)return t.skip('Floating-point render targets unavailable')
  assert.equal(result.err,0)
  assert.equal(result.state,'false')
  assert.equal(Number(result.time),1.48)
  assert.ok(result.effect>1,JSON.stringify(result))
  assert.ok(result.rewind<.5&&result.disabled<.5,JSON.stringify(result))
  assert.equal(result.textures,0,'a warm attack switch reuses the mist targets')
  assert.ok(result.changed>1&&result.restored<.5,JSON.stringify(result))

  const {domes:[broken,intact],flight:[high,low],bow,err}=await page.evaluate('('+sampleFlow.toString()+')()')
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
  // Actual velocity on opposite sides of a real arrow, with glow disabled.
  assert.ok(bow.at.left>.4&&bow.at.right>.4,JSON.stringify(bow))
  assert.ok(bow.at.clear>.25,'the shaft opens a channel at flight height')
  assert.ok(bow.after.ground>bow.at.ground+.2,'the lower bank parts after the shaft passes')
  assert.ok(bow.after.clearGround>.1,'mist density falls under the flight path')
  assert.ok(bow.after.ground<(bow.at.left+bow.at.right)/2,'the ground receives a weaker wave')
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
  function run(options,check,quality='eco'){
    const fx=createCombat({type:'orb',motion:'dash',count:1,enemies:1,defenses:['hit'],seed:179,...options})
    try{
      fx.attachRenderer(renderer,quality)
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
  const [wake,still]=[100,0].map(mistGust=>run({type:'bow',variant:'direct',mistGlow:0,mistGust},(fx,e)=>{
    const time=Math.floor(60*(e.launch+e.contact)*.5)/60
    const p=missilePoint(e,'bow',time-1/120,new T.Vector3())
    const side=e.side.clone().setY(0).normalize()
    const speed=(offset,layer)=>{
      const [x,z]=sample(p.x+side.x*offset,p.z+side.z*offset,layer)
      return (x*side.x+z*side.z)*Math.sign(offset)
    }
    function read(t){
      fx.update(t)
      return {left:speed(-.38,4),right:speed(.38,4),clear:-sample(p.x,p.z,4)[2],
        ground:(speed(-.38,0)+speed(.38,0))/2,clearGround:-sample(p.x,p.z,0)[2]}
    }
    return {at:read(time),after:read(time+8/60)}
  },'auto'))
  const difference=key=>Object.fromEntries(Object.entries(wake[key]).map(([k,v])=>[k,v-still[key][k]]))
  const bow={at:difference('at'),after:difference('after')}
  const err=renderer.getContext().getError()
  renderer.dispose()
  return {domes,flight,bow,err}
}
