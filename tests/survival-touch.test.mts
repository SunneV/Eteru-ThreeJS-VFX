import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createControls,onPad,steer} from '../src/survival/controls.js'
import {advanceMovement} from '../src/survival/movement.js'
import {rebuild} from '../src/survival/progression.js'
import {skipHiddenMatrices} from '../src/survival/matrices.js'
import {createRun} from '../src/survival/simulation.js'
import {readyNotice} from '../src/survival/words.js'
import {share} from '../src/survival/fit.js'
import {welcome} from '../src/survival/screens.js'

// A phone on its side with the hero in the middle: ten pixels are one metre.
function phone(t){
  const run=createRun({arena:false}),handlers=new Map()
  if(!globalThis.window)Object.assign(globalThis,{window:new EventTarget()})
  const canvas={clientWidth:800,clientHeight:360,setPointerCapture(){},
    getBoundingClientRect:()=>({left:0,top:0}),removeEventListener(){},
    addEventListener(type,handler){handlers.set(type,handler)}}
  const aimed={x:0,y:0}
  const rig={zoom:1,pinch(ratio){rig.zoom*=ratio},pointer(x,y){aimed.x=x;aimed.y=y},zoomBy(){},aimAt(input){
    input.tx=run.x+(aimed.x-400)/10
    input.tz=run.z+(aimed.y-180)/10
  }}
  let playing=true
  const controls=createControls(canvas,rig,()=>playing?run:null)
  t.after(controls.dispose)
  const send=(type,pointerId,x,y,after=0)=>handlers.get(type)({pointerId,clientX:x,clientY:y,button:0,
    pointerType:'touch',timeStamp:performance.now()+after,preventDefault(){}})
  const step=(count=1)=>{for(let n=0;n<count;n++){controls.update(run);advanceMovement(run,1/60)}}
  return {run,rig,controls,send,step,pause(){playing=false},resume(){playing=true}}
}

test('a tap lands on the tapped ground instead of the walking direction',t=>{
  const {run,send,step}=phone(t)
  send('pointerdown',1,100,300)
  send('pointermove',1,150,300)
  step(5)
  assert.ok(run.input.x>.6&&run.input.z<-.6)
  send('pointerdown',2,400,205)
  assert.equal(run.dashPreview,null,'a landing finger must not flash a preview')
  send('pointerup',2,400,205,60)
  assert.ok(run.dash)
  assert.ok(Math.abs(run.dash.bx-run.dash.ax)<1e-6)
  assert.ok(Math.abs(run.dash.bz-run.dash.az-2.5)<1e-6)
  assert.ok(run.input.stick)
  assert.equal(run.input.hasPointer,false)
})

test('a swipe sets direction and length from anywhere on the screen, and returning cancels it',t=>{
  const {run,send,step}=phone(t),reach=run.profiles.dash.distance
  send('pointerdown',2,700,120)
  send('pointermove',2,700,40)
  step(12)
  const {bx,bz}=run.dashPreview
  assert.ok(Math.abs(bx+reach/Math.SQRT2)<.02&&Math.abs(bz+reach/Math.SQRT2)<.02)
  assert.ok(run.input.swipe)
  send('pointermove',2,700,84)
  step(2)
  const short=Math.hypot(run.dashPreview.bx-run.x,run.dashPreview.bz-run.z)
  assert.ok(short>.65&&short<reach*.6)
  send('pointermove',2,701,121)
  send('pointerup',2,701,121)
  assert.equal(run.dash,null)
  assert.equal(run.dashPreview,null)
  assert.equal(run.input.swipe,null)
  assert.equal(run.dashCharges,1)
})

test('a finger that comes down too early dashes with the next charge',t=>{
  const {run,send,step}=phone(t)
  run.dashCharges=0
  run.dashTimer=run.profiles.dash.cooldown-.1
  send('pointerdown',2,600,200)
  send('pointermove',2,660,200)
  step(3)
  assert.equal(run.dashPreview,null)
  step(8)
  assert.ok(run.dashPreview)
  send('pointerup',2,660,200)
  assert.ok(run.dash)
})

test('every finger keeps its own job while others come, go or get cancelled',t=>{
  const {run,controls,send,step,pause,resume}=phone(t)
  send('pointerdown',1,100,300)
  send('pointermove',1,100,250)
  send('pointerdown',2,600,200)
  send('pointermove',2,600,140)
  step(2)
  send('pointerdown',3,500,100)
  send('pointerup',3,500,100)
  assert.ok(run.dashPreview,'a third finger must not commit the aimed dash')
  send('pointercancel',2,600,140)
  assert.equal(run.dashPreview,null)
  assert.ok(run.input.stick)
  send('pointercancel',1,100,250)
  step()
  assert.equal(run.input.stick,null)
  assert.equal(Math.hypot(run.input.x,run.input.z),0)
  // A menu drops the stick, the resting thumb picks it up again.
  send('pointerdown',1,100,300)
  controls.reset(run)
  pause()
  send('pointermove',1,104,300)
  assert.equal(run.input.stick,null)
  resume()
  send('pointermove',1,110,300)
  assert.ok(run.input.stick)
  send('pointermove',1,160,300)
  step()
  assert.ok(run.input.x>.5)
})

test('the pad is a corner, a tap on it still jumps and a rested thumb does not',t=>{
  assert.ok(onPad(100,300,800,360)&&!onPad(400,300,800,360)&&!onPad(100,40,800,360))
  assert.ok(onPad(80,700,390,844)&&!onPad(80,300,390,844)&&!onPad(300,700,390,844))
  const {run,send}=phone(t)
  send('pointerdown',1,300,180)
  send('pointerup',1,300,180,90)
  assert.ok(run.dash&&run.dash.bx<run.dash.ax-3)
  run.dash=null
  run.dashCharges=1
  send('pointerdown',1,300,180)
  send('pointerup',1,300,180,900)
  assert.equal(run.dash,null)
})

test('the stick base trails the thumb, so turning back answers at once',()=>{
  const stick={x:100,y:200,dx:0,dy:0,moved:0}
  steer(stick,300,200)
  assert.ok(Math.abs(stick.x-242)<1e-9&&Math.abs(stick.dx-58)<1e-9)
  steer(stick,230,200)
  assert.ok(stick.dx<-11)
  assert.equal(stick.moved,200)
})

test('ultimate notices name the Space bar only for keyboards',()=>{
  const run=createRun({arena:false,ultimateId:'meteors'})
  rebuild(run)
  assert.match(readyNotice(run),/Space/)
  run.input.touch=true
  assert.doesNotMatch(readyNotice(run),/Space/)
})

test('hidden pools are skipped and catch up with a moved parent once shown',()=>{
  const scene=new T.Scene(),parent=new T.Group(),pool=new T.Group(),still=new T.Object3D()
  still.matrixAutoUpdate=false
  still.matrix.makeTranslation(0,1,0)
  pool.matrixAutoUpdate=false
  pool.add(still)
  parent.add(pool)
  scene.add(parent)
  skipHiddenMatrices(scene)
  scene.updateMatrixWorld()
  pool.visible=false
  parent.position.x=5
  scene.updateMatrixWorld()
  assert.equal(parent.matrixWorld.elements[12],5)
  assert.equal(still.matrixWorld.elements[12],0)
  pool.visible=true
  scene.updateMatrixWorld()
  assert.equal(still.matrixWorld.elements[12],5)
  assert.equal(still.matrixWorld.elements[13],1)
})

test('a crowded label keeps the largest size that fits',()=>{
  assert.equal(share(()=>true,16),1)
  assert.ok(Math.abs(share(k=>k<.9,16)-.88)<1e-9)
  assert.equal(share(()=>false,16),0)
  const tried=[]
  share(k=>{tried.push(k);return false},10)
  assert.ok(Math.min(...tried)*10>=9-1e-6)
  assert.equal(share(k=>k===1,8),1)
})

test('two fingers of one hand zoom and leave the hero alone',t=>{
  const {run,rig,send,step}=phone(t)
  send('pointerdown',1,330,200)
  send('pointerdown',2,470,150,90)
  send('pointermove',1,300,210)
  send('pointermove',2,540,125)
  step(20)
  assert.ok(rig.zoom<.62&&rig.zoom>.55,'spreading comes closer: '+rig.zoom)
  assert.equal(run.input.stick,null)
  assert.equal(run.dashPreview,null)
  send('pointermove',2,340,200)
  assert.ok(rig.zoom>2)
  // The finger that stays longer has nothing left to do.
  send('pointerup',2,340,200)
  const {zoom}=rig
  send('pointermove',1,200,300)
  step(20)
  send('pointerup',1,200,300)
  assert.equal(rig.zoom,zoom)
  assert.equal(run.dash,null)
  assert.equal(run.input.stick,null)
  send('pointerdown',3,100,300)
  send('pointermove',3,150,300)
  assert.ok(run.input.stick,'the stick is back for the next touch')
})

test('two thumbs that start together still run and dash',t=>{
  const {run,rig,send,step}=phone(t)
  send('pointerdown',1,100,300)
  send('pointerdown',2,640,200,40)
  send('pointermove',1,60,300)
  send('pointermove',2,710,200)
  step(2)
  assert.equal(rig.zoom,1)
  assert.ok(run.input.stick&&run.dashPreview)
  send('pointerup',2,710,200,200)
  assert.ok(run.dash)
  // Nor does a late second finger near the middle.
  send('pointerdown',2,420,150,900)
  send('pointermove',2,480,150,950)
  step(2)
  assert.equal(rig.zoom,1)
  assert.ok(run.input.stick)
})

test('only a phone that can hold a turned screen offers the other way',()=>{
  const phone={on:true,install:false,turns:true}
  assert.match(welcome(phone,false),/data-do="turn"[^>]*>Play upright/)
  assert.match(welcome(phone,true),/data-do="turn"[^>]*>Play sideways/)
  assert.ok(!welcome({...phone,turns:false},false).includes('data-do="turn"'))
})

test('the first screen explains the iPhone only to an iPhone',()=>{
  const android=welcome({on:true,install:false}),iphone=welcome({on:true,install:true})
  for(const page of [android,iphone])assert.match(page,/data-do="start"[^>]*class="svPrimary"/)
  assert.ok(!android.includes('svInstall'))
  assert.equal(iphone.match(/<li>/g).length,3)
  assert.match(iphone,/homeIcon|dummy\.svg/)
})
