import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {languages} from '../src/i18n/languages.js'
import {lang,setLanguage} from '../src/i18n/runtime.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign,settle} from '../src/starfield/campaign.js'
import {activityXP,contractXP,duty,experience,milestones,stations} from '../src/starfield/crew.js'
import {message} from '../src/starfield/instruments.js'
import {watch,updateWatch} from '../src/starfield/watch.js'

function fixture(crew={}){
  const save=campaign({crew}),battle=battleFor(save,0)
  const {document,window}=parseHTML('<main>'+watch()+'</main>')
  const root=document.querySelector('main')
  const post=key=>root.querySelector('[data-duty="'+key+'"]')
  const gains=()=>stations.map(key=>Number(post(key).querySelector('small').textContent))
  const refresh=()=>updateWatch(root,{save,battle})
  refresh()
  return {save,battle,root,window,post,gains,refresh}
}

test('the watch shows confirmed rank and live activity separately from the contract award',()=>{
  const {save,battle,root,post,gains,refresh}=fixture({helm:8})
  assert.equal(root.querySelectorAll('.sf-watch .sf-post').length,5)
  assert.ok(!root.innerHTML.includes('undefined'))
  assert.deepEqual(gains(),[0,0,0,0,0])
  const helm=post('helm') as HTMLElement
  assert.equal(helm.querySelector('em').style.width,'25%')
  assert.equal(helm.querySelector('u').style.width,'0%')
  Object.assign(battle.practice,{distance:15,turn:.75,hits:7,blocks:3,energy:45,faults:1})
  battle.units[0].repair.stock-=4
  refresh()
  assert.deepEqual(gains(),[8,7,9,3,10])
  assert.equal(helm.querySelector('em').style.width,'25%')
  assert.equal(helm.querySelector('u').style.width,'25%')
  assert.equal(helm.querySelector('b').textContent,'1')
  assert.equal(helm.dataset.pending,'false')
  assert.ok(helm.title.includes('+14')&&helm.title.includes('30 XP'))
  assert.equal(save.crew.helm,8)
})

test('flight and combat actions raise counters without awarding perks on retreat or defeat',()=>{
  const {battle,save,refresh,gains}=fixture()
  const original=structuredClone(save)
  command(battle,'track')
  command(battle,'alert','red')
  for(let n=0;n<60*15;n++){
    tick(battle,1/60)
    battle.events.length=0
    if(n%6===0)refresh()
  }
  refresh()
  assert.ok(gains().slice(0,4).every(n=>n>0))
  assert.deepEqual(gains(),Object.values(activityXP(battle)))
  assert.equal(settle(save,battle),0)
  battle.done='lost'
  refresh()
  assert.deepEqual(gains(),[0,0,0,0,0])
  assert.equal(settle(save,battle),0)
  assert.deepEqual(save,original)
})

test('forecast promotions saturate the rail and settle exactly once, including the final rank',()=>{
  const {battle,save,refresh,post,gains}=fixture({helm:31,reactor:milestones.at(-1)-1,repair:milestones.at(-1)})
  Object.assign(battle.practice,{distance:300,hits:60,blocks:17,energy:2600,faults:9})
  refresh()
  assert.deepEqual(gains(),[26,26,26,1,0])
  assert.equal((post('helm') as HTMLElement).dataset.pending,'true')
  assert.equal(post('helm').querySelector('b').textContent,'1')
  assert.equal(post('helm').querySelector('u').style.width,'3.125%')
  assert.equal(post('repair').querySelector('em').style.width,'100%')
  for(const key of stations){
    assert.equal(experience(battle)[key],activityXP(battle)[key]+contractXP(battle))
  }
  battle.done='won'
  refresh()
  assert.equal(save.crew.helm,31)
  assert.ok(settle(save,battle)>0)
  refresh()
  assert.equal((post('helm') as HTMLElement).dataset.pending,'false')
  assert.equal(post('helm').querySelector('b').textContent,'2')
  assert.deepEqual(gains(),[0,0,0,0,0])
  assert.equal(duty(save.crew,'reactor').level,100)
  assert.equal(save.crew.helm,71)
  assert.equal(settle(save,battle),0)
  refresh()
  assert.equal(save.crew.helm,71)
})

test('unchanged progress writes nothing, while a fresh bridge receives the existing counters',()=>{
  const {root,window,battle,refresh,gains}=fixture()
  battle.practice.hits=6
  refresh()
  const observer=new window.MutationObserver(()=>{})
  observer.observe(root,{subtree:true,attributes:true,childList:true,characterData:true})
  for(let i=0;i<45;i++)refresh()
  assert.equal(observer.takeRecords().length,0)
  observer.disconnect()
  root.innerHTML=watch()
  refresh()
  assert.deepEqual(gains(),[0,6,0,0,0])
})

test('crew watch tooltips use the active language, including both shield perks',async t=>{
  const initial=lang
  t.after(()=>setLanguage(initial))
  const {post,refresh}=fixture({shields:78})
  for(const {code} of languages){
    await setLanguage(code)
    refresh()
    for(const key of stations){
      const cell=post(key) as HTMLElement
      assert.equal(cell.getAttribute('aria-label'),cell.title)
      assert.ok(cell.title.includes(message(key==='shields'?'shield':key)))
      assert.doesNotMatch(cell.title,/undefined|NaN|starfield\.|\{n\}/)
    }
    const shield=post('shields') as HTMLElement
    assert.ok(shield.title.includes(message('reflect'))&&shield.title.includes(message('surge')))
  }
})
