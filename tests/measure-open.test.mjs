import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {openPresetSample} from '../scripts/measure/browser.mjs'

// Model a slow pack import without using a wall-clock timeout or a GPU.
function fixture(readyAfter,drawAfter=1){
  let clicked=false,frames=0
  const reads=[]
  const field={dispatchEvent(event){assert.equal(event.type,'input')}}
  const gl={drawArrays(){},readPixels(){reads.push(frames)}}
  const original=gl.drawArrays
  const document={
    querySelector(selector){
      switch(selector){
        case '#railQuery':return field
        case '[data-rail-id="7"]':return {click(){clicked=true}}
        case '#view':return {getContext:()=>gl}
        case '#now small':return {textContent:frames>=readyAfter?'#007 · Loop':'#070 · Loop'}
        default:throw Error('Unexpected selector '+selector)
      }
    }
  }
  const context={document,Event,performance:{now:()=>frames*10},__vfxProbe:{programs:()=>8},
    requestAnimationFrame:callback=>{
      if(clicked&&++frames>=drawAfter)gl.drawArrays()
      callback()
    }}
  return {reads,measure:async()=>{
    try{return await runInNewContext(openPresetSample(7),context)}
    finally{
      assert.equal(gl.drawArrays,original)
      assert.equal(Object.hasOwn(gl,'drawElements'),false)
    }
  }}
}

test('opening a preset waits for the selected number before reading its frame',async()=>{
  const sync=fixture(0),lazy=fixture(4,5)
  assert.equal((await sync.measure()).waited,0)
  assert.deepEqual(sync.reads,[1])
  const sample=await lazy.measure()
  assert.equal(sample.waited,4)
  assert.equal(sample.ms,50)
  assert.deepEqual(lazy.reads,[5])
})

test('a different active preset cannot silently pass the timing check',async()=>{
  const pending=fixture(Infinity)
  await assert.rejects(pending.measure(),/Preset 7 did not become active/)
  assert.deepEqual(pending.reads,[])
})
