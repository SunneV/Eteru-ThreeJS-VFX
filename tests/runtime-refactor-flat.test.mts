import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import test from 'node:test'
import {BufferGeometry,Material,InstancedMesh} from 'three'
import {stateFor} from '../src/core/document/state.js'
import {effects} from '../src/catalog/collection.js'
import {createFlatStage} from '../src/engine/flat/stage.js'
import {plates} from '../src/engine/flat/plates.js'
import '../src/runtime.js'

function install(t,key,value){
  const prior=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,key,prior)
    else delete globalThis[key]
  })
}

function canvas2D(){
  const commands=[],stack=[]
  const canvas=Object.assign(new EventTarget(),{
    clientWidth:500,clientHeight:250,style:{filter:'none',touchAction:'auto'},
    setPointerCapture(this:{id?:number},id){this.id=id},
    hasPointerCapture(this:{id?:number},id){return this.id===id},
    releasePointerCapture(this:{id?:number},id){assert.equal(id,this.id);this.id=null},
    getContext:()=>context,
    emit(this:EventTarget,type,params){this.dispatchEvent(Object.assign(new Event(type),params))}
  })
  const context=new Proxy({
    canvas,globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
    createRadialGradient(){return {addColorStop(){}}},
    createLinearGradient(){return {addColorStop(){}}}
  },{get:(target,key)=>target[key]??((...args)=>commands.push([key,...args]))})
  return {canvas,commands,stack}
}

test('flat Vault releases aliased meshes on replacement and only once on repeated close',t=>{
  const {canvas}=canvas2D()
  install(t,'devicePixelRatio',1)
  install(t,'window',new EventTarget())
  install(t,'ResizeObserver',class{observe(){} disconnect(){}})
  const released=new Map()
  for(const owner of [BufferGeometry,Material,InstancedMesh]){
    const dispose=owner.prototype.dispose
    t.mock.method(owner.prototype,'dispose',function(this:BufferGeometry|Material|InstancedMesh){
      released.set(this,(released.get(this)??0)+1)
      dispose.call(this)
    })
  }
  const state=id=>({...stateFor(effects.find(e=>e.id===id)),mood:'none',main:true,mods:[]})
  const stage=createFlatStage(canvas,state(2761))
  stage.draw(1,.01,true)
  const initial=released.size
  stage.draw(2,.01,true)
  assert.equal(released.size,initial)
  stage.configure(state(2711))
  stage.draw(1,.01,true)
  const replaced=released.size
  assert.ok(replaced>initial)
  assert.ok([...released.keys()].some(o=>o.isInstancedMesh))
  stage.dispose()
  const closed=released.size
  assert.ok(closed>replaced)
  stage.dispose()
  assert.equal(released.size,closed)
  assert.ok([...released.values()].every(count=>count===1))
})

test('flat stage releases pointer captures, listeners, observations and pending image callbacks on remount',t=>{
  const {canvas,commands,stack}=canvas2D()
  const images=[],watched=new Set()
  install(t,'devicePixelRatio',1)
  install(t,'window',new EventTarget())
  install(t,'ResizeObserver',class{
    observe(target){assert.equal(target,canvas);watched.add(this)}
    disconnect(){watched.delete(this)}
  })
  install(t,'Image',class{constructor(){images.push(this)}})
  const saved=plates.plate_day
  plates.plate_day='mock'
  t.after(()=>{if(saved===undefined)delete plates.plate_day;else plates.plate_day=saved})
  const state={...stateFor(effects.find(e=>e.kind==='flame')),mood:'day',style:'ink',main:false,mods:['smoke']}
  for(let i=0;i<2;i++){
    const stage=createFlatStage(canvas,state)
    assert.equal(watched.size,1)
    assert.equal(getEventListeners(window,'resize').length,1)
    assert.equal(canvas.style.touchAction,'none')
    canvas.emit('wheel',{deltaY:5})
    canvas.emit('pointerdown',{pointerId:6})
    canvas.emit('pointermove',{pointerId:6,movementX:3,movementY:5})
    assert.ok(stage.stats().distance>13.3)
    stage.draw(.3,.01,true)
    assert.equal(stack.length,0)
    assert.ok(commands.some(([name])=>name==='ellipse'))
    assert.equal(typeof images[i].onload,'function')
    const total=commands.length
    stage.dispose()
    stage.dispose()
    stage.draw(.6,.01,true)
    assert.equal(commands.length,total)
    assert.equal(Reflect.get(canvas,'id'),null)
    assert.deepEqual(canvas.style,{filter:'none',touchAction:'auto'})
    assert.equal(images[i].onload,null)
    assert.equal(getEventListeners(window,'resize').length,0)
    for(const type of ['wheel','pointerdown','pointermove','lostpointercapture'])
      assert.equal(getEventListeners(canvas,type).length,0)
    assert.equal(watched.size,0)
    assert.throws(()=>stage.capture(1,8,8),/closed/)
  }
})
