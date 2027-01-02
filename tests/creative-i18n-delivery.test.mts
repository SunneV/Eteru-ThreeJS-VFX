import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {defaultState} from '../src/api/state.js'
import {setLanguage,t} from '../src/i18n/runtime.js'
import {timecode} from '../src/i18n/lang.js'
import {escapeHtml} from '../src/ui/dom.js'
import {btn} from '../src/ui/editorButtons.js'
import {icon} from '../src/ui/icons.js'
import {delivery} from '../src/ui/delivery.js'
import {createEditorExports} from '../src/ui/editorExports.js'
import {prepareEditorDocument} from '../src/ui/editorDocument.js'
import {deliveryMessage} from '../src/ui/deliveryErrors.js'

function setup(context){
  const {document}=parseHTML('<main><section></section></main>')
  const dialog=document.querySelector('section')
  const state={...defaultState(2),energy:1,rate:1,duration:7.5}
  const currentDoc={raw:{name:'<img src=x> Fire & Ice'},resolved:{level:'composition'}}
  const baseSnapshot={state,currentDoc,creativeMode:true,time:1.75,stage:{flat:true} as {flat?:boolean,configure?:()=>void,invalidate?:()=>void,capture?:()=>unknown},canvas:{}}
  const snapshot:typeof baseSnapshot & {modal?:unknown}=baseSnapshot
  const options={
    btn,icon,esc:escapeHtml,dialog,sound:{enabled:false},timeline:{selection:[.2,.8]},
    read:()=>snapshot,positionInCycle:()=>snapshot.time,
    closeModal(){},syncHud(){},toast(){},setWorking(){},setPlayback(){},resetClock(){},
    showModal(type,title,image,html){
      snapshot.modal=type
      dialog.innerHTML='<header><h2 id="modalName">'+escapeHtml(title)+'</h2></header>'+html
    }
  }
  context.after(()=>setLanguage('en'))
  return {state,options,document,snapshot,get:selector=>dialog.querySelector(selector)}
}

test('switching languages keeps export menu buttons, scroll, disabled state and the literal project name',async context=>{
  const {options,snapshot,get}=setup(context)
  const media=createEditorExports(options)
  context.after(()=>media.dispose())
  media.exporting()
  const gif=get('[data-act="save:gif"]')
  gif.disabled=true
  get('.outGroups').scrollTop=90
  await setLanguage('pl')
  assert.equal(get('[data-act="save:gif"]'),gif)
  assert.equal(gif.disabled,true)
  assert.equal(gif.querySelector('b').textContent,t('delivery.gif'))
  assert.equal(gif.getAttribute('aria-description'),t('delivery.range',{start:timecode(1.5),end:timecode(6)}))
  assert.equal(get('.outGroups').scrollTop,90)
  assert.equal(get('.outSource').textContent,snapshot.currentDoc.raw.name)
  assert.equal(get('img'),null)
})

test('the language switch translates GIF and engine forms without replacing inputs, option nodes or checkbox values',async context=>{
  const {options,state,get}=setup(context)
  let loads=0
  const media=delivery({...options,loadEncoder:async()=>{loads++;return {}}})
  context.after(()=>media.dispose())
  for(const [format,key,value,language] of [['gif','width','800','de'],['ports','target','unity','pl']]){
    media.setup(format,state,[.2,.8],true)
    const input=get('[data-output="'+key+'"]'),option=input.querySelector('[value="'+value+'"]')
    const loop=get('[data-output="loop"]')
    loop.checked=false
    option.selected=true
    await setLanguage(language)
    assert.equal(get('[data-output="'+key+'"]'),input)
    assert.equal(input.querySelector('[value="'+value+'"]'),option)
    assert.equal(input.value,value)
    assert.equal(get('[data-output="loop"]'),loop)
    assert.equal(loop.checked,false)
    assert.equal(get('#modalName').textContent,t(format==='gif'?'delivery.gif':'delivery.shaders'))
    assert.equal(get('[value="ab"]').textContent,t('delivery.range',{start:timecode(1.5),end:timecode(6)}))
    assert.ok(get('#outBudget').textContent.includes(timecode(4.5)))
    assert.equal(get('[data-act="bake"]').getAttribute('aria-label'),t(format==='gif'?'delivery.saveGif':'delivery.saveZip'))
  }
  assert.equal(loads,1)
})

test('switching while encoding keeps the current frame and cancellation wired to the same job',async context=>{
  const {options,state,get}=setup(context)
  let report,renders=0
  const media=delivery({...options,loadEncoder:async()=>({
    makeGif(settings,stage,opts,progress,signal){
      renders++
      report=progress
      progress(4,17)
      return new Promise(resolve=>signal.addEventListener('abort',()=>resolve(null),{once:true}))
    }
  })})
  context.after(()=>media.dispose())
  media.setup('gif',state,null,false)
  const result=media.bake(state,{configure(){},invalidate(){}})
  await new Promise(resolve=>setImmediate(resolve))
  const bar=get('progress'),cancel=get('[data-abort]')
  await setLanguage('ja')
  assert.equal(bar,get('progress'))
  assert.equal(bar.value,4/17)
  assert.equal(get('#outStep').textContent,t('delivery.frame',{index:5,total:17}))
  report(17,17)
  await setLanguage('de')
  assert.equal(get('#outStep').textContent,t('delivery.package'))
  assert.equal(get('[data-abort]'),cancel)
  assert.equal(cancel.textContent,t('common.cancel'))
  cancel.click()
  assert.equal(await result,false)
  assert.equal(renders,1)
})

test('style comparisons retain captured canvases and the same frame on a locale switch',async context=>{
  const {document,get,options,snapshot}=setup(context)
  const previous=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=callback=>{callback(0);return 0}
  context.after(()=>{
    if(previous===undefined)delete globalThis.requestAnimationFrame
    else globalThis.requestAnimationFrame=previous
  })
  let captures=0
  snapshot.stage={configure(){},invalidate(){},capture(){captures++;return document.createElement('canvas')}}
  const media=createEditorExports(options)
  context.after(()=>media.dispose())
  await media.compare(false,10)
  const canvas=get('.still canvas'),count=captures
  assert.ok(canvas)
  await setLanguage('pl')
  assert.equal(get('.still canvas'),canvas)
  assert.equal(captures,count)
  assert.equal(get('.fourViews + .small').textContent,t('delivery.compareHint',{time:timecode(1.75)}))
})

test('document and export diagnostics localize only known templates and retain custom names and schema paths',async context=>{
  context.after(()=>setLanguage('en'))
  await setLanguage('pl')
  assert.equal(deliveryMessage('Atlas size exceeds 4096 pixels'),t('deliveryErrors.oversizedAtlas'))
  assert.equal(deliveryMessage('input "custom" must be within [2, 8]'),t('deliveryErrors.limits',{field:'custom',min:2,max:8}))
  assert.equal(deliveryMessage('must be one of number, string'),t('deliveryErrors.choice',{choices:'number, string'}))
  assert.equal(deliveryMessage('layer "Wind" sets unknown input "name"; inputs: hue, radius'),
    t('deliveryErrors.unknownInput',{layer:'Wind',field:'name',choices:'hue, radius'}))
  assert.equal(deliveryMessage('Unknown external error: Two'), 'Unknown external error: Two')
  await assert.rejects(prepareEditorDocument(null),{
    message:t('deliveryErrors.invalidDocument',{path:'/',reason:t('deliveryErrors.document')})
  })
})
