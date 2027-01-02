import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {fileURLToPath} from 'node:url'
import {defaultState} from '../src/api/state.js'
import {deployments,spacePlan} from '../src/combat/space/plan.js'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {beltLayout,avoidBelt} from '../src/combat/space/beltLayout.js'
import {beltSpeed} from '../src/combat/space/beltLane.js'
import {asteroidBelt} from '../src/combat/space/asteroids.js'

const battle={...deployments.belt,seed:105}
test('a single seeded asteroid mesh follows the mission clock and reserves both flight lanes',()=>{
  const plan=spacePlan(battle),group=new T.Group()
  const step=asteroidBelt(group,plan)
  const rocks=beltLayout(plan)
  assert.equal(group.children.length,1)
  const [mesh]=group.children
  assert.ok((mesh as RenderNode).geometry.isInstancedBufferGeometry)
  assert.equal((mesh as RenderNode).geometry.instanceCount,rocks.length)
  assert.ok(rocks.length>100)
  assert.deepEqual(rocks,beltLayout(spacePlan({...battle,compact:true})))
  assert.notDeepEqual(rocks,beltLayout(spacePlan({...battle,seed:106})))
  for(const unit of plan.units)assert.ok(rocks.some(r=>r.marker===unit.id))
  step(1.7)
  const offset=(mesh as RenderNode).material.uniforms.shift.value
  step(8.52)
  assert.ok((mesh as RenderNode).material.uniforms.shift.value>offset)
  step(1.7)
  assert.equal((mesh as RenderNode).material.uniforms.shift.value,offset)
  const rock=rocks[0]
  const center=new T.Vector3(rock.x,rock.y,rock.z-offset),near=center.clone()
  assert.equal(avoidBelt(plan,1.7,near,1.3),near)
  assert.ok(near.distanceTo(center)>=rock.radius+1.3-1e-6)
  assert.equal(beltLayout(spacePlan(deployments.duel)),null)
  ;(mesh as RenderNode).material.dispose()
  ;(mesh as RenderNode).geometry.dispose()
})

test('drifting stones clear the live hulls and all gun-to-impact lines throughout a spread salvo',()=>{
  const point=new T.Vector3(),line=new T.Line3(),nearest=new T.Vector3()
  for(const input of [battle,{...battle,seed:731,force:180,spread:100,
    weaponId:5039,counterWeaponId:5038,leftArms:[5037],rightArms:[5032]}]){
    const scene=createSpaceCombat(input)
    try{
      const {plan,ships}=scene,rocks=beltLayout(plan)
      let checks=0
      for(let i=0;i<320;i++){
        const t=plan.duration*i/320
        scene.update(t)
        const offset=t*plan.rate*beltSpeed
        const active=ships.packets.filter(({salvo:s})=>t>=s.launch&&t<=s.shots.at(-1).contact)
        for(const rock of rocks){
          point.set(rock.x,rock.y,rock.z-offset)
          if(Math.abs(point.z)>22)continue
          for(const actor of ships.actors){
            if(!actor.group.visible)continue
            const r=actor.radii
            assert.ok(point.distanceTo(actor.group.position)>rock.radius+Math.max(r.x,r.y,r.z))
          }
          for(const packet of active){
            for(const end of packet.contacts.points){
              line.set(packet.from,end).closestPointToPoint(point,true,nearest)
              assert.ok(nearest.distanceTo(point)>rock.radius,'blocked shot near '+t)
              checks++
            }
          }
        }
      }
      assert.ok(checks>1000)
    }finally{scene.dispose()}
  }
})

test('long-range rockets clear moving rocks on their arcs between fixed release and intercept points',()=>{
  const scene=createSpaceCombat({...battle,seed:269,force:180,spread:100,distance:85,
    weaponId:5039,counterWeaponId:5038,leftArms:[5042],rightArms:[5038]})
  try{
    const {plan,ships}=scene,rocks=beltLayout(plan)
    const center=new T.Vector3(),point=new T.Vector3()
    let checks=0
    for(const {salvo,path} of ships.packets){
      if(![5038,5039].includes(salvo.weaponId))continue
      // Maximal displacement from the flight axis, including jitter and
      // the larger pressure scale of a full-power impact.
      const sweep=(salvo.weaponId===5038?2.05:2.34)*1.13*1.144*Math.sqrt(1.43)
      for(const s of salvo.shots)for(let i=0;i<=72;i++){
        const step=i/72,u=.58*step+.42*step**3
        point.lerpVectors(path.releases[s.index],path.intercepts[s.index],u)
        point.z+=(s.launch+s.flight*step)*plan.rate*beltSpeed
        const reach=sweep*Math.sin(Math.PI*u)
        for(const rock of rocks){
          center.set(rock.x,rock.y,rock.z)
          assert.ok(point.distanceTo(center)>rock.radius+reach)
          checks++
        }
      }
    }
    assert.ok(checks>1e5)
  }finally{scene.dispose()}
})

test('WebGL: fleet maneuvers and asteroid positions survive a reverse seek',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async context=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const root=fileURLToPath(new URL('../',import.meta.url))
  const renderer=createRenderer({root,profiles:'build/space/flight-browser'})
  context.after(()=>renderer.close())
  for(const key of ['belt','pincer','raid','eclipse']){
    const plan=spacePlan({...deployments[key],seed:105,compact:true})
    const [rise,pass,end,repeat]=await renderer.render({doc:{combat:plan.config},
      settings:{...defaultState(),style:'cinematic',mood:'studio'},width:320,height:200,
      times:[.19,.47,.86,.47].map(f=>f*plan.duration)})
    assert.equal(Buffer.compare(pass.data,repeat.data),0,key)
    assert.notEqual(Buffer.compare(rise.data,pass.data),0,key)
    assert.notEqual(Buffer.compare(end.data,pass.data),0,key)
  }
})
