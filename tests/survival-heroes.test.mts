import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {HEROES} from '../src/survival/data.js'
import {createHeroActor} from '../src/survival/heroes.js'

const weapons={knight:'sword',mage:'crystal_staff',ranger:'bow',witch:'scythe',
  weaver:'wand',shinobi:'dagger',caller:'spear',binder:'crescent_staff',duelist:'katana',
  titan:'hammer',warden:'shield',breaker:'greatsword',beekeeper:'staff',regent:'wand',phantom:'bow'}
const dt=1/60

function fixture(t,id){
  const scene=new T.Scene()
  const actor=createHeroActor(scene,id)
  const find=name=>scene.getObjectByName(name)
  const cape=find(id+'_real_physics_cape')
  const outer=find(id+'_cape_outer')
  function frame(n=0,options={}){
    actor.update({dt,elapsed:n*dt,x:3.1,z:-4.8,aimAngle:.22,...options})
  }
  t.after(()=>actor.dispose())
  return {scene,actor,find,cape,outer,frame}
}

const point=node=>node.getWorldPosition(new T.Vector3())
function near(a,b,tolerance=.00001){
  assert.ok(a.distanceTo(b)<tolerance,`${a.toArray()} expected near ${b.toArray()}`)
}

for(const hero of HEROES){
  const {id}=hero
  test(`${id} casts with its own weapon, sockets and both hands in sync`,t=>{
    const {actor,frame,find}=fixture(t,id)
    assert.equal(actor.rig.weapon,weapons[id])
    assert.ok(find('weapon_'+weapons[id]))
    const base=new T.Vector3(),tip=new T.Vector3()
    frame()
    const result=actor.getWeaponSegment(base,tip)
    assert.equal(result.base,base)
    assert.equal(result.tip,tip)
    const ready=tip.clone()
    actor.triggerCast()
    for(let i=1;i<=27;i++){
      frame(i)
      actor.getWeaponSegment(base,tip)
      near(point(actor.rig.sockets.weapon_base),base)
      near(point(actor.rig.sockets.weapon_tip),tip)
      for(const side of ['L','R']){
        near(point(find('dummy_hand_'+side)),point(actor.rig.sockets['hand_'+side]))
      }
      if(i===9)assert.ok(ready.distanceTo(tip)>.5)
      if(id==='ranger'){
        const arrow=find('nocked_arrow')
        if(arrow.visible)near(point(arrow),point(find('dummy_hand_L')))
        if(i===11)assert.equal(arrow.visible,false)
      }
    }
    near(ready,tip,.05)
    if(id==='ranger')assert.equal(find('nocked_arrow').visible,true)
  })

  test(`${id} wears five armor tiers and grows luminous runes in place`,t=>{
    const {actor,frame,find,outer}=fixture(t,id)
    const armorMesh:RenderNode=find('hero_armor'),geometry=armorMesh.geometry
    const light=(find('eye_L_glow') as RenderNode).material
    const map=(outer as RenderNode).material.emissiveMap as import('three').DataTexture
    frame()
    assert.equal(geometry.drawRange.count,0)
    assert.equal(armorMesh.visible,true)
    Reflect.apply(armorMesh.onAfterRender,armorMesh,[])
    assert.equal(armorMesh.visible,false)
    assert.equal(map.image.data.some(Boolean),false)
    const startGlow=light.emissiveIntensity
    const startSparks=find('hero_sparks').count
    let count=0,runes=0
    for(let armor=1;armor<=5;armor++){
      const run={stats:{armor,might:hero.baseStats.might},level:armor*7+1,
        weapons:{[hero.startWeapon]:armor},passives:{},ultimateLevel:1,evolved:{}}
      actor.setProgress(run)
      frame()
      assert.equal((find('hero_armor') as RenderNode).geometry,geometry)
      assert.equal(armorMesh.visible,true)
      assert.ok(geometry.drawRange.count>count)
      count=geometry.drawRange.count
      assert.equal(find('hero_gauntlet').visible,armor>=3)
      assert.equal(map,(outer as RenderNode).material.emissiveMap)
      const ink=Array.prototype.reduce.call(map.image.data,(sum:number,v:number)=>sum+v,0)
      assert.ok(ink>runes)
      runes=ink
      const version=map.version
      actor.setProgress(run)
      assert.equal(map.version,version)
    }
    assert.ok(light.emissiveIntensity>startGlow)
    assert.ok(find('hero_sparks').count>startSparks)
    actor.setProgress({stats:hero.baseStats,level:1,weapons:{[hero.startWeapon]:1}})
    frame()
    assert.equal(geometry.drawRange.count,0)
    assert.equal(armorMesh.visible,false)
    assert.equal(map.image.data.some(Boolean),false)
    assert.equal(light.emissiveIntensity,startGlow)
  })
}

test('independent power sources increase the glow without equipping armor',t=>{
  const {actor,frame,find}=fixture(t,'mage')
  const light=(find('eye_L_glow') as RenderNode).material
  const sparks=find('hero_sparks')
  frame()
  const baseline=light.emissiveIntensity
  for(const perk of [{stats:{might:1.6}},{level:4},{ultimateLevel:2},{evolved:{orb:true}},
    {weapons:{orb:2}},{passives:{stride:1}}]){
    actor.setProgress(perk)
    frame()
    assert.ok(light.emissiveIntensity>baseline)
    assert.equal((find('hero_armor') as RenderNode).geometry.drawRange.count,0)
  }
  actor.setProgress({weapons:{orb:5}})
  frame()
  const ordinary=sparks.count
  actor.setProgress({weapons:{orb:5},evolved:{orb:true}})
  frame()
  assert.ok(sparks.count>ordinary)
})

test('opposite slash directions mirror the live wrist and blade, preserving their height',t=>{
  const {actor,frame,find}=fixture(t,'knight')
  const center=new T.Vector3(3.1,0,-4.8)
  const normal=new T.Vector3(Math.cos(.22),0,-Math.sin(.22))
  const shot=sign=>{
    actor.reset()
    actor.triggerSlash(.35,'sword_rising_cut',sign)
    for(let i=0;i<8;i++)frame(i)
    return [point(find('dummy_hand_R')),actor.getWeaponSegment().tip.clone()]
  }
  const a=shot(1),b=shot(-1)
  assert.ok(a[1].distanceTo(b[1])>.1)
  for(let i=0;i<2;i++)near(a[i].sub(center).reflect(normal).add(center),b[i])
})

test('the dash owns the pose during a block and reset cancels every pending action',t=>{
  const {actor,find,frame}=fixture(t,'knight')
  frame()
  const ready=actor.getWeaponSegment().tip.clone()
  const color=(find('dummy_torso') as RenderNode).material.color.clone()
  assert.equal(find('knight_art_shield').visible,false)
  actor.triggerHit()
  actor.triggerCast()
  actor.triggerSlash()
  actor.triggerDash()
  actor.triggerShieldBlock()
  frame(1,{dashing:true,parryActive:true,shieldUnlocked:true})
  const dashing=actor.getWeaponSegment().tip.clone()
  assert.equal(find('knight_art_shield').visible,true)
  assert.ok(dashing.distanceTo(ready)>.5)
  actor.reset()
  actor.triggerDash()
  frame(1,{dashing:true})
  near(actor.getWeaponSegment().tip,dashing)
  actor.reset()
  frame()
  near(actor.getWeaponSegment().tip,ready)
  assert.ok((find('dummy_torso') as RenderNode).material.color.equals(color))
  assert.equal(find('knight_art_shield').visible,false)
})

test('portal collapse is centered on the actor and cloth resets at the exit',t=>{
  const {actor,cape,outer,frame}=fixture(t,'witch')
  const origin=new T.Vector3(27,0,-13)
  frame(0,{x:origin.x,z:origin.z})
  const tip=actor.getWeaponSegment().tip.clone()
  const pos=(outer as RenderNode).geometry.attributes.position
  const p=new T.Vector3().fromBufferAttribute(pos,pos.count-1)
  actor.setVisibility(.23)
  near(actor.getWeaponSegment().tip,tip.lerp(origin,.77))
  near(outer.localToWorld(p.clone()),p.lerp(origin,.77))
  actor.setVisibility(0)
  assert.equal(actor.rig.group.visible,false)
  assert.equal(cape.visible,false)
  frame(1,{x:-21,z:14})
  actor.setVisibility(1)
  frame(2,{x:-21,z:14})
  assert.equal(cape.visible,true)
  for(let i=0;i<pos.count;i++)assert.ok(Math.hypot(pos.getX(i)+21,pos.getZ(i)-14)<1.9)
})

test('a running reversal keeps the hem below the witch hat',t=>{
  const {outer,frame,find}=fixture(t,'witch')
  const pos=(outer as RenderNode).geometry.attributes.position
  const head=find('dummy_head_pivot')
  let x=0
  for(let n=0;n<64;n++){
    const sign=n%24<12?1:-1
    const vx=sign*5.25
    x+=dt*vx
    frame(n,{x,vx,aimAngle:sign*Math.PI*.5})
    const eyeHeight=point(head).y
    for(let i=11;i<pos.count;i++)assert.ok(pos.getY(i)<eyeHeight)
  }
})

test('time dilation, a long frame and a pause leave cloth finite and anchored',t=>{
  const {actor,outer,find,frame}=fixture(t,'ranger')
  const pos=(outer as RenderNode).geometry.attributes.position
  let elapsed=0
  for(const delta of [dt,dt/24,dt/12,.084,dt,dt/2,dt]){
    elapsed+=delta
    frame(0,{dt:delta,elapsed,x:elapsed*4,vx:4,dashing:true})
    const pin=new T.Vector3().fromBufferAttribute(pos,5)
    near(pin,find('dummy_torso_pivot').localToWorld(new T.Vector3(0,.965,-.145)))
    assert.ok(pos.array.every(Number.isFinite))
  }
  const frozen=pos.array.slice()
  frame(0,{dt:0,elapsed,x:elapsed*4,vx:4,dashing:true})
  assert.deepEqual(pos.array,frozen)
  assert.ok(actor.rig.group.visible)
})

test('a hero releases both scene roots and exactly one copy of each local GPU resource',t=>{
  const {actor,scene,frame}=fixture(t,'mage')
  actor.setProgress({stats:{armor:5,might:2.5},level:20})
  frame()
  const disposals=new Map()
  function track(resource){
    if(!resource||resource.userData?.shared||disposals.has(resource))return
    disposals.set(resource,0)
    resource.addEventListener('dispose',()=>disposals.set(resource,disposals.get(resource)+1))
  }
  scene.traverse((node:RenderNode)=>{
    if(!node.isSprite)track(node.geometry)
    if(node.isInstancedMesh)track(node)
    track(node.material)
    for(const entry of Object.values(node.material??{}))if(entry?.isTexture)track(entry)
  })
  actor.dispose()
  actor.dispose()
  assert.equal(scene.children.length,0)
  for(const [resource,n] of disposals)assert.equal(n,1,resource.type)
})
