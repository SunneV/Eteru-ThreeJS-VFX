import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {detailOf} from '../src/core/formKit/recipe.js'
import {plan,start,finish,duration,hit} from '../src/packs/insects/spinners/webspinner/score.js'
import {bark,cycles,spin} from '../src/packs/insects/spinners/webspinner/motion.js'
import {rig} from '../src/packs/insects/spinners/webspinner/rig.js'
import {threads} from '../src/packs/insects/spinners/webspinner/threads.js'

const seeds=[0,1,7,10,14,5220,4294967295]
const powers=[.4,1,1.6]
const point=new Vector3()
test('the webspinner reaches over her back without inverting the elbows or crossing the bark',()=>{
  const counts=new Set()
  for(const seed of seeds)for(const power of powers){
    const p=plan(seed),actor=rig(p,spin(p,power))
    counts.add(p.count)
    const {uBones,uAttitude,uChest,uSpinners}=actor.uniforms
    const last=[new Vector3(),new Vector3()]
    for(let i=0;i<duration*120;i++){
      const t=i/120
      actor.pose(t)
      for(let j=0;j<2;j++){
        const elbow=uBones.value[5*j+1]
        if(i)assert.ok(last[j].distanceTo(elbow)<.136,'elbow inversion at '+t)
        last[j].copy(elbow)
        for(let l=1;l<5;l++){
          point.copy(uBones.value[5*j+l]).multiplyScalar(p.size).applyMatrix3(uAttitude.value).add(uChest.value)
          assert.ok(point.y>bark(point.x*p.direction,point.z,p),'tunnelling at '+t+' seed '+seed)
          if(l===3)assert.ok(point.distanceTo(uSpinners.value[j])<1e-6)
        }
      }
    }
    assert.equal(cycles(p,start),0)
    assert.equal(cycles(p,finish),p.count)
    assert.ok(Number.isInteger(cycles(p,hit)))
    const end=actor.pose(finish).x
    assert.ok(actor.pose(11.98).x<end-2.1)
  }
  assert.ok(counts.size>=3)
})

test('the centre of each thread ring coincides with the laying tarsus at that time',()=>{
  for(const seed of [0,10,5220])for(const power of [.4,1.6]){
    const p=plan(seed),path=spin(p,power),actor=rig(p,path)
    for(const lod of [0,1,2]){
      const d=detailOf({lod}),g=threads(d,p,path),sides=d.pick(6,5,4)
      const {part,position}=g.attributes,v=new Vector3()
      for(let i=0;i<part.count;i+=sides){
        const t=part.getX(i)
        actor.pose(Math.abs(t))
        const hand=actor.uniforms.uSpinners.value[t<0?0:1]
        point.set(0,0,0)
        for(let j=0;j<sides;j++)point.add(v.fromBufferAttribute(position,i+j))
        point.multiplyScalar(1/sides)
        point.y+=.078
        assert.ok(point.distanceTo(hand)<.00004,'strand lost contact at '+t)
      }
      g.dispose()
    }
  }
})
