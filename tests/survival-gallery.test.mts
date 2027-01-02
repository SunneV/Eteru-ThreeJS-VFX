import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import lock from '../ids.lock.json' with {type:'json'}
import {defaultState,rangeFor} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {createUltimateFx} from '../src/survival/ultimateFx.js'
import {ULTIMATE_DURATION,ULTIMATE_IMPACT,ULTIMATE_WAVE_TIME} from '../src/survival/ultimateFx/timing.js'

const spells=[
  [4926,'angel','angel-strike'],
  [4927,'pillar','dawn-pillar']
] as const
const front='Ultimate pressure crest'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)

function pose(stage){
  stage.updateWorldMatrix(true,true)
  const meshes=[],counts=[]
  stage.traverseVisible(node=>{
    if(!node.isMesh)return
    meshes.push([node.name,node.matrixWorld.toArray()])
    if(node.isInstancedMesh){
      assert.ok(node.count<=node.instanceMatrix.count)
      counts.push(node.count)
    }
  })
  return {meshes,counts}
}

test('published finishers preserve explicit IDs and normalized impact markers',()=>{
  for(const [id,,slug] of spells){
    const state=defaultState(id)
    assert.equal(lock[id].key,'ultimates:'+slug)
    assert.equal(state.kind,'ultimates')
    assert.equal(state.duration,ULTIMATE_DURATION)
    assert.equal(state.repeat,false)
    assert.deepEqual(rangeFor(state,'ultimateLevel').slice(1,4),[1,5,1])
    near(state.contacts[0].at*state.duration,ULTIMATE_IMPACT)
    const shock=state.phases.find(([,phase])=>phase==='Shockwave')
    near(shock[0]*state.duration,ULTIMATE_IMPACT+ULTIMATE_WAVE_TIME)
  }
})

test('gallery and game share the pressure front at every LOD and the full pillar choreography',t=>{
  const scene=new T.Scene()
  const game=createUltimateFx(scene)
  t.after(game.dispose)
  for(const [id,key] of spells){
    const config=defaultState(id)
    const fx=createVFX(config)
    t.after(fx.dispose)
    for(const lod of [0,2,1]){
      fx.setLOD(lod)
      const stage=fx.group.getObjectByName('Ultimate')
      assert.ok(stage.getObjectByName(key))
      for(const other of ['angel','pillar','meteors']){
        if(other!==key)assert.equal(stage.getObjectByName(other),undefined)
      }
      for(const age of [.63,ULTIMATE_IMPACT,1.47,2.4,.84]){
        fx.update(age,[0,0])
        const gallery=pose(stage)
        const cast={id:key,age,level:config.ultimateLevel,radius:stage.scale.x*8,x:0,z:0,
          impact:ULTIMATE_IMPACT,duration:ULTIMATE_DURATION,seed:config.seed}
        game.sync(cast,2-lod)
        const live=pose(scene.getObjectByName('Ultimate'))
        assert.ok(gallery.meshes.length>0)
        if(key==='angel'){
          // The standalone relic is replaced by the hero's Falcon dive in game.
          assert.deepEqual(gallery.meshes.filter(([n])=>n===front),live.meshes.filter(([n])=>n===front))
          assert.equal(live.meshes.some(([n])=>n==='Angel Strike sword'),false)
          continue
        }
        assert.deepEqual(gallery.meshes,live.meshes)
        // The gallery applies an extra particle budget when the camera recedes.
        if(!lod)assert.deepEqual(gallery.counts,live.counts)
        else assert.ok(gallery.counts.every((count,i)=>count<=live.counts[i]))
      }
    }
  }
})

test('density changes secondary particle counts without moving contact geometry',t=>{
  for(const [id] of spells){
    let previous=0,reference
    for(const density of [.1,.82,1,2]){
      const fx=createVFX({...defaultState(id),ultimateLevel:5,density})
      t.after(fx.dispose)
      fx.update(1.47)
      const {meshes,counts}=pose(fx.group.getObjectByName('Ultimate'))
      reference??=meshes
      assert.deepEqual(meshes,reference)
      const count=counts.reduce((sum,n)=>sum+n,0)
      assert.ok(count>previous)
      previous=count
    }
  }
})

test('turbulence bends the gathered particles with the same seed and population',t=>{
  for(const [id] of spells){
    const samples=[0,2].map(turbulence=>{
      const fx=createVFX({...defaultState(id),turbulence})
      t.after(fx.dispose)
      fx.update(.42)
      const stage=fx.group.getObjectByName('Ultimate')
      const sparks:RenderNode=stage.children.find((node:RenderNode)=>node.isInstancedMesh)
      assert.ok(sparks.count>0)
      return sparks.instanceMatrix.array.slice(0,sparks.count*16)
    })
    assert.equal(samples[0].length,samples[1].length)
    assert.notDeepEqual(samples[0],samples[1])
  }
})

test('each gallery upgrade increases the radius while edited clip length keeps contact aligned',t=>{
  for(const [id] of spells){
    let previous=0
    for(let level=1;level<=5;level++){
      const config={...defaultState(id),ultimateLevel:level,duration:ULTIMATE_DURATION*2}
      const fx=createVFX(config)
      t.after(fx.dispose)
      const wave=fx.group.getObjectByName(front)
      fx.update(ULTIMATE_IMPACT*2)
      assert.equal(wave.visible,false)
      fx.update((ULTIMATE_IMPACT+ULTIMATE_WAVE_TIME)*2)
      assert.equal(wave.visible,true)
      const radius=wave.getWorldScale(new T.Vector3()).x
      assert.ok(radius>previous)
      previous=radius
      fx.update(ULTIMATE_IMPACT*2+ULTIMATE_WAVE_TIME)
      near(wave.getWorldScale(new T.Vector3()).x,radius*.75)
    }
  }
})
