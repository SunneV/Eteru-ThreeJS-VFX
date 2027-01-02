import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {keyOfId} from '../src/catalog/collection.js'
import {barrierCatalog} from '../src/combat/barrierCatalog.js'
import {bindBarrierOverlay} from '../src/combat/barrierOverlay.js'
import {filmNames,outlines} from '../src/combat/wards/styles/films.js'
import {moves} from '../src/combat/wards/styles/moves.js'
import {layouts} from '../src/combat/wards/styles/seats.js'
import {shapeOf,shapes} from '../src/combat/wards/styles/shapes.js'
import {skins} from '../src/combat/wards/styles/skins.js'
import {pieceSets,recipes} from '../src/combat/wards/styles/table.js'

test('every catalogue barrier has a recipe of its own, made of parts that exist',()=>{
  const keys=barrierCatalog.map(e=>keyOfId(e.id)),seen=new Map()
  assert.deepEqual(Object.keys(recipes).filter(k=>!keys.includes(k)),[])
  for(const key of keys){
    const recipe=recipes[key]
    assert.ok(recipe,key+' has no recipe')
    assert.ok(recipe.sheet||recipe.pieces,key)
    if(recipe.sheet)assert.ok(filmNames.includes(recipe.sheet),key)
    if(recipe.outline)assert.ok(outlines.includes(recipe.outline),key)
    if(recipe.pieces){
      const {body,seats,move,skin}={...pieceSets[recipe.pieces.set??recipe.pieces],...recipe.pieces}
      assert.ok(shapes[body]&&layouts[seats]&&moves[move]&&skins[skin],key)
    }
    const same=seen.get(JSON.stringify(recipe))
    assert.equal(same,undefined,key+' repeats '+same)
    seen.set(JSON.stringify(recipe),key)
  }
})

test('bodies carry finite geometry and a description of every vertex',()=>{
  for(const name of Object.keys(shapes)){
    const {position,normal,trim}=shapeOf(name).attributes
    assert.ok(position.count>0&&position.count<900,name)
    assert.equal(trim.count,position.count,name)
    for(const {array} of [position,normal,trim])assert.ok(array.every(Number.isFinite),name)
  }
})

test('the seed lays a barrier out anew, the same seed repeats it, a phone gets fewer pieces',()=>{
  const seats=(id,options)=>{
    const group=new Group(),layer=bindBarrierOverlay(group,id,options),out=[]
    group.traverse((o:RenderNode)=>{if(o.geometry?.attributes.seat)out.push(...o.geometry.attributes.seat.array)})
    layer.dispose()
    return out
  }
  for(const id of [553,833,801,4504,5021]){
    const one=seats(id,{seed:5})
    assert.deepEqual(seats(id,{seed:5}),one)
    if(!one.length)continue
    assert.notDeepEqual(seats(id,{seed:6}),one)
    assert.ok(seats(id,{seed:5,compact:true}).length<=one.length)
  }
})
