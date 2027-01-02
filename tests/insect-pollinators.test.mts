import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import {disposeTree} from '../src/core/dispose.js'
import {discHeight} from '../src/shared/meadow/cornflower/support.js'
import {disc,honeybee} from '../src/packs/insects/bee/score.js'
import * as worker from '../src/packs/insects/bee/stage.js'
import {scores as flowers,visits} from '../src/packs/insects/apids/scores.js'
import {pages} from '../scripts/insect-review/pollinators.js'
import {rig as forager} from '../src/packs/insects/bee/rig.js'
import {foraging,shakes,sweeps} from '../src/packs/insects/apids/actions.js'
import {stages as bees} from '../src/packs/insects/apids/stages.js'
import {water,hornet,waterPass} from '../src/packs/insects/hornet/score.js'
import * as european from '../src/packs/insects/hornet/stage.js'
import {scores as studies} from '../src/packs/insects/wasps/scores.js'
import {flight,high} from '../src/packs/insects/hornet/motion.js'
import {rig as skater} from '../src/packs/insects/hornet/rig.js'
import {contactTrace} from '../src/packs/insects/hornet/pond.js'
import {studyOf,wipe} from '../src/packs/insects/wasps/actions.js'
import {stages as wasps} from '../src/packs/insects/wasps/stages.js'

const seeds=[0,7,11,731,4294967295]
const all={...bees,...wasps}
function specimen(form,seed,weight=1){
  const p=all[form].plan(seed)
  if(bees[form]){
    const sample=foraging(form)({...p,load:Math.min(1.24,p.load*weight)})
    return {p,sample,actor:forager(p,sample),start:sample.timing.land,end:sample.timing.lift}
  }
  const study=studyOf(form),sample=flight(p,weight,study)
  return {p,study,sample,actor:skater(p,sample,study),start:study.land,end:study.lift}
}
function world(out,actor){
  const {uChest,uAttitude}=actor.uniforms
  return out.applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)
}

test('each species has its own landing, dwell and release in the score and the review',()=>{
  const dwell=new Set(),landings=new Set(),strikes=new Set()
  for(const record of [...flowers,...studies]){
    const {form,hit,echoes}=record
    const {start,end,study}=specimen(form,record.id)
    assert.equal(start,echoes[0][0])
    assert.equal(end,study?echoes[1][0]:hit)
    if(study)assert.equal(study.pass(1).start,hit)
    for(const t of [start,end,hit])assert.ok(pages[form].phases.some(([at])=>at===t))
    dwell.add(Math.round((end-start)*1000))
    landings.add(start)
    strikes.add(hit)
  }
  for(const set of [dwell,landings,strikes])assert.equal(set.size,Object.keys(all).length)
})

for(const form of Object.keys(all)){
  test(form+' plants an alternating tripod without sliding or tunnelling',()=>{
    for(const seed of seeds)for(const weight of [.4,1.6]){
      const {p,actor,start,end}=specimen(form,seed,weight)
      const toe=new Vector3(),previous=Array.from({length:6},()=>new Vector3())
      const frames=Math.ceil((end-start)*90)
      for(let i=0;i<=frames;i++){
        const t=start+(end-start)*i/frames,f=actor.pose(t)
        let count=0
        for(let leg=0;leg<6;leg++){
          world(toe.copy(actor.uniforms.uBones.value[leg*5+4]),actor)
          const x=toe.x*p.direction,z=toe.z
          const gap=toe.y-(bees[form]?discHeight(disc,f,x,z):high(x,z,f))
          const last=previous[leg],planted=gap<1e-5
          if(gap<-.00001)assert.fail('toe below support at '+t+' seed '+seed)
          if(planted){
            if(last.y&&Math.hypot(last.x-x,last.z-z)>.001)assert.fail('toe slide at '+t+' seed '+seed)
            count++
          }
          last.set(x,Number(planted),z)
        }
        if(count<3)assert.fail('lost support at '+t+' seed '+seed)
      }
    }
  })

  test(form+' clears the perch later with extra mass while keeping the release beat',()=>{
    for(const seed of seeds){
      const {sample:light,end}=specimen(form,seed,.4)
      const {sample:heavy}=specimen(form,seed,1.6)
      const beat=end+(bees[form]?.046:.039)
      assert.ok(Math.abs(Math.cos(heavy(beat,{}).phase)+1)<.00001)
      assert.ok(heavy(end-.073,{}).stem<light(end-.073,{}).stem-.04)
      assert.ok(heavy(end+.31,{}).y<light(end+.31,{}).y-.083)
      assert.ok(heavy(end+.225,{}).stem>.059)
      const before=heavy(beat,{})
      heavy(end+1,{})
      heavy(0,{})
      assert.deepEqual(heavy(beat,{}),before)
    }
  })
}

test('the bumblebee shakes pollen with folded wings and transfers it into both baskets',()=>{
  for(const seed of seeds){
    const {sample,p}=specimen('bumblebee',seed)
    for(const at of shakes(p.rhythm)){
      let hi=-1,lo=1
      for(let i=-16;i<=16;i++){
        const f=sample(at+i/240,{})
        hi=Math.max(hi,f.vibration)
        lo=Math.min(lo,f.vibration)
        assert.equal(f.drive,0)
      }
      assert.ok(hi>.6&&lo<-.6)
    }
    const a=sample(visits.bumblebee.land,{}),b=sample(visits.bumblebee.lift,{})
    assert.ok(b.near>a.near+.45&&b.far>a.far+.45)
  }
})

test('the mason bee lowers her ventral brush into the florets instead of filling hind baskets',()=>{
  for(const seed of seeds){
    const {actor,p}=specimen('masonbee',seed)
    assert.ok('basket' in actor)
    let load=0
    for(const at of sweeps(p.rhythm)){
      let low=Infinity
      for(let i=-12;i<=19;i++){
        const f=actor.pose(at+i/120)
        const x=-.662*p.length,y=.024-.32*p.waist-.118+.048
        const c=Math.cos(f.tail),s=Math.sin(f.tail)
        const tip=world(new Vector3(-.32+x*c-y*s,-.048+x*s+y*c,0),actor)
        low=Math.min(low,tip.y-discHeight(disc,f,tip.x*p.direction,tip.z))
        assert.equal(f.near+f.far,0)
      }
      assert.ok(low<.061&&low>-.143,'brush height '+low)
      const next=actor.pose(at+.19).load
      assert.ok(next>load+.119)
      load=next
    }
  }
})

test('the carpenter bee fans the rays before release and holds station without locking the pose',()=>{
  for(const seed of seeds){
    const {sample}=specimen('carpenter',seed)
    assert.ok(sample(4.391,{}).feed>.99)
    const fan=sample(5.89,{})
    assert.ok(fan.spread>.99&&fan.drive>.21&&fan.plant>.99)
    const a=sample(7.21,{}),b=sample(7.78,{})
    assert.ok(Math.abs(a.x-b.x)<.337&&Math.abs(a.z-b.z)>.039)
    assert.ok(b.phase-a.phase>14)
  }
})

test('each wasp leaves two independently timed traces exactly at the tarsi',()=>{
  const toe=new Vector3()
  for(const form of Object.keys(wasps))for(const seed of seeds){
    const {actor,study}=specimen(form,seed)
    assert.ok('foot' in actor)
    const trace=contactTrace(actor,study.pass)
    const near=study.pass(1),far=study.pass(-1)
    if(form==='yellowjacket')assert.ok(far.start-near.end>.201)
    else if(form==='paperwasp'){
      assert.ok(far.end-near.start>1.1)
      const direction=wasps.paperwasp.plan(seed).direction
      assert.ok((trace[0].x-trace[0].z)*direction>.47)
    }
    else assert.ok(far.end-near.start<.35)
    for(const side of [-1,1]){
      const pass=study.pass(side)
      trace.forEach((v,i)=>{
        actor.pose(pass.start+pass.duration*(i/(trace.length-1)))
        actor.foot(side,toe)
        assert.ok(Math.abs(toe.y-water)<1e-6)
        assert.deepEqual(side>0?[v.z,v.w]:[v.x,v.y],[toe.x,toe.z])
      })
      for(const t of [pass.start-.031,pass.end+.031]){
        actor.pose(t)
        assert.ok(actor.foot(side,toe).y>water+.001)
      }
    }
    actor.pose(11.9)
    assert.deepEqual(contactTrace(actor,study.pass),trace)
  }
})

test('the yellowjacket reaches each antenna with the corresponding forefoot',()=>{
  for(const seed of seeds){
    const {actor}=specimen('yellowjacket',seed)
    for(const side of [-1,1]){
      actor.pose(wipe(side))
      const [far,near]=[4,9].map(i=>actor.uniforms.uBones.value[i])
      const raised=side>0?near:far,planted=side>0?far:near
      assert.ok(raised.x>.935&&raised.y>-.281&&raised.z*side>.038)
      assert.ok(raised.y-planted.y>.381)
    }
  }
})

test('a hovering hornet keeps its wing hinges and heading continuous during the dive',()=>{
  for(const seed of [...seeds,5201]){
    const {sample}=specimen('asianhornet',seed)
    const turn=sample(5.36,{})
    assert.ok(turn.bank<-.208&&turn.bank>-.41&&turn.yaw<1.17)
    let last=sample(4.69,{})
    for(let i=1;i<=116;i++){
      const now=sample(4.69+i/60,{})
      assert.ok(now.phase>last.phase&&now.phase-last.phase<1.064)
      assert.ok(Math.abs(now.flex-last.flex)<.069)
      assert.ok(Math.abs(now.bank-last.bank)<.16&&Math.abs(now.yaw-last.yaw)<.16)
      last=now
    }
  }
})

test('the highlight follows mirrored tarsi and idle water layers survive a seek',()=>{
  for(const record of [hornet,...studies]){
    const stage=wasps[record.form]??european
    const pass=record===hornet?waterPass:studyOf(record.form).pass
    const near=pass(1),far=pass(-1)
    for(const seed of [0,11,record.id??5191]){
      const group=new Group(),recipe={...record,seed,lod:seed===0?2:0,density:1}
      const tick=play(group,recipe,record,s=>stage.default(varyStage(s,stage.plan(seed))))
      try{
        const {light,picture}=group.userData
        const mesh=prefix=>group.children.find(m=>m.name.startsWith(prefix))
        const layers=[mesh('Spray ·'),mesh('Rings ·'),mesh('Water · two capillary ridges')]
        const skates=(layers[0] as RenderNode).material.uniforms.uSkates.value
        for(const [t,side] of [[near.start,1],[far.end,-1],[near.start+.014,1]]){
          tick(t)
          const [x,z]=side>0?[skates.z,skates.w]:[skates.x,skates.y]
          assert.ok(Math.hypot(picture.contact[0]-x,picture.contact[2]-z)<1e-6)
          assert.ok(Math.hypot(light.position[0]-x,light.position[2]-z)<1e-6)
          assert.equal(picture.contact[1],water)
        }
        for(const t of [1.5,far.end,10.23,near.start+.09,1.5]){
          tick(t)
          const alive=t>near.start&&t<=far.end
          assert.equal(layers[0].visible,alive)
          assert.equal(layers[2].visible,alive)
          if(!alive)assert.equal(layers[1].visible,false)
        }
        const ring:RenderNode=layers[1]
        tick(ring.geometry.attributes.seat.getW(0)+.03)
        assert.equal(ring.visible,true)
      }finally{tick.dispose();disposeTree(group)}
    }
  }
})

test('paired wing stations, separate roots, fold lag and clean exit hold across the three LODs',()=>{
  const casts={honeybee:worker,hornet:european,...all}
  for(const record of [honeybee,...flowers,hornet,...studies])for(const lod of [2,1,0]){
    const {form,duration,hit,echoes}=record,stage=casts[form]
    const wasp=record===hornet||!!wasps[form],land=echoes[0][0],lift=wasp?echoes[1][0]:hit
    const seed=lod===1?0:record.id??(wasp?5191:5189)
    const group=new Group(),recipe={...record,seed,lod,density:1,hitPower:1.6-.6*lod}
    const tick=play(group,recipe,record,s=>stage.default(varyStage(s,stage.plan(seed))))
    try{
      const membranes=group.children.filter((m:RenderNode)=>m.material.uniforms.uWing)
      assert.equal(membranes.length,1)
      const [{geometry,material}]:RenderNode[]=membranes,{seat,uv}=geometry.attributes
      const {uHinge,uCells,uPair,uChest}=material.uniforms
      assert.equal(geometry.instanceCount,wasp?8:4)
      assert.deepEqual(Array.from({length:4},(_,i)=>[seat.getX(i),seat.getY(i)]),[[-1,0],[1,0],[-1,1],[1,1]])
      assert.ok(uHinge.value.w>uHinge.value.x&&uHinge.value.w<.24)
      assert.equal(uCells.value.y===0,form==='masonbee')
      if(form==='carpenter')assert.ok(uCells.value.x-uCells.value.z>.19)
      const columns=new Set(Array.from({length:uv.count},(_,i)=>uv.getX(i))).size-1
      assert.equal(columns%3,0,'the shared margin must land on the same vertices')
      tick(land+.34)
      const folded=uPair.value.clone()
      assert.ok(folded.x>folded.y&&folded.y>0)
      tick(land+.83)
      assert.equal(uPair.value.x,1)
      assert.equal(uPair.value.y,1)
      tick(lift)
      assert.equal(uPair.value.x+uPair.value.y,0)
      assert.ok(uPair.value.z>.2)
      tick(duration)
      assert.equal(group.visible,false)
      assert.equal(group.userData.light.intensity,0)
      assert.equal(uChest.value.w,0)
      tick(land+.34)
      assert.equal(group.visible,true)
      assert.deepEqual(uPair.value,folded)
    }finally{tick.dispose();disposeTree(group)}
  }
})
