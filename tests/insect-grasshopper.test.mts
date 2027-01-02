import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import show from '../src/packs/insects/grasshopper/stage.js'
import {grasshopper,plan,land,walk,stop,push,lift,spread,end} from '../src/packs/insects/grasshopper/score.js'
import {contact,rig} from '../src/packs/insects/grasshopper/rig.js'
import {flight,blade} from '../src/packs/insects/grasshopper/motion.js'
import {release} from '../src/packs/insects/grasshopper/awns.js'

const seeds=[0,1,7,10,11,13,333,5194,4294967295]
const powers=[.4,1,1.6]
const axis=new Vector3()
function world(pt,uniforms){
  const {uChest:c,uAttitude:a}=uniforms
  return axis.copy(pt).applyMatrix3(a.value).multiplyScalar(c.value.w).add(c.value)
}

test('grasshopper holds alternating tripods, then the hind feet alone push off the flexing blade',()=>{
  for(const seed of seeds)for(const weight of powers){
    const own=plan(seed),uniforms:Record<string,import('three').IUniform>={},pose=rig({own,uniforms},flight(own,weight))
    const {uBones}=uniforms,remember=Array.from({length:6},()=>null)
    let folded=false,extended=false
    for(let i=156;i<=826;i++){
      const t=i/120,f=pose(t),bones=uBones.value
      let solid=0
      for(let leg=0;leg<6;leg++){
        const at=leg*5,foot=world(bones[at+4],uniforms)
        assert.ok(foot.distanceTo(uniforms.uPads.value[leg])<1e-8)
        const x=foot.x*own.direction,z=foot.z,gap=foot.y-blade(x,z,f.stem)
        assert.ok(gap>=-1e-5,'buried foot '+leg+' at '+t+' seed '+seed)
        if(Math.abs(gap)<1e-5&&contact(t,leg>>1)===1){
          solid++
          const last=remember[leg]
          if(last)assert.ok(Math.hypot(last.x-x,last.z-z)<.00004,'sliding tarsus')
          remember[leg]={x,z}
        }else remember[leg]=null
        if(leg<4)continue
        const reach=bones[at].distanceTo(bones[at+2])/own.spring
        if(t===6){assert.ok(reach<.78);folded=true}
        if(t===lift){assert.ok(reach>2.005);extended=true}
        const femur=bones[at].distanceTo(bones[at+1])
        const tibia=bones[at+1].distanceTo(bones[at+2])
        assert.ok(Math.abs(femur-1.164*own.spring)<.00001)
        assert.ok(Math.abs(tibia-1.204*own.spring)<.00001)
      }
      if(t>=walk&&t<stop)assert.ok(solid>=3)
      if(t>=push+.152&&t<=lift)assert.equal(solid,2)
      if(t>lift+.079)assert.equal(solid,0)
    }
    assert.ok(folded&&extended)
  }
})

test('the leg stroke launches the jumper before the fans open, then wingbeats give way to a glide',()=>{
  for(const seed of seeds)for(const power of powers){
    const sample=flight(plan(seed),power),close=sample(land+.471,{})
    assert.ok(close.leading>Math.max(close.fanL,close.fanR)+.35)
    const primed=sample(push-.064,{}),leap=sample(lift,{}),folded=sample(lift+.032,{})
    assert.ok(primed.charge>.99&&leap.y-primed.y>.86)
    assert.ok(leap.x-primed.x>1.1)
    assert.equal(folded.drive,0)
    assert.equal(folded.tuck,0)
    assert.ok(sample(7.86,{}).tuck>.55)
    assert.ok(Math.max(folded.fanL,folded.fanR)<1e-6)
    const unfold=sample(spread,{})
    assert.ok(unfold.leading>.58&&unfold.leading>Math.max(unfold.fanL,unfold.fanR))
    assert.ok(Math.abs(unfold.fanL-unfold.fanR)>.03)
    assert.ok(sample(spread+.47,{}).drive>.98)
    assert.ok(sample(8.52,{}).drive<.1&&sample(9.56,{}).drive>.96)
    assert.ok(sample(end-.4,{}).reach<.26)
    assert.equal(sample(end-.016,{}).reach,0)
  }
})

test('tegmina settle over the folded fans, hold the tail down, then lift from the leading edge',()=>{
  for(const seed of seeds)for(const weight of powers){
    const sample=flight(plan(seed),weight)
    const receive=sample(land+.3,{}),fold=sample(land+.53,{})
    assert.ok(receive.leading>.91&&Math.max(receive.fanL,receive.fanR)<.54)
    assert.ok(Math.max(fold.fanL,fold.fanR)<.03&&fold.trailing>fold.leading+.1)
    for(let i=0;i<221;i++){
      const f=sample(walk+i/60,{})
      assert.ok(Math.max(f.leading,f.trailing,f.fanL,f.fanR)<.001)
      assert.ok(f.tail>-.0091)
    }
    const rise=sample(lift+.18,{}),beat=sample(spread+.32,{})
    assert.ok(rise.leading>Math.max(rise.trailing,rise.fanL,rise.fanR)+.1)
    assert.ok(Math.min(beat.leading,beat.trailing,beat.fanL,beat.fanR,beat.drive)>.97)
  }
})

test('wing timing and the centre of thrust stay with both hind feet across detail levels and seeks',()=>{
  for(const seed of [0,7,5194]){
    let full
    for(const lod of [0,1,2]){
      const group=new Group(),spellReach=1.48
      const recipe={...grasshopper,seed,lod,spellReach,hitPower:1.6}
      const tick=play(group,recipe,grasshopper,s=>show(varyStage(s,plan(seed))))
      try{
        const mesh:RenderNode=group.children.find(c=>c.name.includes('Hindwings'))
        const u=mesh.material.uniforms
        tick(lift)
        const mid=new Vector3()
        for(const i of [24,29])mid.addScaledVector(world(u.uBones.value[i],u),.5*spellReach)
        const point=new Vector3().fromArray(group.userData.picture.contact)
        assert.ok(point.distanceTo(mid)<1e-5)
        assert.deepEqual(group.userData.picture.contact,group.userData.light.position)
        const wings=[spread,8.52,land+.35,spread].map(t=>{
          tick(t)
          return [u.uTools.value.toArray(),u.uEffort.value.toArray()]
        })
        assert.deepEqual(wings[0],wings.at(-1))
        assert.ok(wings[0][0][0]>wings[0][0][1]&&wings[1][1][3]<.1)
        if(full)assert.deepEqual(wings,full)
        else full=wings
      }finally{
        tick.dispose()
        disposeTree(group)
      }
    }
  }
})

function grains(seed,lod){
  const group=new Group(),recipe={...grasshopper,seed,lod,density:1}
  const tick=play(group,recipe,grasshopper,stage=>show(varyStage(stage,plan(seed))))
  try{
    const mesh:RenderNode=group.children.find(part=>part.name.includes('loose grains'))
    return ['seat','trait'].map(name=>mesh.geometry.attributes[name].array.slice())
  }finally{
    tick.dispose()
    disposeTree(group)
  }
}

test('changing detail only thins the seed heads, keeping the surviving launch times and velocities',()=>{
  let last
  for(const seed of [0,5194,4294967295]){
    const full=grains(seed,0)
    assert.notDeepEqual(full,last)
    last=full
    for(const lod of [1,2]){
      grains(seed,lod).forEach((data,i)=>{
        assert.ok(data.length>=6*4&&data.length<full[i].length)
        assert.deepEqual(data,full[i].slice(0,data.length))
      })
    }
  }
})

test('heavier jumps bend the support, lift less and throw grains faster on the rebound',()=>{
  for(const seed of seeds){
    const p=plan(seed),light=flight(p,.4),heavy=flight(p,1.6)
    assert.ok(heavy(push,{}).stem<light(push,{}).stem-.087)
    assert.ok(heavy(lift+.34,{}).y<light(lift+.34,{}).y-.091)
    assert.ok(heavy(lift+.21,{}).stem>.127)
    for(const v of [-.8,.72])for(const x of [-1.6,-.5,.57]){
      const t=lift+.105,[y,speed]=release(p,heavy,x,v,t)
      assert.equal(y,blade(x,v*(.938+.018*p.layout),heavy(t,{}).stem))
      assert.ok(speed>0&&speed>release(p,light,x,v,t)[1])
    }
    assert.ok(Math.abs(heavy(lift+1.6,{}).stem)<.007)
  }
})
