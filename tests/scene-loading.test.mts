import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {Group,PerspectiveCamera,Scene} from 'three'
import {warmScene} from '../src/engine/sceneWarmup.js'
import {withSceneLoader} from '../src/ui/sceneLoading.js'
import {createSceneCatalog} from '../src/ui/sceneCatalog.js'
import {createSceneEffects} from '../src/ui/sceneEffects.js'
import {SCENES} from '../src/catalog/scenes.js'
import {readFile} from 'node:fs/promises'

for(const mode of ['async','sync','failure'])test('warm-up shares the render target and restores the scene · '+mode,async()=>{
  const scene=new Scene(),group=new Group(),child=new Group(),camera=new PerspectiveCamera()
  scene.add(group)
  group.add(child)
  child.visible=false
  group.frustumCulled=false
  const previous:Partial<EventTarget>={},events=[]
  let current=previous,compiled
  const baseRenderer={
    shadowMap:{},getRenderTarget:()=>current,setRenderTarget:target=>{current=target},
    compile(source,view,extra){
      assert.equal(source,scene)
      assert.equal(view,camera)
      assert.equal(extra,undefined)
      assert.notEqual(current,previous)
      assert.equal(child.visible,true)
      assert.equal(child.frustumCulled,false)
      compiled=current
      current.addEventListener('dispose',()=>events.push('dispose'))
      events.push('compile')
    },
    render(){
      assert.equal(current,compiled)
      events.push('render')
    }
  }
  const renderer:typeof baseRenderer & {compileAsync?:(...args:unknown[])=>unknown}=baseRenderer
  if(mode!=='sync')renderer.compileAsync=async(...args)=>{
    renderer.compile(...args as Parameters<typeof renderer.compile>)
    if(mode==='failure')throw Error('compile failed')
  }
  const run=warmScene(renderer,scene,camera,group,phase=>events.push(phase))
  if(mode==='failure'){
    await assert.rejects(run,/compile failed/)
    assert.deepEqual(events,['shaders','compile','dispose'])
  }else{
    await run
    assert.deepEqual(events,['shaders','compile','upload','render','dispose'])
  }
  assert.equal(child.visible,false)
  assert.equal(child.frustumCulled,true)
  assert.equal(group.frustumCulled,false)
  assert.equal(current,previous)
})

test('the loader appears before the document arrives and releases the UI after failure',async()=>{
  const {document}=parseHTML('<main hidden></main>')
  const loader=document.querySelector('main')
  await assert.rejects(withSceneLoader(loader,{name:'<b>Imported</b>'},async progress=>{
    assert.equal(loader.hidden,false)
    assert.equal(loader.querySelector('b').textContent,'<b>Imported</b>')
    assert.match(loader.textContent,/Loading scene/)
    progress('upload')
    assert.match(loader.textContent,/Uploading/)
    throw Error('offline')
  }),/offline/)
  assert.ok(loader.hidden)
  assert.equal(loader.textContent,'')
})

test('a large scene gallery pages cards but searches all acts and keeps its input',()=>{
  const {document,Event}=parseHTML('<main></main>')
  const dialog=document.querySelector('main')
  const scenes=Array.from({length:501},(_,i)=>({...SCENES[0],id:'scene-'+i,name:'Scene '+i,chapters:SCENES[0].chapters.map(ch=>({...ch,title:String(ch.title)}))}))
  scenes[500].chapters=[{...scenes[500].chapters[0],title:'Hidden nebula'}]
  const gallery=createSceneCatalog({dialog,scenes,showModal:(_id,_name,_icon,html)=>{dialog.innerHTML=html}})
  gallery.open()
  const input=dialog.querySelector<HTMLInputElement>('#scQuery')
  assert.equal(dialog.querySelectorAll('.scListCard').length,12)
  gallery.action('scPage','next')
  assert.equal(dialog.querySelector('.acText b').textContent,'Scene 12')
  input.value='nebula'
  input.dispatchEvent(new Event('input',{bubbles:true}))
  assert.equal(dialog.querySelector('#scQuery'),input)
  assert.equal(dialog.querySelectorAll('.scListCard').length,1)
  assert.equal(dialog.querySelector('.acText b').textContent,'Scene 500')
  assert.equal(dialog.querySelector('.scPages'),null)
})

test('opening a card fetches only its scene and late responses cannot replace a different tab',async t=>{
  const {document}=parseHTML('<main></main>')
  const dialog=document.querySelector('main')
  const pending=[],original=globalThis.fetch
  t.after(()=>{globalThis.fetch=original})
  globalThis.fetch=(path,{signal}:RequestInit={})=>new Promise<Response>(resolve=>pending.push({path,signal,resolve}))
  const library=createSceneEffects({dialog,esc:String,showModal:(_id,_name,_icon,html)=>{dialog.innerHTML=html}})
  const first=library.open(SCENES[0].id)
  assert.deepEqual(pending.map(x=>x.path),['./'+SCENES[0].file])
  ;(dialog.querySelectorAll('[data-fx-scene]')[2] as HTMLElement).click()
  assert.equal(pending[0].signal.aborted,true)
  assert.equal(pending[1].path,'./'+SCENES[1].file)
  const json=JSON.parse(await readFile(new URL('../'+SCENES[1].file,import.meta.url),'utf8'))
  pending[1].resolve({ok:true,json:()=>json})
  await new Promise(resolve=>setImmediate(resolve))
  pending[0].resolve({ok:false,status:404})
  await first
  assert.match(dialog.querySelector<HTMLElement>('.sceneFxResults button').dataset.act,/meadow-aqueduct-duel/)
  library.close()
  assert.equal(pending[1].signal.aborted,true)
})
