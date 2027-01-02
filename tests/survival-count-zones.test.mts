import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Fog,Group,HemisphereLight,Scene} from 'three'
import {createSurvivalCamera} from '../src/survival/camera.js'
import {createEnemyWards} from '../src/survival/enemies/wards.js'
import {warmBatches} from '../src/survival/warmBatches.js'
import {debut} from '../src/survival/bestiary.js'
import {ENEMIES} from '../src/survival/data.js'
import {createRun,simulate} from '../src/survival/simulation.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {advanceEnemies} from '../src/survival/encounters.js'
import {castTime,phases} from '../src/survival/patterns.js'
import {insideZone,MAX_BANDS,TRACE_TIME} from '../src/survival/countZones.js'
import {createTideFx} from '../src/survival/tideFx.js'
import {rebuild} from '../src/survival/progression.js'

const attacks=['shears','lattice','eclipse']

function windup(action,stage=2){
  const run=createRun({arena:false,seed:644})
  run.weapons={}
  run.elapsed=315
  run.waveIndex=7
  run.z=7
  rebuild(run)
  const e=spawnEnemy(run,'boss_count',0,0)
  e.stage=stage
  e.hp=e.maxHp*phases[stage].threshold
  e.pattern=phases[stage].patterns.indexOf(action)
  assert.ok(e.pattern>=0)
  e.teleCd=0
  advanceEnemies(run,.01)
  assert.equal(e.action,action)
  assert.equal(e.windup,castTime(action,true,stage))
  return {run,e}
}

test('the Count has exactly 10,000 HP at debut and the three phases introduce distinct zones',()=>{
  assert.equal(ENEMIES.boss_count.hp,10000)
  assert.equal(debut('boss_count').hp,10000)
  for(const [stage,phase] of phases.entries()){
    const available=attacks.filter(action=>phase.patterns.includes(action))
    assert.deepEqual(available,attacks.slice(0,stage+1))
    for(const action of available){
      const {e}=windup(action,stage)
      assert.equal(e.maxHp,10000)
      assert.ok(e.windup>=1.1&&phase.interval-e.windup>.4)
      assert.ok(e.zone.bands.length<=MAX_BANDS)
      if(action==='shears')assert.equal(e.zone.bands.length,stage===2?5:3)
    }
  }
  assert.ok(castTime('shears',true,2)<castTime('shears',true,0))
  assert.ok(castTime('lattice',true,2)<castTime('lattice',true,1))
})

test('the marked strips, lattice crossings and eclipse gaps have exact hit boundaries',()=>{
  const fan=windup('shears').e.zone
  const strip=fan.bands[2]
  assert.equal(insideZone(fan,strip.width-.001,7),true)
  assert.equal(insideZone(fan,strip.width+.001,7),false)
  assert.equal(insideZone(fan,0,strip.extent*2+.01),false)
  const lattice=windup('lattice').e.zone
  assert.equal(insideZone(lattice,0,7),true)
  assert.equal(insideZone(lattice,1.58,7),false)
  assert.equal(insideZone(lattice,2,9),true)
  const eclipse=windup('eclipse').e.zone
  assert.equal(insideZone(eclipse,0,0),false)
  for(const b of eclipse.bands){
    const limit=b.extent+b.width
    assert.equal(insideZone(eclipse,0,limit-.001),true)
    assert.equal(insideZone(eclipse,0,limit+.001),false)
    const gap=Math.atan2(b.dx,b.dz)
    for(const side of [-1,1]){
      const hit=angle=>insideZone(eclipse,b.extent*Math.sin(angle),b.extent*Math.cos(angle))
      assert.equal(hit(gap+side*(b.opening-.001)),false)
      assert.equal(hit(gap+side*(b.opening+.001)),true)
    }
  }
})

test('all zones lock before impact, can be walked out of, and respect immunity and shields',()=>{
  for(const fps of [20,60,144]){
    for(const action of attacks){
      for(const mode of ['stand','sidestep','immune','shield']){
        const {run,e}=windup(action)
        const bands=structuredClone(e.zone.bands)
        if(mode==='immune')run.invuln=2
        if(mode==='shield'){
          run.weapons.shield_parry=5
          rebuild(run)
        }
        const hp=run.hp
        for(let i=0;i<2*fps&&!e.zone.released;i++){
          if(mode==='sidestep'&&i/fps>=.4){
            if(action==='eclipse')run.input.z=run.z<8.38?1:0
            else run.input.x=run.x<1.38?1:0
          }
          assert.equal(run.hp,hp)
          simulate(run,1/fps)
        }
        assert.ok(e.zone.released)
        assert.deepEqual(e.zone.bands,bands)
        const damage=e.damage+Number(action==='eclipse')
        assert.equal(run.hp,mode==='stand'?hp-damage:hp,action+' · '+mode+' · '+fps)
        assert.equal(run.blocks,mode==='shield'?1:0)
        advanceEnemies(run,TRACE_TIME+.01)
        assert.equal(e.zone,null)
      }
    }
  }
})

test('one reusable draw and the tide spark pool render the same bands the encounter resolves',()=>{
  const root=new Group()
  const fx=createTideFx(root)
  const mesh:RenderNode=root.getObjectByName('Count strike zones')
  const {frame,band}=mesh.geometry.attributes
  for(const action of attacks){
    const {run,e}=windup(action)
    fx.sync(run,false,1)
    assert.equal(mesh.parent.visible,false)
    fx.sync(run,true,2)
    assert.equal(mesh.visible,true)
    assert.equal(mesh.geometry.instanceCount,e.zone.bands.length)
    for(const [i,b] of e.zone.bands.entries()){
      assert.deepEqual([...frame.array.slice(i*4,i*4+4)],[b.x,b.z,b.dx,b.dz].map(Math.fround))
      assert.deepEqual([...band.array.slice(i*3,i*3+3)],[b.extent,b.width,b.opening].map(Math.fround))
    }
    const version=band.version
    advanceEnemies(run,e.windup*.5)
    fx.sync(run,true,0)
    assert.equal(mesh.material.uniforms.charge.value,.5)
    assert.equal(band.version,version)
    advanceEnemies(run,e.windup)
    fx.sync(run,true,2)
    assert.equal(mesh.material.uniforms.trace.value,0)
    const sparks:RenderNode=mesh.parent.children.find((child:RenderNode)=>child.isInstancedMesh)
    assert.ok(sparks.count>0&&sparks.count<=sparks.instanceMatrix.count)
    advanceEnemies(run,TRACE_TIME+.01)
    fx.sync(run,true,1)
    assert.equal(mesh.visible,false)
  }
  fx.dispose()
  assert.equal(root.children.length,0)
})

test('the duel keeps both actors in frame and eases back to the saved zoom on victory',()=>{
  for(const [w,h] of [[1920,1080],[390,844],[844,390]]){
    for(const zoom of [12,19.2,36]){
      const rig=createSurvivalCamera()
      rig.resize(w,h)
      rig.setZoom(zoom)
      const run=createRun({arena:false})
      const tick=()=>rig.update(run,1/60,'play',false)
      rig.reset(run,'play')
      tick()
      const rest=rig.camera.position.clone(),lens=rig.camera.fov
      const boss=spawnEnemy(run,'boss_count',1,2)
      for(let i=0;i<8;i++){
        boss.x=12.9*Math.sin(i*Math.PI/4)
        boss.z=12.9*Math.cos(i*Math.PI/4)
        run.boss=boss
        for(let j=0;j<110;j++)tick()
        for(const [actor,top] of [[boss,3.7],[run,2.1]]){
          const head=rig.project(actor.x,top,actor.z).clone()
          const feet=rig.project(actor.x,0,actor.z)
          assert.ok(Math.min(head.x,w-head.x,feet.x,w-feet.x)>.15*w)
          assert.ok(head.y>.22*h&&feet.y<.85*h)
        }
        const start=rig.project(run.x,0,run.z).clone()
        run.boss=null
        tick()
        const next=rig.project(run.x,0,run.z)
        assert.ok(Math.hypot(start.x-next.x,start.y-next.y)<.022*h)
        for(let j=0;j<240;j++)tick()
        assert.ok(rest.distanceTo(rig.camera.position)<.001)
        assert.ok(Math.abs(rig.camera.fov-lens)<.001)
      }
    }
  }
})

test('warmup uses live ward and strike layouts without exposing or resizing their pools',()=>{
  const scene=new Scene(),light=new HemisphereLight(),root=new Group()
  scene.add(light,root)
  scene.fog=new Fog(0xffffff,5,50)
  const wards=createEnemyWards(root)
  const fx=createTideFx(root)
  const shield:RenderNode=root.getObjectByName('Enemy wards')
  const zones:RenderNode=root.getObjectByName('Count strike zones')
  const check=view=>{
    assert.equal(view.fog,scene.fog)
    assert.deepEqual(new Set(view.children),new Set([light,shield,zones]))
    assert.equal(shield.count,1)
    assert.equal(zones.geometry.instanceCount,1)
    assert.ok(shield.visible&&zones.visible)
  }
  warmBatches(scene,check)
  assert.equal(zones.visible,false)
  assert.equal(shield.visible,false)
  assert.equal(zones.geometry.instanceCount,0)
  assert.equal(shield.count,0)
  const {run,e}=windup('lattice')
  fx.sync(run,true,2)
  wards.put(e,3)
  wards.flush()
  assert.throws(()=>warmBatches(scene,view=>{check(view);throw Error('lost context')}),/lost context/)
  assert.equal(zones.geometry.instanceCount,e.zone.bands.length)
  assert.equal(shield.count,1)
  assert.ok(zones.visible&&shield.visible)
  assert.equal(shield.parent,root)
  assert.equal(zones.parent.parent,root)
  fx.dispose()
  shield.geometry.dispose()
  shield.material.dispose()
  shield.dispose()
})
