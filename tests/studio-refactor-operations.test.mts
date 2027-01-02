import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {createEditorSession} from '../src/ui/editorSession.js'
import {createEditorClock} from '../src/ui/editorClock.js'
import {createEditorChanges} from '../src/ui/editorChanges.js'
import {bindEditorKeyboard,editorShortcuts} from '../src/ui/editorKeyboard.js'
import {createEditorLive} from '../src/ui/reviewPreview.js'
import {createCreativeSession} from '../src/ui/creativeSession.js'

const {document}=parseHTML('<html><body><aside id="spellReview" hidden></aside></body></html>')
globalThis.document=document

function fixture(){
  const session=createEditorSession(new URLSearchParams(),2,false)
  const clock=createEditorClock(session,{enabled:false},2)
  const calls=[]
  const record=key=>(...args)=>{calls.push([key,...args])}
  session.stage={configure:record('configure'),invalidate:record('invalidate'),reset:record('reset')}
  const view={refreshHud:record('hud'),syncHud:record('sync'),renderPanel:record('panel'),closeDrawers:record('close')}
  const changes=createEditorChanges({session,clock,view})
  return {session,clock,calls,record,view,changes}
}

test('retiming keeps the current fraction on commit, undo and redo and stops after teardown',()=>{
  const {session,clock,calls,changes}=fixture()
  const original=session.state
  clock.time=.43*clock.lengthOf()
  const fraction=()=>clock.time/clock.lengthOf()
  changes.edit({clipSeconds:2.5})
  assert.equal(clock.lengthOf(),2.5)
  assert.ok(Math.abs(fraction()-.43)<1e-8)
  changes.undo()
  assert.equal(session.state,original)
  assert.ok(Math.abs(fraction()-.43)<1e-8)
  changes.undo(true)
  assert.equal(clock.lengthOf(),2.5)
  assert.ok(Math.abs(fraction()-.43)<1e-8)
  const count=calls.length
  session.disposed=true
  changes.edit({clipSeconds:1.75})
  changes.undo()
  assert.equal(calls.length,count)
  assert.equal(clock.lengthOf(),2.5)
})

test('Escape during export cancels the job before modal or Creative keyboard routing',()=>{
  const {session,calls,record}=fixture()
  let keydown
  const events={on(target,name,handler){assert.equal(target,document);assert.equal(name,'keydown');keydown=handler}}
  session.creativeMode=true
  session.working=true
  const studio={creativeStudio:{handleKey:assert.fail}}
  bindEditorKeyboard(events,{
    session,studio,dialogs:{modal:'progressOut',modalKey:assert.fail},
    media:{cancel:record('cancel')},shortcuts:assert.fail
  })
  keydown({key:'Escape'})
  keydown({key:'Enter'})
  session.disposed=true
  keydown({key:'Escape'})
  assert.deepEqual(calls,[['cancel']])
})

test('keyboard stepping follows the active workspace and leaves text input alone',()=>{
  const {session,clock,calls,record}=fixture()
  const shortcuts=editorShortcuts({
    session,clock,rail:{step:record('rail')},selection:{selectEffect:record('select')},
    changes:{undo:record('undo')},handle:record('act'),seek:record('seek')
  })
  const press=(key,extra={})=>shortcuts({key,target:document.body,preventDefault(){},...extra},true)
  press('ArrowRight')
  assert.deepEqual(calls[0],['rail',1])
  assert.equal(calls[1][0],'select')
  session.currentDoc={resolved:{level:'scene'}}
  press('ArrowRight')
  assert.deepEqual(calls.at(-1),['seek',clock.positionInCycle()+1])
  session.creativeMode=true
  press('ArrowLeft')
  assert.deepEqual(calls.at(-1),['seek',clock.positionInCycle()-clock.frameStep()])
  press('Z',{ctrlKey:true,shiftKey:true})
  assert.deepEqual(calls.at(-1),['undo',true])
  press('L',{shiftKey:true})
  assert.deepEqual(calls.at(-1),['act','liveToggle'])
  const n=calls.length
  press('ArrowLeft',{target:document.createElement('input')})
  assert.equal(calls.length,n)
})

test('a project switch preserves the original workspace look and clears transient drafts',()=>{
  const {session,clock,view,record,calls}=fixture()
  const studio={
    creativeStudio:{setActive:record('active'),setCameraMode:record('camera'),openShelf:record('shelf')},
    liveBridge:{projectChanged:record('changed'),openPopover:record('popover')}
  }
  const projects={select:record('project')}
  const control=createCreativeSession({
    session,clock,view,studio,projects,
    dialogs:{closeModal(){},closePop(){}},actors:{endPractice(){}},
    catalog:{review:{close(){}},rail:{visible:false}},documents:{cancelEdits:record('clear')},
    tracks:{timeline:{setNle:record('nle')},sequencer:{render(){}}}
  })
  const original={...session.state,viewMode:'cinema',platform:true,mood:'slate'}
  session.state=original
  const doc={layers:[]}
  control.start(doc,null)
  control.activate(doc,null)
  assert.equal(session.creativeMode,true)
  assert.equal(clock.time,0)
  assert.equal(clock.playing,false)
  assert.equal(session.state.mood,'studio')
  control.start({layers:[{}]},'two')
  control.leave()
  assert.equal(session.creativeMode,false)
  assert.deepEqual(session.state,original)
  assert.equal(calls.filter(([event])=>event==='clear').length,3)
})

test('a Live proposal resolving after disposal cannot restart the preview',async()=>{
  const {session,clock,record,calls}=fixture()
  session.creativeMode=true
  session.currentDoc={raw:{layers:[]}}
  const documents={getDraft:()=>null,commitCreativeDoc:async()=>true}
  const live=createEditorLive({session,clock,documents,selectedLayer:()=>null,syncHud:record('sync')})
  const pending=live.onDocument({level:'composition',layers:[{}]})
  session.disposed=true
  assert.equal(await pending,false)
  assert.deepEqual(calls,[])
  assert.equal(await live.onDocument({level:'scene'}),false)
})
