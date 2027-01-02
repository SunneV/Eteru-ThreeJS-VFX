import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {SCENES} from '../src/catalog/scenes.js'
import {createEditorSession} from '../src/ui/editorSession.js'
import {createEditorClock} from '../src/ui/editorClock.js'
import {createEditorAnimation} from '../src/ui/editorAnimation.js'
import {createWorkspaceNavigation} from '../src/ui/editorNavigation.js'
import {createSceneControls,createScenePlayer} from '../src/ui/editorScenes.js'

const {document}=parseHTML('<main><aside id="notice"></aside></main>')
Object.assign(globalThis,{document,innerWidth:1280})

function editor(){
  const session=createEditorSession(new URLSearchParams(),2,false)
  const calls=[]
  const record=key=>(...args)=>{calls.push([key,...args])}
  const instance={
    mistEnabled:false,classicActors:false,
    isolate:id=>id==='player_arc'?[.2,.7]:null,
    setMist:record('mist'),setClassicActors:record('costume')
  }
  session.stage={
    configure:record('effect'),configureDoc:()=>instance,
    getSceneInstance:()=>instance,getPreviewBinding:()=>({previewDuration:4}),
    invalidate:record('invalidate'),draw:record('draw'),setSceneView:record('view')
  }
  session.state={...session.state,energy:1,rate:1,duration:5,repeat:true,hz:0}
  const actors={enabled:false,applyPreviewMode:record('preview'),disable:record('disable')}
  const clock=createEditorClock(session,actors,2)
  const timeline={
    range:null,nle:false,clear(){this.range=null},setNle(v){this.nle=v},loopWindow(value){this.range=value}
  }
  const rail={visible:false,toggle(v){this.visible=v}}
  const view={
    closeDrawers(){},refreshHud(){},syncHud:record('hud'),syncStudioBar(){},
    renderPanel(){},refreshDrawers(){},stats(){},updateTrack(){},updateCompass(){}
  }
  const dialogs={closeModal(){},closePop(){}}
  const catalog={rail,sceneCatalog:{open:record('catalog')}}
  const sound={stop:record('stop'),sync:record('sound')}
  const selection={cancel:record('cancel'),selectEffect:record('select')}
  const creative={enterCreative:record('creative'),newProject:record('new'),leave(){session.creativeMode=false}}
  const args={session,clock,timeline,dialogs,view,catalog,sound,actors,creative,selection,toast:record('notice')}
  return {...args,calls,navigation:createWorkspaceNavigation(args)}
}

test('scene and effect workspaces restore independent settings, playhead, history, range and rail',()=>{
  const {session,clock,timeline,catalog,navigation}=editor()
  const original=session.state,history=session.settingsHistory
  clock.time=1.27
  clock.playing=false
  timeline.range=[.1,.4]
  catalog.rail.visible=true
  session.panel='params'
  navigation.sessions.suspendEffect()
  const scene={raw:{},resolved:{level:'scene'},sceneId:'arena'}
  session.state={...original,viewMode:'cinema'}
  session.settingsHistory={...history}
  session.currentDoc=scene
  session.soloContext={scene:'arena',partLabel:'player arc'}
  session.panel=''
  catalog.rail.visible=false
  timeline.nle=true
  timeline.range=[.2,.7]
  clock.time=3.25
  clock.playing=true
  navigation.switchWorkspace('effects')
  assert.equal(session.currentDoc,null)
  assert.equal(session.state,original)
  assert.equal(session.settingsHistory,history)
  assert.deepEqual([clock.time,clock.playing,session.panel],[1.27,false,'params'])
  assert.deepEqual([catalog.rail.visible,timeline.range,timeline.nle],[true,[.1,.4],false])
  navigation.switchWorkspace('scenes')
  assert.equal(session.currentDoc,scene)
  assert.equal(session.soloContext.partLabel,'player arc')
  assert.deepEqual([clock.time,clock.playing,session.panel],[3.25,true,''])
  assert.deepEqual([catalog.rail.visible,timeline.range,timeline.nle],[false,[.2,.7],true])
  assert.equal(navigation.sessions.resumeEffect(true),true)
  assert.equal(session.state,original)
  assert.equal(session.settingsHistory,history)
  assert.equal(navigation.sessions.hasEffect,false)
})

test('navigation preserves the source of a Creative composition and ignores late workspace changes',()=>{
  const {session,calls,navigation}=editor()
  navigation.switchWorkspace('creative',true)
  assert.deepEqual(calls.at(-1),['new'])
  session.creativeMode=true
  session.currentDoc={raw:{origin:'fx:4817'}}
  navigation.switchWorkspace('effects')
  assert.deepEqual(calls.at(-1),['select',4817])
  session.warming=true
  navigation.switchWorkspace('scenes',true)
  session.warming=false
  session.disposed=true
  navigation.switchWorkspace('creative')
  assert.deepEqual(calls.at(-1),['select',4817])
})

test('scene solo restores the view and edits both the saved and installed stage',async()=>{
  const env=editor()
  const {session,clock,timeline}=env
  const sceneId=SCENES[0].id
  const openDocument=async(_doc,{entry})=>{
    session.currentDoc={sceneId:entry.id,raw:{stage:{}},resolved:{level:'scene',stage:{}}}
    return true
  }
  const play=createScenePlayer({...env,openDocument})
  const controls=createSceneControls({...env,play})
  session.state.viewMode='normal'
  await play(sceneId,0,null,'player_arc')
  assert.equal(clock.time,1)
  assert.deepEqual(timeline.range,[.2,.7])
  assert.equal(session.state.viewMode,'cinema')
  controls.actions.sceneMist()
  controls.actions.actorCostume({key:'classic'})
  for(const doc of [session.currentDoc.raw,session.currentDoc.resolved]){
    assert.deepEqual(doc.stage.params,{mist:true,classicActors:true})
  }
  await play(sceneId,2)
  assert.equal(session.state.viewMode,'normal')
  assert.equal(session.soloContext,null)
  assert.equal(timeline.range,null)
  assert.equal(clock.time,2)
})

test('playback uses actor duration only for the current preset and excludes paused and hidden time',()=>{
  const env=editor()
  const {clock,session,actors,calls}=env
  actors.enabled=true
  assert.equal(clock.lengthOf(),4)
  assert.equal(clock.lengthOf({...session.state}),5)
  session.state.clipSeconds=2
  assert.equal(clock.lengthOf(),2)
  const requests=new Map()
  let index=0
  globalThis.requestAnimationFrame=callback=>{requests.set(++index,callback);return index}
  globalThis.cancelAnimationFrame=key=>requests.delete(key)
  const animate=createEditorAnimation({...env,inputs:{dragging:false}})
  function frame(ms){
    assert.equal(requests.size,1)
    const callback=requests.get(index)
    requests.delete(index)
    callback(ms)
  }
  clock.time=0
  animate.start()
  animate.start()
  frame(100)
  frame(200)
  assert.equal(clock.time,.1)
  clock.dragging=true
  frame(400)
  assert.equal(clock.time,.1)
  animate.reset()
  clock.dragging=false
  frame(30_000)
  assert.equal(clock.time,.1)
  frame(31_000)
  assert.equal(clock.time,.1+.24)
  session.state.repeat=false
  clock.time=1.92
  frame(31_100)
  assert.deepEqual([clock.time,clock.playing],[2,false])
  const late=requests.get(index),count=calls.length
  animate.dispose()
  animate.dispose()
  late(32_000)
  assert.equal(calls.length,count)
  assert.equal(requests.size,0)
})
