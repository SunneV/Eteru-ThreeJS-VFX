import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {deployments,entries,shuffleFleet,spacePlan} from '../src/combat/space/plan.js'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {flightAt,ignitionDelay} from '../src/combat/space/flight.js'
import {createHandlers} from '../mcp/tools.mjs'
import {languages} from '../src/i18n/languages.js'

const {PI,abs,max}=Math
const heading=new T.Vector3(),axis=new T.Vector3(),inverse=new T.Quaternion()
const point=()=>new T.Vector3()
const rotation=()=>new T.Quaternion()
function pose(plan,unit,time){
  const p=point(),q=rotation()
  const drive=flightAt(plan,unit,time,p,q)
  return {p,q,drive}
}

test('jump cuts the drive, coasts without thrust, then restarts lighter engines first',()=>{
  assert.ok(ignitionDelay(classes.kestrel.mass)<ignitionDelay(classes.monolith.mass))
  for(const entry of ['warp','rift','pulse'])for(const tempo of [60,100,160]){
    const plan=spacePlan({...deployments.raid,entry,tempo})
    for(const unit of plan.units){
      const hold=ignitionDelay(classes[unit.key].mass)
      const sample=seconds=>pose(plan,unit,unit.arrival+seconds/plan.rate)
      const off=sample(0),later=sample(.99*hold)
      assert.ok(sample(-.21).drive>1.5)
      assert.equal(off.drive,0)
      assert.deepEqual(off,later)
      assert.ok(sample(hold+.12).drive>0)
      assert.ok(sample(hold+.12).drive<sample(hold+.36).drive)
      assert.deepEqual(sample(0),off)
    }
  }
})

test('fixed guns face the target during a stern attack and a vertical pincer splits above and below',()=>{
  for(const key of ['raid','pincer','carrierWing']){
    const plan=spacePlan(deployments[key])
    const target=plan.right[0]
    const rear=[],passes=[]
    for(const unit of plan.left){
      if(classes[unit.key].mass>1.3)continue
      const t=plan.entry+(plan.duration-plan.entry)*.29
      passes.push(pose(plan,unit,t).p.y-pose(plan,target,t).p.y)
      for(const volley of unit.outgoing){
        const {p,q}=pose(plan,unit,volley.launch)
        const aim=pose(plan,plan.units[volley.target],volley.launch).p
        if(volley.round===1)rear.push(p.x-aim.x)
        const dot=heading.set(1,0,0).applyQuaternion(q).dot(aim.sub(p).normalize())
        assert.ok(dot>.85,key+' fighter '+unit.id+' aims '+dot)
      }
    }
    assert.ok(rear.length>=3&&rear.every(x=>x>0))
    if(key==='pincer'){
      const limit=classes[target.key].radii[1]
      assert.equal(passes.filter(y=>y>limit).length,2)
      assert.equal(passes.filter(y=>y< -limit).length,2)
    }
    if(key==='raid'){
      assert.equal(plan.right.length,1)
      assert.equal(plan.left.length+plan.config.screen,16)
    }
  }
})

test('the carrier wing completes an orbit around the opposing flagship',()=>{
  const plan=spacePlan(deployments.carrierWing)
  for(const unit of plan.left.slice(1)){
    const pos=point(),center=point()
    let sweep=0,previous
    for(let i=0;i<=180;i++){
      const time=plan.duration*i/180
      flightAt(plan,unit,time,pos)
      flightAt(plan,plan.right[0],time,center)
      pos.sub(center)
      const angle=Math.atan2(pos.z,pos.x)
      if(i)sweep+=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous))
      previous=angle
    }
    assert.ok(abs(sweep)>=2*PI,'angle '+sweep)
  }
})

// The support radius along the centre line is a conservative test of
// separation for two oriented ellipsoids. It also covers their enclosed hulls.
function support(a){
  return heading.copy(axis).applyQuaternion(inverse.copy(a.q).invert()).multiply(a.radii).length()
}

function verifyLanes(plan,key){
  const ships=plan.units.map(unit=>({unit,q:rotation(),p:point(),radii:new T.Vector3(...classes[unit.key].radii)}))
  const last=rotation()
  for(let i=0;i<=240;i++){
    const time=plan.duration*i/240
    for(const ship of ships){
      last.copy(ship.q)
      const drive=flightAt(plan,ship.unit,time,ship.p,ship.q)
      assert.ok(drive>=0&&drive<=2)
      if(i&&time>ship.unit.arrival)assert.ok(last.angleTo(ship.q)<.62,key+' excessive turn')
    }
    for(const a of ships)for(const b of ships){
      if(a.unit.id<=b.unit.id||time<max(a.unit.arrival,b.unit.arrival))continue
      if(time>=a.unit.destroyed||time>=b.unit.destroyed)continue
      axis.subVectors(a.p,b.p)
      const distance=axis.length()
      axis.normalize()
      assert.ok(distance>support(a)+support(b),key+' near '+time.toFixed(2))
    }
  }
}

test('formation lanes keep the shields apart through turns and impulse recoil',()=>{
  for(const [key,input] of Object.entries(deployments))for(const seed of [0,105,391,2147483647]){
    verifyLanes(spacePlan({...input,seed}),key+' seed '+seed)
  }
})

test('Eclipse leads an alternating exchange with Monolith, including on Shuffle',()=>{
  const plan=spacePlan(deployments.eclipse)
  assert.equal(plan.left[0].key,'eclipse')
  assert.equal(plan.right[0].key,'monolith')
  const lead=plan.beats.map(beat=>plan.batteries.find(b=>b.round===beat.i).origin)
  assert.deepEqual(lead.map(i=>plan.units[i].left),[true,false,true])
  for(const beat of plan.beats){
    const [opening,wing,reply,guard]=plan.batteries.filter(row=>row.round===beat.i)
    assert.ok(opening.launch<wing.launch&&wing.launch<reply.launch&&reply.launch<guard.launch)
    assert.equal(new Set([opening,wing,reply,guard].map(b=>b.weaponId)).size,4)
  }
  const picked=Array.from({length:96},(_,seed)=>shuffleFleet({seed})).filter(c=>c.tactic==='eclipse')
  assert.ok(picked.length)
  for(const c of picked){
    assert.equal(c.attacker,'eclipse')
    assert.equal(c.defender,'monolith')
    assert.deepEqual(c.leftWing,deployments.eclipse.leftWing)
  }
})

test('broadside keeps wide decks clear at minimum range and sizes the gate for their full span',()=>{
  const wing=classes.eclipse.radii[2]
  for(const entry of entries){
    const scene=createSpaceCombat({...deployments.eclipse,attacker:'eclipse',leftWing:['eclipse'],
      defender:'eclipse',rightWing:['eclipse'],distance:12,tactic:'broadside',entry,screen:0,compact:true})
    try{
      const {plan,group,ships}=scene
      assert.ok(plan.separation>2*wing)
      assert.ok(plan.left[1].home[2]>2*wing)
      assert.equal(ships.attacker.guns.length,8)
      const arrival=plan.right[0].arrival
      scene.update(arrival)
      const gate:RenderNode=group.getObjectByName('Jump aperture')
      if(entry==='none')assert.equal(gate,undefined)
      else{
        assert.ok(gate.visible)
        assert.ok(gate.material.uniforms.radius.value>8.96)
      }
      verifyLanes(plan,entry)
    }finally{scene.dispose()}
  }
})

test('shuffled wings preserve turn clearance with a mixed loadout and staggered recoil',()=>{
  for(const seed of [37,57,263,295,437,639,1078,1162]){
    verifyLanes(spacePlan(shuffleFleet({seed})),'Shuffle '+seed)
  }
})

test('the MCP fleet index finds each translated maneuver and the dreadnought class',async()=>{
  const api=createHandlers({})
  for(const {code} of languages){
    const labels=await import('../src/i18n/'+code+'/combat.js')
    const terms=labels.combat??labels.default
    for(const key of ['belt','raid','pincer','eclipse','dreadnought']){
      const query=terms['fleet_'+key]
      assert.ok(query)
      const {data}=await api.vfx_search({scope:'fleets',query})
      const expected=key==='dreadnought'?'raid':key
      assert.ok(data.items.some(row=>row.id==='space-'+expected),code+' '+key)
    }
  }
})
