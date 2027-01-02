import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {deployments} from '../src/combat/space/command.js'
import {launch,serve} from '../scripts/cdp.mjs'

const browser=process.env.VFX_BROWSER_TESTS==='1'
test('browser: space duels replay the same frame and round-trip through the fantasy arena',{
  skip:!browser&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async ctx=>{
  const server=await serve()
  ctx.after(()=>server.close())
  const edge=await launch({profile:path.resolve('build','duel','studio')})
  ctx.after(()=>edge.close())
  const page=await edge.page()
  const resize=(width,height)=>page.call('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
  await resize(960,640)
  await page.goto(server.origin+'/?combat=space&weaponId=5029&fieldId=5017&response=break&seed=731')
  for(let i=0;i<600;i++){
    if(page.errors.length)assert.fail(page.errors.join('\n'))
    if(await page.evaluate("!!document.querySelector('.spaceCombat .cbArena button')"))break
    await sleep(50)
  }
  const result=await page.evaluate('('+exercise.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.equal(result.gl,0)
  assert.ok(result.motion>2&&result.reseed>2&&result.scatter>.05,JSON.stringify(result))
  assert.ok(result.replay<.5&&result.unchanged<.5,JSON.stringify(result))
  assert.equal(result.afterUndo,result.spaceURL)
  assert.equal(result.restored,result.spaceURL)
  assert.match(result.fantasy,/combat=wave/)
  for(const param of ['weaponId=5039','spread=95','fieldId=5018','attacker=arbalest','defender=manta','response=absorb'])
    assert.ok(result.restored.includes(param),param)
  assert.equal(result.fleet,'Arbalest → Manta')
  assert.equal(result.mistVisible,false)
  assert.equal(result.problems,0)
  assert.deepEqual(Object.keys(result.plans),Object.keys(deployments))
  for(const key of ['belt','raid','pincer','eclipse']){
    assert.ok(result.plans[key]&&!result.plans[key].includes('fleet_'),key+' has a localized name')
  }
  const fleet=new URLSearchParams(result.mixed)
  assert.equal(fleet.get('tactic'),'line')
  assert.equal(fleet.get('returnFire'),'true')
  assert.equal(fleet.get('leftArms').split(',')[0],'5032')
  assert.equal(fleet.get('rightWing').split(',')[1],'manta')
  assert.equal(fleet.get('screen'),'13')
  assert.equal(result.recovered,result.mixed)
  assert.match(result.shuffled,/shuffle=1/)
  assert.notEqual(new URLSearchParams(result.shuffled).get('seed'),fleet.get('seed'))
  await resize(390,844)
  const mobile=await page.evaluate(`(async()=>{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const panel=document.querySelector('#combatStudio aside')
    const bounds=panel.getBoundingClientRect()
    return {visible:bounds.left>=0&&bounds.right<=innerWidth&&bounds.bottom<=innerHeight,
      controls:panel.querySelector('.cbFields').clientHeight}
  })()`)
  assert.ok(mobile.visible&&mobile.controls>60,JSON.stringify(mobile))
})

async function exercise(){
  const q=selector=>document.querySelector(selector)
  const button=key=>q('[data-battle="'+key+'"]')
  const click=key=>button(key).click()
  const view=q('#view'),gl=view.getContext('webgl2')
  const canvas=document.createElement('canvas')
  canvas.width=240;canvas.height=160
  const context=canvas.getContext('2d',{willReadFrequently:true})
  const enter=(node,value)=>{
    node.value=value
    for(const type of ['input','change'])node.dispatchEvent(new Event(type,{bubbles:true}))
  }
  const frame=async seconds=>{
    enter(q('#scrub'),seconds)
    await new Promise(resolve=>requestAnimationFrame(resolve))
    context.drawImage(view,0,0,240,160)
    return context.getImageData(0,0,240,160).data
  }
  const diff=(a,b)=>a.reduce((total,x,i)=>total+Math.abs(x-b[i]),0)/a.length
  await frame(.1)
  const impact=await frame(2.98)
  const earlier=await frame(.92)
  const replay=await frame(2.98)
  enter(q('[data-battle-field=seed]'),752)
  const another=await frame(2.98)
  click('weaponId:5039')
  enter(q('[data-battle-field=spread]'),0)
  const focused=await frame(4.22)
  enter(q('[data-battle-field=spread]'),95)
  const scattered=await frame(4.22)
  click('page:1')
  click('fieldId:5018')
  click('response:absorb')
  click('page:2')
  click('attacker:arbalest')
  click('defender:manta')
  const spaceURL=location.search
  const active=await frame(4.12)
  click('arena:fantasy')
  const fantasy=location.search
  await frame(.6)
  click('undo')
  const afterUndo=location.search
  click('redo')
  click('arena:space')
  const back=await frame(4.12)
  const problems=[...document.querySelectorAll('#combatStudio aside button')].filter(el=>el.scrollWidth>el.clientWidth+1).length
  const restored=location.search,fleet=q('#combatStudio header b').textContent
  const mistVisible=button('mist').getClientRects().length!==0
  click('examples')
  const plans=Object.fromEntries([...document.querySelectorAll<HTMLElement>('.cbPlan')].map((button:HTMLElement)=>
    [button.dataset.battle.split(':')[1],button.querySelector('b').textContent]))
  click('deployment:line')
  click('page:2')
  enter(q('[data-battle-field=leftArms-0]'),5032)
  enter(q('[data-battle-field=rightWing-1]'),'manta')
  enter(q('[data-battle-field=screen]'),13)
  const mixed=location.search
  await frame(3.13)
  click('shuffle')
  const shuffled=location.search
  click('undo')
  const recovered=location.search
  await frame(3.13)
  return {gl:gl.getError(),scatter:diff(focused,scattered),motion:diff(impact,earlier),replay:diff(impact,replay),
    reseed:diff(impact,another),unchanged:diff(active,back),spaceURL,fantasy,afterUndo,
    restored,fleet,mistVisible,problems,plans,mixed,shuffled,recovered}
}
