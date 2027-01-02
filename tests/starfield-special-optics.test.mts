import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {arsenal,accepts,fitMounts} from '../src/starfield/arsenal.js'
import {slotsFor} from '../src/starfield/catalog.js'
import {createOrdnance} from '../src/starfield/ordnance.js'
import {demonstration} from '../src/starfield/gunnery.js'
import {gunOrigin} from '../src/starfield/discharge.js'
import {specialBatteries} from '../src/starfield/specialBatteries.js'
import {createBatteries} from '../src/starfield/batteries.js'
import {fireStyle} from '../src/starfield/fireStyles.js'

const models=specialBatteries.map(([, ,name])=>name.toLowerCase())
const ship='meridian'
const stations=slotsFor(ship,99)
const fit=(spec,seat)=>({...spec,id:spec.model+':'+seat.slot,mounts:fitMounts(seat,spec)})
const unit={x:0,y:0,z:0,heading:0}

test('every special battery has its own physical assembly and a bore on the fire-control solution',()=>{
  const forms=new Set()
  const origin=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(const name of models)for(const spec of arsenal[name]){
    const seat=stations.find(s=>accepts(s,spec))
    assert.ok(seat,name)
    const style=fireStyle(name)
    assert.ok(style,name)
    const gun=fit(spec,seat),root=new T.Group()
    try{
      const carriage=createBatteries(root,ship,[gun])
      assert.equal(root.children.length,1)
      const {geometry}:RenderNode=root.children[0]
      const {position,normal,travel}=geometry.attributes
      assert.ok(position.array.every(Number.isFinite),name)
      assert.ok(normal.array.every(Number.isFinite),name)
      assert.ok(Number.isFinite(geometry.boundingSphere.radius),name)
      assert.ok(position.count/3<=350*gun.mounts.length,name)
      const shape=JSON.stringify(Array.from(position.array))
      assert.ok(!forms.has(shape),name+' duplicates an earlier frame')
      forms.add(shape)
      let conduits=0
      for(let i=0;i<position.count;i+=3){
        if(travel.getY(i)<0)conduits++
        a.fromBufferAttribute(position,i)
        b.fromBufferAttribute(position,i+1)
        c.fromBufferAttribute(position,i+2)
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18,name+' degenerate face '+i)
      }
      assert.equal(conduits,12*(1+spec.grade)*gun.mounts.length)
      for(const [index,mount] of gun.mounts.entries())for(const k of [-.87,.11,.73]){
        const direction=mount.center+k*mount.half
        carriage.update(direction,{[gun.id]:1})
        carriage.muzzle(gun.id,direction,origin,index)
        const simulated=gunOrigin(unit,gun,direction,index)
        assert.ok(origin.distanceTo(simulated)<1e-6,name+' tube '+index)
      }
    }finally{disposeTree(root)}
  }
})

function target(x,id){
  const group=new T.Group()
  group.position.set(x,0,0)
  return {group,radii:new T.Vector3(2,1.3,1.6),fieldId:5017,
    unit:{id,key:'caldera',x,y:0,z:0,heading:id?Math.PI:0,hp:100}}
}

function observe(round){
  const head=round.getObjectByName('Muzzle and payload')
  const star=round.getObjectByName('Contact star')
  const wake=round.getObjectByName('Ionised wake')
  const u=head.material.uniforms
  assert.equal(star.material.uniforms.cartridge,u.cartridge)
  if(wake)assert.equal(wake.material.uniforms.cartridge,u.cartridge)
  return {u,shock:star.material.uniforms.impulse.value}
}

test('the range and live pool share both marks, tandem phases and impact dynamics',()=>{
  const root=new T.Group()
  const fx=createOrdnance(root,[target(-13,0),target(14,1)])
  try{
    let serial=0
    for(const model of models)for(const gun of arsenal[model]){
      const demo=demonstration(gun,5017)
      const style=fireStyle(model)
      try{
        for(let i=0;i<gun.burst;i++){
          const event={id:gun.fx,source:0,target:1,model,grade:gun.grade,round:i,weapon:gun.key,
            serial:++serial,time:serial*4,from:new T.Vector3(-11,0,0),power:1,magnitude:1.04,flight:1}
          fx.shot(event)
          fx.update(event.time+.27)
          demo.animate(.27+i*gun.gap)
          const shown=observe(demo.scene.getObjectByName('Test discharge '+(i+1)))
          const active=observe(root.getObjectByName('Starfield ordnance').children.find(g=>g.visible&&g.name==='Battery discharge'))
          const phase=style.second?(i%2?1:-1):0
          const color=phase>0?style.second:style.hue
          for(const {u,shock} of [shown,active]){
            assert.equal(u.hue.value.getHex(),color,model)
            assert.deepEqual(u.cartridge.value.toArray().slice(0,3),[style.variant,gun.grade,phase])
            assert.ok(shock.toArray().every(Number.isFinite))
          }
          assert.deepEqual(shown.shock,active.shock)
          fx.update(event.time+2.7)
        }
      }finally{demo.dispose()}
    }
  }finally{fx.dispose()}
  assert.equal(root.children.length,0)
})

test('reusing a studio round restores stock illumination, geometry and spread without a new program',()=>{
  for(const name of models){
    const root=new T.Group()
    const fx=createOrdnance(root,[target(-13,0),target(14,1)])
    const gun=arsenal[name][1]
    const fire=(serial,model?)=>{
      const time=4*serial
      fx.shot({id:gun.fx,serial,time,model,grade:1,round:1,weapon:gun.key,source:0,target:1,
        from:new T.Vector3(-12,0,0),flight:1,magnitude:1.3,power:1})
      fx.update(time+.46)
      const round=root.getObjectByName('Battery discharge')
      const {u,shock}=observe(round)
      const draws=[]
      round.traverse((m:RenderNode)=>{if(m.isMesh)draws.push([m.material.uuid,m.geometry.uuid])})
      const read={draws,hue:u.hue.value.getHex(),ink:u.ink.value.getHex(),pearl:u.pearl.value.getHex(),
        pitch:u.phaseShift.value,weight:u.weight.value,spread:u.spread.value,unitSize:u.unitSize.value,
        impulse:shock.toArray(),mark:u.cartridge.value.toArray()}
      fx.update(time+2.4)
      return read
    }
    try{
      const before=fire(1),active=fire(2,name),after=fire(3)
      assert.notDeepEqual(active,before)
      assert.deepEqual(active.draws,before.draws)
      assert.deepEqual(after,before,name)
    }finally{fx.dispose()}
  }
})
