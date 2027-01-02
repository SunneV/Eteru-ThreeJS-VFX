import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {defaultState} from '../src/api/state.js'
import * as atlas from '../src/export/atlas.js'
import {atlasEncoder} from '../src/export/atlasRuntime.js'
import * as tools from '../src/export/atlasTools.js'
import {delivery} from '../src/ui/delivery.js'
import {btn} from '../src/ui/editorButtons.js'
import {icon} from '../src/ui/icons.js'
import {escapeHtml} from '../src/ui/dom.js'

function deferred(){
  let resolve,reject
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no})
  return {promise,resolve,reject}
}

function form(t,loadEncoder){
  const {document}=parseHTML('<main><section></section></main>')
  const dialog=document.querySelector('section')
  const s=defaultState(2)
  const calls=[]
  const stage={
    configure(state){calls.push(state===s?'restore':'configure')},
    invalidate(){calls.push('invalidate')}
  }
  const media=delivery({
    btn,icon,esc:escapeHtml,dialog,loadEncoder,
    showModal(type,title,image,html){dialog.innerHTML=html}
  })
  t.after(()=>media.dispose())
  return {media,stage,calls,dialog,setup:format=>media.setup(format,s,null,false),bake:()=>media.bake(s,stage)}
}

test('atlas module keeps the synchronous public surface and engine order',()=>{
  assert.deepEqual(Object.keys(atlas),['gifSpec','layout','makeGif','makePort','pinContact','portFiles','ports','timeForFrame','writeTile'])
  assert.deepEqual(Object.keys(atlas.ports),['unity','unreal','bevy','godot'])
  assert.equal(atlas.ports,tools.ports)
  const state=defaultState(2),spec=atlas.layout(state),png=new Uint8Array([0,31,255])
  const encoder=atlasEncoder(tools)
  for(const name of ['makeGif','makePort','portFiles']){
    assert.equal(atlas[name].name,name)
    assert.equal(atlas[name].length,encoder[name].length)
  }
  for(const target of ['all','bevy018',...Object.keys(atlas.ports)]){
    const files=atlas.portFiles(state,spec,png,target)
    assert.ok(Array.isArray(files))
    assert.deepEqual(files,encoder.portFiles(state,spec,png,target))
    assert.equal(files[0].data,png)
  }
})

test('the first GIF form opens immediately and an interrupted encoder import never touches the stage',async t=>{
  const load=deferred()
  let requests=0
  const {media,dialog,calls,setup,bake}=form(t,()=>{requests++;return load.promise})
  assert.equal(requests,0)
  setup('gif')
  assert.equal(requests,1)
  assert.ok(dialog.querySelector('#outBudget').textContent.includes('fps'))
  const task=bake()
  assert.equal(await bake(),false)
  const cancel=dialog.querySelector<HTMLElement>('[data-abort]')
  cancel.click()
  assert.equal(await task,false)
  assert.equal(cancel.onclick,null)
  assert.deepEqual(calls,[])
  setup('ports')
  assert.equal(requests,1)
  const next=bake()
  load.resolve({
    makeGif:assert.fail,
    async makePort(){calls.push('port');media.cancel()}
  })
  assert.equal(await next,false)
  assert.deepEqual(calls,['configure','port','restore','invalidate'])
})

test('terminal disposal wins while the encoder is pending and drops later setup',async t=>{
  const load=deferred()
  const {media,dialog,calls,setup,bake}=form(t,()=>load.promise)
  setup('ports')
  const task=bake()
  media.dispose()
  assert.equal(await task,false)
  load.resolve({makePort:assert.fail})
  await Promise.resolve()
  const before=dialog.innerHTML
  setup('gif')
  assert.equal(await bake(),false)
  assert.equal(dialog.innerHTML,before)
  assert.deepEqual(calls,[])
})

test('a failed optional import leaves the stage untouched and the next bake retries',async t=>{
  const load=deferred()
  let attempts=0
  const {media,calls,setup,bake}=form(t,()=>{
    attempts++
    return attempts===1?load.promise:Promise.resolve({async makeGif(){calls.push('gif');media.cancel()}})
  })
  setup('gif')
  const first=bake()
  load.reject(Error('offline'))
  await assert.rejects(first,/offline/)
  assert.deepEqual(calls,[])
  setup('gif')
  assert.equal(await bake(),false)
  assert.equal(attempts,2)
  assert.deepEqual(calls,['configure','gif','restore','invalidate'])
})

test('aborting between progress and the animation frame releases the batch before reading a disposed stage',async t=>{
  const {document}=parseHTML('<main></main>')
  const control=new AbortController()
  const prior={document:globalThis.document,raf:globalThis.requestAnimationFrame}
  t.after(()=>{
    if(prior.document===undefined)delete globalThis.document
    else globalThis.document=prior.document
    if(prior.raf===undefined)delete globalThis.requestAnimationFrame
    else globalThis.requestAnimationFrame=prior.raf
  })
  globalThis.document=document
  Object.assign(document,{createElement:()=>({getContext:()=>({})})})
  globalThis.requestAnimationFrame=resume=>{control.abort();resume(0);return 0}
  let released=0
  const stage={beginCapture:()=>({frame:assert.fail,close(){released++}})}
  await assert.rejects(atlas.makePort(defaultState(2),stage,{columns:4,size:128},()=>{},control.signal),
    {name:'AbortError'})
  assert.equal(released,1)
})

test('a late import error after cancellation is handled and the next form can retry',async t=>{
  const load=deferred()
  let attempts=0
  const {media,calls,setup,bake}=form(t,()=>{
    attempts++
    return attempts===1?load.promise:Promise.resolve({async makeGif(){calls.push('gif');media.cancel()}})
  })
  setup('ports')
  const task=bake()
  media.cancel()
  assert.equal(await task,false)
  load.reject(new TypeError('network interrupted'))
  await new Promise(resolve=>setImmediate(resolve))
  setup('gif')
  assert.equal(await bake(),false)
  assert.equal(attempts,2)
  assert.deepEqual(calls,['configure','gif','restore','invalidate'])
})

test('same-turn cancellation outranks a resolved loader and preserves the cached encoder',async t=>{
  const load=deferred()
  let requests=0
  const {media,dialog,calls,setup,bake}=form(t,()=>{requests++;return load.promise})
  setup('gif')
  const first=bake()
  assert.match(dialog.querySelector('#outStep').textContent,/^Frame 1 \/ \d+$/)
  load.resolve({async makeGif(){calls.push('gif');media.cancel()}})
  media.cancel()
  assert.equal(await first,false)
  assert.deepEqual(calls,[])
  setup('gif')
  const second=bake()
  assert.deepEqual(calls,['configure','gif'])
  assert.equal(await second,false)
  assert.equal(requests,1)
  assert.deepEqual(calls,['configure','gif','restore','invalidate'])
})

test('a slow encoder has an explicit waiting status and a null rejection remains the original error',async t=>{
  const load=deferred()
  const {dialog,calls,setup,bake}=form(t,()=>load.promise)
  setup('ports')
  const task=bake()
  const cancel=dialog.querySelector<HTMLElement>('[data-abort]')
  await new Promise(resolve=>setTimeout(resolve,340))
  assert.equal(dialog.querySelector('#outStep').textContent,'Loading export tools…')
  assert.equal(dialog.querySelector('progress').hasAttribute('value'),false)
  load.reject(null)
  const rejection=await task.then(()=>assert.fail('expected a rejected import'),value=>value)
  assert.equal(rejection,null)
  assert.equal(cancel.onclick,null)
  assert.deepEqual(calls,[])
})
