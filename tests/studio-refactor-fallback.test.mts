import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'

test('browser: a camera keyframe URL keeps Creative usable in a Canvas2D fallback',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const browser=await launch({profile:path.join(tmpdir(),'eteru-flat'),args:['--disable-webgl']})
  t.after(()=>browser.close())
  const page=await browser.page()
  await page.goto(server.origin+'/?creative=4818&tracks=camera&keyframe=impact')
  const ready="document.querySelector('#notice')?.textContent==='Camera editing requires WebGL 2'"
  for(let i=0;i<200&&!page.errors.length;i++){
    if(await page.evaluate(ready))break
    await wait(100)
  }
  assert.deepEqual(page.errors,[])
  assert.equal(await page.evaluate(ready),true)
  const result=await page.evaluate(`(()=>{
    const find=selector=>document.querySelector(selector)
    find('#crCameraTab').click()
    find('#creativeInspector [data-cr="tab:color"]').click()
    return {
      canvas:find('#view').getAttribute('aria-label'),
      workspace:document.body.dataset.workspace,
      camera:document.body.classList.contains('crCamera'),
      color:!!find('#creativeInspector [data-cr="abCompare"]')
    }
  })()`)
  assert.deepEqual(result,{canvas:'Simplified 2D preview',workspace:'creative',camera:false,color:true})
  await page.evaluate(`document.querySelector('[data-cr="shelfMode:blocks"]').click()`)
  const sample="document.querySelector('.crSample span')?.textContent==='Unavailable'"
  for(let i=0;i<60&&!page.errors.length;i++){
    if(await page.evaluate(sample))break
    await wait(100)
  }
  assert.equal(await page.evaluate(sample),true)
  assert.deepEqual(page.errors,[])
})

test('browser: only GIF and engine forms request the optional export module and reuse it', {
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const browser=await launch({profile:path.join(tmpdir(),'eteru-exports'),args:['--disable-gpu','--disable-webgl']})
  t.after(()=>browser.close())
  // The unbundled editor imports more modules than the default timing buffer.
  const page=await browser.page({init:'performance.setResourceTimingBufferSize(8192)'})
  await page.goto(server.origin+'/?fx=2&seed=7742')
  const field=key=>'document.querySelector(\'[data-act="'+key+'"]\')'
  async function until(expression){
    for(let i=0;i<180&&!page.errors.length;i++){
      if(await page.evaluate('!!('+expression+')'))return
      await wait(60)
    }
    assert.fail('Timed out waiting for '+expression+' '+page.errors.join(' '))
  }
  async function click(key){
    await until(field(key))
    await page.evaluate(field(key)+'.click()')
  }
  const count="performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/src/export/atlasTools.js')).length"
  const native="performance.getEntriesByType('resource').filter(r=>r.name.endsWith('/src/export/ports/atelierBevy.js')).length"
  await click('export')
  await until(field('save:gif'))
  assert.equal(await page.evaluate(count),0)
  assert.equal(await page.evaluate(native),0)
  await page.evaluate('HTMLAnchorElement.prototype.click=function(){window.savedFile=this.download};true')
  await click('save:atelier')
  await until("window.savedFile?.startsWith('Eteru-AtelierBevy-')")
  assert.equal(await page.evaluate(native),1)
  assert.equal(await page.evaluate(count),0)
  await click('export')
  await click('save:gif')
  await until("document.querySelector('#outBudget')?.textContent.includes('fps')")
  await until(count+'===1')
  await click('export')
  await click('save:ports')
  await until("document.querySelector('#outBudget')?.textContent.includes('RGBA')")
  assert.equal(await page.evaluate(count),1)
  assert.equal(await page.evaluate(native),1)
  assert.deepEqual(page.errors,[])
})
