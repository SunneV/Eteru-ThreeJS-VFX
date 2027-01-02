import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {Color,Vector3} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {classes} from '../src/combat/space/classes.js'
import {styles} from '../src/combat/space/styles.js'
import {deployments} from '../src/combat/space/plan.js'
import {createSpaceCombat} from '../src/combat/space/runtime.js'
import {createRenderer} from '../mcp/render/browser.mjs'
import {summarizeProfile} from '../mcp/performance.mjs'

const fleet={type:'space',tactic:'line',entry:'rift',attacker:'meridian',leftWing:['vesper','caldera','shrike'],
  defender:'aerie',rightWing:['rampart','arbalest','kestrel'],response:'break',distance:46,salvos:2,
  weaponId:5040,fieldId:5017,returnFire:true,counterWeaponId:5036,counterFieldId:5026,screen:8,seed:731}

function single(group,name){
  const list=[]
  group.traverse(o=>{if(o.isMesh&&o.name===name)list.push(o)})
  assert.equal(list.length,1,name)
  return list[0]
}

function inspectNozzles(take,trail){
  const {actors}=take.ships
  const {attributes:a,drawRange,index}=trail.geometry
  const {motors}=trail.material.uniforms
  const steps=take.plan.config.compact?8:18
  let base=0,used=0
  for(const [slot,actor] of actors.entries()){
    const visible=actor.group.visible&&actor.group.scale.x>.2
    assert.equal(actor.thrust.mesh.visible,visible)
    const motor=motors.value[slot]
    assert.deepEqual(motor.toArray().slice(0,3),new Color(styles[classes[actor.unit.key].style].jet).toArray())
    for(const [x,y,z,r] of actor.jets){
      if(visible){
        assert.equal(index.getX(used),base)
        assert.equal(a.slot.getX(base),slot)
        assert.equal(a.radius.getX(base),Math.fround(r))
        assert.equal(motor.w,actor.drive)
        const nozzle=new Vector3(x,y,z).applyQuaternion(actor.group.quaternion).add(actor.group.position)
        assert.ok(nozzle.distanceTo(new Vector3().fromBufferAttribute(a.position,base))<.00001)
        used+=steps*6
      }
      base+=2*(steps+1)
    }
  }
  assert.equal(used,drawRange.count)
  assert.equal(trail.visible,used>0)
  return index.array.slice(0,used)
}

test('one engine draw retains every active nozzle through arrivals, hull loss and rewind',()=>{
  for(const compact of [false,true]){
    const take=createSpaceCombat({...deployments.siege,compact,seed:143,salvos:4})
    try{
      const trail=single(take.group,'Ion exhaust')
      const defender=take.plan.right[0]
      assert.ok(Number.isFinite(defender.destroyed))
      const times=[0,take.plan.entry,defender.destroyed-.02,defender.destroyed+.22,take.duration]
      const snapshot=t=>{
        take.update(t)
        return inspectNozzles(take,trail)
      }
      const forward=times.map(snapshot)
      assert.ok(forward[2].length>forward[3].length)
      assert.deepEqual(times.toReversed().map(snapshot).reverse(),forward)
    }finally{take.dispose()}
  }
})

test('salvos share molten plates without dropping fragments or retaining them on a reverse seek',()=>{
  for(const compact of [false,true]){
    const take=createSpaceCombat({...fleet,compact})
    const fragments=single(take.group,'Molten armor'),trail=single(take.group,'Ion exhaust')
    const capacity=take.plan.batteries.filter(b=>b.strikes.length).length*(compact?18:56)
    assert.equal(fragments.instanceMatrix.count,capacity)
    assert.equal(fragments.instanceColor.count,capacity)
    const peak=take.duration*9.5/18
    const snapshot=t=>{
      take.update(t)
      const n=fragments.count
      assert.equal(fragments.visible,n>0)
      return {nozzles:inspectNozzles(take,trail),matrices:fragments.instanceMatrix.array.slice(0,16*n),
        heat:fragments.instanceColor.array.slice(0,3*n)}
    }
    const resources=[fragments,fragments.geometry,fragments.material,trail.geometry,trail.material]
    let released=0
    for(const resource of resources)resource.addEventListener('dispose',()=>released++)
    try{
      const first=snapshot(peak)
      assert.ok(fragments.count>(compact?18:56))
      assert.ok(first.heat.every(Number.isFinite)&&first.matrices.every(Number.isFinite))
      assert.notDeepEqual(snapshot(peak+.16).matrices,first.matrices)
      assert.equal(snapshot(0).heat.length,0)
      assert.deepEqual(snapshot(peak),first)
    }finally{take.dispose();take.dispose()}
    assert.equal(released,resources.length)
  }
})

test('WebGL: the eight-ship exchange stays under 120 draw calls at 1080p',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const renderer=createRenderer({root:process.cwd(),profiles:process.env.VFX_BROWSER_PROFILES||path.resolve('build','fleet-profiles')})
  t.after(()=>renderer.close())
  const take=createSpaceCombat(fleet)
  const {duration}=take
  assert.equal(take.ships.actors.length,8)
  assert.equal(take.ships.packets.length,16)
  assert.ok(take.ships.actors.every(a=>a.armor.geometry.attributes.position.count>1000))
  assert.ok(single(take.group,'Tracking batteries').instanceMatrix.count>=32)
  take.dispose()
  const opts={width:1920,height:1080,times:Array.from({length:18},(_,i)=>(i+.5)*duration/18),
    repeats:3,heatmap:false,playbackFps:60,budget_ms:16.67,draw_call_budget:120}
  const settings={...defaultState(),style:'cinematic',mood:'studio'}
  const {summary}=summarizeProfile(await renderer.profile({settings,doc:{combat:fleet},...opts}),opts)
  // Hull detail drops below a pixel and fields now sleep between hits.
  // Bound the work from above, and check coverage on the live fleet above.
  assert.ok(summary.p95.triangles<=360000&&summary.p95.triangles>0&&summary.p95.drawCalls<120,
    JSON.stringify(summary.p95))
})
