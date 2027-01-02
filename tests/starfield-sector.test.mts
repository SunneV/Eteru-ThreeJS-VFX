import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Matrix4,Scene} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {spaceFields} from '../src/packs/space/catalog.js'
import {beginApproach} from '../src/starfield/approach.js'
import {battleFor,command} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {sectorHistory,sectorRings} from '../src/starfield/sectorRings.js'
import {crest,sectorLabels} from '../src/starfield/shieldLabels.js'
import {chargeOf,percentOf,shieldColors} from '../src/starfield/shieldStyle.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b)

test('sector percentages keep the last hit point, show disabled fields and preserve overcharge',()=>{
  const hero=battleFor(campaign(),0).units[0]
  for(const field of spaceFields){
    const palette=shieldColors({spec:{fieldId:field.id}})
    assert.deepEqual([palette.ink,palette.hue,palette.pearl],field.colors.slice(0,3))
  }
  hero.sectors[0]=.0001
  assert.equal(percentOf(chargeOf(hero,0)),1)
  hero.sectors[0]=0
  assert.equal(percentOf(chargeOf(hero,0)),0)
  hero.sectors[0]=hero.spec.shield*1.5
  assert.equal(percentOf(chargeOf(hero,0)),150)
  hero.shields=false
  assert.equal(percentOf(chargeOf(hero,0)),0)
})

test('the charge afterimage stays with its sector, freezes in pause and clears on a new battle',()=>{
  const previous=sectorHistory(),battle=battleFor(campaign(),0)
  const [pilot,enemy]=battle.units
  near(previous(battle,pilot,0,1.3),1.3)
  near(previous(battle,enemy,0,.4),.4)
  near(previous(battle,pilot,1,0),0)
  battle.time+=.1
  near(previous(battle,pilot,0,.3),1.153)
  near(previous(battle,pilot,0,.3),1.153)
  near(previous(battle,pilot,0,1.4),1.4)
  pilot.shields=false
  near(previous(battle,pilot,0,0),0)
  pilot.shields=true
  previous(battle,pilot,0,1)
  near(previous({...battle},pilot,0,.2),.2)
})

test('one GPU draw uses field colors for all six sectors per survivor and follow-up lock changes',t=>{
  const battle=beginApproach(battleFor(campaign({cleared:7}),7))
  const scene=new Scene(),draw=sectorRings(scene),[hero,enemy]=battle.units
  t.after(()=>disposeTree(scene))
  const [mesh]=scene.children
  assert.equal(scene.children.length,1)
  const {status,pigment,hint}=(mesh as RenderNode).geometry.attributes
  draw(battle,1,1920,1080,-1)
  near(status.getW(0),7.2)
  near(status.getW(6),3.3)
  const color=shieldColors(hero)
  near(pigment.getX(0),color.r)
  near(pigment.getY(0),color.g)
  near(pigment.getZ(0),color.b)
  assert.ok(command(battle,'target',enemy.id))
  assert.ok(command(battle,'reinforce',2))
  draw(battle,1,1920,1080,2)
  assert.equal((mesh as RenderNode).geometry.instanceCount,6*battle.units.length)
  near(status.getW(6),4.8)
  near(status.getY(2),1.5)
  near(hint.getX(2),1.6)
  enemy.hp=0
  draw(battle,1,1920,1080,-1)
  assert.equal((mesh as RenderNode).geometry.instanceCount,6*(battle.units.length-1))
  draw(battle,0,1920,1080,-1)
  assert.equal(mesh.visible,false)
})

test('forward percent stays above the projected hull as the ship moves, and its hit box follows',t=>{
  const battle=battleFor(campaign(),0),ship=battle.units[0]
  ship.x=ship.y=ship.z=ship.heading=0
  const geometry=new BufferGeometry()
  t.after(()=>geometry.dispose())
  geometry.setAttribute('position',new Float32BufferAttribute([1,0,0,3,2,0,0,8,2],3))
  assert.equal(crest(geometry).length,2)
  const armor={geometry,matrixWorld:new Matrix4()},text=[]
  const noop=()=>{}
  const ctx={save:noop,restore:noop,beginPath:noop,roundRect:noop,moveTo:noop,lineTo:noop,stroke:noop,fill:noop,
    fillText(label,x,y){text.push({label,x,y})}}
  const lens={safe:{side:100,top:0},overview:false,project(x,y,z,out){
    Object.assign(out,{x:540+z,y:400-y*10,visible:true})
  }}
  const segments=Array.from({length:6},(_,i)=>Array(19).fill({
    x:540+Math.sin(i*Math.PI/3)*180,y:400-Math.cos(i*Math.PI/3)*60,visible:true
  }))
  const labels=sectorLabels(ctx,lens,segments)
  labels.draw(battle,1200,900,-1,armor)
  assert.equal(text.length,0)
  labels.draw(battle,1200,900,0,armor)
  const bow=text[0]
  assert.equal(bow.label,'+ ϟ18')
  assert.ok(bow.y<320&&bow.y>290)
  assert.equal(labels.pick(bow.x,bow.y),0)
  armor.matrixWorld.makeTranslation(0,5,0)
  labels.draw(battle,1200,900,0,armor)
  assert.equal(labels.pick(bow.x,bow.y),-1)
  assert.equal(labels.pick(text[1].x,text[1].y),0)
  near(text[1].y,bow.y-50)
  labels.draw(battle,1200,900,-1,armor)
  assert.equal(labels.pick(text[1].x,text[1].y),-1)
  assert.equal(text.length,2)
})
