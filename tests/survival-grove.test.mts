import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createRun,simulate} from '../src/survival/simulation.js'
import {meteorImpact,updateRuins,RUIN_SPACING,SHRINE_RADIUS} from '../src/survival/districts.js'
import {wallContact} from '../src/survival/arena.js'
import {trailDistance} from '../src/survival/trail.js'
import {advanceCover,createCover,hides,watchBodies} from '../src/survival/grove/cover.js'
import {createGrove} from '../src/survival/grove/layer.js'
import {BUSH,SHAPES} from '../src/survival/grove/plots.js'
import {CARD_SHARE,CLUMPS,clumpsOf,leafGeometry,shapeOf,trunkGeometry} from '../src/survival/grove/shapes.js'

const eyeOf=run=>new T.Vector3(run.x+11.1,11.8,run.z+11.1)
const strip=plants=>plants.map(({id,x,z,species,shape,size,leaves})=>({id,x,z,species,shape,size,leaves}))

test('a place grows the same plants again and another run grows others',()=>{
  const r=createRun({seed:91}),first=strip([...r.trees,...r.bushes])
  assert.ok(r.trees.length>30&&r.bushes.length>40)
  for(const x of [96,240,-168,0]){
    r.x=x
    updateRuins(r)
  }
  assert.deepEqual(strip([...r.trees,...r.bushes]),first)
  assert.deepEqual(strip([...createRun({seed:91}).trees,...createRun({seed:91}).bushes]),first)
  assert.notDeepEqual(strip([...createRun({seed:92}).trees,...createRun({seed:92}).bushes]),first)
  const lobes=(seed,kind,n)=>JSON.stringify(shapeOf(seed,kind,n).lobes)
  const shapes=new Set([91,92].flatMap(seed=>SHAPES.flatMap((n,kind)=>Array.from({length:n},(_,i)=>lobes(seed,kind,i)))))
  assert.equal(shapes.size,2*SHAPES.reduce((a,b)=>a+b))
})

test('trunks leave the lanes, the trail and the shrines clear',()=>{
  for(const seed of [3,8,734]){
    const r=createRun({seed})
    for(const x of [0,120,-216]){
      r.x=x
      updateRuins(r)
      for(const w of r.trees){
        const u=w.x-Math.round(w.x/RUIN_SPACING)*RUIN_SPACING,v=w.z-Math.round(w.z/RUIN_SPACING)*RUIN_SPACING
        assert.ok(Math.min(Math.abs(u),Math.abs(v))-w.hx>=2.4)
        assert.ok(trailDistance(w.x,w.z)>1)
        for(const s of r.shrines)assert.ok(Math.hypot(w.x-s.x,w.z-s.z)>SHRINE_RADIUS)
      }
    }
  }
})

test('a trunk stops a body until a meteor breaks it, bushes never do',()=>{
  const r=createRun({seed:8}),w=r.trees[0],path=(x,z)=>wallContact(r.walls,x-2,0,z,x+2,0,z,.3)
  assert.ok(path(w.x,w.z)<1)
  const bush=r.bushes.find(b=>path(b.x,b.z)===Infinity)
  assert.ok(bush)
  meteorImpact(r,w.x,w.z,1)
  assert.equal(path(w.x,w.z),Infinity)
  assert.equal(r.broken.get(w.id).site,'tree')
  meteorImpact(r,bush.x,bush.z,1)
  assert.ok(r.uprooted.has(bush.id))
  r.x=400
  updateRuins(r)
  r.x=0
  updateRuins(r)
  assert.ok(!r.walls.some(t=>t.id===w.id)&&r.uprooted.has(bush.id))
})

test('a crown is open before the hero arrives behind it and closes after a pause',()=>{
  const r=createRun({seed:8}),w=r.trees.find(t=>Math.hypot(t.x,t.z)<14),shape=shapeOf(r.seed,w.species,w.shape)
  // Walk behind the trunk at full speed, across the view.
  const side=Math.SQRT1_2,speed=4,cover=createCover(),bodies=[]
  r.enemies.length=0
  let hidden,cut=0,late=0
  for(let s=-7;s<=0;s+=speed/60){
    r.x=w.x-1.3+side*s;r.z=w.z-1.3-side*s
    r.vx=side*speed;r.vz=-side*speed
    const eye=eyeOf(r),covers=slack=>hides(w,shape,eye,r.x,.85,r.z,slack)
    hidden=watchBodies(r,bodies).some(([x,y,z,slack])=>hides(w,shape,eye,x,y,z,slack))
    const next=advanceCover(cover,hidden,false,1/60)
    assert.ok(Math.abs(next-cut)<.09)
    cut=next
    if(covers(-.18)&&cut<.8)late++
  }
  assert.equal(late,0)
  assert.equal(cut,1)
  for(let i=0;i<20;i++)advanceCover(cover,false,false,1/60)
  assert.equal(cover.eased,1)
  for(let i=0;i<80;i++)cut=advanceCover(cover,false,false,1/60)
  assert.equal(cut,0)
  for(let i=0;i<60;i++)cut=advanceCover(cover,false,true,1/60)
  assert.equal(cut,2)
})

test('foes around the hero open the crown that hides them, distant ones do not',()=>{
  const r=createRun({seed:8}),bodies=[]
  r.enemies.length=0
  r.vx=r.vz=0
  const foe=(x,z,more?)=>({x,z,hp:1,...more})
  r.enemies.push(foe(9,0),foe(-8,3),foe(0,40),foe(15.4,0,{isElite:true}),foe(2,0,{hp:0}))
  assert.equal(watchBodies(r,bodies).length,4)
  const w=r.trees[0],shape=shapeOf(r.seed,w.species,w.shape)
  r.x=w.x+5;r.z=w.z+1
  const eye=eyeOf(r)
  const away=(w.x-eye.x)/(w.z-eye.z)
  assert.ok(hides(w,shape,eye,w.x-1.2*away,.7,w.z-1.2))
  assert.ok(!hides(w,shape,eye,w.x+2.6,.7,w.z+2.6))
})

test('every leaf and twig hangs on a joint that its bough really has',()=>{
  for(const [kind,count] of SHAPES.entries())for(let n=0;n<count;n++){
    const plant=shapeOf(5,kind,n),{joints,ofLimb}=clumpsOf(plant)
    assert.ok(plant.lobes.length<=CLUMPS)
    assert.equal(joints.length,plant.lobes.length)
    const leaves=leafGeometry(plant),{clump}=leaves.attributes
    assert.ok(clump.array.every(i=>i<joints.length))
    // All four corners of a card move together.
    for(let i=0;i<clump.count;i+=4)for(let k=1;k<4;k++)assert.equal(clump.getX(i+k),clump.getX(i))
    const ranges=leaves.userData.ranges.map(r=>r[1])
    assert.ok(ranges[0]<ranges[1]&&ranges[1]<ranges[2])
    assert.ok(Math.abs(ranges[0]/ranges[2]-CARD_SHARE[0])<.04)
    if(kind===BUSH)continue
    plant.limbs.slice(1).forEach(([points],b)=>{
      const start=points[0],joint=joints[ofLimb.get(b+1)]
      assert.ok(Math.hypot(joint[0]-start[0],joint[1]-start[1],joint[2]-start[2])<1e-6)
    })
    const wood=trunkGeometry(plant),{limb}=wood.attributes
    for(let i=0;i<limb.count;i++)assert.equal(wood.attributes.clump.getX(i)<0,limb.getY(i)===0)
  }
})

test('plants stay in one batch per shape and answer waves, seeds and rehearsals',()=>{
  const root=new T.Scene(),value=v=>({value:v})
  const grove=createGrove(root,{field:{center:value(new T.Vector2()),light:value(new T.Vector3()),dusk:value(0)},contact:value(null)})
  const r=createRun({seed:12}),group=root.getObjectByName('Grove'),draws=()=>group.children.filter(m=>m.visible).length
  const frame=(n=1,lod=2)=>{for(let i=0;i<n;i++){r.airTime+=1/60;grove.sync(r,1/60,lod,null,null)}}
  frame(60)
  const most=SHAPES[0]*2+SHAPES[1]*2+SHAPES[2]+2
  assert.ok(draws()>5&&draws()<=most)
  assert.equal(group.children.length,most)
  const shown=()=>group.children.filter(m=>m.name.startsWith('Grove leaves')).reduce((n,m:RenderNode)=>n+(m.visible?m.geometry.instanceCount:0),0)
  const high=shown()
  frame(1,0)
  assert.ok(shown()<high)
  frame()
  const bent=()=>group.children.reduce((most,{visible,geometry:{instanceCount,attributes:{lean}}}:RenderNode)=>{
    if(visible&&lean)for(let i=0;i<instanceCount;i++)most=Math.max(most,Math.hypot(lean.getX(i),lean.getY(i)))
    return most
  },0)
  assert.equal(bent(),0)
  const w=r.trees.find(t=>Math.hypot(t.x,t.z)<14)
  grove.shock(w.x-1,w.z,1,0,4,2,.7)
  frame(6)
  assert.ok(bent()>.1&&bent()<=1.05)
  frame(360)
  assert.ok(bent()<.02)
  grove.reset('preview')
  grove.shock(w.x-1,w.z,1,0,4,2,.7)
  frame(6)
  assert.ok(bent()<.02)
  grove.sync(r,1/60,2,{},null)
  assert.equal(group.visible,false)
})

test('the plants never touch the dice of a run',()=>{
  const play=()=>{
    const r=createRun({seed:77})
    r.invuln=1e5
    for(let i=0;i<600;i++)simulate(r,1/60)
    return [r.enemies.length,r.enemies[0]?.x,r.rng()]
  }
  assert.deepEqual(play(),play())
})
