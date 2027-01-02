import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createOrdnance} from '../src/starfield/ordnance.js'
import {weapons} from '../src/starfield/catalog.js'
import {spaceFields,spaceWeapons} from '../src/packs/space/catalog.js'
import {disposeTree} from '../src/core/dispose.js'

const V=(...v)=>new T.Vector3(...v)
function battle(t,fieldId=5017){
  const root=new T.Group()
  const actors=['caldera','aerie'].map((key,id)=>{
    const group=new T.Group(),armor=new T.Mesh(new T.BoxGeometry(6,2,4),new T.MeshBasicMaterial())
    group.position.x=id?14:-14
    group.add(armor)
    root.add(group)
    return {group,armor,unit:{key,id} as {key:string,id:number,sectors?:number[]},radii:V(5,2,3),fieldId}
  })
  const fx=createOrdnance(root,actors)
  const ord=root.getObjectByName('Starfield ordnance')
  const event={id:5039,serial:1,source:0,target:1,time:0,flight:1,power:1,from:V(-11,.4,.7)}
  const target=actors[1].group
  const get=name=>ord.getObjectByName(name)
  const count=()=>{let n=0;ord.traverseVisible((obj:RenderNode)=>{if(obj.isMesh)n++});return n}
  t.after(()=>{fx.dispose();disposeTree(root)})
  return {root,actors,fx,ord,event,target,get,count}
}
const close=(a,b,tol=1e-6)=>assert.ok(a.distanceTo(b)<tol,a.toArray()+' != '+b.toArray())
const local=(p,unit)=>p.clone().sub(unit.position).applyQuaternion(unit.quaternion.clone().invert())

test('a moving, rolled ellipsoid keeps distinct contacts and outward normals, with a fixed muzzle',t=>{
  const {fx,event,target,actors,get}=battle(t)
  const launch=event.from.clone()
  fx.shot(event)
  event.from.setScalar(78)
  fx.update(.15)
  const round=get('Battery discharge')
  const u=(get('Muzzle and payload') as RenderNode).material.uniforms
  const world=p=>p.clone().multiplyScalar(round.scale.x).add(round.position)
  close(world(u.launch.value),launch)
  const first=u.contact.value.clone()
  target.rotation.set(.38,.72,-.29)
  target.position.z+=4.5
  fx.update(.91)
  assert.ok(first.distanceTo(u.contact.value)>2)
  const radii=actors[1].radii
  for(let i=0;i<6;i++){
    const p=local(world(u.salvoSites.value[i]),target)
    assert.ok(Math.abs(p.clone().divide(radii).length()-1)<1e-6)
    if(i)assert.ok(u.salvoSites.value[i].distanceTo(u.contact.value)>.15)
  }
  fx.hit({...event,shield:true,time:1,broken:false})
  fx.update(1.02)
  const field=(get('Reactive armour') as RenderNode).material.uniforms
  const contact=local(world(u.contact.value),target)
  close(field.site.value,contact.clone().divide(radii).normalize())
  close((get('Contact star') as RenderNode).material.uniforms.outward.value,contact.clone().divide(radii).divide(radii).normalize())
  assert.equal(field.ruptured.value,0)
  target.rotation.y+=.39
  target.position.z-=1
  fx.update(1.53)
  close(local(world(u.contact.value),target),contact)
  assert.equal(field.wakes.value.filter(w=>w.w>=0).length,6)
})

test('lasers follow a moving emitter while each missile leaves at its own time and respects a depleted sector',t=>{
  for(const id of [5030,5039]){
    const {fx,event,target,actors,get}=battle(t)
    Object.assign(actors[0].unit,{x:-14,z:0,heading:0})
    Object.assign(actors[1].unit,{x:14,z:0,heading:Math.PI,shields:true,sectors:[0,1,1,1,1,1]})
    fx.shot({...event,id})
    actors[0].group.position.z+=1
    fx.update(.13)
    const round=get('Battery discharge'),u=(get('Muzzle and payload') as RenderNode).material.uniforms
    const world=p=>p.clone().multiplyScalar(round.scale.x).add(round.position)
    const launch=event.from.clone().add(V(0,0,1))
    close(world(u.releases.value[0]),id===5030?launch:event.from)
    const p=local(world(u.contact.value),target)
    assert.ok(Math.abs(p.x+3)<1e-6)
    if(id===5039){
      close(world(u.releases.value[1]),launch)
      actors[0].group.position.z+=2
      actors[1].unit.sectors[0]=1
      fx.update(.25)
      close(world(u.releases.value[1]),launch)
      close(world(u.releases.value[2]),launch.add(V(0,0,2)))
      const surface=local(world(u.contact.value),target).divide(actors[1].radii)
      assert.ok(Math.abs(surface.length()-1)<1e-6)
    }
  }
})

test('only confirmed events create shocks, shield failure throws facets and direct hits eject real plates',t=>{
  const {fx,event,target,get,count}=battle(t)
  fx.shot(event)
  fx.update(.17)
  target.visible=false
  fx.update(.38)
  assert.equal(get('Contact star').visible,false)
  assert.equal(get('Shield response · aerie').visible,false)
  fx.update(.61)
  assert.equal(count(),0)
  target.visible=true
  fx.shot({...event,serial:2,time:1})
  fx.update(2.01)
  assert.equal(get('Contact star').visible,false)
  fx.update(2.3)
  assert.equal(count(),0)
  fx.shot({...event,serial:3,time:3})
  fx.hit({...event,serial:3,time:4,shield:true,broken:true})
  fx.update(4.29)
  assert.equal((get('Reactive armour') as RenderNode).material.uniforms.ruptured.value,1)
  assert.equal(get('Molten armor').count,0)
  fx.update(5.97)
  fx.shot({...event,serial:4,time:6})
  fx.hit({...event,serial:4,time:7,shield:false,broken:false})
  fx.update(7.11)
  const chips=get('Molten armor')
  assert.ok(chips.count>0)
  assert.equal(get('Shield response · aerie').visible,false)
  const round=get('Battery discharge')
  const point=local((get('Muzzle and payload') as RenderNode).material.uniforms.contact.value.clone()
    .multiplyScalar(round.scale.x).add(round.position),target)
  assert.ok(Math.abs(point.x+3)<1e-6)
  fx.update(10)
  assert.equal(count(),0)
})

test('every configured weapon and shield uses a catalog effect and cools completely',t=>{
  for(const field of spaceFields){
    const {fx,event,get,count}=battle(t,field.id)
    let serial=0
    for(const {fx:id} of Object.values(weapons).flat()){
      const weapon=spaceWeapons.find(w=>w.id===id)
      const now=++serial*4,shot={...event,serial,id,time:now,flight:weapon.flight}
      fx.shot(shot)
      fx.update(now+.5*shot.flight)
      assert.ok(get(weapon.short).visible)
      fx.hit({...shot,time:now+shot.flight,shield:true,broken:serial%2===0})
      fx.update(now+shot.flight+.26)
      assert.ok(get(field.short))
      assert.ok(count()>2)
      fx.update(now+shot.flight+2.3)
      assert.equal(count(),0)
    }
  }
})

test('bounded reuse handles rapid salvos and releases private GPU resources exactly once',t=>{
  const {fx,event,ord,get,root}=battle(t)
  for(let i=0;i<48;i++){
    const shot={...event,serial:i+1,time:i*.21,flight:.16}
    fx.shot(shot)
    fx.hit({...shot,time:shot.time+.16,shield:true,broken:false})
    fx.update(shot.time+.19)
  }
  const slots=()=>ord.children.filter(g=>g.name==='Battery discharge')
  assert.ok(slots().length<=10)
  for(let i=0;i<32;i++)fx.shot({...event,serial:200+i,time:11})
  assert.ok(slots().length<=16)
  const mesh:RenderNode=get('Reactive armour')
  const resources=[mesh.geometry,mesh.material,get('Molten armor')] as import('../src/core/renderNode.js').DisposeSource[]
  let disposed=0
  for(const item of resources)item.addEventListener('dispose',()=>disposed++)
  fx.dispose()
  fx.dispose()
  fx.update(22)
  assert.equal(disposed,resources.length)
  assert.equal(root.children.length,2)
})

test('an overflow salvo relaunches the matching oldest emitter and drops its previous hit',t=>{
  const {fx,event,ord,get}=battle(t)
  const shot={...event,id:5034}
  for(let serial=1;serial<=16;serial++)fx.shot({...shot,serial})
  const slots=()=>ord.children.filter(g=>g.name==='Battery discharge')
  const before=slots()
  assert.equal(before.length,16)
  const resource=(get('Muzzle and payload') as RenderNode).geometry
  let disposed=0
  resource.addEventListener('dispose',()=>disposed++)
  fx.shot({...shot,serial:17,time:.1})
  assert.equal(disposed,0)
  assert.ok(slots().every((slot,i)=>slot===before[i]))
  assert.equal(fx.hit({...shot,time:1,shield:true}),undefined)
  assert.ok(fx.hit({...shot,serial:17,time:1.1,shield:true}))
  fx.dispose()
  assert.equal(disposed,1)
})

test('the rack, shell, wake and exhaust share a single clearance arc that stays fixed after launch',t=>{
  for(const id of weapons.torpedo.map(row=>row.fx)){
    const {fx,event,get,actors}=battle(t)
    const source=actors[0].group
    fx.shot({...event,id})
    fx.update(.17)
    const head=(get('Muzzle and payload') as RenderNode).material.uniforms
    const bank=head.departure.value.clone()
    assert.ok(bank.z>0&&bank.w>0)
    for(const name of ['Ionised wake','Exhaust sparks','Guided missile']){
      const mesh:RenderNode=get(name)
      if(!mesh)continue
      assert.equal(mesh.material.uniforms.departure.value,head.departure.value)
      const {vertexShader,fragmentShader}=mesh.material
      assert.match(vertexShader,/uniform vec4 departure/)
      assert.ok(vertexShader.includes('const int shape='+head.shape.value+';'))
      assert.doesNotMatch(vertexShader+fragmentShader,/uniform int shape;/)
      assert.equal(vertexShader.match(/catalogSpine\(/g).length,3)
    }
    source.rotation.set(.46,1.3,-.13)
    fx.update(.32)
    assert.deepEqual(head.departure.value,bank)
    fx.update(3)
    source.rotation.set(0,0,0)
    fx.shot({...event,id,serial:2,from:V(-11,.4,-.7),time:3})
    fx.update(3.21)
    assert.ok(head.departure.value.z<0)
    assert.equal(get('Contact star').visible,false)
  }
})

test('missed salvos retain altitude and cannot light a target, even on a stray confirmation',t=>{
  const {fx,get,target,event,count}=battle(t)
  const miss={x:22,y:7.85,z:-18}
  fx.shot({...event,miss})
  target.position.y=-4
  fx.update(.92)
  const round=get('Battery discharge'),u=(get('Muzzle and payload') as RenderNode).material.uniforms
  for(const [i,p] of u.salvoSites.value.entries()){
    close(p.clone().multiplyScalar(round.scale.x).add(round.position),V(miss.x,miss.y+i*.12,miss.z))
  }
  fx.hit({...event,time:1,shield:true,broken:true})
  fx.update(1.02)
  assert.equal(get('Contact star').visible,false)
  assert.equal(get('Shield response · aerie').visible,false)
  fx.update(1.35)
  assert.equal(count(),0)
})

test('each guided impact sends a wave through the actual point on the moving field',t=>{
  const {fx,event,target,get}=battle(t)
  fx.shot(event)
  target.rotation.y=.6
  fx.hit({...event,time:1,shield:true})
  const field=(get('Reactive armour') as RenderNode).material.uniforms
  const head=(get('Muzzle and payload') as RenderNode).material.uniforms
  const round=get('Battery discharge')
  assert.equal(field.fieldShots.value,head.count.value)
  assert.equal(field.fieldDelay.value,head.delay.value)
  assert.equal(field.explosive.value,1)
  for(let i=0;i<field.fieldShots.value;i++){
    target.position.z+=.52
    target.rotation.z-=.051
    fx.update(1+field.fieldDelay.value*i+.004)
    const point=head.salvoSites.value[i].clone().multiplyScalar(round.scale.x).add(round.position)
    close(local(point,target),field.strikeSites.value[i])
    assert.equal(field.wakes.value.filter(w=>w.w>=0).length,i+1)
  }
  assert.equal(get('Molten armor').count,0)
})

function debris(mesh){
  const matrix=new T.Matrix4()
  return Array.from({length:mesh.count},(_,i)=>{
    mesh.getMatrixAt(i,matrix)
    return V().setFromMatrixPosition(matrix)
  })
}

test('plates fly off the struck face and inherit speed and climb independently of later course changes',t=>{
  function collect(speed,climb){
    const {fx,actors,event,get}=battle(t)
    const ship=actors[1].unit
    Object.assign(ship,{heading:Math.PI*.5,velocity:speed,climb})
    fx.shot({...event,id:weapons.torpedo[0].fx})
    fx.hit({...event,time:1,shield:false})
    Object.assign(ship,{heading:.18,velocity:2,climb:-.26})
    fx.update(1.32)
    return debris(get('Molten armor'))
  }
  const rest=collect(0,0),moving=collect(3,.94)
  assert.ok(rest.length>0&&rest.every(p=>p.x<11))
  for(let i=0;i<rest.length;i++)close(moving[i].sub(rest[i]),V(0,.94,3).multiplyScalar(.32),.00001)
})

test('later impacts detach from the current hull without dragging previously released debris',t=>{
  const {fx,event,target,get}=battle(t)
  fx.shot(event)
  fx.hit({...event,time:1,shield:false})
  fx.update(1.04)
  const mesh=get('Molten armor'),first=mesh.count
  target.position.y+=8
  fx.update(1.14)
  const points=debris(mesh)
  assert.ok(first>0&&points.length>first)
  assert.ok(points.slice(0,first).every(p=>p.y<3))
  assert.ok(points.slice(first).every(p=>p.y>5))
  target.visible=false
  fx.update(1.36)
  assert.equal(mesh.count,points.length)
})
