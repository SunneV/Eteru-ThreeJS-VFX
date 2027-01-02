import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {MOTION_CLIPS,sampleRootPosition,solvePose} from '../src/actors/clips.js'
import {createActor} from '../src/actors/rig.js'

test('root-only samples match full clips through blends, loops, gaps and unsorted tracks',()=>{
  const pos=[.1,.2,-.4],rot=[-.34,.85,.7]
  for(const [i,clip] of MOTION_CLIPS.entries()){
    const motions=[
      {clip,at:[.25,.5],speed:1.55,path:[[0,1.3,-1.7],[.3,.4,.5],[-.2,3.8,4.2]],yaw:-.727,aimAt:[5,4,3]},
      {clip:'dash_forward',at:[.05,.25],yaw:.634,speed:2.33,from:[1.2,0,-.8],to:[2.3,.54,-.84]},
      {clip:'dodge_roll_counter',at:[.62,.93],path:[[1.3,1,1.4],[2.5,.9,1.6]],yaw:1.78,speed:.76}
    ]
    const seconds=i%2?4:14
    const pose=t=>solvePose(motions,t,pos,rot,.7,'staff',seconds)
    for(const t of [0,.25,.251,.26,.33,.41,.5,.513,.6,.62,.97,1]){
      const full=pose(t)
      assert.deepEqual(sampleRootPosition(motions,t,pos,rot,seconds),full.rootPosition,clip+' at '+t)
      const dt=Math.min(.015,.12/seconds),a=Math.max(0,t-dt),b=Math.min(1,t+dt)
      const before=pose(a).rootPosition,after=pose(b).rootPosition
      assert.deepEqual(full.velocity,after.map((x,j)=>(x-before[j])/((b-a)*seconds)))
    }
  }
})

test('editing a sampled joint never mutates the procedural defaults or other poses',()=>{
  for(const clip of MOTION_CLIPS){
    const sample=()=>solvePose([{clip,at:[0,1]}],.47)
    const a=sample(),b=sample()
    for(const rotation of Object.values<number[]>(a.bones))rotation.fill(100)
    assert.deepEqual(sample(),b,clip)
    for(const rotation of Object.values<number[]>(b.bones))assert.ok(!rotation.includes(100),clip)
  }
})

test('steady eyes and repeated cape poses skip uploads while expression and wind changes still apply',t=>{
  const actor=createActor({rig:{style:'mage',expressions:[{at:[.3,.6],blink:.7}]}})
  t.after(()=>actor.dispose())
  const attr=name=>(actor.group.getObjectByName(name) as RenderNode).geometry.attributes.position
  const glow=attr('eye_L_glow'),rim=attr('eye_R_rim')
  const normal=(actor.group.getObjectByName('eye_R_rim') as RenderNode).geometry.attributes.normal
  const cape=(actor.group.getObjectByName('dummy_physics_cape').children[0] as RenderNode).geometry.attributes.position
  actor.update(.2,4,.4)
  const versions=[glow.version,rim.version,cape.version,normal.version]
  const open=glow.array.slice(),rest=cape.array.slice(),openNormals=normal.array.slice()
  actor.update(.2,4,.4)
  assert.deepEqual([glow.version,rim.version,cape.version,normal.version],versions)
  actor.update(.2,4,.8)
  assert.notDeepEqual(cape.array,rest)
  actor.update(.25,4,.4)
  assert.deepEqual([glow.version,rim.version],versions.slice(0,2))
  actor.update(1.7,4,.4)
  assert.notDeepEqual(glow.array,open)
  assert.notDeepEqual(normal.array,openNormals)
  assert.ok(rim.version>versions[1])
  actor.update(.2,4,.4)
  assert.deepEqual(glow.array,open)
  assert.deepEqual(normal.array,openNormals)
  assert.deepEqual(cape.array,rest)
})

test('a replaced casting track releases its instances and the actor owns the remaining resources once',t=>{
  const actor=createActor({rig:{style:'mage',weapon:'staff',cloak:true,expressions:[{at:[0,1],pupil:1}]}})
  const cue=[{from:.5,start:1,end:1.5,until:2,color:'#ff0077',axis:[1,0,0]}]
  actor.setCastTrack(cue)
  const first=actor.group.getObjectByName('Inward sparks')
  let replaced=0
  first.addEventListener('dispose',()=>replaced++)
  actor.setCastTrack(cue)
  assert.equal(replaced,1)
  assert.notEqual(actor.group.getObjectByName('Inward sparks'),first)
  const counts=new Map(),textures=new Set()
  function track(resource){
    if(!resource||counts.has(resource))return
    counts.set(resource,0)
    const record=()=>counts.set(resource,counts.get(resource)+1)
    resource.addEventListener('dispose',record)
    t.after(()=>resource.removeEventListener('dispose',record))
  }
  actor.group.traverse((node:RenderNode)=>{
    if(node.isInstancedMesh)track(node)
    track(node.geometry)
    track(node.material)
    for(const texture of [node.material?.gradientMap,node.material?.map]){
      if(texture?.userData.shared){textures.add(texture);track(texture)}
    }
  })
  assert.equal(textures.size,2)
  actor.dispose()
  actor.dispose()
  assert.equal(replaced,1)
  for(const [resource,count] of counts)assert.equal(count,textures.has(resource)?0:1,resource.type)
})

test('a kick keeps its own transform and releases the shared hand surfaces once',()=>{
  const actor=createActor({rig:{style:'mage',weapon:'none',cloak:false,
    motions:[{clip:'spinning_kick',at:[0,.5]},{clip:'idle_ready',at:[.5,1]}]}})
  const nodes=['dummy_hand_L','dummy_hand_R','dummy_kick_R'].map(name=>actor.group.getObjectByName(name))
  const [left,right,kick]=nodes
  const released=new Map()
  try{
    assert.equal(new Set(nodes).size,3)
    for(const node of nodes){
      assert.equal(node.children.length,2)
      for(const [index,part] of node.children.entries()){
        assert.equal((part as RenderNode).geometry,(left.children[index] as RenderNode).geometry)
        assert.equal((part as RenderNode).material,(left.children[index] as RenderNode).material)
        for(const resource of [(part as RenderNode).geometry,(part as RenderNode).material]){
          if(released.has(resource))continue
          released.set(resource,0)
          resource.addEventListener('dispose',()=>released.set(resource,released.get(resource)+1))
        }
      }
    }
    actor.update(.51,2)
    assert.equal(kick.visible,true)
    assert.notDeepEqual(right.position.toArray(),kick.position.toArray())
    const active=kick.position.toArray()
    actor.update(1.7,2)
    assert.equal(kick.visible,false)
    actor.update(.51,2)
    assert.deepEqual(kick.position.toArray(),active)
  }finally{actor.dispose()}
  assert.equal(released.size,4)
  for(const count of released.values())assert.equal(count,1)
})
