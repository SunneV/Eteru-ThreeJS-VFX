import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'

// Render production port panels without stepping the simulation. Each
// redraw must preserve the camera rectangle, buttons and scroll position.
async function measure(locale){
  const {setLanguage}=await import('/src/i18n/runtime.js')
  const {campaign}=await import('/src/starfield/campaign.js')
  const {initial}=await import('/src/starfield/voyage.js')
  const {port}=await import('/src/starfield/port.js')
  const {retainPanels}=await import('/src/starfield/panelState.js')
  await setLanguage(locale)
  const state=initial(campaign({ship:'meridian',ships:['meridian'],credits:23,fund:783}))
  const root=document.createElement('section')
  root.id='starfieldStudio'
  root.style.zIndex='9999'
  root.innerHTML='<div class="sf-interface"></div>'
  document.body.append(root)
  const main=root.firstElementChild,issues=new Set(),fixed=new Map()
  const q=s=>root.querySelector(s)
  const values=key=>[...root.querySelectorAll<HTMLElement>('[data-sf='+key+']')].map((e:HTMLElement)=>e.dataset.value)
  function draw(delta){
    const restore=retainPanels(main)
    Object.assign(state,delta)
    root.dataset.view=state.view
    main.innerHTML=port(state)
    restore()
  }
  function check(list){
    for(const key of list.split(',')){
      const rect=q(key).getBoundingClientRect()
      const current=[rect.x,rect.y,rect.width,rect.height]
      const prev=fixed.get(key)
      if(!prev)fixed.set(key,current)
      else if(current.some((v,i)=>Math.abs(v-prev[i])>.5))issues.add('moved '+key)
      if(rect.width<5||rect.height<5)issues.add('collapsed '+key)
    }
    const panel=q('.sf-panel'),button=q('.sf-panel .sf-primary')
    const r=button.getBoundingClientRect()
    if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.add('hidden launch or purchase')
    if(panel.scrollHeight>panel.clientHeight+1||root.scrollWidth>innerWidth)issues.add('overflowing panel')
    for(const slot of root.querySelectorAll('.sf-rig nav button')){
      if(slot.scrollWidth>slot.clientWidth+1)issues.add('overlapping mount labels')
      const at=slot.getBoundingClientRect()
      if(at.width<24||!slot.contains(document.elementFromPoint(at.x+at.width/2,at.y+at.height/2)))issues.add('hidden mount')
    }
    const selected=q('.sf-shop>nav [aria-pressed=true]')
    if(selected){
      const tab=selected.getBoundingClientRect()
      if(!selected.contains(document.elementFromPoint(tab.x+tab.width/2,tab.y+tab.height/2)))issues.add('hidden active tab')
    }
  }
  try{
    draw({view:'orbit'})
    for(const action of ['view','proceed']){
      const button=q('.sf-dock-heading [data-sf='+action+']')
      const at=button.getBoundingClientRect()
      if(!button.contains(document.elementFromPoint(at.x+at.width/2,at.y+at.height/2)))issues.add('hidden orbit control')
    }
    // Cover both locked and available routes. The two-line destination
    // must keep its hit area when the next briefing has three hostiles.
    for(const index of [0,1,6,7]){
      draw({view:'map',index})
      check('.sf-details,.sf-actions,[data-sf=launch]')
      const jump=q('[data-sf=launch]')
      if(jump.scrollHeight>jump.clientHeight+1||jump.scrollWidth>jump.clientWidth+1)issues.add('clipped jump label')
    }
    fixed.clear()
    draw({view:'hangar'})
    for(const preview of values('preview')){
      draw({preview})
      check('.sf-window,.sf-hangar-body,.sf-hangar-schematic,.sf-specs,.sf-actions,.sf-primary,.sf-ribbon')
    }
    fixed.clear()
    draw({view:'refit'})
    const refit='.sf-window,.sf-rig,.sf-rig nav,.sf-orbit,.sf-shop>nav,.sf-shop-body,.sf-primary'
    for(const tab of values('tab')){
      draw({tab})
      check(refit)
    }
    for(const rack of [0,2,4]){
      for(const sample of [0,1]){
        draw({tab:'arm',rack,sample})
        check(refit+',.sf-banks,[data-range-sample]')
      }
    }
    function fill(){
      const banks=q('.sf-banks')
      for(let i=banks.childElementCount;i<48;i++)banks.append(banks.firstElementChild.cloneNode(true))
      return banks
    }
    const banks=fill(),shop=q('.sf-shop-body')
    banks.scrollTop=banks.scrollHeight
    if(!banks.scrollTop||shop.scrollTop||q('.sf-shop').scrollTop)issues.add('catalog did not scroll independently')
    shop.scrollTop=42
    const saved=[banks.scrollTop,shop.scrollTop]
    const restore=retainPanels(main)
    main.innerHTML=port(state)
    fill()
    restore()
    if(q('.sf-banks').scrollTop!==saved[0]||q('.sf-shop-body').scrollTop!==saved[1])issues.add('lost scroll position')
    const bank=values('bank').find(key=>key!==q('.sf-banks [aria-pressed=true]').dataset.value)
    draw({bank})
    const slots=q('.sf-banks').getBoundingClientRect()
    const active=q('.sf-banks [aria-pressed=true]').getBoundingClientRect()
    if(active.top<slots.top-1||active.bottom>slots.bottom+1)issues.add('new selection outside catalog')
    // Even the largest retrofit must expose every station, including the
    // selected one after changing tabs or buying the last mount.
    for(const sockets of [1,5,7]){
      fixed.clear()
      state.save=campaign({ship:'meridian',ships:['meridian'],sockets,credits:1500000})
      draw({tab:'arm',bank:'',rack:4+sockets})
      check(refit)
      if(values('rack').length!==sockets+5)issues.add('missing purchased socket')
      for(const tab of ['core','support','arm']){
        draw({tab})
        check(refit)
      }
      const selected=q('.sf-rig [aria-pressed=true]')
      if(selected?.dataset.value!==String(sockets+4))issues.add('lost selected socket')
    }
    return [...issues]
  }finally{root.remove()}
}

test('browser: changing hulls, prices, refit tabs and weapons keeps the port controls anchored',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??tmpdir(),'starfield-port')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title='+JSON.stringify(process.env.ETERU_TEST_TITLE??'Starfield • Port layout stability'))
  for(const [width,height,mobile] of [[1920,1080,false],[1366,768,false],[900,680,false],
    [390,844,true],[320,568,true],[844,390,true],[568,320,true],[540,320,true],[480,300,true]]){
    await page.call('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:5}:{enabled:false})
    await page.call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    for(const locale of ['pl','en','de','ja']){
      const issues=await page.evaluate('('+measure.toString()+')('+JSON.stringify(locale)+')')
      assert.deepEqual(issues,[],width+'×'+height+' '+locale)
    }
  }
  assert.deepEqual(page.errors,[])
})
