import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry} from 'three'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {stateFor} from '../src/core/document/state.js'
import {runtimeOf} from '../src/core/registry.js'
import {buildWardSurface,wardOf,wardSite} from '../src/effects/wards/ward.js'
import {drawWard} from '../src/effects/wards/flat.js'

const wards=effects.filter(wardOf)
const preset=(id,changes={})=>({...stateFor(wards.find(e=>e.id===id)),lod:1,seed:79,...changes})

function preview(){
  const commands=[],stack=[],kit={state:new Map(),alpha:false}
  const ctx=new Proxy({
    globalAlpha:.86,
    save(){stack.push(this.globalAlpha)},
    restore(){this.globalAlpha=stack.pop()},
    createRadialGradient(...args){commands.push(...args);return {addColorStop(){}}}
  },{
    get:(obj,key)=>obj[key]??((...args)=>{commands.push(...args)}),
    set(obj,key,value){
      if(key==='globalAlpha')assert.ok(value>=0&&value<=1)
      obj[key]=value
      return true
    }
  })
  function render(s,phase,draw=drawWard){
    commands.length=0
    draw(ctx,s,phase*s.duration,.1,-.3,kit)
    assert.equal(stack.length,0)
    assert.equal(ctx.globalAlpha,.86)
    assert.ok(commands.every(Number.isFinite),s.short)
    return commands.slice()
  }
  return {kit,render,dispose:()=>{for(const entry of kit.state.values())entry.dispose()}}
}

test('the classic flat dispatch uses the same low detail mesh and strike point for all panel wards',t=>{
  const stage=preview()
  t.after(stage.dispose)
  assert.equal(wards.length,49)
  let volumes=0
  for(const entry of wards){
    const s=preset(entry.id),expected=buildWardSurface({...s,lod:3})
    const output=stage.render(s,.41,runtimeOf(s.kind).flat)
    assert.ok(output.length>140,entry.short)
    const cache=stage.kit.state.get('wards')
    assert.equal(cache.id,entry.id)
    assert.equal(stage.kit.state.size,1)
    if(expected){
      assert.deepEqual(cache.P,expected.attributes.position.array)
      assert.deepEqual(cache.site,wardSite(expected.attributes.position))
      expected.dispose()
    }else volumes++
    assert.notDeepEqual(output,stage.render(s,.69))
    assert.deepEqual(output,stage.render(s,.41))
  }
  assert.equal(volumes,2)
})

test('one projection per stage is retained across seeks and released on seed, shape or recipe changes',t=>{
  const dispose=BufferGeometry.prototype.dispose,released=[]
  t.mock.method(BufferGeometry.prototype,'dispose',function(this:BufferGeometry){released.push(this);dispose.call(this)})
  const a=preview(),b=preview(),lotus=preset(833)
  const frame=a.render(lotus,.17)
  const other=b.render(lotus,.17)
  assert.deepEqual(frame,other)
  assert.notEqual(a.kit.state.get('wards'),b.kit.state.get('wards'))
  assert.notDeepEqual(frame,a.render({...lotus,shieldMode:'powered'},.9))
  assert.equal(released.length,0)
  assert.notDeepEqual(frame,a.render({...lotus,wardShape:'peony'},.17))
  assert.equal(released.length,1)
  assert.notDeepEqual(frame,a.render({...lotus,seed:99},.17))
  assert.equal(released.length,2)
  a.render(preset(809),.17)
  assert.equal(released.length,3)
  a.dispose()
  b.dispose()
  assert.equal(new Set(released).size,5)
  assert.equal(released.length,5)
})

test('motion loops, stills, build and fade share a repeatable canvas clock',t=>{
  const stage=preview()
  t.after(stage.dispose)
  for(const id of [199,611,809,833,842,846]){
    const draw=(mode,p)=>stage.render(preset(id,{shieldMode:mode}),p)
    assert.deepEqual(draw('still',0),draw('still',.91))
    assert.deepEqual(draw('powered',0),draw('powered',1))
    assert.notDeepEqual(draw('powered',0),draw('powered',.25))
    assert.deepEqual(draw('raise',0),[])
    assert.ok(draw('raise',.4).length>200)
    assert.deepEqual(draw('raise',1),[])
    assert.notDeepEqual(draw('absorb',.45),draw('impact',.45))
  }
})

test('burst, implosion and the angled cut share the initial pose and replay without stale fragments',t=>{
  const stage=preview()
  t.after(stage.dispose)
  for(const s of [preset(801),preset(804),preset(809),preset(842),preset(833),preset(833,{wardShape:'peony'})]){
    const draw=(wardBreak,phase)=>stage.render({...s,shieldMode:'break',wardBreak},phase)
    assert.deepEqual(draw('burst',.001),draw('cleave',.001))
    assert.deepEqual(draw('burst',.001),draw('implode',.001))
    const cut=draw('cleave',.62),burst=draw('burst',.62),pull=draw('implode',.62)
    assert.notDeepEqual(pull,burst)
    assert.notDeepEqual(cut,pull)
    assert.notDeepEqual(cut,burst)
    assert.deepEqual(draw(undefined,.62),burst)
    assert.deepEqual(draw('cleave',.62),cut)
  }
})
