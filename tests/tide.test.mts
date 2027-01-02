import type {RenderNode} from '../src/core/renderNode.js'
import '../src/runtime.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {byId} from '../src/catalog/collection.js'
import {cameraOf} from '../src/core/registry.js'
import {createVFX} from '../src/engine/engine.js'

const tide={...byId.get(4767),seed:4767,main:true,rate:1,repeat:true,wind:0,gusts:0,direction:0,
  style:'cinematic',quality:'eco',lod:3,height:0,scale:1,density:1,turbulence:1}

test('Heart of the Tide keeps a continuous camera through every cue and the repeat boundary',()=>{
  const {frame:studyFrame,shots:studyShots,light:studyLight}=cameraOf(tide)
  const pose=p=>{
    const {aim,eye,bank,lens,half,rush}=studyFrame(tide,p)
    return [...aim,...eye,bank,lens,half,rush]
  }
  const h=1e-6
  for(const [p,label] of studyShots(tide)){
    const before=pose(p?p-h:1-h),at=pose(p),after=pose(p+h)
    for(let i=0;i<at.length;i++){
      assert.ok(Math.abs(after[i]-before[i])<.001,label)
      assert.ok(Math.abs(after[i]+before[i]-2*at[i])<1e-7,label+' velocity')
    }
  }
  assert.deepEqual(studyLight(tide,0),studyLight(tide,1))
})

test('the whirlpool and swimmers survive repeat, while a single take fades out',()=>{
  for(const repeat of [true,false]){
    const fx=createVFX({...tide,repeat})
    try{
      const spiral:RenderNode=fx.group.getObjectByName('Current · Three currents')
      const swimmers:RenderNode=fx.group.getObjectByName('Current · Twin gliders')
      const snapshot=t=>{
        fx.update(t)
        const {life,wet,beat}=spiral.material.uniforms
        return [life.value,wet.value,swimmers.material.uniforms.life.value,Math.cos(beat.value)]
      }
      const start=snapshot(0),last=snapshot(tide.duration-1e-5)
      assert.ok(start[0]===(repeat?1:0))
      assert.ok(last.every((x,i)=>Math.abs(x-start[i])<1e-6))
      for(let t=1;t<=9;t+=.25)assert.ok(snapshot(t)[0]>.5)
      assert.deepEqual(snapshot(0),start)
    }finally{fx.dispose()}
  }
})
