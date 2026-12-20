import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {createEmptyCreativeDoc} from '../src/catalog/creativeConvert.js'
import {createEditorHistory} from '../src/ui/editorData.js'
import {documentSettings} from '../src/ui/editorDocument.js'
import {createDocumentTransfers} from '../src/ui/editorTransfers.js'
import {createCreativeOpener} from '../src/ui/creativeOpener.js'
import {createEditorSelection,panelDefaults,selectionState} from '../src/ui/editorPresets.js'

test('undo history retains only its newest slots and restores a failed asynchronous move',async()=>{
  const trail=createEditorHistory(2)
  const [a,b,c,d]=[1,2,3,4].map(id=>({id}))
  trail.save(a)
  trail.save(b)
  trail.save(c)
  assert.deepEqual(trail.stack,[b,c])
  assert.equal(await trail.restore(d,false,async target=>{assert.equal(target,c);return false}),false)
  assert.deepEqual(trail.stack,[b,c])
  assert.deepEqual(trail.future,[])
  assert.equal(trail.move(d,false),c)
  assert.equal(trail.move(c,true),d)
  assert.equal(trail.move(d,false),c)
  trail.save(c)
  assert.equal(trail.move(d,true),null)
  await assert.rejects(trail.restore(d,false,async()=>{throw Error('load failed')}),/load failed/)
  assert.deepEqual(trail.stack,[b,c])
  const pending=trail.restore(d,false,async()=>false)
  trail.clear()
  await pending
  assert.deepEqual(trail.stack,[])
  assert.deepEqual(trail.future,[])
})

test('preset variants retain only compatible presentation and edit fields',()=>{
  const state={...defaultState(2),wind:7,style:'stylized',density:1.75,clipSeconds:2.8,repeat:false}
  const before=structuredClone(state)
  const ordinary=selectionState(state,3,true)
  const variant=selectionState(state,3,false,true)
  assert.equal(ordinary.wind,7)
  assert.equal(ordinary.style,'stylized')
  assert.equal(ordinary.repeat,true)
  assert.equal(ordinary.density,defaultState(3).density)
  assert.equal(variant.density,1.75)
  assert.equal(variant.clipSeconds,2.8)
  const defaults=panelDefaults(state,'params')
  assert.ok(Object.hasOwn(defaults,'clipSeconds'))
  assert.equal(defaults.clipSeconds,undefined)
  assert.equal(defaults.density,defaultState(2).density)
  assert.deepEqual(Object.keys(panelDefaults(state,'wind')),['wind','direction','gusts'])
  assert.deepEqual(state,before)
})

test('scene and creative settings preserve camera, repeat and palette semantics',()=>{
  const state={...defaultState(7),repeat:false,clipSeconds:5,viewMode:'normal'}
  const doc={level:'composition',loop:false,name:'Project',duration:8,palette:['#112233','#445566','#778899']}
  assert.equal(documentSettings(state,doc,{creativeMode:true,editing:false}).repeat,true)
  const playing=documentSettings(state,doc,{creativeMode:true,editing:true})
  assert.equal(playing.repeat,false)
  assert.equal(playing.clipSeconds,undefined)
  assert.equal(playing.colors,doc.palette)
  const scene={...doc,level:'scene',loop:true}
  assert.equal(documentSettings(state,scene,{view:'side'}).viewMode,'normal')
  assert.equal(documentSettings(state,scene,{view:null}).viewMode,'cinema')
  assert.equal(state.clipSeconds,5)
})

function editor(){
  const events=[]
  const state=defaultState(2)
  const stage={preparePreview:next=>events.push(['preview',next.id])}
  const read=()=>({state,stage})
  const notify=msg=>events.push(['toast',msg])
  const selection=createEditorSelection({read,apply:id=>events.push(['preset',id]),toast:notify})
  return {events,state,read,notify,selection}
}

test('hover previews cannot override an explicit choice, project or a closed editor',async()=>{
  const {events,selection}=editor()
  selection.anticipate(3)
  selection.selectEffect(4)
  selection.anticipate(5)
  const current=selection.begin()
  assert.equal(current(),true)
  await wait(100)
  assert.deepEqual(events,[['preset',4]])
  selection.anticipate(7)
  await wait(100)
  assert.deepEqual(events,[['preset',4],['preview',7]])
  selection.anticipate(8)
  selection.dispose()
  assert.equal(current(),false)
  selection.selectEffect(9)
  await wait(100)
  assert.equal(events.length,2)
})

test('only the most recent validated Creative project activates and old loads cannot commit',async()=>{
  const {events,selection,read,notify}=editor()
  let resume,signal
  const pending=new Promise(resolve=>{resume=resolve})
  const started=new Promise(resolve=>{signal=resolve})
  const opener=createCreativeOpener({
    read,selection,toast:notify,closeModal(){},
    async openDocument(doc,{current}){
      if(doc.name==='Pending'){signal();await pending}
      return current()&&doc.name!=='Invalid'
    },
    activate:(doc,id)=>events.push(['activate',doc.name,id])
  })
  const open=name=>opener.enterCreative({...createEmptyCreativeDoc(),name},name)
  const earlier=open('Pending')
  await started
  assert.equal(await open('Current'),true)
  resume()
  assert.equal(await earlier,false)
  assert.equal(await open('Invalid'),false)
  assert.deepEqual(events,[['activate','Current','Current']])
  selection.dispose()
  assert.equal(await open('Closed'),false)
  assert.equal(events.length,1)
})

test('a late project or file read cannot replace a newer catalog selection',async()=>{
  const {events,selection,notify}=editor()
  const io=createDocumentTransfers({
    isDisposed:()=>false,begin:selection.begin,toast:notify,
    enterCreative:()=>events.push('edit'),closeModal:()=>events.push('close'),
    openDocument:()=>events.push('document'),restore:()=>events.push('restore')
  })
  const doc=createEmptyCreativeDoc()
  const file={size:200,text:async()=>JSON.stringify(doc)}
  const one=io.loadProject({read:async()=>({doc,id:'stale'})},'stale',()=>events.push('home'))
  const two=io.importProject({target:{files:[file]}})
  selection.selectEffect(5)
  await Promise.all([one,two])
  assert.deepEqual(events,[['preset',5]])
  io.dispose()
  selection.dispose()
})
