import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {parseHTML} from 'linkedom'
import {createJsIndex,jsRows,serialize} from '../src/ui/jsIndex.js'
import {effects,byId} from '../src/catalog/collection.js'
import {names} from '../src/i18n/lang.js'

function parse(text){
  assert.match(text,/^const effects = \[/)
  assert.doesNotMatch(text,/<\/script/i)
  return JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1))
}

test('copyable JS preserves every variant, stable order and exactly three requested keys',()=>{
  const text=serialize(),rows=parse(text)
  assert.equal(rows.length,effects.length)
  assert.equal(runInNewContext(text+'effects.length'),effects.length)
  for(const [index,e] of effects.entries()){
    const [name,description]=names(e)
    assert.deepEqual(rows[index],{name,type:e.kind,description},'#'+e.id)
  }
  assert.equal(rows.filter(row=>row.type==='volley').length,effects.filter(e=>e.kind==='volley').length)
})

test('English keys, optional keys, filters and playback metadata do not change the renderer type',()=>{
  const s={includeId:true,includeTiming:true}
  const eye=jsRows({...s,query:'#2677'})[0]
  assert.equal(eye.name,byId.get(2677).short)
  assert.equal(eye.id,2677)
  assert.equal(eye.type,'empower')
  assert.equal(eye.description,byId.get(2677).name)
  assert.equal(eye.playback,'once')
  assert.ok(Math.abs(eye.durationSeconds-byId.get(2677).duration/byId.get(2677).energy)<.000051)
  const all=parse(serialize({...s}))
  assert.equal(all.length,effects.length)
  for(const [index,e] of effects.entries()){
    const row=all[index]
    assert.equal(row.name,e.short)
    assert.equal(row.type,e.kind)
    assert.equal(row.description,e.name)
    if(e.shieldMode==='still'){
      assert.equal(row.playback,'still')
      assert.equal(row.durationSeconds,null)
    }else{
      assert.equal(row.playback,e.loop?'loop':'once')
      assert.ok(Math.abs(row.durationSeconds-e.duration/e.energy)<.000051)
    }
  }
  assert.deepEqual(jsRows({query:'light vaults',kind:'aureole'}).length,6)
  assert.equal(jsRows({scope:'current',currentId:351})[0].type,'projectile')
  assert.deepEqual(jsRows({scope:'favorites',favorites:new Set([3501,1301]),includeId:true}).map(r=>r.id),[1301,3501])
  assert.deepEqual(parse(serialize({query:'no_such_entry_xyz'})),[])
})

test('JS modal changes data, copies only matches, then selects the full source on clipboard denial',async t=>{
  const {window,document}=parseHTML('<html><body><main id="dialog"></main></body></html>')
  const dialog=document.querySelector('#dialog')
  const previous=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  const oldDoc=Object.getOwnPropertyDescriptor(globalThis,'document')
  const restore=(k,prop)=>{if(prop)Object.defineProperty(globalThis,k,prop);else delete globalThis[k]}
  t.after(()=>{restore('navigator',previous);restore('document',oldDoc)})
  let copy='',selected=false,denied=false
  Object.defineProperty(globalThis,'document',{value:document,configurable:true})
  const clipboard={async writeText(value){
    if(denied)throw Error('offline')
    copy=value
  }}
  Object.defineProperty(globalThis,'navigator',{value:{clipboard},configurable:true})
  const scope={state:byId.get(4549),fav:new Set([22,355])}
  const app=createJsIndex({dialog,icon:()=>'',esc:String,getCurrent:()=>scope,
    showModal(type,title,art,html){dialog.className=type;dialog.innerHTML=html}})
  const $=key=>dialog.querySelector('[data-js="'+key+'"]')
  const change=(key,value)=>{
    const el=$(key) as HTMLInputElement
    if(el.tagName==='SELECT')Object.defineProperty(el,'value',{value,configurable:true,writable:true})
    else if(el.type==='checkbox')el.checked=value
    else el.value=value
    el.dispatchEvent(new window.Event(key==='query'?'input':'change',{bubbles:true}))
  }
  app.open()
  const code=$('source') as HTMLInputElement
  code.select=()=>{selected=true}
  const initial=parse(code.value)
  assert.equal(initial.length,effects.length)
  assert.ok('name' in initial[0] && 'type' in initial[0] && 'description' in initial[0])
  change('query','#4767')
  change('includeId',true)
  assert.deepEqual(parse(code.value),jsRows({includeId:true,query:'#4767'}))
  ;($('copy') as HTMLElement).click()
  await Promise.resolve()
  assert.equal(copy,code.value)
  change('query','')
  change('scope','favorites')
  assert.deepEqual(parse(code.value).map(r=>r.id),[22,355])
  change('scope','current')
  assert.equal(parse(code.value)[0].id,4549)
  let saved,blob
  t.mock.method(URL,'createObjectURL',value=>{blob=value;return 'blob:test'})
  t.mock.method(window.HTMLAnchorElement.prototype,'click',function(this:HTMLAnchorElement){saved=this.download})
  t.mock.method(globalThis,'setTimeout',()=>0)
  ;($('download') as HTMLElement).click()
  assert.equal(saved,'Eteru-VFX-effects.js')
  assert.equal(await blob.text(),code.value)
  denied=true
  ;($('copy') as HTMLElement).click()
  await Promise.resolve()
  assert.ok(selected)
  assert.match($('status').textContent,/Ctrl\+C/)
  change('query','#999999')
  assert.equal(($('copy') as HTMLButtonElement).disabled,true)
  ;($('clear') as HTMLElement).click()
  assert.equal(parse(code.value).length,effects.length)
})
