import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {stages} from '../src/packs/insects/brooks/stages.js'
import {cues,scores,water} from '../src/packs/insects/brooks/scores.js'
import * as strider from '../src/packs/insects/brooks/strider/motion.js'
import * as stonefly from '../src/packs/insects/brooks/stonefly/motion.js'
import * as snowflea from '../src/packs/insects/brooks/snowflea/motion.js'
import * as caddisfly from '../src/packs/insects/brooks/caddisfly/motion.js'
import {flights,height as snow} from '../src/packs/insects/brooks/snowflea/path.js'
import {impressions} from '../src/packs/insects/brooks/snowflea/bed.js'
import {kicks} from '../src/packs/insects/brooks/snowflea/spray.js'
import {grains,height as bed} from '../src/packs/insects/brooks/caddisfly/path.js'
import {atLip} from '../src/packs/insects/brooks/caddisfly/whorl.js'

const species={strider,stonefly,snowflea,caddisfly}
const maxStep={strider:.328,stonefly:.032,snowflea:.241,caddisfly:.163}
const seeds=[0,7,11,44,189,4294967295],powers=[.4,1.6]
function actor(form,seed,power){
  const p=stages[form].plan(seed)
  const {rig,motion}=species[form]
  return {p,...rig(p,motion(p,power),power)}
}
function close(a,b,epsilon=1e-5){
  if(Math.abs(a-b)>epsilon||!Number.isFinite(a+b))assert.fail(a+' and '+b+' differ')
}

for(const {form,id,duration} of scores){
  test(form+' has six continuous four-segment legs of invariant length across the take',()=>{
    for(const seed of [id,...seeds])for(const power of powers){
      const {pose,uniforms:{uBones,uPads}}=actor(form,seed,power)
      pose(0)
      const bones=uBones.value,previous=bones.map(v=>v.clone())
      const lengths=bones.map((v,i)=>i%5?v.distanceTo(bones[i-1]):0)
      assert.equal(uPads.value.length,6)
      assert.equal(bones.length,30)
      assert.ok(lengths.every((l,i)=>i%5?l>.04&&l<1.28:l===0))
      for(let i=1;i<=duration*60;i++){
        const t=i/60
        pose(t)
        for(let j=0;j<bones.length;j++){
          if(j%5===0)continue
          const v=bones[j]
          close(v.distanceTo(bones[j-1]),lengths[j])
          if(v.distanceTo(previous[j])>maxStep[form])assert.fail('joint '+j+' jumped at '+t+' seed '+seed)
          previous[j].copy(v)
        }
      }
    }
  })
}

test('the strider rows with exactly the middle tarsi, then steers into braking drag',()=>{
  const {hit,brake}=cues.strider
  for(const seed of seeds)for(const power of powers){
    const {p,pose,uniforms:{uPads}}=actor('strider',seed,power)
    const pads=uPads.value
    for(const [at] of strider.strokes){
      pose(at-.113)
      const left=pads[2].x,right=pads[3].x
      pose(at+.113)
      assert.ok((left-pads[2].x)*p.direction>.227)
      assert.ok((right-pads[3].x)*p.direction>.227)
      for(const i of [2,3])assert.ok(pads[i].y<water-.031)
      pose(at+.502/p.rhythm)
      for(const i of [2,3])assert.ok(pads[i].y>water+.042)
      for(const i of [0,1,4,5])assert.ok(pads[i].y<water)
    }
    const speed=pose(hit+.27).speed
    assert.ok(speed>pose(hit-.167).speed+.617)
    pose(brake-.478)
    const spread=pads[4].distanceTo(pads[5])
    const slow=pose(brake+.212).speed
    assert.ok(pads[4].distanceTo(pads[5])>spread+.591)
    assert.ok(slow<.136*speed)
  }
})

test('the winter stonefly holds a sail through the gust and slows after lowering it',()=>{
  for(const seed of seeds)for(const power of powers){
    const {pose,uniforms:{uPads}}=actor('stonefly',seed,power)
    const {hit}=cues.stonefly
    assert.ok(pose(1.37).sail<.011)
    assert.ok(pose(2.643).sail>.377)
    assert.ok(pose(4.23).sail<.022)
    const speed=pose(hit).speed
    for(let i=0;i<120;i++){
      const f=pose(hit+i/60)
      assert.ok(f.sail>.99&&f.fan>.987,'flap at '+f.time)
      for(const pad of uPads.value)assert.ok(pad.y<water&&pad.y>water-.188)
    }
    assert.ok(pose(hit+.601).speed>speed)
    assert.ok(pose(10.73).sail<.015&&pose(10.73).speed<.127)
  }
})

test('two four-legged releases are followed by free flight and a six-foot landing',()=>{
  for(const seed of seeds)for(const power of powers){
    const a=actor('snowflea',seed,power),{p,pose,uniforms:{uPads}}=a
    const events=kicks(a)
    for(const [start,end] of flights){
      pose(start)
      uPads.value.forEach((v,i)=>{
        const gap=v.y-snow(v.x*p.direction,v.z)
        if(i<2)assert.ok(gap>.09)
        else close(gap,-.013)
      })
      for(const t of [start,end]){
        const impacts=events.filter(e=>e.t===t)
        assert.deepEqual(impacts.map(e=>e.i),t===start?[2,3,4,5]:[0,1,2,3,4,5])
        pose(t)
        for(const e of impacts){
          const foot=uPads.value[e.i]
          close(foot.x,e.x)
          close(foot.z,e.z)
          close(foot.y,snow(foot.x*p.direction,foot.z)-.013)
        }
      }
      const mid=(start+end)/2
      const y=t=>pose(t).y
      const acceleration=t=>100*(y(t+.1)-2*y(t)+y(t-.1))
      close(acceleration(mid-.141),acceleration(mid+.141),.003)
      assert.ok(acceleration(mid)<-4.9)
      assert.ok(y(end+.176)<y(end)-.23)
    }
  }
})

test('snow prints stay where each tripod first met the crust',()=>{
  for(const seed of seeds){
    const a=actor('snowflea',seed,1),marks=impressions(a)
    assert.equal(marks.length,18+6*(a.p.steps+3))
    for(const {mark,foot} of marks){
      for(const dt of [0,.013]){
        a.pose(mark.z+dt)
        const point=a.uniforms.uPads.value[foot]
        close(point.x,mark.x)
        close(point.z,mark.y)
        close(point.y,snow(point.x*a.p.direction,point.z)-.013)
      }
    }
  }
})

test('the caddisfly braces against the rock and transfers both grains to fixed points on the case',()=>{
  for(const seed of seeds)for(const power of powers){
    const {p,pose,rock,uniforms:{uPads,uGrain,uCase,uWhorl}}=actor('caddisfly',seed,power)
    const x=pose(3.147).x
    assert.ok(pose(3.721).x<x-.196)
    const brace=uPads.value[5]
    close(brace.x*p.direction,rock.x,.01)
    close(brace.y,rock.y+.151,.01)
    close(brace.z,rock.z,.01)
    for(const [i,g] of grains.entries()){
      const point=uGrain.value[i]
      pose(g.pick-.182)
      close(point.x,p.direction*g.x)
      close(point.y,bed(g.x,g.z)+g.size*.671)
      close(point.z,g.z)
      const centre=new Vector3()
      for(let j=0;j<20;j++){
        pose(g.pick+(g.hit-g.pick)*j/20)
        const gap=centre.copy(point).distanceTo(uPads.value[1])
        assert.ok(gap<g.size&&gap>.61*g.size)
      }
      for(const time of [g.hit,g.hit+1,12,10.06,g.hit]){
        pose(time)
        atLip(g.rim,centre).applyMatrix3(uWhorl.value).multiplyScalar(uCase.value.w).add(uCase.value)
        close(point.x,p.direction*centre.x)
        close(point.y,centre.y)
        close(point.z,centre.z)
      }
    }
  }
})

test('the first grain clears the larval head as the opposite claw lets go',()=>{
  const centre=new Vector3(),point=new Vector3(),up=new Vector3(0,1,0),side=new Vector3(0,0,1)
  const {size,pick,hit}=grains[0]
  for(const seed of [...seeds,32,35])for(const power of powers){
    const {p,pose,uniforms:{uChest,uAttitude,uGrain,uPads}}=actor('caddisfly',seed,power)
    for(let i=0;i<60*(hit-pick);i++){
      const {look,nod}=pose(pick+i/60)
      centre.set(.136,.028,0).applyAxisAngle(side,nod).applyAxisAngle(up,-look)
      centre.x+=.206
      centre.applyMatrix3(uAttitude.value).multiplyScalar(p.size).add(uChest.value)
      point.copy(uGrain.value[0])
      assert.ok(point.distanceTo(centre)>.186*p.size+size)
      if(i===0)assert.ok(point.distanceTo(uPads.value[0])<size)
      if(i===27)assert.ok(point.distanceTo(uPads.value[0])>.32)
    }
  }
})
