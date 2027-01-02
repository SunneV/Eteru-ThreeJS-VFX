import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {byId} from '../src/catalog/collection.js'
import {createEditorAnimation} from '../src/ui/editorAnimation.js'
import {createPreviewLoading,withSceneLoader} from '../src/ui/sceneLoading.js'
import {createThumbEngine} from '../src/ui/thumbs.js'

test('a late module, stale first frame and GPU exception cannot close the next effect or leave a blocker',async()=>{
  const {document}=parseHTML('<main hidden></main>')
  const loader=document.querySelector('main'),first=Promise.withResolvers<void>(),messages=[]
  const session={state:byId.get(5211),stage:{prewarm:progress=>{progress('upload');return first.promise}}}
  const clock={time:0,now:12}
  const previews=createPreviewLoading(loader,{session,clock,sound:{stop(){}},toast:text=>messages.push(text)})
  const cancel=previews.begin(session.state,true)
  const panel=loader.firstElementChild
  const old=previews.warmPreview()
  assert.equal(clock.now,0)
  assert.equal(loader.firstElementChild,panel)
  assert.match(loader.textContent,/Uploading/)
  session.state=byId.get(419)
  const release=previews.begin(session.state)
  assert.equal(previews.waiting,false)
  assert.ok(loader.classList.contains('effectSwitch'))
  cancel()
  first.resolve()
  await old
  assert.ok(!loader.hidden)
  assert.equal(loader.querySelector('b').textContent,session.state.short)
  release()
  assert.ok(loader.hidden)
  session.stage.prewarm=async()=>{throw Error('offline')}
  await previews.warmPreview()
  assert.ok(loader.hidden)
  assert.ok(!loader.firstElementChild)
  assert.equal(messages.length,1)
  assert.match(messages[0],/offline/)
})

test('an active scene keeps its panel when a superseded preview returns',async()=>{
  const {document}=parseHTML('<main hidden></main>'),loader=document.querySelector('main')
  const old=Promise.withResolvers<void>(),current=Promise.withResolvers<void>()
  const first=withSceneLoader(loader,{effect:byId.get(5211)},()=>old.promise)
  const next=withSceneLoader(loader,{name:'Second'},()=>current.promise)
  old.resolve()
  await first
  assert.ok(!loader.hidden)
  assert.equal(loader.querySelector('b').textContent,'Second')
  current.resolve()
  await next
  assert.ok(loader.hidden)
})

test('the editor clock excludes initial warm-up and a fast second selection',t=>{
  const started=[],frames=[],busy=[]
  const stage={cold:true,preparing:false,draw:time=>frames.push(time)}
  const clock={now:1,time:.75,playing:true,speed:1}
  const session={stage,state:{repeat:true}}
  const env={session,clock,dialogs:{},timeline:{},view:{hidden:true,updateCompass(){}},
    sound:{sync(){}},inputs:{},playback:value=>busy.push(value),
    previews:{waiting:false,warmPreview(){stage.preparing=true;started.push(clock.time)}}}
  const frame=globalThis.requestAnimationFrame,cancel=globalThis.cancelAnimationFrame,doc=globalThis.document
  let next
  globalThis.requestAnimationFrame=callback=>{next=callback;return 1}
  globalThis.cancelAnimationFrame=()=>{}
  Object.assign(globalThis,{document:{hidden:false}})
  const animation=createEditorAnimation(env)
  t.after(()=>{
    animation.dispose()
    globalThis.requestAnimationFrame=frame
    globalThis.cancelAnimationFrame=cancel
    globalThis.document=doc
  })
  animation.start()
  env.previews.waiting=true
  next(250)
  assert.deepEqual(started,[])
  env.previews.waiting=false
  next(1000)
  next(5000)
  stage.preparing=false
  clock.time=0
  next(8000)
  next(12000)
  assert.deepEqual(started,[.75,0])
  assert.deepEqual(frames,[])
  stage.cold=stage.preparing=false
  next(13000)
  next(13100)
  assert.deepEqual(frames,[0,.1])
  assert.ok(busy.every(Boolean))
  clock.playing=false
  next(13200)
  assert.equal(busy.at(-1),false)
})

test('a parked thumbnail renderer serves baked and stored images and resumes only visible work',async t=>{
  const {document}=parseHTML('<main><i></i><i></i><i></i></main>')
  const [baked,cached,fresh]=document.querySelectorAll('i')
  const calls=[],jobs=[]
  let index=0
  const engine=createThumbEngine({
    Observe:null,now:()=>0,schedule:step=>jobs.push(step),
    store:{async get(){return index++?null:'blob:stored'},async put(){}},
    renderer:{prepare(e:{id:number}){calls.push(e.id);return {async render(){return 'blob:ready'},dispose(){}}}}
  })
  t.after(()=>engine.dispose())
  engine.defer(true)
  engine.attachThumb(baked,byId.get(44),{})
  engine.attachThumb(cached,byId.get(2),{})
  engine.attachThumb(fresh,byId.get(4601),{})
  await new Promise(resolve=>setImmediate(resolve))
  assert.ok(baked.querySelector('img'))
  assert.equal(cached.querySelector('img').src,'blob:stored')
  assert.equal(jobs.length,0)
  engine.defer(false)
  engine.defer(true)
  await jobs.shift()()
  assert.deepEqual(calls,[])
  engine.defer(false)
  await jobs.shift()()
  assert.deepEqual(calls,[4601])
  assert.equal(fresh.querySelector('img').src,'blob:ready')
})
