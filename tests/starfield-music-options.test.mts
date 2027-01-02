import assert from 'node:assert/strict'
import test from 'node:test'
import {parseHTML} from 'linkedom'
import {languages} from '../src/i18n/languages.js'
import {lang,setLanguage} from '../src/i18n/runtime.js'
import {campaign,load,persist,resetCareer,storageKey} from '../src/starfield/campaign.js'
import {popup} from '../src/starfield/orders.js'

test('old careers start at 65 percent, preserving mute and clamping finite levels',()=>{
  assert.equal(campaign().sound,true)
  assert.equal(campaign({sound:false}).sound,false)
  for(const music of [undefined,null,NaN,Infinity,'0.5',false])assert.equal(campaign({music}).music,.65)
  for(const music of [0,.01,.58,.99,1])assert.equal(campaign({music}).music,music)
  assert.equal(campaign({music:-1}).music,0)
  assert.equal(campaign({music:2}).music,1)
})

test('reset preserves the actual music level independently of the master switch',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const rows=new Map([[storageKey,JSON.stringify({wins:8,cleared:8})]])
  const disk={getItem:key=>rows.get(key),setItem:(key,value)=>rows.set(key,value)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:disk})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  const save=load()
  assert.equal(save.music,.65)
  for(const [music,sound] of [[0,true],[.37,false],[1,true]]){
    Object.assign(save,{music,sound,wins:8})
    assert.ok(persist(save))
    assert.equal(load().music,music)
    assert.ok(resetCareer(save))
    assert.deepEqual(load(),campaign({music,sound}))
    assert.deepEqual(save,load())
  }
})

test('port and pause use the local music label and the same accessible percentage control',async t=>{
  const initial=lang
  t.after(()=>setLanguage(initial))
  for(const entry of languages){
    await setLanguage(entry.code)
    const {survivalMenu}=await entry.load()
    for(const [dialog,music] of [['display',0],['pause',.58],['pause',1]] as const){
      const {document}=parseHTML(popup({dialog,save:campaign({music})}))
      const controls=document.querySelectorAll('input[data-sf-music]')
      assert.equal(controls.length,1)
      const input=controls[0] as HTMLElement,row=input.parentElement
      const label=row.querySelector('label'),output=row.querySelector('output[data-sf-music-value]')
      assert.equal(label.textContent.trim(),survivalMenu.music)
      assert.ok(label.querySelector('svg[aria-hidden=true]'))
      assert.equal(label.getAttribute('for'),input.id)
      assert.equal(input.getAttribute('aria-label'),survivalMenu.musicVolume)
      const percent=Math.round(music*100)
      assert.deepEqual(['type','min','max','step','value'].map(k=>input.getAttribute(k)),
        ['range','0','100','1',String(percent)])
      assert.equal(output.getAttribute('for'),input.id)
      assert.equal(output.textContent,percent+'%')
      assert.equal(input.style.getPropertyValue('--level'),output.textContent)
    }
  }
})
