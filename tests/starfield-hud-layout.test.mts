import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'

// Exercise production telemetry deterministically. No GPU or combat timing
// is needed to reproduce a wrapping status label or an off-centre button.
async function measure(language){
  const {setLanguage}=await import('/src/i18n/runtime.js')
  const {bridge,updateBridge}=await import('/src/starfield/bridge.js')
  const {campaign}=await import('/src/starfield/campaign.js')
  const {popup}=await import('/src/starfield/orders.js')
  const {initial,prepareRoute}=await import('/src/starfield/voyage.js')
  await setLanguage(language)
  const state=initial(campaign({ship:'meridian',ships:['meridian'],cleared:7,bays:4,hangar:3,flak:3,defenses:3}))
  const battle=state.battle=prepareRoute(state)
  const [pilot,foe]=battle.units
  const root=document.createElement('section')
  root.id='starfieldStudio'
  root.dataset.view='battle'
  root.style.zIndex='9999'
  root.innerHTML='<div class="sf-interface">'+bridge(battle)+'</div>'
  root.insertAdjacentHTML('beforeend','<output class="sf-toast">Działo jonowe · 2 × 72° · 0–31 km</output>')
  document.body.append(root)
  const find=s=>root.querySelector(s)
  const visible=s=>find(s).getBoundingClientRect().width>0
  const hit=s=>{
    const b=find(s),r=b.getBoundingClientRect()
    return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }
  const slots=['.sf-ship','.sf-maintenance','.sf-target','.sf-target b','.sf-target button',
    '.sf-track canvas','.sf-deck canvas','.sf-scan-command','.sf-fire .sf-bar','.sf-rack',
    '.is-selected .sf-weapon','.is-selected .sf-auto','.sf-volley button','.sf-energy',
    '.sf-tools','.sf-helm','.sf-bearing','.sf-thrust']
  const rows=[]
  function sample(name,stress=false){
    updateBridge(root,state,false)
    if(stress){
      find('.sf-target strong').textContent='Very long name of an experimental carrier'
      find('.is-selected strong').textContent='Long-range shield-piercing bombardment battery III'
      find('.is-selected b').textContent='Recalibrating · 102.2 s'
      for(const post of root.querySelectorAll('.sf-post small'))post.textContent='+125'
    }
    const rects:Record<string,[number,number,number,number]>={}
    for(const s of slots){
      const {x,y,width,height}=find(s).getBoundingClientRect()
      rects[s]=[x,y,width,height]
    }
    const scanner=visible('[data-sf=scan]')?'[data-sf=scan]':'[data-sf=cycleGun]'
    const r=find(scanner).getBoundingClientRect()
    rects.scan=[r.x,r.y,r.width,r.height]
    rows.push({name,rects})
  }
  try{
    await document.fonts.ready
    sample('search')
    const acquire=hit('.sf-acquire')
    battle.approach=0
    battle.target=foe.id
    foe.z=pilot.z
    foe.x=pilot.x+123.4
    sample('approach')
    foe.x=pilot.x+8
    foe.shields=false
    sample('lock')
    const scan=hit('[data-sf=scan]')
    foe.scanned=10.4
    battle.cruise=true
    sample('scan')
    const select=hit(visible('[data-sf=cycleGun]')?'[data-sf=cycleGun]':'[data-sf=selectGun]')
    battle.volley={at:battle.time+4,target:foe.id,slots:pilot.spec.loadout.map((_,i)=>i)}
    for(const [i,gun] of pilot.spec.loadout.entries()){
      state.slot=i
      pilot.wait[gun.id]=5.6
      sample('reload '+i)
    }
    pilot.faults[pilot.spec.loadout[state.slot].id]=13.2
    foe.scanned=.3
    sample('repair')
    sample('long names',true)
    const alert=find('.sf-toast').getBoundingClientRect()
    const wing=find('.sf-airwing').getBoundingClientRect()
    const clear=alert.bottom<=wing.top||alert.right<=wing.left
    const helm=find('.sf-helm').getBoundingClientRect(),stick=find('.sf-stick').getBoundingClientRect()
    const steer=!stick.width||helm.right<=stick.left||helm.top>=stick.bottom
    const range=find('.is-selected .sf-weapon small')
    const readable=range.clientWidth>0&&range.clientHeight>0&&range.scrollWidth<=range.clientWidth
    // A small screen may scroll the notes, but the explicit helm choices
    // must stay reachable and the introductory rows must never overlap.
    root.insertAdjacentHTML('beforeend','<div class="sf-dialog">'+popup({...state,dialog:'tutorial'})+'</div>')
    for(const animation of find('.sf-dialog').getAnimations({subtree:true}))animation.finish()
    const menu=hit('[data-sf=engage]')&&hit('.sf-dialog [data-sf=dismiss]')
    const tips=[...root.querySelectorAll('.sf-callout,.sf-guide-row')].every(row=>{
      const bottom=row.getBoundingClientRect().bottom
      return [...row.children].every(item=>item.getBoundingClientRect().bottom<=bottom+1.5)
    })
    // A hit must only move the fill, even at zero. Resizing the gradient
    // caused a long raster stall on the first shield break.
    const meters=['[data-face]','[data-hitpoints]'].map(selector=>{
      const track=find('.sf-fire .sf-bar'+selector+' i')
      const width=track.getBoundingClientRect().width
      return [100,37,0].every(percent=>{
        track.parentElement.style.setProperty('--level',percent+'%')
        for(const animation of track.getAnimations({subtree:true}))animation.finish()
        const fill=getComputedStyle(track,'::before')
        const offset=new DOMMatrixReadOnly(fill.transform).m41
        const end=parseFloat(fill.width)+offset
        return width>0&&fill.transitionProperty==='transform'&&Math.abs(end-width*percent/100)<.5
      })
    })
    return {rows,meters,acquire,scan,select,clear,steer,readable,menu,tips,touch:matchMedia('(any-pointer:coarse)').matches}
  }finally{root.remove()}
}

test('browser: target, scanning and reloads keep both scopes and flight controls stationary',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:90000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??tmpdir(),'starfield-hud')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title='+JSON.stringify(process.env.ETERU_TEST_TITLE??'Starfield • HUD layout stability'))
  for(const [width,height,mobile] of [[1920,1080,false],[1366,768,false],[1024,768,false],
    [390,844,true],[320,568,true],[844,390,true],[568,320,true],[540,320,true],[480,320,true]]){
    await page.call('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:5}:{enabled:false})
    await page.call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    for(const locale of ['pl','en','de','ja']){
      const data=await page.evaluate('('+measure.toString()+')('+JSON.stringify(locale)+')')
      const at=width+'×'+height+' '+locale
      assert.equal(data.touch,mobile,at)
      assert.deepEqual(data.meters,[true,true],at+' incorrect shield or hull fill')
      assert.ok(data.acquire&&data.scan&&data.select,at+' obscured target action')
      assert.ok(data.clear,at+' notice over wing status')
      assert.ok(data.menu&&data.tips,at+' clipped or overlapping first-flight instructions')
      assert.ok(data.steer,at+' stick overlaps throttle')
      if(mobile&&width>height)assert.ok(data.readable,at+' missing or clipped battery range')
      const before=data.rows[0].rects
      assert.ok(before['.sf-track canvas'][2]>50,at+' unreadable scope')
      assert.equal(before['.sf-track canvas'][2],before['.sf-deck canvas'][2],at+' mismatched scopes')
      for(const {name,rects} of data.rows){
        for(const [key,r] of Object.entries<[number,number,number,number]>(rects)){
          assert.ok(r.every((v,i)=>Math.abs(v-before[key][i])<.5),at+' '+name+' moved '+key+' '+before[key]+' → '+r)
        }
      }
    }
  }
  assert.deepEqual(page.errors,[])
})
