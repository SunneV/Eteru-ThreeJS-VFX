import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Line3,Vector3} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {play} from '../src/core/choreography/stage.js'
import {varyStage} from '../src/core/choreography/variation.js'
import {scores,cues} from '../src/packs/insects/veils/scores.js'
import {stages} from '../src/packs/insects/veils/stages.js'
import {buildsOf} from '../src/packs/insects/veils/anatomy.js'
import {flight} from '../src/packs/insects/veils/motion.js'
import {rig,mandibles} from '../src/packs/insects/veils/rig.js'

function specimen(record,seed,lod,power,check){
  const stage=stages[record.form],group=new Group(),p=stage.plan(seed)
  const recipe={...record,seed,lod,hitPower:power}
  const tick=play(group,recipe,record,s=>stage.default(varyStage(s,p)))
  const mesh=part=>group.children.find(m=>m.name.includes(part))
  try{check(p,mesh,tick)}
  finally{tick.dispose();disposeTree(group)}
}

function within(v,a,b,label){
  assert.ok(v>=a&&v<=b,label+' was '+v+', expected '+a+'…'+b)
}
function world(out,u){
  return out.applyMatrix3(u.uAttitude.value).multiplyScalar(u.uChest.value.w).add(u.uChest.value)
}

// Measure the finished model, including the appendages in total length.
// Anax has contiguous eyes. Calopteryx has a wide interocular gap.
function proportions(mesh,form){
  const {position,part}=mesh('compound eyes').geometry.attributes
  let front=-Infinity,rear=Infinity,half=0,space=Infinity,start=-Infinity,end=Infinity
  const rings=new Set(),plates=new Set()
  for(let i=0;i<position.count;i++){
    const tag=Math.floor(part.getX(i)),x=position.getX(i),z=Math.abs(position.getZ(i))
    if(tag===3||tag===6)front=Math.max(x,front)
    if(part.getX(i)>2.125&&part.getX(i)<2.5){
      const socket=(x<0?2:0)+(position.getZ(i)>0?1:0)
      plates.add(socket+part.getX(i)%1)
    }
    if(tag===20)rear=Math.min(x,rear)
    if(tag===4){half=Math.max(z,half);space=Math.min(z,space)}
    if(tag>=10&&tag<20){
      start=Math.max(start,x)
      end=Math.min(end,x)
      rings.add(tag)
    }
  }
  assert.equal(rings.size,10)
  assert.equal(plates.size,8,'two rocking plates at each of the four wing sockets')
  const total=front-rear,anax=form==='emperor'
  within((start-end)/total,anax?.71:.72,anax?.76:.79,'abdomen / length')
  within(2*half/total,.12,.17,'eye span / length')
  within(space,anax?0:.085,anax?.002:.114,'half eye gap')
  const hind=mesh('hinged membranes').geometry.attributes.seat.getZ(2)
  within(hind/total,.57,anax?.69:.72,'hindwing / length')
}

// Below S10 a male emperor has one central epiproct. In the damselfly
// a pair of opposed lower branches leaves the midline open.
function claspers(mesh,form,plan){
  const {position,part}=mesh('compound eyes').geometry.attributes
  const {base,length}=buildsOf[form],root=base-length*plan.length
  let upper=0,lower=0,space=Infinity,left=0,right=0
  for(let i=0;i<position.count;i++){
    if(part.getX(i)<20)continue
    const x=root-position.getX(i),z=position.getZ(i)
    if(position.getY(i)>-.021){
      upper=Math.max(upper,x)
    }else if(x>.013){
      lower=Math.max(lower,x)
      space=Math.min(space,Math.abs(z))
      left=Math.min(left,z)
      right=Math.max(right,z)
    }
  }
  assert.ok(left<-.012&&right>.012,'both sides of the lower silhouette')
  if(form==='emperor'){
    within(space,0,.001,'central epiproct')
    within(lower/upper,.25,.34,'inferior to superior length')
  }else within(space,.009,.031,'gap between the paired appendages')
}

for(const record of scores){
  const {form,id}=record
  test(form+' retains its proportions and attaches each spar to its own socket across detail levels',()=>{
    for(const seed of [0,11,id,4294967295])for(const lod of [0,1,2]){
      specimen(record,seed,lod,1,(p,mesh,tick)=>{
        if(form!=='lacewing'){
          proportions(mesh,form)
          claspers(mesh,form,p)
        }
        const film=mesh('hinged membranes'),ribs=mesh('raised costa')
        tick(cues[form].lift+.04)
        for(const [surface,n] of [[film,4],[ribs,8]]){
          const {seat,trait}=surface.geometry.attributes
          assert.equal(seat.count,n)
          assert.equal(trait.count,n)
          for(let i=0;i<n;i++){
            const k=i%4,h=k>>1,{hinge,span}=buildsOf[form]
            assert.equal(seat.getW(i),k)
            assert.equal(seat.getY(i),h)
            assert.equal(seat.getX(i),k%2?1:-1)
            assert.equal(seat.getZ(i),Math.fround(span[h]*p.span))
            assert.equal(trait.getW(i),i>>2)
            assert.ok(new Vector3().fromBufferAttribute(trait,i).distanceTo(new Vector3(...hinge[h]))<1e-6)
          }
          for(const key of ['uAxis','uBend']){
            const u=surface.material.uniforms[key].value
            assert.equal(u.length,4)
            assert.equal(u,film.material.uniforms[key].value)
            assert.ok(u.every(a=>a.toArray().every(Number.isFinite)))
          }
        }
      })
    }
  })

  test(form+' preserves all four links per leg and casts contact shadows from the live toes',()=>{
    for(const seed of [0,11,id,4294967295])for(const power of [.4,1.6]){
      const p=stages[form].plan(seed)
      const {uniforms:u,pose}=rig(form,p,flight(form,p,power))
      const bones=u.uBones.value,point=new Vector3()
      const past=Array.from({length:6},()=>new Vector3())
      const lengths=[]
      let deviation=0,step=0,error=0
      for(let j=0;j<cues[form].end*120;j++){
        pose(j/120)
        for(let i=0;i<6;i++){
          const base=i*5
          for(let k=base;k<base+4;k++){
            const size=bones[k].distanceTo(bones[k+1])
            lengths[k]??=size
            deviation=Math.max(deviation,Math.abs(size-lengths[k]))
          }
          if(j)step=Math.max(step,past[i].distanceTo(bones[base+1]))
          past[i].copy(bones[base+1])
          const toe=world(point.copy(bones[base+4]),u)
          error=Math.max(error,toe.distanceTo(u.uPads.value[i]))
        }
      }
      within(deviation,0,1e-5,'bone length drift')
      within(step,0,.104,'knee travel in 1/120 s')
      within(error,0,1e-6,'pad drift')
    }
  })
}

test('the lacewing carries each elbow past the neighbouring shin without dragging the folded legs together',()=>{
  const line=new Line3(),point=new Vector3()
  for(const seed of [0,11,189,5207,16016,4294967295])for(const load of [.4,1.6]){
    const p=stages.lacewing.plan(seed)
    const {pose,uniforms:{uBones}}=rig('lacewing',p,flight('lacewing',p,load))
    let pass=Infinity,clear=Infinity
    for(let i=0;i<120*10;i++){
      pose(i/120)
      const b=uBones.value
      for(const side of [0,5]){
        line.set(b[side+11],b[side+12])
        line.closestPointToPoint(b[side+1],true,point)
        pass=Math.min(pass,point.distanceTo(b[side+1]))
        line.set(b[side+10],b[side+11])
        line.closestPointToPoint(b[side+20],true,point)
        clear=Math.min(clear,point.distanceTo(b[side+20]))
      }
    }
    assert.ok(pass>.067&&clear>.063,'seed '+seed+' clearance '+pass+' / '+clear)
  }
})

test('the rear wings shelter first and spread last, with elastic recovery outboard',()=>{
  for(const form of ['demoiselle','lacewing'])for(const power of [.4,1.6]){
    const p=stages[form].plan(11),lace=form==='lacewing'
    const {pose,uniforms:{uBend}}=rig(form,p,flight(form,p,power))
    function lag(start,opening){
      const cross=[],tips=uBend.value
      let peak=0
      for(let i=0;i<710;i++){
        pose(start+i/1000)
        for(let pair=0;pair<2;pair++){
          const tip=tips[2*pair]
          if(opening?tip.w<.5:tip.w>.5)cross[pair]??=i
          peak=Math.max(peak,Math.abs(tip.z))
        }
      }
      assert.ok(peak>.035)
      return cross[1]-cross[0]
    }
    within(lag(lace?2.31:5.2,false),-65,-13,'closing lag (ms)')
    within(lag(lace?7.05:4.46,true),13,65,'opening lag (ms)')
  }
})

test('the emperor carries the catch from the middle tarsi to the turning head, even when seeking',()=>{
  const record=scores.find(r=>r.form==='emperor')
  for(const seed of [0,11,5204,4294967295])for(const power of [.4,1.6]){
    specimen(record,seed,2,power,(p,mesh,tick)=>{
      const sample=flight('emperor',p,power)
      const u=mesh('single catch').material.uniforms
      const point=new Vector3()
      assert.ok(sample(cues.emperor.lift+.052,{}).beat<.45)
      for(const dt of [.41,0,.22,.415,.245,.44]){
        const t=record.hit+dt
        tick(t)
        if(dt>.4)mandibles(sample(t,{}),point,1)
        else point.copy(u.uBones.value[14]).lerp(u.uBones.value[19],.5)
        within(world(point,u).distanceTo(u.uCaught.value),0,1e-6,'midge separation')
      }
    })
  }
})
