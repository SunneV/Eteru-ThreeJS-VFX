import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createWorkspaceNavigation} from '../src/ui/editorNavigation.js'
import {createEditorSelection} from '../src/ui/editorPresets.js'
import {prepareEditor,startupRoute} from '../src/ui/editorStartup.js'

interface ModeState {
  creativeMode?:boolean
  combat?:{close:(...args:unknown[])=>void}
  working?:boolean
  warming?:boolean
  panel?:string
}


function deferred(){
  let resolve,reject
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no})
  return {promise,resolve,reject}
}

function editor(t,{webgl=true}={}){
  const {document,Event}=parseHTML('<main><aside id="notice"></aside><button data-act="home"><span></span></button></main>')
  const saved=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.assign(globalThis,{document})
  const notice=document.querySelector<HTMLElement>('#notice'),button=document.querySelector('button')
  const events=[],loads=[],starts=[]
  const record=key=>()=>events.push(key)
  const baseSession={
    stage:webgl?{configureCombat(){},configure(){},invalidate(){}}:{},
    state:{style:'cinema'} as {style:string,surfaceResponse?:string},settings:{linkedTheme:true},inScene:()=>false
  }
  const session:typeof baseSession & ModeState=baseSession
  const selection=createEditorSelection({read:assert.fail,apply:assert.fail,toast:assert.fail,loading:assert.fail})
  const navigation=createWorkspaceNavigation({
    session,clock:{},timeline:{},catalog:{rail:{}},selection,
    actors:{endPractice:record('practice')},sound:{stop:record('sound')},
    view:{closeDrawers:record('drawers'),syncHud(){}},
    dialogs:{closeModal:record('close'),closePop(){},openWorkspaces(){}},
    creative:{leave(){events.push('leave');session.creativeMode=false}},
    toast(message){notice.hidden=false;notice.textContent=message;events.push(message)},
    loadCombat(){const next=deferred();loads.push(next);return next.promise}
  })
  const {combatEntry}=navigation
  combatEntry.watch()
  const module={startCombat(options){
    starts.push(options)
    return {browse:record('browse'),close:options.onClose}
  }}
  function fire(type,action='home',key?){
    button.dataset.act=action
    button.firstChild.dispatchEvent(Object.assign(new Event(type,{bubbles:true}),{key}))
  }
  t.after(()=>{
    combatEntry.dispose()
    selection.dispose()
    if(saved)Object.defineProperty(globalThis,'document',saved)
    else delete globalThis.document
  })
  return {session,selection,navigation,combatEntry,events,loads,starts,notice,module,fire}
}

test('direct links prepare only an active Combat route and open the attack library synchronously',async t=>{
  const {combatEntry,navigation,loads,events,starts,module}=editor(t)
  const prepare=(search,hash='')=>prepareEditor(new URLSearchParams(search),[],combatEntry.warm,hash)
  for(const other of ['','fx=2','library=scenes','creative=angelic','project=x&combat=wave']){
    assert.equal(prepare(other),undefined)
  }
  assert.equal(prepare('library=attacks','#doc=%7B%7D'),undefined)
  assert.equal(loads.length,0)
  const direct='combat=special&seed=37&shuffle=1&library=attacks'
  const ready=prepare(direct)
  const browse=prepare('library=attacks','#anchor')
  assert.equal(loads.length,1)
  assert.deepEqual(starts,[])
  loads[0].resolve(module)
  await Promise.all([ready,browse])
  const route=startupRoute(new URLSearchParams(direct),{})
  assert.equal(navigation.launchCombat(route.config,route),undefined)
  assert.equal(starts[0].initial.type,'special')
  assert.equal(starts[0].initial.shuffle,true)
  assert.deepEqual(events,['close','practice','drawers','sound','browse'])
})

test('hover and focus share one requested module without activating the arena',async t=>{
  const {fire,loads,events,starts,navigation,module,session}=editor(t)
  fire('pointerover','switch:creative')
  fire('focusin','context')
  assert.equal(loads.length,0)
  fire('focusin','workspace:context')
  fire('pointerover','switch:context')
  assert.equal(loads.length,1)
  assert.deepEqual(events,[])
  const opening=navigation.switchWorkspace('context')
  assert.deepEqual(starts,[])
  loads[0].resolve(module)
  await opening
  const last={type:'wave'},look={style:'stylized'}
  session.combat.close(last,null,look)
  navigation.switchWorkspace('context')
  assert.equal(starts.length,2)
  assert.equal(starts[1].base,look)
  assert.equal(starts[1].initial,last)
  assert.equal(loads.length,1)
})

test('cold opens use only the last requested config, with no premature Creative teardown',async t=>{
  const {session,navigation,loads,events,starts,module}=editor(t)
  session.creativeMode=true
  const previous=navigation.launchCombat({type:'wave'},{browse:true})
  const latest=navigation.switchWorkspace('context')
  assert.equal(loads.length,1)
  assert.deepEqual(events,[])
  assert.equal(session.creativeMode,true)
  loads[0].resolve(module)
  await Promise.all([previous,latest])
  assert.equal(starts.length,1)
  assert.equal(starts[0].initial,null)
  assert.deepEqual(events,['close','leave','practice','drawers','sound'])
})

test('a failed import keeps Creative intact and a later successful activation uses the original reaction',async t=>{
  const {session,navigation,loads,events,starts,module,fire}=editor(t)
  session.creativeMode=true
  fire('pointerover','testResponse')
  assert.equal(loads.length,1)
  const first=navigation.switchWorkspace('context')
  loads[0].reject(Error('offline'))
  await first
  assert.equal(session.creativeMode,true)
  assert.deepEqual(events,['Could not load Combat Studio. Try again.'])
  const config={type:'wave',seed:42}
  const retry=navigation.launchCombat(config,{workspace:true})
  assert.equal(loads.length,2)
  loads[1].resolve(module)
  await retry
  assert.equal(starts[0].initial,config)
  assert.equal(session.creativeMode,false)
})

for(const reason of ['selection','workspace','Escape','shortcut','pointerdown','click','input','dispose','working']){
  test('a pending Combat entry yields to '+reason,async t=>{
    const {session,selection,navigation,combatEntry,loads,starts,events,module,fire}=editor(t)
    const open=navigation.switchWorkspace('context')
    if(reason==='selection')selection.begin()
    else if(reason==='workspace')navigation.switchWorkspace('effects')
    else if(reason==='Escape')fire('keydown','home','Escape')
    else if(reason==='shortcut')fire('keydown','home','k')
    else if(reason==='dispose')combatEntry.dispose()
    else if(reason==='working')session.working=true
    else fire(reason)
    const before=events.slice()
    loads[0].resolve(module)
    await open
    assert.deepEqual(starts,[])
    assert.deepEqual(events,before)
  })
}

test('modifier keys alone do not abandon the requested workspace',async t=>{
  const {navigation,loads,module,starts,fire}=editor(t)
  const open=navigation.switchWorkspace('context')
  for(const key of ['Shift','Control','Meta','Alt','AltGraph'])fire('keydown','home',key)
  loads[0].resolve(module)
  await open
  assert.equal(starts.length,1)
})

test('programmatic selection clears loading feedback before the old import settles',async t=>{
  const {navigation,selection,notice,module,loads,starts}=editor(t)
  let show
  t.mock.method(globalThis,'setTimeout',callback=>{show=callback})
  const open=navigation.switchWorkspace('context')
  show()
  assert.equal((notice as HTMLElement).hidden,false)
  selection.begin()
  assert.equal((notice as HTMLElement).hidden,true)
  loads[0].resolve(module)
  await open
  assert.equal(starts.length,0)
})

test('a busy session cannot launch a cold or warmed Combat workspace',async t=>{
  const {navigation,session,combatEntry,loads,module,starts}=editor(t)
  session.working=true
  navigation.launchCombat()
  assert.equal(loads.length,0)
  const ready=combatEntry.warm()
  loads[0].resolve(module)
  await ready
  navigation.launchCombat()
  assert.equal(starts.length,0)
  session.working=false
  session.warming=true
  navigation.launchCombat()
  assert.equal(starts.length,0)
})

test('slow requests show feedback and cancel without hiding a newer notice',async t=>{
  const {navigation,notice,module,fire,loads}=editor(t)
  let show
  t.mock.method(globalThis,'setTimeout',callback=>{show=callback})
  const first=navigation.switchWorkspace('context')
  show()
  assert.equal((notice as HTMLElement).hidden,false)
  assert.match(notice.textContent,/Loading Combat/)
  fire('keydown','home','Escape')
  assert.equal((notice as HTMLElement).hidden,true)
  const next=navigation.switchWorkspace('context')
  show()
  notice.textContent='Other operation'
  loads[0].resolve(module)
  await Promise.all([first,next])
  assert.equal((notice as HTMLElement).hidden,false)
  assert.equal(notice.textContent,'Other operation')
})

test('the 2D preview keeps its WebGL notice without fetching or activating Combat on click',t=>{
  const {navigation,loads,events,fire}=editor(t,{webgl:false})
  fire('focusin','workspace:context')
  navigation.switchWorkspace('context')
  assert.equal(loads.length,0)
  assert.deepEqual(events,['close','Combat studio requires WebGL 2'])
})

test('failed direct preparation leaves a working editor and defers the error to the actual request',async t=>{
  const {navigation,combatEntry,events,starts,loads}=editor(t)
  const preparing=prepareEditor(new URLSearchParams('library=attacks'),[],combatEntry.warm)
  loads[0].reject(Error('not available'))
  await preparing
  assert.deepEqual(events,[])
  const opening=navigation.launchCombat(undefined,{browse:true})
  loads[1].reject(Error('offline'))
  await opening
  assert.deepEqual(events,['Could not load Combat Studio. Try again.'])
  assert.deepEqual(starts,[])
})

test('abandoned imports stay silent and disposed entries stop anticipating future activations',async t=>{
  const {navigation,combatEntry,events,loads,fire}=editor(t)
  const first=navigation.switchWorkspace('context')
  fire('click')
  loads[0].reject(Error('offline'))
  await first
  assert.deepEqual(events,[])
  combatEntry.dispose()
  fire('pointerover','workspace:context')
  fire('focusin','testResponse')
  assert.equal(loads.length,1)
})

test('a slow home selection shows progress in its own card and restores the description on cancellation',async t=>{
  const {navigation,notice,module,fire,loads}=editor(t)
  const button=document.querySelector('button')
  button.dataset.act='workspace:context'
  button.innerHTML='<small>Combat description</small>'
  const hint=button.firstChild as HTMLElement
  let show
  t.mock.method(globalThis,'setTimeout',callback=>{show=callback})
  const open=navigation.switchWorkspace('context')
  show()
  assert.match(hint.textContent,/Loading Combat/)
  assert.equal(hint.getAttribute('role'),'status')
  assert.equal((notice as HTMLElement).hidden,true)
  fire('keydown','workspace:context','Escape')
  assert.equal(hint.textContent,'Combat description')
  assert.equal(hint.hasAttribute('role'),false)
  loads[0].resolve(module)
  await open
})

test('opening reaction settings prepares one attack without triggering it',async t=>{
  const {session,loads,module,starts,fire,navigation}=editor(t)
  session.panel='params'
  fire('click','panel:params')
  assert.equal(loads.length,0)
  session.state.surfaceResponse='shore'
  session.panel=''
  fire('click','panel:params')
  assert.equal(loads.length,0)
  session.panel='params'
  fire('click','panel:style')
  assert.equal(loads.length,0)
  fire('click','panel:params')
  fire('click','panel:params')
  assert.equal(loads.length,1)
  assert.equal(starts.length,0)
  loads[0].resolve(module)
  await navigation.combatEntry.warm()
  assert.equal(navigation.launchCombat({type:'wave',seed:42}),undefined)
  assert.equal(starts.length,1)
  assert.equal(starts[0].initial.seed,42)
})

test('data saver skips speculative reaction imports but still allows an explicit attack',async t=>{
  const {session,loads,module,starts,fire,navigation}=editor(t)
  const old=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{connection:{saveData:true}}})
  t.after(()=>{if(old)Object.defineProperty(globalThis,'navigator',old);else delete globalThis.navigator})
  session.panel='params'
  session.state.surfaceResponse='shore'
  fire('click','panel:params')
  assert.equal(loads.length,0)
  const open=navigation.launchCombat({type:'wave',seed:4})
  assert.equal(loads.length,1)
  loads[0].resolve(module)
  await open
  assert.equal(starts[0].initial.seed,4)
})
