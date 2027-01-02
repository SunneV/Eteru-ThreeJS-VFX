import type {RenderNode} from '../src/core/renderNode.js'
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

  const {domes:[broken,intact],flight:[high,low],bow,furrows,err}=await page.evaluate('('+sampleFlow.toString()+')()')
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
  for(const sample of furrows){
    assert.ok(sample.left>.15&&sample.right>.15,JSON.stringify(sample))
    assert.ok(sample.clear>.18&&sample.clear>sample.gap,JSON.stringify(sample))
  }
  assert.ok(bow.at.left>.4&&bow.at.right>.4,JSON.stringify(bow))
  assert.ok(bow.at.clear>.25,'the shaft opens a channel at flight height')
  assert.ok(bow.after.ground>bow.at.ground+.2,'the lower bank parts after the shaft passes')
  assert.ok(bow.after.clearGround>.1,'mist density falls under the flight path')
  assert.ok(bow.after.ground<(bow.at.left+bow.at.right)/2,'the ground receives a weaker wave')
  // Use the idle pixel harness, so the editor's animation loop does not
  // submit unrelated commands while the GPU timers are running.
  await page.goto(server.origin+'/tests/pixels.html')
  const {ranges,device}=await page.evaluate('('+sampleArenas.toString()+')()')
  assert.deepEqual(page.errors,[])
  t.diagnostic(JSON.stringify({device,ranges}))
  for(const arena of ranges){
    assert.equal(arena.err,0)
    assert.equal(arena.masks,11,'caster and ten opponents carve the ground')
    assert.equal(arena.width,80)
    assert.equal(arena.span,40)
    assert.ok(Math.min(...arena.outer)>.025,'both ends of the long axis retain mist')
    assert.equal(arena.cellsPerMetre,6)
    assert.ok(Math.min(...arena.density)>.025,'fog must reach the four outer lanes')
  }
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
  renderer.render=(mesh:RenderNode,camera)=>{
    render(mesh,camera)
    if(mesh.material?.uniforms?.unprojected&&mesh.material.fragmentShader.includes('uniform sampler2D unprojected'))target=renderer.getRenderTarget()
  }
  function sample(x,z,i=0){
    const n=target.height/8,buffer=new Uint16Array(4)
    renderer.readRenderTargetPixels(target,Math.floor(x*n/40+target.width/2),Math.floor((z/40+.5+i)*n),1,1,buffer)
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
  // Isolate the shaft from the release gust. At 4 m both occupy the midpoint.
  const flight=[100,40].map(mistHeight=>run({type:'crossbow',variant:'direct',distance:24,mistHeight},(fx,e)=>{
    // The layers are read at fixed heights, so these two fly level.
    e.origin.y=e.end.y=1.665
    e.drop=0
    const time=Math.floor(30*(e.launch+e.contact)*.5)/30
    const p=missilePoint(e,'crossbow',time-.01,new T.Vector3())
    const heat=()=>Array.from({length:8},(_,i)=>sample(p.x,p.z,i)[3])
    fx.update(time)
    const at=heat()
    fx.update(time+2/30)
    return {at,after:heat()}
  }))
  const [wake,still]=[100,0].map(mistGust=>run({type:'bow',variant:'direct',distance:24,mistGlow:0,mistGust},(fx,e)=>{
    e.drop=0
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
  const difference=key=>Object.fromEntries(Object.entries<number>(wake[key]).map(([k,v])=>[k,v-still[key][k]]))
  const bow={at:difference('at'),after:difference('after')}
  const {furrowPoint}=await import('./src/combat/furrows.js')
  const furrows=[4,24].flatMap(distance=>{
    const banks=[100,0].map(mistGust=>run({type:'wave',variant:'furrows',shots:3,enemies:3,distance,
      mistGust,mistGlow:0,defenses:['hit','hit','hit']},(fx,e)=>{
      const time=Math.floor(60*(e.launch+.67*e.flight))/60
      fx.update(time)
      const points=fx.plan.events.map(w=>furrowPoint(w,time-.022,.105,new T.Vector3()))
      return points.map((p,i)=>{
        const event=fx.plan.events[i]
        const a=furrowPoint(event,time-.07,.105,new T.Vector3())
        const lateral=p.clone().sub(a).cross(new T.Vector3(0,1,0)).normalize()
        const speed=d=>{
          const [x,z]=sample(p.x+d*lateral.x,p.z+d*lateral.z)
          return (x*lateral.x+z*lateral.z)*Math.sign(d)
        }
        const mid=p.clone().lerp(points[i===2?1:i+1],.5)
        return {left:speed(-.33),right:speed(.33),clear:-sample(p.x,p.z)[2],gap:-sample(mid.x,mid.z)[2]}
      })
    },'auto'))
    return banks[0].map((row,i)=>Object.fromEntries(Object.keys(row).map(k=>[k,row[k]-banks[1][i][k]])))
  })
  const err=renderer.getContext().getError()
  renderer.dispose()
  return {domes,flight,bow,furrows,err}
}

// Exercise the real GPU passes across a warm change of starting distance. Include
// the density and depth composite but leave the editor and actor draw out.
async function sampleArenas(){
  const T=await import('three')
  const {createCombat}=await import('/src/combat/runtime.js')
  const renderer=new T.WebGLRenderer(),gl=renderer.getContext() as WebGL2RenderingContext
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const device=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const frame=new T.WebGLRenderTarget(960,540,{depthTexture:new T.DepthTexture(960,540)})
  const view=new T.PerspectiveCamera(54,960/540,.1,140)
  view.position.set(0,14,32)
  view.lookAt(0,0,0)
  view.updateMatrixWorld()
  renderer.setRenderTarget(frame)
  renderer.clear()
  renderer.setRenderTarget(null)
  let air,banks,width,span,fx
  const render=renderer.render.bind(renderer)
  renderer.render=(mesh:RenderNode,camera)=>{
    render(mesh,camera)
    const u=mesh.material.uniforms
    if(u?.older&&u.columns){
      banks=renderer.getRenderTarget()
      width=u.width.value;span=u.span.value
    }else if(u?.unprojected&&mesh.material.fragmentShader.includes('uniform sampler2D unprojected')){
      air=renderer.getRenderTarget()
    }
  }
  function mass(rt,x,z,n,spanX,spanZ){
    const col=Math.floor((.5+x/spanX)*rt.width)-Math.floor(n/2)
    const row=Math.floor((.5+z/spanZ)*rt.height/8)-Math.floor(n/2)
    const pixels=new Uint16Array(4*n*n)
    renderer.readRenderTargetPixels(rt,col,row,n,n,pixels)
    let total=0
    for(let i=2;i<pixels.length;i+=4)total+=T.DataUtils.fromHalfFloat(pixels[i])
    return total/(n*n)
  }
  const ranges=[]
  try{
    for(const distance of [4,15,20,50,24]){
      const previous=fx
      fx=createCombat({type:'wave',variant:'furrows',distance,enemies:10,shots:10,
        count:1,seed:179,defenses:Array(10).fill('hit'),mist:true})
      fx.attachRenderer(renderer,'auto',previous)
      previous?.dispose()
      function draw(seconds){
        fx.update(seconds)
        const output=fx.atmosphere.apply(frame,view)
        renderer.setRenderTarget(null)
        return output
      }
      draw(.2)
      const bodies=[fx.cast.hero,...fx.cast.opponents]
      const masks=bodies.filter(o=>{
        const {x,z}=o.rig.group.position
        return mass(air,x,z,1,width,40)===0
      }).length
      const density=[]
      for(const x of [-distance/2,distance/2])for(const z of [-8,8]){
        density.push(mass(banks,x,z,32,width,40))
      }
      const outer=[-34,34].map(x=>mass(banks,x,0,24,width,span))
      const first=Math.ceil(fx.plan.events[0].launch*60)
      for(let i=0;i<5;i++)draw((first+i)/60)
      const samples=[],queries=[]
      const pixel=new Uint16Array(4)
      for(let i=5;i<53;i++){
        const query=timer&&gl.createQuery()
        if(query){queries.push(query);gl.beginQuery(timer.TIME_ELAPSED_EXT,query)}
        const start=performance.now()
        const output=draw((first+i)/60)
        if(query)gl.endQuery(timer.TIME_ELAPSED_EXT)
        else{
          renderer.readRenderTargetPixels(output,480,270,1,1,pixel)
          samples.push(performance.now()-start)
        }
      }
      if(timer){
        for(let i=0;i<300&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);i++){
          await new Promise(resolve=>setTimeout(resolve,10))
        }
        const valid=!gl.getParameter(timer.GPU_DISJOINT_EXT)
        for(const query of queries){
          if(valid&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
            samples.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
          }
          gl.deleteQuery(query)
        }
      }
      samples.sort((a,b)=>a-b)
      ranges.push({distance,width,span,outer,masks,density,cellsPerMetre:air.width/width,err:gl.getError(),
        timing:timer?'GPU ms':'synchronized frame ms',samples:samples.length,
        p50:samples[Math.floor(samples.length*.5)],p95:samples[Math.floor(samples.length*.95)]})
    }
  }finally{fx?.dispose();frame.dispose();renderer.dispose()}
  return {ranges,device}
}
