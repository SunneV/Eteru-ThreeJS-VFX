import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {ageOf,lastsOf,swellHeight,swellTable} from '../src/core/matter/swell.js'
import {createStillWater} from '../src/stage/stillWater.js'
import {CLOUDS,KINDS,SAMPLES,WAYS,airAt,girth,vortexTable} from '../src/packs/dragons/duel/vortex.js'

const at=(seconds,x,wide=4,deep=2)=>swellHeight([[0,0,seconds,wide,deep]],x,0)
test('water gives way, comes back as a hill, runs out in rings and lies still',()=>{
  const wide=4,times=Array.from({length:200},(_,i)=>i/200*lastsOf(wide)),middle=times.map(t=>at(t,0)),low=Math.min(...middle),high=Math.max(...middle)
  assert.ok(Math.abs(low+2)<.1,'it is pressed in as deep as told: '+low)
  assert.ok(high>.6&&middle.indexOf(high)>middle.indexOf(low),'the hollow throws up a hill')
  const crest=t=>{let best=0,r=0;for(let x=4;x<60;x+=.5){const h=at(t,x);if(h>best){best=h;r=x}}return r}
  assert.ok(crest(4)>crest(2)+4,'the ring runs away')
  assert.ok(Math.abs(at(lastsOf(wide)*.995,0))<.02&&Math.abs(at(0,0))<1e-6)
  assert.ok(ageOf(1,1)>ageOf(1,9),'what is wide is slow')
})
test('the lake of a scene is bent by what an effect tells it, a pond is not',()=>{
  const lake=createStillWater({size:330}),pond=createStillWater({}),scene=new Scene(),water:RenderNode=lake.group.getObjectByName('Water')
  scene.add(lake.group);scene.userData.water={waves:[[3,-4,.5,4,2]],dents:[[1,1,2,1]],lamp:[0,9,0,2,1,.5,.2]}
  Reflect.apply(water.onBeforeRender,water,[{getRenderTarget(){}},scene,{isPerspectiveCamera:false}])
  const u=water.material.uniforms
  assert.equal(u.uHigh.value[0],2);assert.equal(u.uWave.value[0].w,4);assert.equal(u.uDent.value[0].w,1);assert.equal(u.lamp.value.w,2)
  delete scene.userData.water;Reflect.apply(water.onBeforeRender,water,[{},scene,{isPerspectiveCamera:false}])
  assert.ok(u.uHigh.value.every(h=>h===0)&&u.uDent.value.every(d=>d.w===0))
  assert.equal((pond.group.getObjectByName('Water') as RenderNode).material.uniforms.uWave,undefined)
  lake.dispose();pond.dispose();assert.ok(new PerspectiveCamera().isPerspectiveCamera)
})
test('the whirl draws in and lifts what is light and flings out what is heavy',()=>{
  const map=vortexTable(),d=map.image.data,way=row=>Array.from({length:SAMPLES},(_,i)=>d.subarray((row*SAMPLES+i)*4,(row*SAMPLES+i)*4+4))
  assert.equal(d.length,SAMPLES*KINDS*WAYS*4);assert.ok(d.every(Number.isFinite))
  for(let k=0;k<WAYS;k++){
    const light=way(k),stone=way(WAYS*2+k),up=light.map(v=>v[1])
    assert.ok(Math.max(...up)>CLOUDS*.95,'vapour reaches the clouds')
    assert.ok(up.every((y,i)=>i===0||y>=up[i-1]-.4),'and never falls back')
    if(k>2)assert.ok(Math.min(...light.map(v=>v[0]))<light[0][0]*.75,'it is drawn in first')
    assert.ok(Math.max(...stone.map(v=>v[0]))>girth(20)*2,'a stone leaves the core')
    assert.ok(light.at(-1)[2]<-4,'all of it turns one way')
  }
  const near=airAt(girth(10)*.86,10,[0,0,0]).slice(),far=airAt(girth(10)*4,10,[0,0,0])
  assert.ok(-near[1]>-far[1]&&near[2]>far[2],'the nearer to the core, the faster');map.dispose()
})
