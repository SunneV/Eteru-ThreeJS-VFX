import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {armQuote,campaign,install,load,persist,storageKey} from '../src/starfield/campaign.js'
import {outfit,previewMount} from '../src/starfield/catalog.js'
import {accuracy,accuracyLimit} from '../src/starfield/accuracy.js'
import {arsenal} from '../src/starfield/arsenal.js'
import {firepower} from '../src/starfield/firepower.js'
import {piercing} from '../src/starfield/penetration.js'
import {gunArc,label,number} from '../src/starfield/instruments.js'
import {port} from '../src/starfield/port.js'
import {initial,voyage} from '../src/starfield/voyage.js'

const flagship=()=>campaign({ship:'meridian',ships:['meridian'],sockets:7,core:'stellar',
  cores:['stellar'],cleared:8,patrol:504,credits:1e6,crew:{gunnery:24000}})

function shop(save){
  const state=initial(save)
  const {action}=voyage({state,draw(){},commit(){},audio:{play(){}}})
  action('view','refit')
  const view=()=>parseHTML('<main>'+port(state)+'</main>').document
  const get=selector=>view().querySelector(selector)
  const choose=selector=>{
    const button=get(selector)
    assert.ok(button&&!button.disabled,selector)
    action(button.dataset.sf,button.dataset.value)
  }
  const stat=key=>[...view().querySelectorAll('[data-stat="'+key+'"] td')].map(el=>el.textContent)
  return {state,view,choose,get,stat}
}

test('replacing a narrow railgun previews the physical station arc including expansion seats',()=>{
  const save=flagship()
  assert.ok(install(save,0,'longbow'))
  const {choose,get,stat,view}=shop(save)
  choose('[data-sf=family]:first-child')
  choose('[data-sf=bank][data-value=vela]')
  const model=outfit(save),actual=gunArc(model.loadout[0])
  const opening=gunArc(previewMount(model,0,'vela').slots[0])
  assert.notEqual(opening,actual)
  assert.deepEqual(stat('angle'),[actual,opening,opening])
  const matches=view().querySelectorAll('[data-sf=assign]')
  assert.equal(matches.length,model.slots.length)
  for(const button of matches){
    const slot=Number((button as HTMLElement).dataset.value.split('/')[0])
    assert.ok((button as HTMLElement).title.endsWith(gunArc(previewMount(model,slot,'vela').slots[slot])))
  }
  choose('[data-sf=family]:last-child')
  choose('[data-sf=bank][data-value=gale]')
  const issue=get('[data-sf=install][data-value="gale/1"]')
  assert.ok(issue.disabled)
  assert.equal(issue.title,label('sideSocket',{size:'M'}))
  choose('[data-sf=assign][data-value="2/gale"]')
  assert.equal(get('[data-sf=install][data-value="gale/1"]').disabled,false)
})

test('filters retain the chosen size where possible and never strand a family without options',()=>{
  const save=flagship(),before=structuredClone(save)
  const {choose,get,view,stat,state}=shop(save)
  choose('[data-sf=caliber][data-value^="XL/"]')
  choose('[data-sf=bank][data-value=zenith]')
  choose('[data-sf=demo][data-value="1"]')
  const gun=arsenal.zenith[1]
  assert.equal(get('.sf-weapon-head>span').textContent,label(gun.trait))
  assert.equal(stat('piercing')[2],Number(piercing(gun).toFixed(2))+' km')
  choose('[data-sf=family]:first-child')
  assert.equal(state.caliber,'XL')
  for(const button of view().querySelectorAll<HTMLElement>('[data-sf=bank]'))assert.equal(arsenal[button.dataset.value][0].size,'XL')
  choose('[data-sf=caliber][data-value^="S/"]')
  choose('[data-sf=family]:last-child')
  assert.equal(state.caliber,'')
  assert.ok(get('[data-sf=caliber][data-value^="S/"]').disabled)
  assert.ok(get('[data-sf=bank][aria-pressed=true]'))
  assert.deepEqual(save,before)
})

test('the damage breakdown compares the actual battery with both marks on the same command clock',()=>{
  const save=flagship(),model=outfit(save)
  const {get,choose,stat}=shop(save)
  choose('[data-sf=bank][data-value=zenith]')
  const outputs=[model.loadout[0],...arsenal.zenith].map(g=>firepower(model,g))
  assert.deepEqual(stat('dps'),outputs.map(p=>number(p.shield)+' / '+number(p.hull)))
  assert.deepEqual(stat('cycle'),outputs.map(p=>number(p.seconds)+' s'))
  assert.ok(get('#sf-dps-bonus').hasAttribute('hidden'))
  choose('[data-sf=showStat][data-value=dps]')
  choose('[data-sf=demo][data-value="1"]')
  assert.equal(get('[data-sf=showStat][data-value=dps]').getAttribute('aria-expanded'),'true')
  assert.ok(!get('#sf-dps-bonus').hasAttribute('hidden'))
  assert.ok(get('#sf-dps-bonus').textContent.includes(label('dpsHint')))
  for(const source of ['base','generator','crew','routing']){
    const cells=get('[data-source="'+source+'"]').querySelectorAll('td')
    assert.deepEqual([...cells].map(el=>el.textContent.split(' / ').map(Number)),
      outputs.map(p=>[number(p[source].shield),number(p[source].hull)]))
  }
})

test('accuracy exposes its inputs and limit without combining bonuses with the damage rows',()=>{
  const save=flagship(),model=outfit(save)
  const {choose,get,stat}=shop(save)
  choose('[data-sf=bank][data-value=lark]')
  choose('[data-sf=showStat][data-value=dps]')
  choose('[data-sf=showStat][data-value=accuracy]')
  assert.ok(get('#sf-dps-bonus').hasAttribute('hidden'))
  const details=get('#sf-accuracy-bonus')
  assert.ok(!details.hasAttribute('hidden'))
  assert.ok(details.textContent.includes(accuracyLimit+'%'))
  const values=[model.loadout[0],...arsenal.lark].map(gun=>accuracy(model,gun))
  assert.deepEqual(stat('accuracy'),values.map(a=>number(a.total)+'%'))
  for(const key of ['base','weapon','crew']){
    const cells=details.querySelectorAll('[data-source="'+key+'"] td')
    assert.deepEqual([...cells].map(el=>parseFloat(el.textContent)),values.map(a=>number(a[key])))
  }
})

test('a legacy licence and a new gun survive a purchase, two save loads and a free refit',t=>{
  const previous=globalThis.localStorage
  const storage=new Map([[storageKey,JSON.stringify({revision:2,unlocked:{beam:1},fitted:{beam:1},
    racks:{shrike:['pulse','beam']},grades:{shrike:[0,1]},credits:1e6,cleared:8,patrol:504})]])
  Object.assign(globalThis,{localStorage:{getItem:key=>storage.get(key),setItem:(key,raw)=>storage.set(key,raw)}})
  t.after(()=>{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous})
  const save=load(),price=armQuote(save,0,'lark',1)
  assert.deepEqual(save.racks.shrike,['beam','pulse'])
  assert.ok(price>0)
  const {choose}=shop(save)
  choose('[data-sf=bank][data-value=lark]')
  choose('[data-sf=install][data-value="lark/1"]')
  assert.equal(save.credits,1e6-price)
  assert.ok(persist(save))
  const restored=load()
  assert.deepEqual(restored,save)
  for(const key of ['beam','lark'])assert.ok(install(restored,0,key,1))
  assert.ok(persist(restored))
  assert.deepEqual(load(),save)
})
