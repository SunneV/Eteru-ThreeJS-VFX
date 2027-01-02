import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {plan,duration,hit} from '../src/packs/insects/mimics/leafinsect/score.js'
import {pace,offset,plant} from '../src/packs/insects/mimics/leafinsect/motion.js'
import {rig,segments} from '../src/packs/insects/mimics/leafinsect/rig.js'

const seeds=[0,7,11,13,5210,35211,4294967295]
const powers=[.4,1,1.6]
const point=new Vector3()
function clearance(p,f,q){
  const x=p.direction*q.x,z=q.z-offset(x,f)
  return q.y-plant(x,z,f)
}

test('the walking leaf keeps a tripod planted and heels track the loaded leaf slope',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),actor=rig(p,pace(p,power))
    const {uBones,uChest,uAttitude,uPads}=actor.uniforms
    for(let i=0;i<duration*60;i++){
      const f=actor.pose(i/60)
      let standing=0
      for(let leg=0;leg<6;leg++){
        const pad=uPads.value[leg],gap=clearance(p,f,pad)
        assert.ok(gap>=.0029)
        if(gap<.0031)standing++
        const k=leg*5,b=uBones.value
        for(let l=0;l<2;l++)assert.ok(Math.abs(b[k+l].distanceTo(b[k+l+1])-segments[leg>>1][l])<.00001)
        for(let j=2;j<=3;j++){
          point.copy(b[k+j]).multiplyScalar(p.size).applyMatrix3(uAttitude.value).add(uChest.value)
          if(point.x*p.direction>1.37)assert.ok(clearance(p,f,point)>0,'heel through young blade at '+seed+' '+i)
        }
      }
      assert.ok(standing>=3)
    }
  }
})

test('the foreleg probes first and the blade deflects after contact',()=>{
  for(const seed of seeds){
    const p=plan(seed),bends=[]
    for(const power of powers){
      const actor=rig(p,pace(p,power))
      const [far,near]=actor.uniforms.uPads.value
      let f=actor.pose(hit-.69)
      assert.ok(clearance(p,f,near)>.195)
      f=actor.pose(hit)
      assert.ok(Math.abs(clearance(p,f,near)-.003)<1e-5)
      assert.ok(near.x*p.direction>1.37&&far.x*p.direction<1.37)
      bends.push(actor.pose(hit+.174).flex)
    }
    assert.ok(bends[2]<bends[0])
  }
})
