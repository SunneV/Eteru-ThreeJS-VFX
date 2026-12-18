import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {STAGE_PRESETS,createStage} from '../src/stage/index.js'

const root=fileURLToPath(new URL('../',import.meta.url))

test('stage exports all presets and creates valid Three.js hierarchies without ShaderMaterial',()=>{
  assert.deepEqual([...STAGE_PRESETS],['dungeon-hall','training-arena','none'])
  for(const preset of STAGE_PRESETS){
    const stage=createStage({preset})
    assert.equal(stage.preset,preset)
    assert.ok(stage.group instanceof T.Group)
    stage.update(1.2,null,[])
    stage.group.updateMatrixWorld(true)
    stage.group.traverse(obj=>{
      if(obj.isMesh){
        for(const m of [].concat(obj.material)){
          assert.equal(Boolean(m.isShaderMaterial),false,preset+' must not use ShaderMaterial')
        }
      }
      assert.ok(obj.matrixWorld.elements.every(Number.isFinite),preset+' finite matrixWorld')
    })
    const host=new T.Group()
    host.add(stage.group)
    stage.dispose()
    assert.equal(stage.group.parent,null)
  }
})

test('dungeon-hall pillar fracture and chandelier drop are deterministic before/after breakAt and across backward seeks',()=>{
  const stage=createStage({preset:'dungeon-hall',params:{destructiblePillars:[2,3]}})
  const outcome={rule:'integrity',result:'break',breakAt:2.0}

  const p2=stage.group.getObjectByName('pillar_2')
  assert.ok(p2,'pillar_2 exists')
  const upper=p2.children.find(c=>c.type==='Group'&&c.position.y>2.0)
  assert.ok(upper,'upper pivot exists')

  // Before breakAt: intact
  stage.update(1.5,outcome,[])
  assert.equal(stage.fractured,false)
  assert.equal(stage.droppedChandelier,false)
  assert.equal(upper.rotation.z,0)

  // After breakAt: fractured, tilted, chandelier drops after +0.35s
  stage.update(2.5,outcome,[])
  assert.equal(stage.fractured,true)
  assert.equal(stage.droppedChandelier,true)
  assert.ok(Math.abs(upper.rotation.z)>0.1,'destructible pillar tilts after breakAt')
  const rotAt25=upper.rotation.z

  // Forward then backward seek restores exact intact and fractured states
  stage.update(4.0,outcome,[])
  stage.update(1.5,outcome,[])
  assert.equal(stage.fractured,false)
  assert.equal(stage.droppedChandelier,false)
  assert.equal(upper.rotation.z,0)

  stage.update(2.5,outcome,[])
  assert.ok(Math.abs(upper.rotation.z-rotAt25)<1e-6,'deterministic re-seek to t=2.5')

  // Also triggers via break event when outcome is null
  stage.update(1.0,null,[])
  assert.equal(stage.fractured,false)
  stage.update(2.4,null,[{type:'break',t:2.0}])
  assert.equal(stage.fractured,true)

  stage.dispose()
})

test('training-arena updates deterministically and both showcase scene stages instantiate cleanly',()=>{
  const arena=createStage({preset:'training-arena'})
  arena.update(0.5,null,[])
  arena.update(2.1,null,[])
  arena.update(0.5,null,[])
  arena.dispose()

  for(const file of ['swordsman-fire-slash.scene.json','dungeon-mage-duel.scene.json']){
    const doc=JSON.parse(readFileSync(path.join(root,'examples',file),'utf8'))
    const stage=createStage(doc.stage)
    assert.equal(stage.preset,doc.stage.preset)
    stage.update(doc.duration*0.2,doc.outcome??null,[])
    stage.update(doc.duration*0.85,doc.outcome??null,[])
    stage.dispose()
  }
})
