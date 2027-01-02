import type {ScreenPoint} from '../src/core/frameTypes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {campaign} from '../src/starfield/campaign.js'
import {gunOrigin} from '../src/starfield/discharge.js'
import {angleTo,wrap} from '../src/starfield/tactics.js'
import {pilotRig} from '../src/starfield/thrusters.js'

function encounter(key){
  const battle=battleFor(campaign({ship:key,ships:[key]}),0)
  const [pilot,enemy]=battle.units
  pilot.x=pilot.z=pilot.y=enemy.z=enemy.y=0
  pilot.velocity=pilot.spec.speed
  return {battle,pilot,enemy}
}

test('a forward rail clears the actual armor silhouette on both tall hulls from the first frame',t=>{
  for(const key of ['monolith','meridian']){
    const {battle,pilot,enemy}=encounter(key)
    const ship=buildShip(new T.Scene(),key,false,pilotRig(key))
    t.after(()=>disposeTree(ship.group))
    ship.group.updateMatrixWorld()
    const gun=pilot.spec.loadout.find(g=>g.key==='rail')
    const tip=gunOrigin(pilot,gun,0,0)
    const lens=director(),p:ScreenPoint={}
    for(const [w,h,left] of [[1280,720,0],[1920,1080,202],[390,844,90]]){
      for(const range of [16,32,55]){
        enemy.x=range
        lens.resize(w,h,{width:w-left,height:h,x:left,y:0,side:left})
        lens.tactical(battle,1/60,0)
        const info=[key,w,h,range].join(' · ')
        for(const travel of [0,1.25,3]){
          const y=tip.y*(1-travel/(range-tip.x))
          lens.project(tip.x+travel,y,tip.z,p)
          assert.ok(p.visible&&p.x>left&&p.x<w&&p.y>0&&p.y<h,info)
          assert.equal(lens.occluded(ship.armor,p.x,p.y,y),false,info)
        }
        lens.project(enemy.x,enemy.y,enemy.z,p)
        assert.ok(p.visible&&p.x>left&&p.x<w&&p.y>0&&p.y<h,info)
      }
    }
  }
})

test('a tall hull keeps one stern shoulder through a full turn with long and paused frames',()=>{
  const lens=director(),position:ScreenPoint={}
  const {battle,pilot,enemy}=encounter('monolith')
  const steps=[1/120,1/60,.1,.25,.5,0]
  lens.resize(1920,1080,{x:200,y:0,width:1720,height:1080,side:320})
  const last=new T.Quaternion()
  for(let n=0;n<200;n++){
    const dt=steps[n%steps.length]
    battle.time+=dt
    pilot.heading=wrap(2.84+battle.time*.32)
    pilot.y=2*Math.sin(battle.time*.5)
    enemy.x=32*Math.cos(pilot.heading)
    enemy.z=32*Math.sin(pilot.heading)
    lens.tactical(battle,dt,0)
    const camera=lens.camera
    const shoulder=wrap(angleTo(pilot,camera.position)-pilot.heading-Math.PI)
    assert.ok(shoulder<-.15&&shoulder>-.32)
    if(n>0)assert.ok(last.angleTo(camera.quaternion)<dt*.8+1e-6)
    last.copy(camera.quaternion)
    lens.project(pilot.x,pilot.y,pilot.z,position)
    assert.ok(position.visible&&Math.abs(position.x-1060)<1&&position.y>540&&position.y<820)
    const point=lens.world(position.x,position.y,pilot.y)
    assert.ok(point.distanceTo(pilot)<1e-6)
  }
})
