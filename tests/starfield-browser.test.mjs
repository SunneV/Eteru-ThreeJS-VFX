import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'
import {storageKey} from '../src/starfield/campaign.js'
import {shipFor,systems} from '../src/starfield/catalog.js'
import {SAVE_KEY} from '../src/survival/storage.js'

test('browser: launch, scan, fight, buy, resume a save and switch back to the game chooser',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:150000
},async ctx=>{
  const server=await serve()
  ctx.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-flight','browser')})
  ctx.after(()=>edge.close())
  const page=await edge.page()
  const run=source=>page.evaluate(source)
  async function shown(selector){
    const query='document.querySelector('+JSON.stringify(selector)+')'
    for(let i=0;i<650;i++){
      assert.deepEqual(page.errors,[])
      if(await run('!!'+query))return
      await wait(100)
    }
    assert.fail('Missing '+selector)
  }
  async function click(key,value){
    const selector='[data-sf='+key+']'+(value==null?'':'[data-value="'+value+'"]')
    await shown(selector)
    const result=await run('(()=>{const b=document.querySelector('+JSON.stringify(selector)+');if(b.disabled)return false;b.click();return true})()')
    assert.ok(result,selector)
  }
  const saved=()=>run('JSON.parse(localStorage.getItem('+JSON.stringify(storageKey)+'))')
  const go=()=>page.goto(server.origin+'/?starfield=1')
  const entry='.sf-ribbon [data-value=shrike][aria-pressed=true]'
  await page.call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,mobile:false,deviceScaleFactor:1})
  await go()
  await shown(entry)
  await run('localStorage.removeItem('+JSON.stringify(storageKey)+')')
  await run('localStorage.setItem('+JSON.stringify(SAVE_KEY)+',JSON.stringify({coins:871}))')
  await go()
  await shown(entry)
  await run('document.querySelector(".sf-mast eteru-language").click()')
  await shown('#languageMenu[open] [data-locale=pl]')
  await run('document.querySelector("#languageMenu [data-locale=pl]").click()')
  await shown('html[lang=pl] .sf-mast')
  assert.equal(await run('document.querySelector(".sf-mast [data-value=hangar]").textContent.trim()'),'Stocznia')
  await click('preview','meridian')
  assert.equal(await run('document.querySelector(".sf-arm-list").children.length'),6)
  assert.ok(await run('document.querySelector("[data-sf=ship]").disabled'))
  await click('view','refit')
  assert.equal(await run('document.querySelectorAll(".sf-effect").length'),2)
  await click('view','map')
  await click('system',1)
  assert.ok(await run('document.querySelector("[data-sf=launch]").disabled'))
  await click('system',0)
  await click('launch')
  await shown('.sf-combat:not(.in-transit)')
  assert.equal(await run('document.querySelectorAll(".sf-facing").length'),6)
  assert.ok(await run('document.querySelector("[data-sf=scan]").disabled'))
  await click('track')
  await click('alert','red')
  await click('reinforce',0)
  await click('chart')
  await shown('[data-sf=chart][aria-pressed=true]')
  await click('chart')
  await click('camera')
  await shown('.sf-combat.in-cinema')
  await click('camera')
  await click('pause')
  await shown('.sf-modal')
  await click('manual')
  await click('dismiss')
  await shown('[data-sf=leave]')
  await click('dismiss')
  await shown('[data-sf=scan]:enabled')
  await click('scan')
  await shown('.sf-telemetry[data-key=rivet]')
  assert.equal(await run('document.querySelectorAll(".sf-telemetry [data-sf=selectGun]").length'),1)
  await click('inspect',0)
  await click('selectGun',1)
  await shown('[data-sf=fire][data-value="1"][aria-pressed=true]')
  await shown('[data-sf=continue]')
  const balance=await saved()
  assert.equal(balance.cleared,1)
  assert.equal(balance.wins,1)
  assert.ok(balance.credits>=shipFor('caldera').price)
  await click('leave')
  await click('preview','caldera')
  await click('ship','caldera')
  const purchased=await saved()
  assert.equal(purchased.credits,balance.credits-shipFor('caldera').price)
  await go()
  await shown('.sf-ribbon [data-value=caldera][aria-pressed=true]')
  await click('view','map')
  assert.equal(await run('document.querySelector(".sf-heading h1").textContent'),systems[1].name)
  assert.equal(await run('JSON.parse(localStorage.getItem('+JSON.stringify(SAVE_KEY)+')).coins'),871)
  await click('back')
  await shown('.gameTiles')
  assert.equal(await run('!!document.querySelector("#starfieldStudio")'),false)
  assert.deepEqual(page.errors,[])
})
