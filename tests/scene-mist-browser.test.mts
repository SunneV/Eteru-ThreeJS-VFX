import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'

test('browser: scene mist is reversible at a cut and the narrow toolbar fits', {
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:path.resolve('build','scene-mist-'+randomUUID())})
  t.after(()=>edge.close())
  const page=await edge.page()
  const resize=width=>page.call('Emulation.setDeviceMetricsOverride',{width,height:600,mobile:false,deviceScaleFactor:1})
  await resize(960)
  await page.goto(server.origin+'/?scene=archmage-gothic-duel')
  for(let i=0;i<600;i++){
    if(page.errors.length)assert.fail(page.errors.join('\n'))
    if(await page.evaluate("document.body.classList.contains('sceneView')&&document.querySelector('#loader').hidden"))break
    await sleep(50)
  }
  const sample=await page.evaluate(`(async()=>{
    const button=document.querySelector('[data-act=sceneMist]'),slider=document.querySelector('#scrub')
    const view=document.querySelector('#view'),gl=view.getContext('webgl2')
    if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null
    if(!button.offsetWidth||button.getAttribute('aria-pressed')!=='true')throw Error('Missing mist control')
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
    const frame=async seconds=>{
      slider.value=seconds
      for(const type of ['input','change'])slider.dispatchEvent(new Event(type,{bubbles:true}))
      await new Promise(resolve=>requestAnimationFrame(resolve))
      ctx.drawImage(view,0,0,240,150)
      return ctx.getImageData(0,0,240,150).data
    }
    const diff=(a,b)=>a.reduce((sum,n,i)=>sum+Math.abs(n-b[i]),0)/a.length
    const active=await frame(.63)
    await frame(32)
    const rewind=await frame(.63)
    button.click()
    const off=await frame(.63)
    button.click()
    const on=await frame(.63)
    return {effect:diff(active,off),rewind:diff(active,rewind),repeat:diff(active,on),err:gl.getError()}
  })()`)
  assert.deepEqual(page.errors,[])
  if(!sample)return t.skip('Floating-point render targets unavailable')
  assert.equal(sample.err,0)
  assert.ok(sample.effect>1&&sample.rewind<.5&&sample.repeat<.5,JSON.stringify(sample))
  for(const width of [320,375,721,960]){
    await resize(width)
    const right=await page.evaluate("document.querySelector('.sceneLooks .outLaunch').getBoundingClientRect().right")
    assert.ok(right>0&&right<=width,'export at '+width+'px ends at '+right)
  }
})
