import type {RenderNode} from '../src/core/renderNode.js'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import test from 'node:test'
import * as T from 'three'
import {launch,serve} from '../scripts/cdp.mjs'
import {createBackdrop} from '../src/engine/backdrop.js'
import {warmScene} from '../src/engine/sceneWarmup.js'
import {createFilm} from '../src/engine/film.js'
import {sceneMist} from '../src/engine/sceneMist.js'
import '../src/runtime.js'

test('zoom reuses fog and sky, keeps shadows cached and tolerates unknown moods',()=>{
  const scene=new T.Scene(),renderer={shadowMap:{} as {needsUpdate?:boolean}}
  const backdrop=createBackdrop(scene,renderer)
  backdrop.selectWorld(true)
  backdrop.applyBackdrop('day',false)
  const {fog,background}=scene
  assert.ok(fog instanceof T.Fog)
  const far=fog.far
  renderer.shadowMap.needsUpdate=false
  backdrop.applyBackdrop('day',false,2)
  assert.equal(scene.fog,fog)
  assert.equal(scene.background,background)
  assert.equal(fog.far,2*far)
  assert.equal(renderer.shadowMap.needsUpdate,false)
  backdrop.applyBackdrop('none',false)
  assert.equal(scene.fog,null)
  backdrop.applyBackdrop('constructor',false)
  assert.equal(scene.fog,fog)
  assert.ok(scene.background instanceof T.Color)
  assert.equal(scene.background.getHex(),0x162538)
  backdrop.dispose()
})

for(const extension of ['EXT_color_buffer_half_float','EXT_color_buffer_float',null])
  test('film chooses render targets once and isolates mutable look parameters · '+extension,()=>{
    const passes=[],types=new Set()
    const renderer={
      extensions:{has:key=>key===extension},
      getDrawingBufferSize:d=>d.set(100,50),
      setRenderTarget(target){if(target)types.add(target.texture.type)},
      render(mesh){if(mesh.material)passes.push(mesh.material.uniforms)}
    }
    const film=createFilm(renderer)
    const scene=new T.Scene(),camera=new T.PerspectiveCamera()
    for(const [index,style] of ['cinematic','ink','toon'].entries())
      film.draw(scene,camera,1,{kind:'sparks',style,exposure:index+1})
    assert.deepEqual([...types],[extension?T.HalfFloatType:T.UnsignedByteType])
    const grades=passes.filter(pass=>pass.exposure)
    assert.deepEqual(grades.map(pass=>pass.exposure.value),[1,2,3])
    assert.equal(new Set(grades.map(pass=>pass.inv.value)).size,3)
    assert.equal(new Set(passes.filter(pass=>pass.threshold).map(pass=>pass.inv.value)).size,2)
    film.dispose()
  })

test('a document keeps a stable count of lit shader slots throughout warm-up and playback',()=>{
  const scene=new T.Scene(),renderer={shadowMap:{}}
  const backdrop=createBackdrop(scene,renderer)
  const slots=scene.children.filter((o:RenderNode)=>o.isPointLight&&o!==backdrop.glow)
  assert.equal(slots.length,6)
  assert.ok(slots.every(light=>!light.visible))
  backdrop.setDocument(true)
  assert.ok(slots.every((light:RenderNode)=>light.visible&&light.intensity===0))
  backdrop.updateLights([{intensity:3,position:[2,4,6]}])
  assert.equal((slots[0] as RenderNode).intensity,3)
  assert.deepEqual(slots[0].position.toArray(),[2,4,6])
  backdrop.updateLights([])
  assert.ok(slots.every((light:RenderNode)=>light.visible&&light.intensity===0))
  backdrop.setDocument(false)
  assert.ok(slots.every(light=>!light.visible))
  backdrop.dispose()
  assert.equal(scene.children.length,0)
})

test('cancelling an in-flight compile restores visibility and the target before disposing the renderer',async()=>{
  const scene=new T.Scene(),group=new T.Group(),child=new T.Group()
  scene.add(group)
  group.add(child)
  child.visible=false
  const controller=new AbortController()
  let release,disposals=0,current=null
  const renderer={
    getRenderTarget:()=>current,
    setRenderTarget:target=>{current=target},
    compileAsync(){
      current.addEventListener('dispose',()=>disposals++)
      return new Promise(resolve=>{release=resolve})
    }
  }
  const done=warmScene(renderer,scene,new T.PerspectiveCamera(),group,()=>{},controller.signal)
  await Promise.resolve()
  assert.equal(child.visible,true)
  controller.abort()
  assert.equal(child.visible,false)
  assert.equal(child.frustumCulled,true)
  assert.equal(current,null)
  assert.equal(disposals,1)
  renderer.setRenderTarget=()=>assert.fail('stale renderer access')
  release()
  await done
  assert.equal(disposals,1)
})

test('mist culls only disjoint panels and clears masks on rewind, in either registration order',()=>{
  let grid,geometry
  const renderer={
    extensions:{has:()=>true},capabilities:{maxTextureSize:4096},
    setRenderTarget(){},
    render(mesh){if(mesh.material.uniforms.activeWakes){grid=mesh.material.uniforms;geometry=mesh.geometry}}
  }
  const mist=sceneMist(renderer,'eco',{stage:{},fields:[],duration:4})
  const holder=(x,y,z)=>{const group=new T.Group();group.position.set(x,y,z);return group}
  const actor=(kind,x)=>({
    node:holder(x,1,1),
    spec:{doc:{render:{kind,params:{from:[0,1,0],to:[1,1,1]}}},at:[0,1],scale:1}
  })
  const rigs=new Map([['caster',{group:holder(-1,1,1)}]])
  const trace=mist.begin(1,rigs)
  trace.shield(holder(0,1,0),1,true,1)
  trace.shield(holder(10,1,0),1,true,1)
  trace.shield(holder(0,1,0),1,false,1)
  trace.trail(new T.Vector3(-3,1,0),new T.Vector3(3,1,0),.5,1)
  trace.shield(holder(1,1,1),1,true,1)
  mist.update(1,[actor('blk-water-serpent',10),actor('blk-volume-plume',0),actor('blk-beam-tube',0)],
    [{node:holder(19,1,1)}],new Map())
  const frame={width:10,height:10}
  mist.volume.apply(frame,new T.PerspectiveCamera())
  assert.equal(grid.activeWakes.value,5)
  assert.deepEqual([...grid.panelMask.value.slice(0,5)],[0,9,2,9,0])
  assert.deepEqual(grid.paths.value.slice(0,5).map(v=>v.toArray()),[
    [-1,1,-1,1],[-3,0,3,0],[10,1,10,1],[0,1,0,1],[19,1,19,1]
  ])
  mist.begin(0,new Map())
  for(let i=0;i<30;i++)trace.wave(holder(0,1,0),1,1)
  assert.equal(grid.activeWakes.value,24)
  assert.ok(grid.panelMask.value.every(n=>n===0))
  trace.shield(holder(0,9,0),2,true,1)
  assert.ok(grid.panelMask.value.every(n=>n===0))
  trace.shield(holder(2.98,1,0),1,true,1)
  assert.ok(grid.panelMask.value.every(n=>n===2),'feather at outer edge of wake')
  let releases=0
  geometry.addEventListener('dispose',()=>releases++)
  mist.set(false)
  mist.dispose()
  assert.equal(releases,1)
  assert.equal(mist.volume,null)
  mist.set(true)
  const previous=geometry
  mist.volume.apply(frame,new T.PerspectiveCamera())
  assert.notEqual(geometry,previous)
  mist.dispose()
})

async function checkShadowTransitions(){
  const {createStage}=await import('../src/engine/scene.js')
  const {stateFor}=await import('./pixels.js')
  const canvas=document.querySelector('#view')
  const stage=createStage(canvas,stateFor(3101,'cinematic'))
  const draw=(id,style,mood,platform)=>{
    stage.configure({...stateFor(id,style),mood,platform})
    stage.draw(.11,1/60,true)
  }
  const pixels=()=>stage.capture(1.3395,320,192).getContext('2d').getImageData(0,0,320,192).data
  function compareProgram(){
    const warm=pixels()
    // A receiver coming back from a hidden interval must already use the
    // shadow variant selected by a fresh shader lookup for the same frame.
    stage.scene.traverse((node:RenderNode)=>{
      if(!node.receiveShadow||!node.material)return
      for(const material of [node.material].flat())material.needsUpdate=true
    })
    const fresh=pixels()
    return warm.some(Boolean)&&warm.every((value,index)=>value===fresh[index])
  }
  try{
    draw(3478,'natural','day',true)
    draw(4101,'stylized','dusk',false)
    draw(2801,'toon','day',true)
    const enabled=compareProgram()
    draw(3478,'natural','day',true)
    return {enabled,disabled:compareProgram()}
  }finally{stage.dispose()}
}

async function checkStage(){
  const {createStage,registerSceneProviders}=await import('../src/engine/scene.js')
  const {stateFor}=await import('./pixels.js')
  const {Group}=await import('three')
  const canvas=document.querySelector('#view')
  const targets=new Set<EventTarget>([window,document,canvas]),listeners=[]
  const original=EventTarget.prototype
  const {addEventListener,removeEventListener}=original
  const capture=options=>options===true||!!options?.capture
  original.addEventListener=function(type,fn,opts){
    if(targets.has(this))listeners.push({el:this,type,fn,capture:capture(opts)})
    addEventListener.call(this,type,fn,opts)
  }
  original.removeEventListener=function(type,fn,opts){
    const index=listeners.findIndex(l=>l.el===this&&l.type===type&&l.fn===fn&&l.capture===capture(opts))
    if(index>=0)listeners.splice(index,1)
    removeEventListener.call(this,type,fn,opts)
  }
  const NativeObserver=window.ResizeObserver
  let observers=0
  window.ResizeObserver=class extends NativeObserver{
    override observe(el){observers++;super.observe(el)}
    override disconnect(){observers--;super.disconnect()}
  }
  const run=[]
  try{
    let actorReleases=0
    registerSceneProviders({
      planActorBinding:()=>({scale:1,rotation:[0,0,0],bindMode:'center_shield'}),
      createActionPreview:()=>{
        const group=new Group(),actor={group:new Group()}
        group.add(actor.group)
        return {group,actor,update(){},liveWake(){},dispose(){group.removeFromParent();actorReleases++}}
      }
    })
    for(let i=0;i<2;i++){
      const state=stateFor(1,'toon')
      const stage=createStage(canvas,{...state,mood:'day',platform:true})
      const debug={group:new Group(),dispose(){throw Error('disposed a borrowed overlay')}}
      stage.setDebugOverlay(debug)
      const owner=new Group(),borrowed=new Group()
      stage.setCookingOverlay({group:borrowed})
      owner.add(borrowed)
      const world=stage.scene.getObjectByName('Polana'),ground:RenderNode=world.children[0]
      const lowered=ground.geometry
      stage.draw(.27,0,true)
      stage.configure({...state,mood:'day',platform:false})
      const raised=ground.geometry
      const release=[lowered,raised,ground.material.map]
      let disposed=0
      for(const resource of release)resource.addEventListener('dispose',()=>disposed++)
      stage.draw(.27,0,true)
      stage.configure({...state,mood:'night',platform:true})
      const reused=ground.geometry===lowered&&raised!==lowered&&
        raised.attributes.color===lowered.attributes.color&&raised.attributes.uv===lowered.attributes.uv&&
        raised.attributes.normal!==lowered.attributes.normal&&raised.attributes.position!==lowered.attributes.position
      const cinematic={...stateFor(2,'cinematic'),mood:'slate'}
      stage.configure(cinematic)
      let failed=0
      try{
        stage.configureCombat({
          group:new Group(),attachRenderer(){throw Error('failed attachment')},dispose(){failed++}
        },cinematic,true)
      }catch(error){if(error.message!=='failed attachment')throw error}
      const recovered=failed===1&&stage.getSceneInstance()===null&&
        stage.scene.children.filter((node:RenderNode)=>node.isPointLight&&node.visible).length===1
      stage.setPreviewActor('caster')
      stage.setPractice({x:.5,z:-.3,charge:.25,active:false,moving:.4,power:1,speed:.7,dt:.01})
      const eye=stage.camera.position.clone()
      stage.draw(.3,0,true)
      const restored=eye.distanceTo(stage.camera.position)<1e-10
      stage.setPractice(null)
      const previous=stage.beginCapture(80,60,true)
      previous.close()
      const batch=stage.beginCapture(96,64)
      previous.close()
      let stale=false
      try{previous.frame(.1)}catch(e){stale=e.message==='Capture has closed'}
      batch.frame(.25)
      const renderer=batch.profileContext().renderer
      const err=renderer.getContext().getError()
      stage.dispose({releaseContext:i===1})
      stage.dispose()
      batch.close()
      run.push({reused,disposed,err,observers,restored,stale,recovered,released:actorReleases===i+1,listeners:listeners.map(l=>l.type),
        overlay:debug.group.parent===null&&borrowed.parent===owner,children:stage.scene.children.length})
    }
  }finally{
    window.ResizeObserver=NativeObserver
    Object.assign(original,{addEventListener,removeEventListener})
  }
  return run
}

async function checkLabels(){
  const {createCreativeGizmos}=await import('../src/engine/creativeGizmos.js')
  const {PerspectiveCamera}=await import('three')
  const host=document.createElement('main')
  host.innerHTML='<canvas></canvas><div id="hud"><div class="wsDock"></div></div>'+
    '<div id="score"></div><div id="studioProBar"></div><div id="creativeInspector"></div>'+
    '<div id="creativeToolbelt"></div><div id="creativeShelf"></div>'
  document.body.appendChild(host)
  const canvas=host.querySelector('canvas')
  const camera=new PerspectiveCamera(38,1.5,.1,100)
  camera.position.set(0,4,10)
  camera.lookAt(0,1,0)
  const raw={level:'composition',layers:[{as:'arrow',transform:{position:[0,1,0]}}]}
  const g=createCreativeGizmos({canvas,overlayHost:host,getStage:()=>({camera}),
    getDoc:()=>({raw}),getSelectedLayer:()=>'arrow'})
  try{
    const overlay=host.querySelector('#creativeViewportOverlay')
    let reads=0
    for(const el of host.querySelectorAll<HTMLElement>('canvas,.crViewportOverlay,.wsDock,#score,#studioProBar,#creativeInspector,#creativeToolbelt,#creativeShelf')){
      const read=el.getBoundingClientRect.bind(el)
      el.getBoundingClientRect=()=>{reads++;return read()}
      el.style.cssText='position:fixed;left:0;top:0;'+
        (el===canvas||el===overlay?'width:900px;height:600px':'width:150px;height:50px')
    }
    g.setEnabled(true)
    g.update()
    const first=reads
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    g.update()
    const previous=reads
    for(let i=0;i<120;i++)g.update()
    const playback=reads-previous
    const label=host.querySelector<HTMLElement>('[data-cr-pin="arrow"]')
    const inspector=host.querySelector<HTMLElement>('#creativeInspector')
    inspector.style.left='340px'
    inspector.style.top='251px'
    g.update()
    const covered=label.hidden
    inspector.hidden=true
    g.update()
    return {first,playback,covered,visible:!label.hidden,x:label.style.left,y:label.style.top}
  }finally{
    g.dispose()
    host.remove()
  }
}

test('browser: disposing previews releases WebGL resources and listeners and allows remounting',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const browser=await launch({profile:path.resolve('build','runtime-'+randomUUID())})
  t.after(()=>browser.close())
  const page=await browser.page()
  await page.goto(server.origin+'/tests/pixels.html')
  const shadows=await page.evaluate('('+checkShadowTransitions.toString()+')()')
  assert.deepEqual(shadows,{enabled:true,disabled:true})
  const runs=await page.evaluate('('+checkStage.toString()+')()')
  const labels=await page.evaluate('('+checkLabels.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.deepEqual(labels,{first:8,playback:0,covered:true,visible:true,x:'379px',y:'261px'})
  for(const sample of runs)
    assert.deepEqual(sample,{reused:true,disposed:3,err:0,observers:0,restored:true,stale:true,recovered:true,released:true,
      listeners:[],overlay:true,children:0})
})
