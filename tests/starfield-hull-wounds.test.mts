import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {hullWounds} from '../src/starfield/hullWounds.js'
import {penetrationDelay} from '../src/starfield/impacts.js'

const point=(x=1,y=0,z=0)=>new Vector3(x,y,z)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)

function fixture(){
  const baseUnit={hp:200,spec:{hp:200},heading:0}
  const unit:typeof baseUnit & {shields?:boolean,faults?:Record<string,number>}=baseUnit
  const group=new Group()
  group.position.set(13,2,-6)
  group.rotation.set(.16,.7,-.48)
  const baseActor={group,unit,radii:point(5,2,3)}
  const actor:typeof baseActor & {armor?:unknown}=baseActor
  const registry=hullWounds(unit,88)
  const calls=[]
  const spray={breach:(...args)=>calls.push(args)}
  const sites={count:1,points:[point(3)],normals:[point()]}
  const from=point(12).applyQuaternion(group.quaternion).add(group.position)
  function hit(shot,contacts=sites){
    unit.hp-=shot.damage
    registry.strike(actor,shot,from,contacts,spray)
    registry.update()
  }
  return {actor,registry,calls,sites,hit}
}

test('absorption does not ignite the hull and overflow follows the strike through the field',()=>{
  const {hit,calls,registry,actor}=fixture()
  hit({serial:1,time:2,damage:0,shield:true})
  hit({serial:2,time:3,damage:0,shield:true,broken:true})
  assert.equal(calls.length,0)
  assert.ok(registry.damage.every(record=>record.contact===Infinity))
  const shot={serial:3,time:4,damage:45,power:.65,magnitude:1.6,shield:true,broken:true,weapon:'torpedo'}
  const sites={count:3,delay:.074,points:[point(3),point(2,1),point(2,-1)],normals:[point(),point(),point()]}
  hit(shot,sites)
  assert.equal(calls.length,3)
  for(const [i,[unit,event,record,anchor]] of calls.entries()){
    assert.equal(actor,unit)
    assert.equal(event,shot)
    assert.equal(record,registry.damage[i])
    assert.equal(anchor,registry.anchors[i])
    assert.equal(record.weapon,'torpedo')
    assert.equal(record.damage,15)
    assert.equal(record.power,.65)
    near(record.contact,4+penetrationDelay+i*.074)
    near(record.normal.length(),1)
    near(record.direction.length(),1)
    assert.ok(record.direction.dot(record.normal)<-.9)
    assert.ok(record.normal.dot(anchor)>0)
  }
  assert.equal(new Set(calls.map(c=>c[2].seed)).size,3)
})

test('rigid hull coordinates survive changes of pose, release direction and projectile reuse',()=>{
  const {actor,sites,hit,registry}=fixture()
  const at=sites.points[0].clone()
  hit({serial:1,time:2,damage:28,weapon:'beam'})
  sites.points[0].setScalar(-50)
  sites.normals[0].set(0,0,-1)
  actor.group.rotation.set(.5,.2,2)
  actor.group.position.set(122,3,-58)
  const {normal,direction}=registry.damage[0]
  assert.deepEqual(normal,point())
  near(direction.distanceTo(point(-1)),0)
  assert.deepEqual(registry.anchors[0],at)
  const world=actor.group.localToWorld(registry.anchors[0].clone())
  near(actor.group.worldToLocal(world).distanceTo(at),0)
})

test('only restored hull reduces active damage, leaving a sealed mark for every old breach',()=>{
  const {actor:{unit},hit,registry}=fixture()
  hit({serial:11,time:1,damage:30,weapon:'beam'})
  hit({serial:12,time:4,damage:12,weapon:'rail'})
  const [a,b]=registry.damage
  unit.shields=true
  unit.faults={}
  near(registry.update(),.79)
  assert.equal(a.intensity,1)
  unit.hp+=24
  near(registry.update(),.91)
  near(a.intensity,.2)
  near(b.intensity,1)
  unit.hp+=10
  registry.update()
  near(a.intensity,0)
  near(b.intensity,2/3)
  unit.hp=200
  near(registry.update(),1)
  near(b.intensity,0)
  assert.equal(a.contact,1)
  assert.equal(b.contact,4)
})

test('only the oldest of ten hull entries is recycled and a rock uses the plates on the impacted side',()=>{
  const {actor,hit,registry}=fixture()
  const model=buildShip(new Group(),'caldera',false)
  actor.armor=model.armor
  try{
    const points=registry.anchors.slice()
    for(let i=1;i<=10;i++)hit({serial:i,time:i,damage:4,weapon:'ion'})
    const seed=registry.damage[0].seed
    hit({type:'collision',serial:11,time:12,damage:38,broken:true,breach:false},null)
    assert.equal(registry.anchors.length,10)
    for(const [i,p] of points.entries())assert.equal(registry.anchors[i],p)
    const [rim,second]=registry.damage
    assert.notEqual(seed,rim.seed)
    assert.equal(second.contact,2)
    assert.equal(rim.weapon,'collision')
    assert.equal(rim.contact,12)
    assert.ok(points[0].x>0)
    assert.ok(rim.normal.dot(points[0])>0)
    assert.ok(rim.extent>second.extent)
  }finally{disposeTree(model.group)}
})
