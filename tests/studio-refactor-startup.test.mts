import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {byId} from '../src/catalog/collection.js'
import {SCENES} from '../src/catalog/scenes.js'
import {createPreview,startsInScene,startupKinds,startupRoute} from '../src/ui/editorStartup.js'
import {defaultState} from '../src/api/state.js'
import {readVariation,variationLink} from '../src/ui/variation.js'
import {createReviewStage} from '../src/ui/previewRenderer.js'
import {createDocumentTransfers} from '../src/ui/editorTransfers.js'
import {decodeDocHash,encodeDocHash} from '../src/ui/liveProtocol.js'

test('a direct link loads the form that redraws its preset',()=>{
  assert.ok(startupKinds(defaultState(501)).includes('form:lightningStrike'))
  const record=byId.get(506),state=defaultState(506)
  assert.ok(!startupKinds(state).some(k=>k.startsWith('form:')))
  readVariation(state,new URLSearchParams('v=2'))
  assert.deepEqual(startupKinds(state),['burst','ripple','crack','form:lightningBlast','classic'])
  assert.equal(new URL(variationLink(state,'http://127.0.0.1/')).searchParams.get('v'),'2')
  readVariation(state,new URLSearchParams('v=1'))
  assert.deepEqual([state.form,state.mods],[undefined,record.mods])
  assert.deepEqual(startupKinds({kind:'bolt',mods:['sparks']}),['bolt','sparks','classic'])
})

test('startup preserves explicit scene and creative links, review and project precedence',()=>{
  const route=(params,flags={})=>startupRoute(new URLSearchParams(params),flags)
  const id=SCENES[0].id
  assert.deepEqual(route('',{home:true}),{type:'home'})
  assert.deepEqual(route('',{home:true,hashDoc:true}),{type:'preview'})
  assert.deepEqual(route('project=stored&combat=special&library=attacks'),{type:'project',id:'stored'})
  assert.deepEqual(route('project=stored&combat=special&library=attacks',{hashDoc:true}),{type:'preview'})
  const shuffled=route('combat=special&shuffle=1').config
  assert.ok('shuffle' in shuffled)
  assert.equal(shuffled.shuffle,true)
  assert.deepEqual(route('library=attacks'),{type:'combat',config:undefined,browse:true})
  const scene={scene:id,library:'vfx',t:'1.25',solo:'hero'}
  assert.equal(startsInScene(new URLSearchParams(scene)),true)
  assert.deepEqual(route(scene,{hashDoc:true}),{type:'scene',id,at:1.25,solo:'hero'})
  assert.equal(route({...scene,t:'Infinity'}).at,0)
  assert.equal(startsInScene(new URLSearchParams('library=scene-effects')),true)
  assert.deepEqual(route('library=scene-effects&q=red+fire'),{type:'scene-effects',search:'red fire'})
  assert.deepEqual(route('creative=4818&tracks=camera&keyframe=impact'),{type:'preset',id:4818,camera:true,impact:true})
  assert.deepEqual(route('creative=angelic').config,{type:'special',power:'ultimate',wingMotion:'falcon',seed:733})
  assert.deepEqual(route('creative=not-a-preset'),{type:'creative'})
  assert.deepEqual(route('tracks=impact&sceneDoc=a',{reviewing:true}),{type:'review',impact:true})
  assert.deepEqual(route('tracks=impact&sceneDoc=a',{reviewing:true,hashDoc:true}),{type:'sceneDoc',url:'a'})
})

test('WebGL startup keeps the existing canvas and stage settings',()=>{
  const state={id:1}
  const canvas={getContext(kind,options){
    assert.equal(kind,'webgl2')
    assert.deepEqual(options,{alpha:true,antialias:true,powerPreference:'high-performance'})
    return {}
  }}
  const stage={}
  assert.deepEqual(createPreview(canvas,state,(surface,settings)=>{
    assert.equal(surface,canvas)
    assert.equal(settings,state)
    return stage
  }),{canvas,stage})
})

test('review reports unavailable WebGL before constructing the renderer',()=>{
  let probes=0
  const canvas={getContext(kind){assert.equal(kind,'webgl2');probes++;return null}}
  assert.throws(()=>createReviewStage(canvas,{}),/WebGL 2 is unavailable/)
  assert.equal(probes,1)
})

function transfers(){
  const events=[]
  let disposed=false
  const io=createDocumentTransfers({
    isDisposed:()=>disposed,toast:message=>events.push(message),closeModal:()=>events.push('close'),
    openDocument:doc=>{events.push(['open',doc]);return true},
    enterCreative:(doc,id)=>events.push(['edit',doc,id]),
    restore:(next,restart)=>events.push(['restore',next.id,restart])
  })
  return {events,io,close(){disposed=true;io.dispose()}}
}

function upload(file){
  return {target:{value:'chosen',files:[file]}}
}

test('document imports reset the file input, distinguish legacy settings and honor composition mode',async()=>{
  const {events,io}=transfers()
  const legacy={format:'eteru-threejs-vfx-v1',settings:{id:3}}
  assert.equal(io.loadHash('#doc=%%%'),false)
  assert.equal(io.loadHash(encodeDocHash(legacy)),true)
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(events.splice(0),[['restore',3,false]])
  const submit=async value=>{
    const event=upload({size:200,text:async()=>JSON.stringify(value)})
    await io.importProject(event)
    assert.equal(event.target.value,'')
    return events.splice(0)
  }
  assert.deepEqual(await submit(legacy),['close',['restore',3,true],'Project loaded'])
  const composition={format:'eteru-vfx/1',level:'composition',name:'A'}
  assert.deepEqual(await submit(composition),['close',['edit',composition,undefined]])
  const scene={...composition,level:'scene'}
  assert.deepEqual(await submit(scene),['close',['open',scene],'Document loaded: A'])
  assert.deepEqual(await submit({format:'not-supported'}),['Could not read the JSON project file.'])
  let reads=0
  await io.importProject(upload({size:500001,text:async()=>{reads++;return '{}'}}))
  assert.equal(reads,0)
  assert.deepEqual(events,['Could not read the JSON project file.'])
})

test('project reads and remote scenes stop updating a disposed editor',async t=>{
  const {events,io,close}=transfers()
  let signal
  t.mock.method(globalThis,'fetch',async (_url,options)=>{
    signal=options.signal
    return {ok:true,json:async()=>({format:'eteru-vfx/1',level:'scene'})}
  })
  const pending=[
    io.loadProject({read:async()=>({doc:{},id:'abc'})},'abc',()=>events.push('home')),
    io.loadScene('scene.json'),
    io.importProject(upload({size:1,text:async()=>'{'}))
  ]
  close()
  await Promise.all(pending)
  assert.ok(signal.aborted)
  assert.deepEqual(events,[])
})

test('sharing a raw composition writes the exact document hash',t=>{
  const {io}=transfers()
  const before=Object.getOwnPropertyDescriptor(globalThis,'history')
  t.after(()=>{if(before)Object.defineProperty(globalThis,'history',before);else delete globalThis.history})
  let saved
  Object.defineProperty(globalThis,'history',{configurable:true,value:{replaceState(_state,_title,hash){saved=hash}}})
  const raw={name:'Light \u2730',format:'eteru-vfx/1',layers:[]}
  io.share(null,raw)
  assert.deepEqual(decodeDocHash(saved),raw)
})
