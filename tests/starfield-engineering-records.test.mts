import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'

// A grid can wrap the numbers one character at a time without ever
// overflowing. Check the actual width allocated to the active readout.
async function measure(locale){
  const {setLanguage}=await import('/src/i18n/runtime.js')
  const {campaign}=await import('/src/starfield/campaign.js')
  const {battleFor}=await import('/src/starfield/battle.js')
  const {bridge}=await import('/src/starfield/bridge.js')
  const {updateRecords}=await import('/src/starfield/bridgeRecords.js')
  const {selectMode}=await import('/src/starfield/power.js')
  const {combatRate}=await import('/src/starfield/voyage.js')
  await setLanguage(locale)
  const save=campaign({ship:'meridian',ships:['meridian'],crew:{gunnery:15000},cleared:8,auto:true})
  const battle=battleFor(save,6),[hero,bow,flank]=battle.units
  Object.assign(hero,{x:0,z:0,heading:0})
  Object.assign(bow,{x:31,z:0})
  Object.assign(flank,{x:0,z:38})
  const root=document.createElement('main')
  root.id='starfieldStudio'
  root.dataset.view='battle'
  root.innerHTML='<div class="sf-interface">'+bridge(battle)+'</div>'
  document.body.append(root)
  const panel=root.querySelector<HTMLElement>('.sf-engineering')
  panel.hidden=false
  const issues=[]
  const update=()=>updateRecords(panel,{save,battle},combatRate)
  function check(selector){
    const sheet=panel.querySelector(selector)
    if(!sheet||sheet.clientWidth<panel.clientWidth*.8)issues.push('narrow or missing '+selector)
    if(panel.scrollWidth>panel.clientWidth+1)issues.push('horizontal overflow')
  }
  try{
    panel.querySelector<HTMLElement>('[data-readout=batteries]>summary').click()
    update()
    check('.sf-bank-sheet table')
    const rows=panel.querySelectorAll('.sf-bank-sheet tbody tr')
    const firstDps=()=>panel.querySelector('.sf-bank-sheet tbody td')?.textContent
    const cruising=firstDps()
    if(rows.length!==hero.spec.loadout.length)issues.push('missing battery')
    const mark=()=>panel.querySelector('[data-aim="2"]').textContent
    if(!mark().includes('↗'))issues.push('no broadside handoff')
    battle.enabled[2]=false
    update()
    if(mark())issues.push('automatic assignment on a disabled bank')
    if(panel.querySelectorAll('table').length!==1)issues.push('hostile equipment visible before scan')
    bow.scanned=8
    update()
    if(panel.querySelectorAll('table').length!==2)issues.push('missing scanned ship')
    bow.scanned=0
    update()
    if(panel.querySelectorAll('table').length!==1)issues.push('hostile equipment after scan expiry')
    panel.querySelector<HTMLElement>('[data-readout=watch]>summary').click()
    update()
    check('.sf-crew-sheet')
    const active='[data-post=gunnery]'
    panel.querySelector<HTMLElement>(active+'>summary').click()
    check(active+' table')
    panel.scrollTop=80
    const before=panel.scrollTop
    selectMode(hero,'red')
    update()
    if(!panel.querySelector<HTMLDialogElement>(active).open)issues.push('crew sheet collapsed on power change')
    if(Math.abs(panel.scrollTop-before)>1)issues.push('lost scroll position on power change')
    const header=panel.firstElementChild
    panel.scrollTop=0
    if(panel.querySelector('summary').getBoundingClientRect().top<header.getBoundingClientRect().bottom)
      issues.push('header overlaps first row')
    panel.scrollTop=panel.scrollHeight
    const box=panel.getBoundingClientRect(),bar=header.getBoundingClientRect()
    if(Math.abs(bar.top-box.top-panel.clientTop)>1)issues.push('rows bleed above sticky header')
    for(const node of panel.querySelectorAll<HTMLElement>('.sf-row:first-child [data-sf=systems],nav:last-child button')){
      const rect=node.getBoundingClientRect()
      if(rect.top<box.top||rect.bottom>box.bottom||rect.left<box.left||rect.right>box.right)
        issues.push('control outside panel: '+node.dataset.sf)
    }
    panel.querySelector<HTMLElement>('[data-readout=batteries]>summary').click()
    update()
    if(!firstDps()||firstDps()===cruising)issues.push('missing DPS refresh after power change')
    const plan=root.querySelector<HTMLElement>('.sf-plan')
    plan.hidden=false
    plan.querySelector('b').textContent='12'
    if(plan.scrollWidth>plan.clientWidth+1)issues.push('plan exceeds available width')
    const hud=panel.getBoundingClientRect()
    const clear=root.querySelector('.sf-command-tools').getBoundingClientRect()
    function covered(bounds,r){
      return bounds.left<r.right&&bounds.right>r.left&&bounds.top<r.bottom&&bounds.bottom>r.top
    }
    const helm=root.querySelector('.sf-helm')
    for(const node of plan.querySelectorAll('button')){
      const r=node.getBoundingClientRect()
      if(covered(r,hud)||covered(r,clear)||r.right>innerWidth||r.left<0)
        issues.push('blocked planning control: '+node.dataset.sf)
    }
    if(getComputedStyle(helm).visibility==='visible'&&covered(helm.getBoundingClientRect(),hud))
      issues.push('engineering hides the helm')
    return issues
  }finally{root.remove()}
}

test('browser: weapon and crew records use the full engineering panel at desktop and phone sizes',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??tmpdir(),'starfield-records')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title='+JSON.stringify(process.env.ETERU_TEST_TITLE??'Starfield • Engineering panel'))
  for(const [width,height] of [[1920,1080],[1366,768],[390,844],[844,390],[320,568],[720,900],[568,320],[1024,720],[821,412],[1600,900]]){
    const mobile=width<1000
    await page.call('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:5}:{enabled:false})
    await page.call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    for(const lang of ['pl','de','ja']){
      const issues=await page.evaluate('('+measure.toString()+')('+JSON.stringify(lang)+')')
      assert.deepEqual(issues,[],width+'×'+height+' '+lang)
    }
  }
  assert.deepEqual(page.errors,[])
})
