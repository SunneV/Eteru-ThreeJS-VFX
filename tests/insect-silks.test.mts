import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {stages} from '../src/packs/insects/silks/stages.js'
import {scores} from '../src/packs/insects/silks/scores.js'
import {pages,tracks} from '../scripts/insect-review/silks.js'
import * as spoon from '../src/packs/insects/silks/spoonwing/stage.js'
import {surfaceY} from '../src/packs/insects/silks/spoonwing/motion.js'
import {landing,lift,start,stop} from '../src/packs/insects/silks/spoonwing/score.js'
import * as hawk from '../src/packs/insects/silks/hawkmoth/stage.js'
import {mouth,segments} from '../src/packs/insects/silks/hawkmoth/siphon.js'
import {first,withdraw,second,finish} from '../src/packs/insects/silks/hawkmoth/score.js'
import * as may from '../src/packs/insects/silks/mayfly/stage.js'
import {water,skim,free} from '../src/packs/insects/silks/mayfly/score.js'
import {knots} from '../src/packs/insects/silks/mayfly/tails.js'

const powers=[.4,1,1.6]
const seeds=[0,7,11,13,4294967295]
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)

test('each study has replayable close-ups and legible, strictly ordered phases',()=>{
  for(const {form,duration,id} of scores){
    const page=pages[form],keys=tracks[form]
    assert.equal(new Set(page.motions.map(([name])=>name)).size,4)
    assert.equal(new Set(page.moments.map(([name])=>name)).size,6)
    assert.ok(page.moments.some(([name,t])=>name===page.focus.label&&t===page.focus.at))
    for(const [,at] of [...page.moments,...page.motions])assert.ok(at>0&&at<duration)
    for(const list of [page.phases,keys]){
      assert.equal(list[0][0],0)
      for(let j=1;j<list.length;j++)assert.ok(list[j][0]>list[j-1][0]&&list[j][0]<=duration)
    }
    assert.equal(keys.at(-1)[0],duration)
    const p=stages[form].plan(id)
    assert.deepEqual(stages[form].plan(id),p)
  }
})

test('the spoonwing walks on alternating tripods while the umbel bends and rebounds',()=>{
  for(const seed of [...seeds,5209])for(const power of powers){
    const p=stages.spoonwing.plan(seed),sample=spoon.motion(p,power)
    const {pose,uniforms:{uPads}}=spoon.actor(p,sample)
    const before=uPads.value.map(()=>new Vector3())
    const carried=new Set()
    for(let i=0;i<268;i++){
      const t=landing-.366+i/60,f=pose(t)
      let standing=0
      for(const [leg,v] of uPads.value.entries()){
        const gap=v.y-surfaceY(v.x*p.direction,v.z,f)
        assert.ok(gap>=-1e-6,'toe below the umbel')
        if(t<landing||t>lift)continue
        if(gap<1e-6){
          standing++
          if(carried.has(leg))near(Math.hypot(v.x-before[leg].x,v.z-before[leg].z),0)
          carried.add(leg)
        }else carried.delete(leg)
        before[leg].copy(v)
      }
      if(t>=landing&&t<=lift)assert.ok(standing>=(t>start&&t<stop?3:6))
    }
    assert.ok(sample(lift+.212,{}).stem>sample(lift,{}).stem)
  }
})

test('a banked spoonwing has room to brake above a tilted flower bed',()=>{
  for(const seed of [...seeds,16,5209])for(const power of powers){
    const p=stages.spoonwing.plan(seed)
    const {pose,uniforms:{uBed}}=spoon.actor(p,spoon.motion(p,power))
    for(let i=48;i<395;i++){
      const f=pose(i/60)
      const floor=uBed.value.w
      const low=f.y+Math.sin(floor)*2.067*p.span*f.scale
      const crown=surfaceY(0,0,f)+1.42*Math.hypot(f.slopeX,f.slopeZ)
      assert.ok(low>crown+.07)
      if(i===136)assert.ok(floor>-.42)
    }
  }
})

test('both spoonwing ribbons turn after their hinges without stretching',()=>{
  for(const seed of [...seeds,5209])for(const power of powers){
    const p=stages.spoonwing.plan(seed)
    const {pose,uniforms:{uSpoons}}=spoon.actor(p,spoon.motion(p,power))
    const link=new Vector3()
    let deflection=0
    for(let i=0;i<=114;i++){
      const t=7.1+i/60
      pose(t)
      const points=uSpoons.value,n=points.length/2
      for(const k of [0,n]){
        for(let j=k+1;j<k+n;j++)
          near(link.subVectors(points[j],points[j-1]).length(),3.82*p.span*p.size/(n-1))
        const leading=new Vector3().subVectors(points[k+1],points[k])
        deflection=Math.max(deflection,leading.angleTo(link))
      }
    }
    assert.ok(deflection>.441)
  }
})

test('the uncoiling proboscis has constant length and follows both receding nectar drops',()=>{
  const joint=new Vector3()
  for(const seed of [...seeds,5213])for(const power of powers){
    const p=stages.hawkmoth.plan(seed),sample=hawk.motion(p,power)
    const {uniforms,pose}=hawk.actor(p,sample)
    const tube=uniforms.uProbe.value,flowers=uniforms.uFlower.value
    for(let j=0;j<2;j++){
      const begin=j?second:first,end=j?finish:withdraw
      const previous=new Vector3()
      let level=1
      for(let i=-54;i<=(end-begin+.611)*60;i++){
        const f=pose(begin+i/60),drop=flowers[j]
        near(tube[0].distanceTo(mouth(joint,uniforms,f)),0)
        let length=0
        for(let k=1;k<tube.length;k++)length+=tube[k].distanceTo(tube[k-1])
        near(length,2.108*f.scale)
        if(f.feed>.999)near(tube[segments].distanceTo(drop),0,.00013)
        assert.ok(drop.w<=level)
        level=drop.w
        if(i>-54)assert.ok(tube[segments].distanceTo(previous)<.28)
        previous.copy(tube[segments])
      }
      near(level,0)
      const before=sample(end,{}),back=sample(end+.529,{})
      assert.ok(before.x-back.x>.41,'no backward departure')
    }
  }
})

test('only the median filament touches the water and its two contacts locate the ripples',()=>{
  for(const seed of [...seeds,5216])for(const power of powers){
    const p=stages.mayfly.plan(seed),sample=may.motion(p,power)
    const {pose,uniforms:{uTrace,uFilaments}}=may.actor(p,sample)
    for(let i=0;i<=76;i++){
      const t=skim-.481+i/60
      const tip=pose(t)
      assert.ok(tip.y>=water-1e-6)
      if(t>=skim&&t<=free)near(tip.y,water)
      for(const j of [0,1,2]){
        const v=uFilaments.value,root=(knots+1)*j
        if(j!==1)assert.ok(v[root+knots].y>water+.11)
        let length=0
        for(let k=root;k<root+knots;k++)length+=v[k].distanceTo(v[k+1])
        near(length,p.size*p.curl*(j===1?2.97:2.772))
      }
    }
    const a=pose(skim).clone(),b=pose(free),q=uTrace.value
    near(a.distanceTo(new Vector3(q.x,water,q.y)),0)
    near(b.distanceTo(new Vector3(q.z,water,q.w)),0)
    assert.ok(sample(2.45,{}).y>sample(4.21,{}).y+1.79)
    assert.ok(sample(9.07,{}).y>sample(skim,{}).y+2.78)
  }
})
