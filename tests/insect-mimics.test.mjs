import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {duration,hit,plan} from '../src/packs/insects/mimics/mantis/score.js'
import {hunt,blade} from '../src/packs/insects/mimics/mantis/motion.js'
import {rig} from '../src/packs/insects/mimics/mantis/rig.js'
import {release} from '../src/packs/insects/mimics/mantis/leaf.js'

const seeds=[0,3,7,11,13,5208,4294967295]
const powers=[.4,1,1.6]
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)

test('four feet carry the mantis on the same bent leaf throughout a strike',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),actor=rig(p,hunt(p,power))
    const {uPads,uBones}=actor.uniforms
    for(let i=0;i<duration*60;i++){
      const t=i/60,f=actor.pose(t)
      let standing=0
      for(let j=2;j<6;j++){
        const pad=uPads.value[j],x=pad.x*p.direction,z=pad.z
        const u=(x+3.26)/6.64
        const edge=1.376*Math.sin(u*Math.PI)**.545*(1-.171*u)
        assert.ok(Math.abs(z)<.95*edge,'foot outside the leaf')
        const gap=pad.y-blade(x,z,f.stem,f.roll)
        assert.ok(gap>=.0059)
        if(gap<.0061)standing++
        const k=j*5,b=uBones.value
        near(b[k].distanceTo(b[k+1]),j<4?.699:.781)
        near(b[k+1].distanceTo(b[k+2]),j<4?.741:.829)
      }
      assert.ok(standing>=(f.walk===2?4:2))
      assert.ok(blade(3.38,0,f.stem,f.roll)>0,'tip below the ground')
    }
  }
})

test('fixed forelimb lengths and a seeded intercept keep the fly between the blades',()=>{
  const centre=new Vector3()
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),actor=rig(p,hunt(p,power))
    const {uMidge,uAttitude,uChest,uBones}=actor.uniforms
    for(let i=-45;i<=170;i++){
      const t=hit+i/120,f=actor.pose(t)
      centre.set(0,0,0)
      for(const k of [0,5]){
        const b=uBones.value
        for(const [j,l] of [.603,.702,.572,.233].entries())near(b[k+j].distanceTo(b[k+j+1]),l*p.reach)
        centre.addScaledVector(b[k+2],.545).addScaledVector(b[k+1],.192).addScaledVector(b[k+3],.263)
      }
      centre.multiplyScalar(f.scale*.5).applyMatrix3(uAttitude.value).add(uChest.value)
      const delta=centre.distanceTo(uMidge.value)
      if(i<=-18)assert.ok(delta>.22,'premature capture')
      if(i>=0&&i<118)near(delta,0)
    }
  }
})

test('the drop leaves the moving surface with its local velocity and then falls freely',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),track=hunt(p,power),sample=release(track,p.direction)
    const t=hit+.148,dt=.004
    const a=sample(t-dt).clone(),b=sample(t).clone(),c=sample(t+dt).clone()
    near(b.x-a.x,c.x-b.x)
    near(b.z-a.z,c.z-b.z)
    near(c.y-2*b.y+a.y,-7.61*dt*dt)
    assert.ok(c.z>b.z&&b.z>a.z)
    assert.ok(sample(t+1).y<0)
    assert.deepEqual(sample(t),b)
  }
})
