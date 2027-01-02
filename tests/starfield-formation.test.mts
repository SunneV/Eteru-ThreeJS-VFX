import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {formation} from '../src/starfield/formation.js'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'

function make(t,index,hangar=false){
  const scene=new T.Scene()
  const battle=battleFor(campaign({ship:'aerie',ships:['aerie'],cleared:8}),index)
  const units=hangar?[battle.units[1]]:battle.units
  const fleet=formation(scene,units,index,hangar?null:battle)
  t.after(()=>fleet.dispose())
  return {...fleet,scene,battle}
}

function surface(actor){
  const shader={...T.ShaderLib.standard,uniforms:{} as {woundCount?:T.IUniform<number>,breaches?:T.IUniform<T.Vector4[]>}}
  actor.armor.material.onBeforeCompile(shader)
  return shader.uniforms
}

test('hangar centers the local hull and never borrows a scripted attack from the duel plan',t=>{
  for(const [index,name] of [[6,'bite'],[3,'open']]){
    const {actors,update}=make(t,index,true)
    const [ship]=actors
    const signal=surface(ship)[name]
    assert.notEqual(ship.unit.x,0)
    for(const seconds of [0,1.8,ship.plan.left[0].outgoing[0].shots[0].launch,34]){
      update(seconds,.016,[])
      assert.equal(ship.group.position.x,0)
      assert.equal(ship.group.position.z,0)
      assert.equal(signal.value,0)
    }
  }
})

test('a live launch drives the right jaw or rotor, and a later hit creates a fresh hull scar',t=>{
  for(const [index,name] of [[6,'bite'],[3,'open']]){
    const {actors,update}=make(t,index)
    const [player,foe]=actors,skin=surface(foe)
    update(.4,.016,[])
    assert.equal(skin[name].value,0)
    assert.equal(skin.woundCount.value,0)
    const gun=foe.unit.spec.loadout[0]
    update(.5,.016,[{type:'shot',id:gun.fx,serial:1,source:1,target:0,weapon:gun.key,time:.5,flight:.7,power:1}])
    assert.equal(skin[name].value,1)
    assert.equal(foe.pulses[gun.key],1)
    assert.equal(player.livePose.release,-Infinity)
    const hit={type:'hit',source:0,target:1,serial:7,damage:14,time:1.9}
    update(1.9,.016,[hit])
    assert.ok(Math.abs(skin[name].value)<.002)
    assert.equal(skin.woundCount.value,1)
    assert.equal(skin.breaches.value[0].w,0)
    update(2.4,.016,[])
    assert.ok(skin.breaches.value[0].w>0)
  }
})

test('six missiles leave individual fighter racks in order without shaking the carrier guns',t=>{
  const {scene,actors,update,dispose}=make(t,6)
  const [carrier]=actors
  const {wing}=carrier
  carrier.unit.wingTime=0
  const event={type:'shot',id:5039,serial:1,source:0,target:1,wing:true,time:1.8,flight:1,power:1,weapon:'torpedo'}
  const sites=[]
  for(let frame=0;frame<48;frame++){
    update(1.8+frame/60,1/60,frame?[]:[event])
    assert.equal(carrier.pulses.torpedo,0)
    assert.equal(carrier.livePose.release,-Infinity)
    const round=scene.getObjectByName('Battery discharge')
    const data=(round.getObjectByName('Muzzle and payload') as RenderNode).material.uniforms
    for(const [i,p] of data.releases.value.entries()){
      const world=p.clone().multiplyScalar(round.scale.x).add(round.position)
      if(sites[i]){
        assert.ok(sites[i].distanceTo(world)<1e-6)
        continue
      }
      const fighter=wing.fighters[i%wing.fighters.length]
      const rack=fighter.group.getObjectByName('Starfield batteries')
      if(i!==sites.length||rack.material.uniforms.bearings.value[1].z!==1)continue
      assert.ok(world.distanceTo(wing.muzzle(i,new T.Vector3()))<1e-5)
      assert.ok(world.distanceTo(fighter.group.position)>.35)
      sites.push(world)
    }
  }
  assert.equal(sites.length,6)
  assert.ok(sites[0].distanceTo(sites[1])>3)
  assert.ok(sites[0].distanceTo(sites[3])>3)
  let releases=0
  const gun=wing.fighters[0].group.getObjectByName('Starfield batteries')
  gun.material.addEventListener('dispose',()=>releases++)
  dispose()
  dispose()
  update(3,.016,[])
  assert.equal(releases,1)
  assert.equal(scene.children.length,0)
})

test('retargeting the carrier never teleports fighters or transfers their missiles to a new target',t=>{
  const {battle,actors,update}=make(t,6)
  const [pilot]=battle.units,wing=actors[0].wing
  pilot.sortie=0
  battle.auto=false
  tick(battle,.02)
  assert.equal(pilot.wingTarget,1)
  update(battle.time,.02,battle.events)
  battle.events.length=0
  for(let i=0;i<80;i++)tick(battle,.02)
  update(battle.time,.02,battle.events)
  const before=wing.fighters.map(f=>f.group.position.clone())
  assert.equal(command(battle,'target',3),true)
  tick(battle,.02)
  update(battle.time,.02,[])
  wing.fighters.forEach((f,i)=>assert.ok(before[i].distanceTo(f.group.position)<1))
  for(let i=0;i<15;i++)tick(battle,.02)
  const volley=battle.events.filter(e=>e.source===0&&e.type==='shot'&&e.wing)
  assert.equal(volley.length,1)
  assert.equal(volley[0].target,1)
  assert.equal(battle.target,3)
})

test('losing a target recalls airborne fighters smoothly and cancels any unlaunched salvo',t=>{
  const {battle,actors,update}=make(t,6)
  const [pilot,enemy]=battle.units,wing=actors[0].wing
  pilot.sortie=0
  battle.auto=false
  for(let i=0;i<60;i++)tick(battle,.02)
  update(battle.time,.02,[])
  assert.ok(wing.fighters.every(f=>f.group.visible))
  enemy.hp=0
  enemy.deadAt=battle.time
  command(battle,'next')
  const last=wing.fighters.map(f=>f.group.position.clone())
  for(let i=0;i<135;i++){
    tick(battle,.02)
    update(battle.time,.02,[])
    wing.fighters.forEach((f,j)=>{
      assert.ok(last[j].distanceTo(f.group.position)<1.2)
      last[j].copy(f.group.position)
    })
  }
  assert.ok(battle.time<pilot.wingTime+5.5)
  assert.ok(wing.fighters.every(f=>!f.group.visible&&!f.thrust.mesh.visible))
  assert.ok(!battle.events.some(e=>e.type==='shot'&&e.wing&&e.source===0))
})
