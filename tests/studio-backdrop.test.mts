import test from 'node:test'
import assert from 'node:assert/strict'
import {backdropFor} from '../src/engine/soundstage.js'

test('Studio and basalt exclude the landscape for presets and live documents',()=>{
  for(const mood of ['studio','slate']){
    for(const preset of [undefined,'none']){
      assert.deepEqual(backdropFor(mood,false,preset),{landscape:false,floor:true,dais:false})
      assert.deepEqual(backdropFor(mood,true,preset),{landscape:false,floor:true,dais:true})
    }
  }
  for(const mood of ['day','night','dusk']){
    assert.deepEqual(backdropFor(mood,false),{landscape:true,floor:false,dais:false})
  }
})

test('Still water lies in the open landscape, and only there',()=>{
  for(const mood of ['day','night','dusk'])assert.deepEqual(backdropFor(mood,true,'still-water'),{landscape:true,floor:false,dais:false})
  assert.deepEqual(backdropFor('none',true,'still-water'),{landscape:false,floor:false,dais:false})
})

test('Authored stages and alpha hide the preview ground, combat keeps its arena',()=>{
  const hidden={landscape:false,floor:false,dais:false}
  assert.deepEqual(backdropFor('none',true),hidden)
  for(const mood of ['studio','night','slate']){
    assert.deepEqual(backdropFor(mood,true,'meadow-aqueduct'),hidden)
    assert.deepEqual(backdropFor(mood,true,undefined,true),{landscape:false,floor:true,dais:false})
  }
})
