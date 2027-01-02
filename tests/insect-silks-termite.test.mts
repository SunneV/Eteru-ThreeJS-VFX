import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {stages} from '../src/packs/insects/silks/stages.js'
import {actor,motion} from '../src/packs/insects/silks/termite/stage.js'
import {couple,end,landing,mound} from '../src/packs/insects/silks/termite/score.js'
import {release} from '../src/packs/insects/silks/termite/hinges.js'
import {ground,spacing} from '../src/packs/insects/silks/termite/motion.js'

const seeds=[0,7,9,11,13,16,5222,4294967295]
const powers=[.4,1,1.6]
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' != '+b)

test('the alate sheds four equal wings in order, preserving each hinge and its orientation at release',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=stages.termite.plan(seed),{pose}=actor(p,motion(p,power))
    let released=0
    for(const i of [2,3,0,1]){
      const at=release[i],wing=pose(at)[i]
      const root=wing.base.clone(),direction=wing.span.clone()
      const wings=pose(at+.00001)
      assert.equal(wings.filter(w=>w.freedom>0).length,++released)
      near(wings[i].base.distanceTo(root),0,.001)
      near(wings[i].span.distanceTo(direction),0,.001)
      assert.ok(Math.max(...wings.map(w=>w.length))/Math.min(...wings.map(w=>w.length))<1.03)
    }
    const rest=pose(8).map(w=>w.mid.clone())
    pose(2)
    for(const [i,w] of pose(11).entries()){
      near(w.freedom,1)
      near(w.mid.distanceTo(rest[i]),0)
      near(w.mid.y,ground(w.mid.x,w.mid.z),.049)
      for(let j=0;j<i;j++)assert.ok(rest[i].distanceTo(rest[j])>.529)
    }
  }
})

test('the dark wings clear the wet soil and the raised launch tube on both strokes',()=>{
  const point=new Vector3()
  for(const seed of seeds)for(const power of powers){
    const p=stages.termite.plan(seed),{pose}=actor(p,motion(p,power))
    for(let frame=32;frame<445;frame++){
      const wings=pose(frame/60)
      for(const {base,span,chord,normal,length} of wings){
        near(normal.dot(span),0)
        near(chord.dot(span),0)
        near(span.length(),1)
        for(let j=0;j<=8;j++){
          point.copy(base).addScaledVector(span,length*j/8)
          const rim=Math.hypot(point.x-mound[0],point.z-mound[2])
          assert.ok(point.y>=ground(point.x,point.z))
          if(rim<.72)assert.ok(point.y>mound[1])
        }
      }
    }
  }
})

test('the female and her follower plant alternating tripods and stay in tandem',()=>{
  for(const seed of seeds)for(const power of powers){
    const p=stages.termite.plan(seed),sample=motion(p,power)
    const {pose,queen,consort}=actor(p,sample)
    for(let i=0;i<=(end-landing)*60;i++){
      const t=landing+i/60
      pose(t)
      for(const body of [queen,consort]){
        let planted=0
        for(const tip of body.uPads.value){
          const gap=tip.y-ground(tip.x*p.direction,tip.z)
          assert.ok(gap>=-1e-6)
          if(gap<1e-6)planted++
        }
        assert.ok(planted>=3)
      }
      if(t<couple)continue
      const a=queen.uChest.value,b=consort.uChest.value
      near((a.x-b.x)*p.direction,spacing(p),.079)
      assert.ok(Math.abs(a.z-b.z)<.043)
    }
  }
})
