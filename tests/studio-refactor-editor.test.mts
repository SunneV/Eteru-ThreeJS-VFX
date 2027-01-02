import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {defaultState} from '../src/api/state.js'
import {listeners} from '../src/engine/listeners.js'
import {specific} from '../src/ui/inspector.js'
import {bindEditorInputs,withBarrierStrength} from '../src/ui/editorInputs.js'
import {initialState,parseState} from '../src/ui/editorSettings.js'
import {activeCapture,createEditorExports} from '../src/ui/editorExports.js'
import {cueTime,frameDuration} from '../src/ui/playbackMenu.js'
import {btn} from '../src/ui/editorButtons.js'
import {icon} from '../src/ui/icons.js'
import {escapeHtml} from '../src/ui/dom.js'

test('stored settings and share links preserve effect, repeat and playback defaults',()=>{
  const params=new URLSearchParams('repeat=0&lod=3&view=normal')
  const baseline=parseState({...defaultState(),repeat:true})
  const saved=defaultState(2)
  assert.deepEqual(initialState(null,params,0,false),baseline)
  assert.deepEqual(initialState(saved,params,0,false),parseState(saved))
  const state=initialState(saved,params,3,false)
  assert.equal(state.id,3)
  assert.equal(state.repeat,false)
  assert.equal(state.viewMode,'normal')
  assert.equal(state.lod,'3')
  assert.equal(initialState(saved,params,3,true).repeat,true)
  assert.equal(frameDuration({...state,cadence:'auto',style:'toon',rate:2,energy:1}),1/30)
  assert.equal(cueTime({name:'jump',key:'1'},state,4,[[0],[.75]],{}),3)
  assert.equal(cueTime({name:'jump',key:'7'},state,4,[],{}),undefined)
})

test('barrier strength edits share unrelated actors while retaining nested parameters',()=>{
  const effect={render:{kind:'test',params:{limit:13,strength:1}}}
  const doc={outcome:{barrier:'ward'},actors:[{as:'player'},{as:'ward',effect}]}
  const next=withBarrierStrength(doc,4)
  assert.equal(next.actors[0],doc.actors[0])
  assert.notEqual(next.actors[1].effect,effect)
  assert.deepEqual(next.actors[1].effect.render.params,{limit:13,strength:4})
  assert.equal(effect.render.params.strength,1)
  const reference={...doc,actors:[{as:'ward',with:{old:true}}]}
  assert.deepEqual(withBarrierStrength(reference,6).actors[0].with,{old:true,strength:6})
  assert.deepEqual(reference.actors[0].with,{old:true})
  assert.equal(withBarrierStrength({...reference,actors:[]},9),null)
})

test('editor range input previews each value, commits once, and releases event bindings',()=>{
  const {document,window}=parseHTML('<main><input id="quickSeed"></main><aside><input data-key="rate" type="range"><output id="o-rate"></output></aside>')
  const hud=document.querySelector('main'),editor=document.querySelector('aside')
  const events=listeners()
  const original=defaultState(2)
  let state=original
  const stack=[],previews=[],restarts=[],edits=[],notices=[]
  const inputs=bindEditorInputs(events,{
    hud,editor,toast:message=>notices.push(message),edit:patch=>edits.push(patch),
    getState:()=>state,getDoc:()=>null,getHistory:()=>({stack,future:[]}),
    saveChange:value=>stack.push(value),refresh(){},lengthOf:()=>state.duration,
    preview(value,refresh){previews.push(refresh);state=value},restart:play=>restarts.push(play)
  })
  const field=editor.querySelector('input')
  const send=(el,type,value)=>{
    el.value=value
    el.dispatchEvent(new window.Event(type,{bubbles:true}))
  }
  send(field,'input','1.25')
  send(field,'input','1.5')
  assert.equal(inputs.dragging,true)
  assert.deepEqual(previews,[true,true])
  assert.equal(stack.length,0)
  assert.equal(state.rate,1.5)
  send(field,'change','1.5')
  assert.equal(inputs.dragging,false)
  assert.equal(stack.length,1)
  assert.equal(stack[0],original)
  const seed=hud.querySelector('input')
  send(seed,'change','9.5')
  assert.equal(notices.length,1)
  send(seed,'change','935778')
  assert.deepEqual(restarts,[true])
  assert.deepEqual(edits,[{seed:935778}])
  events.dispose()
  send(field,'input','2')
  assert.equal(state.rate,1.5)
})

test('pickers and texts of a kind change the effect',()=>{
  const {document,window}=parseHTML('<main></main><aside></aside>'),editor=document.querySelector('aside'),events=listeners(),edits=[]
  let state=defaultState(4966)
  bindEditorInputs(events,{hud:document.querySelector('main'),editor,toast(){},edit:patch=>edits.push(patch),getState:()=>state,getDoc:()=>null,getHistory:()=>({stack:[],future:[]}),saveChange(){},refresh(){},lengthOf:()=>1,preview(){},restart(){}})
  const tools={range:()=>'',optionsList:map=>Object.keys(map).map(k=>'<option value="'+k+'"></option>').join(''),volleyOptions:()=>''}
  const send=(selector,type,value)=>{const el=editor.querySelector(selector);Object.defineProperty(el,'value',{value});el.dispatchEvent(new window.Event(type,{bubbles:true}))}
  editor.innerHTML=specific(state,tools)
  send('#country','input','30')
  send('#greeting','input','2')
  state={...defaultState(5058),text:'<b>'}
  editor.innerHTML=specific(state,tools)
  assert.match(specific(state,tools),/&lt;b&gt;<\/textarea>/)
  send('textarea','change','Thank you\n2027')
  assert.deepEqual(edits,[{country:30},{greeting:2},{text:'Thank you\n2027'}])
  events.dispose()
})

test('export metadata and menu refer to the current take, project, or preset',async()=>{
  const {document}=parseHTML('<section></section>')
  const dialog=document.querySelector('section')
  const state=defaultState(2)
  const doc={raw:{name:'<img src="unexpected" />',level:'composition'},resolved:{level:'composition'}}
  const baseSnapshot={state,currentDoc:doc,creativeMode:true,stage:{flat:false},canvas:{}}
  const snapshot:typeof baseSnapshot & {modal?:unknown}=baseSnapshot
  const time=()=>1.25
  const media=createEditorExports({
    read:()=>snapshot,dialog,btn,icon,esc:escapeHtml,sound:{enabled:false},timeline:{selection:[.1,.4]},
    positionInCycle:time,closeModal(){},syncHud(){},toast(){},setWorking(){},setPlayback(){},resetClock(){},showModal(type,title,image,html){snapshot.modal=type;dialog.innerHTML=html}
  })
  try{
    assert.equal(activeCapture({},time),null)
    assert.equal(activeCapture(snapshot,time).time,1.25)
    assert.equal(activeCapture({combat:{capture:'take'}},time),'take')
    media.exporting()
    assert.equal(snapshot.modal,'exports')
    assert.equal(dialog.querySelector('img'),null)
    assert.ok(dialog.textContent.includes(doc.raw.name))
    await media.exportFile('gif')
    assert.equal(snapshot.modal,'delivery')
    assert.ok(dialog.querySelector('[data-output="part"]'))
    assert.equal(dialog.querySelector('img'),null)
    assert.ok(dialog.textContent.includes(doc.raw.name))
  }finally{media.dispose()}
})
