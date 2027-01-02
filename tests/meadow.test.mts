import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {departure,release as pinch} from '../src/packs/meadow/lens.js'
import {Group} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {defaultState} from '../src/api/state.js'
import {impactTrack,teeth} from '../src/packs/meadow/crown.js'
import {versionsOf} from '../src/catalog/versions.js'
import {records,bloom,dew} from '../src/packs/meadow/list.js'
import meadow,{forms} from '../src/packs/meadow/runtime.js'
import {beadSeats,release} from '../src/shared/meadow/blade/release.js'
import {departures,falling} from '../src/shared/meadow/cornflower/release.js'
import {suite} from './lib/choreography.mjs'

suite({kind:'meadow',term:'meadowflora',count:2,records,forms,textureOwners:[]})

test('both plants are independent first editions',()=>{
  records.forEach(({id})=>assert.deepEqual(versionsOf(id),[1]))
})

const seeds=[0,7,11,45,5192,5193,4294967295]
test('dew sits inside the blade and adjacent beads stay separate before release',()=>{
  for(const seed of [...seeds,...Array.from({length:64},(_,i)=>781*i)]){
    for(const count of dew.seed.count){
      const droplets=beadSeats(seed,count)
      assert.equal(droplets.length,count)
      for(const [i,dot] of droplets.entries()){
        assert.ok(dot.u>.06&&dot.u<.94&&Math.abs(dot.v)<1)
        for(let j=0;j<i;j++){
          const other=droplets[j]
          if(dot.v*other.v>0){
            assert.ok(5.17*Math.abs(dot.u-other.u)>1.08*(dot.radius+other.radius))
          }
        }
      }
    }
  }
})

test('capillary hold keeps dew on a weakly moving leaf, strong recoil releases it in waves',()=>{
  const {plan,bounce}=forms.dewleaf
  for(const seed of seeds){
    const p=plan(seed)
    const emitted=power=>release(beadSeats(seed,p.count),bounce(p,power),dew.hit).filter(d=>d.speed)
    const light=emitted(.4),heavy=emitted(1.6)
    assert.ok(heavy.length>light.length)
    assert.ok(heavy.every(d=>d.leave>dew.hit+.13&&d.leave<dew.hit+.4&&d.speed>0))
    assert.ok(new Set(heavy.map(d=>d.leave)).size>=3)
  }
  const motion=()=>({stem:0,curl:0})
  assert.ok(release(beadSeats(0,20),motion,0).every(d=>d.speed===0))
})

test('the gust bows the stem before release and pollen leaves on the return stroke',()=>{
  const {plan,oscillation}=forms.cornflower
  for(const seed of seeds){
    const p=plan(seed),a=oscillation(p,.4),b=oscillation(p,1.6)
    const at=bloom.hit-.062
    assert.ok((a(at,{}).lean-b(at,{}).lean)*p.direction>.1)
    assert.ok(b(at,{}).stem<a(at,{}).stem-.12)
    assert.ok(b(at+.16,{}).stem>b(at,{}).stem+.12)
  }
})

test('three outer petals keep their own release pose through gusts, seeks and detail changes',()=>{
  const {plan,oscillation}=forms.cornflower
  for(const seed of seeds){
    const own=plan(seed),{duration}=bloom,sample=oscillation(own,1),uniforms:Record<string,import('three').IUniform>={}
    const exits=departures(own,duration)
    const mark=falling({own,duration,uniforms},sample,2.05,1)
    assert.equal(new Set(exits.map(e=>e.index)).size,3)
    const frames=uniforms.uPeelPose.value
    exits.forEach(({index,time},i)=>{
      assert.ok(index>=0&&index<own.count)
      assert.ok(!i||time-exits[i-1].time>.213)
      assert.equal(mark(index,.31),i+2)
      assert.equal(mark(index+own.count,.31),.31)
      const frame=sample(time,{})
      assert.equal(frames[i].x,2.05+frame.stem)
      assert.equal(frames[i].w,frame.lean)
      sample(.15,{})
      assert.equal(frames[i].y,frame.slopeX*own.direction)
    })
  }
})

test('the water carries its pre-release velocity, independently of tip recoil and playback order',()=>{
  const {plan,bounce}=forms.dewleaf
  for(const seed of seeds)for(const power of [.4,1,1.6]){
    const own=plan(seed),sample=bounce(own,power),t=dew.hit+pinch
    const a=sample(t-.004,{}),b=sample(t,{})
    const lift=departure(sample,own.direction)
    const speed=((b.stem-a.stem)*(1+.274*Math.abs(lift.x))+.718*(b.curl-a.curl))/.004
    assert.ok(Math.abs(speed-lift.w)<1e-10)
    assert.ok(lift.x*own.direction>2.49&&lift.y>0)
    const impulse=impactTrack({hit:dew.hit,power,own},sample)
    assert.equal(impulse.w,Math.sqrt(power))
    sample(dew.duration,{})
    assert.deepEqual(departure(sample,own.direction),lift)
    assert.deepEqual(impactTrack({hit:dew.hit,power,own},sample),impulse)
  }
})

test('every splash crest sheds a seeded drop in all three levels of detail',()=>{
  function layout(seed,lod){
    const group=new Group()
    try{
      const tick=meadow.kinds[0].render(group,{...defaultState(dew.id),seed,lod})
      tick(dew.hit+.07)
      const spray:RenderNode=group.getObjectByName('Rain · two impacts and eleven fans of spray')
      const {seat,trait}=spray.geometry.attributes
      const phase=spray.material.uniforms.uImpact.value.z
      assert.equal(seat.count,2+teeth*[4,2,1][lod])
      const leaders=[]
      for(let i=2;i<seat.count;i++){
        const a=trait.getX(i),delay=seat.getY(i)
        assert.ok(delay>0&&delay<.15)
        assert.equal(seat.getW(i),Math.fround(dew.hit))
        if(i>=2+teeth)continue
        assert.ok(Math.cos(teeth*a-phase)>.99999)
        assert.ok(trait.getY(i)*Math.cos(a)+trait.getW(i)*Math.sin(a)>0)
        leaders.push([a,delay,seat.getZ(i),trait.getZ(i)])
      }
      assert.equal(new Set(leaders.map(([,delay])=>delay)).size,teeth)
      return leaders
    }finally{disposeTree(group)}
  }
  for(const seed of seeds){
    const full=layout(seed,0)
    for(const lod of [1,2])assert.deepEqual(layout(seed,lod),full)
  }
})

test('airborne rain is drawn only around each impact, even on a seek back through the crown',()=>{
  const group=new Group()
  try{
    const tick=meadow.kinds[0].render(group,defaultState(dew.id))
    const drops=group.getObjectByName('Rain · two impacts and eleven fans of spray')
    const crown=group.getObjectByName('Rain · fluted crown at the midrib')
    const visible=t=>{
      tick(t)
      return [drops,crown].map((mesh:RenderNode)=>mesh.geometry.drawRange.count>0)
    }
    assert.deepEqual(visible(.7),[false,false])
    assert.deepEqual(visible(dew.echoes[0][0]),[true,false])
    assert.deepEqual(visible(dew.hit+.083),[true,true])
    assert.deepEqual(visible(dew.hit+.44),[true,false])
    assert.deepEqual(visible(dew.hit+1.32),[false,false])
    assert.deepEqual(visible(dew.hit+.083),[true,true])
  }finally{disposeTree(group)}
})

test('the midrib sinks before the tip, then lifts the dew off the margins',()=>{
  const {plan,bounce}=forms.dewleaf
  for(const seed of seeds){
    const p=plan(seed),a=bounce(p,.4),b=bounce(p,1.6)
    const at=dew.hit
    assert.equal(a(0,{}).reach,0)
    assert.equal(b(dew.duration,{}).reach,0)
    assert.ok(b(at+.113,{}).stem<a(at+.113,{}).stem-.31)
    assert.ok(b(at+.228,{}).curl<b(at+.113,{}).curl-.08)
    for(const run of [a,b]){
      const after=run(at+.254,{}),before=run(at+.201,{})
      assert.ok(after.stem>before.stem)
      assert.ok(after.reach===1&&before.reach===1)
    }
  }
})
