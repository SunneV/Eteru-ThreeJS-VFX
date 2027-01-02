import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {lcg} from '../src/core/rng.js'
import {getHero} from '../src/survival/data.js'
import {MAX_HAZARDS,MAX_NEEDLES} from '../src/survival/arena.js'
import {refreshProfiles} from '../src/survival/stats.js'
import {raiseNeedles,moveProjectiles} from '../src/survival/projectiles.js'
import {hazardPosition} from '../src/survival/abilities.js'
import {createSkyFx} from '../src/survival/skyFx.js'
import {createUltimateFx} from '../src/survival/ultimateFx.js'
import {forEachMeteor,meteorLandingHeight,meteorRadius} from '../src/survival/ultimateFx/meteorPlan.js'
import {ULTIMATE_DURATION,ULTIMATE_IMPACT,ULTIMATE_WAVE_TIME,ultimateWave} from '../src/survival/ultimateFx/timing.js'

function encounter(level=1,evolved=false){
  return refreshProfiles({
    hero:getHero('knight'),weapons:{needles:level,meteor:level},evolved:{needles:evolved,meteor:evolved},
    x:4,z:-7,elapsed:0,rng:lcg(67),sigils:{needles:{y:1.75}},
    furrows:[],amber:[],pulses:[],shades:[],wardBlades:[],crowns:[],lunar:[],hazards:[],needles:[],fireOrbs:[],enemyOrbs:[],magicArrows:[],
    walls:[],collisionLists:[],chests:[],enemies:Array.from({length:5},(_,i)=>({id:i,x:6+i,z:-3,hp:3}))
  })
}

function frame(scene,fx,run,lod){
  fx.sync(run,lod)
  const meshes=[]
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    if(mesh.isInstancedMesh){
      assert.ok(mesh.count<=mesh.instanceMatrix.count)
      assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite))
    }else{
      const n=mesh.geometry.instanceCount
      for(const attr of Object.values<import('../src/core/renderNode.js').RenderAttribute>(mesh.geometry.attributes)){
        if(!attr.isInstancedBufferAttribute)continue
        assert.ok(n<=attr.count)
        assert.ok(attr.array.subarray(0,n*attr.itemSize).every(Number.isFinite))
      }
    }
    meshes.push(mesh)
  })
  return meshes
}

test('crystals follow the simulated rise and flight exactly at all levels of detail',()=>{
  const scene=new T.Scene(),fx=createSkyFx(scene)
  const p=new T.Vector3(),matrix=new T.Matrix4()
  for(const [level,evolved] of [[1,false],[2,false],[4,false],[6,true]] as const){
    const run=encounter(level,evolved)
    raiseNeedles(run,run.profiles.needles)
    assert.ok(run.needles.every(n=>n.y===run.sigils.needles.y&&n.base===n.y))
    for(let i=0;i<80;i++){
      run.elapsed+=1/90
      moveProjectiles(run,1/90)
      const meshes=frame(scene,fx,run,i%3)
      const bodies=meshes.find(mesh=>mesh.name==='Shard Halo')
      assert.equal(bodies.count,run.needles.length)
      for(let j=0;j<bodies.count;j++){
        bodies.getMatrixAt(j,matrix)
        p.setFromMatrixPosition(matrix)
        const s=run.needles[j]
        assert.ok(Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z)<2e-6)
      }
    }
  }
  fx.dispose()
})

test('blind fire emits no aim lines, locked shards mark each live target only once',()=>{
  const scene=new T.Scene(),fx=createSkyFx(scene)
  for(const [level,evolved] of [[1,false],[2,false],[4,false],[6,true]] as const){
    const run=encounter(level,evolved)
    const p=run.profiles.needles
    raiseNeedles(run,p)
    moveProjectiles(run,p.windup*.91)
    function lines(){
      const mesh=frame(scene,fx,run,2).find(node=>node.name==='Shard threads')
      const {attributes,instanceCount}=mesh.geometry
      let n=0
      for(let i=0;i<instanceCount;i++)if(attributes.lane.getX(i)===0)n++
      return n
    }
    assert.equal(lines(),p.targets)
    run.enemies[0].hp=0
    assert.equal(lines(),Math.max(0,p.targets-1))
  }
  fx.dispose()
})

test('rocks share hazard kinematics, distinguish hostile fire and skip echoes',()=>{
  const scene=new T.Scene(),fx=createSkyFx(scene)
  const run=encounter()
  const baseAlly={hazardType:'meteor',x:1,z:4,radius:3.3,delay:.9,t:.64}
  const ally:typeof baseAlly & {offset?:number,height?:number,hostile?:boolean}=baseAlly
  const baseFoe={...ally,hazardType:'boss_meteor',x:-3,hostile:true}
  const foe:typeof baseFoe & {height?:number}=baseFoe
  hazardPosition(ally)
  run.hazards=[ally,foe,{...ally,echo:true},{...ally,hazardType:'lightning'},{...ally,t:1}]
  const rocks=frame(scene,fx,run,2).filter(mesh=>mesh.name==='Ablating mantle')
  assert.equal(rocks.length,2)
  assert.equal(foe.height,undefined)
  hazardPosition(foe)
  for(const [index,h] of [ally,foe].entries()){
    const rock=rocks[index]
    const {heads,roots,gold}=rock.material.uniforms
    assert.equal(rock.geometry.instanceCount,1)
    assert.deepEqual(heads.value[0].toArray().slice(0,3),[h.x+h.offset,h.height,h.z])
    assert.equal(roots.value[0].z,h.t-h.delay)
    assert.equal(gold.value.g<.01,!!h.hostile)
  }
  fx.dispose()
})

test('ordinary stones grow with blast radius and reach ground before removal',t=>{
  const scene=new T.Scene(),fx=createSkyFx(scene)
  t.after(fx.dispose)
  const run=encounter()
  let previous=0
  for(const [radius,evolved] of [[1.35,false],[2.25,false],[3.3,false],[3.3,true]] as const){
    const baseH={hazardType:'meteor',x:3,z:-6,radius,evolved,delay:.9,t:.89999}
    const h:typeof baseH & {offset?:number,height?:number}=baseH
    run.hazards=[h]
    const body=frame(scene,fx,run,2).find(mesh=>mesh.name==='Ablating mantle')
    const {heads,roots,tails}=body.material.uniforms
    const size=roots.value[0].w
    assert.equal(size,meteorRadius(h))
    assert.ok(size>previous&&size<radius*.22)
    if(!previous)assert.ok(size<.25)
    previous=size
    const height=heads.value[0].y
    assert.ok(height>0&&height<size)
    assert.ok(tails.value[0].y<-.9)
    h.t=h.delay
    hazardPosition(h)
    assert.equal(h.offset,0)
    assert.equal(h.height,meteorLandingHeight(h))
  }
})

test('Meteor Rain places every mantle on its world-space crater as the damage front arrives',t=>{
  const scene=new T.Scene(),fx=createUltimateFx(scene)
  t.after(fx.dispose)
  const point=new T.Vector3(),scale=new T.Vector3()
  for(const level of [5,1,2,4,3]){
    const baseCast={id:'meteors',level,seed:179+level,x:13.6,z:-29.1,radius:6.25+1.5*level,
      impact:ULTIMATE_IMPACT,duration:ULTIMATE_DURATION}
    const cast:typeof baseCast & {age?:number}=baseCast
    const count=forEachMeteor(cast,(x,z,radius,seconds,index)=>{
      assert.ok(seconds>=0&&seconds<ULTIMATE_WAVE_TIME)
      assert.equal(seconds===0,index===0)
      cast.age=cast.impact+seconds
      assert.ok(Math.abs(ultimateWave(cast)-Math.hypot(x-cast.x,z-cast.z))<1e-8)
      fx.sync(cast,index%3)
      const body:RenderNode=scene.getObjectByName('Ablating mantle')
      const {heads,roots}=body.material.uniforms
      const h=heads.value[index],r=roots.value[index]
      assert.ok(h.w>.99&&Math.abs(r.z)<1e-8)
      body.localToWorld(point.set(h.x,h.y,h.z))
      assert.ok(Math.hypot(point.x-x,point.z-z)<1e-8)
      assert.ok(point.y>0&&point.y<radius)
      assert.ok(Math.abs(body.getWorldScale(scale).x*r.w-radius)<1e-8)
      assert.equal(body.geometry.instanceCount,level+4)
    })
    assert.equal(count,level+4)
  }
})

test('simultaneous attack caps remain batched and cleanly reset after use',()=>{
  const scene=new T.Scene(),fx=createSkyFx(scene)
  const run=encounter(6,true)
  const p={...run.profiles.needles,count:MAX_NEEDLES}
  raiseNeedles(run,p)
  moveProjectiles(run,p.windup*.8)
  for(let i=0;i<MAX_HAZARDS;i++){
    run.hazards.push({hazardType:'meteor',hostile:i%2===1,x:i-9,z:4,radius:3,delay:1,t:.56})
  }
  const full=frame(scene,fx,run,2)
  const low=frame(scene,fx,run,0)
  assert.ok(low.length<full.length)
  assert.equal(low.filter(mesh=>mesh.name==='Ablating mantle')
    .reduce((n,mesh)=>n+mesh.geometry.instanceCount,0),MAX_HAZARDS)
  assert.equal(low.find(mesh=>mesh.name==='Shard Halo').count,MAX_NEEDLES)
  assert.ok(full.length<=18)
  fx.reset()
  assert.equal(scene.children[0].visible,false)
  run.needles.length=run.hazards.length=0
  assert.equal(frame(scene,fx,run,2).length,0)
  let released=0,owned=0
  scene.traverse((mesh:RenderNode)=>{
    if(mesh.isMesh){
      owned++
      mesh.geometry.addEventListener('dispose',()=>released++)
    }
  })
  fx.dispose()
  fx.dispose()
  assert.equal(released,owned)
  assert.equal(scene.children.length,0)
})
