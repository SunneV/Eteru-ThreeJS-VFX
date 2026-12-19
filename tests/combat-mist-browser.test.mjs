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
})
