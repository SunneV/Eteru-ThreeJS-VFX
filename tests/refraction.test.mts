import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {runtimeOf} from '../src/core/registry.js'
import {defaultState} from '../src/api/state.js'
import {records} from '../src/packs/refraction/list.js'
import {forms} from '../src/packs/refraction/runtime.js'
import {bite,bout,clash,counter,disarm,release,samplesPerSecond,target} from '../src/packs/refraction/cuts/sunParry/motion.js'
import {suite} from './lib/choreography.mjs'

const first=5067
suite({kind:'refraction',term:'gamedev-ai',first,count:25,records,forms,textureOwners:['sunParry']})

test('Amber Cascade rebounds from the field and clears the capsule shoulder',()=>{
  const {render}=runtimeOf('refraction')
  const {plan}=forms.amberCascade
  const index=records.findIndex(r=>r.form==='amberCascade')
  // These seeds once put the return trajectory up to 44 mm inside the capsule.
  for(const seed of [7,10,50]){
    const {size,path,direction,layout}=plan(seed)
    assert.equal(layout,2)
    const c=Math.cos(.35*path),s=direction*Math.sin(.35*path)
    const distance=(x,y,z)=>{
      const u=(x*c+z*s)/size
      return Math.hypot(Math.max(0,Math.abs(u)-.62),y-1.55,z*c-x*s)-1
    }
    const root=new Group(),tick=render(root,{...defaultState(first+index),seed,lod:0,density:.18})
    const {seat,trait}=(root.getObjectByName('Reflected coals') as RenderNode).geometry.attributes
    assert.ok(seat.count>771)
    for(let i=0;i<seat.count;i++){
      const [x,y,z]=seat.array.subarray(i*4,i*4+3),[vx,vy,vz]=trait.array.subarray(i*4,i*4+3)
      assert.ok(Math.abs(distance(x,y,z))<.000005,'the contact lies on the surface')
      const flight=(vy+Math.sqrt(vy*vy+19.6*(y-.038)))/9.8
      for(let j=1;j<=20;j++){
        const t=flight*j/20,drag=(1-Math.exp(-1.63*t))/1.63
        assert.ok(distance(x+vx*drag,y+vy*t-4.9*t*t,z+vz*drag)>=-.001,seed+' / '+i)
      }
    }
    tick.dispose()
    disposeTree(root)
  }
})

const riposte=records.find(r=>r.form==='sunParry')
const sample=(track,t,red)=>{
  const row=red?2:0
  const i=4*(track.count*row+Math.round(t*samplesPerSecond))
  return track.data.subarray(i,i+4)
}

test('the sliding bind meets both blade ridges, then the counter disarms the attacker',()=>{
  const plan=forms.sunParry.plan
  for(const seed of [0,1,2,7,10,11,12,17,29,1000,4294967295]){
    const track=bout(plan(seed),riposte.duration)
    for(const red of [false,true]){
      for(let f=Math.round(clash*samplesPerSecond);f<=Math.round(release*samplesPerSecond);f++){
        const t=f/samplesPerSecond
        const u=(t-clash)/(release-clash),k=1-(1-u)**2
        const reach=red?1.32+.41*k:1.28-.61*k
        checkRidge(sample(track,t,red),bite(t),reach,red)
      }
      const root=sample(track,counter,red)
      checkRidge(root,target,red?1.58:2.98,red)
      // The stop belongs to both weapons. Neither drifts before the throw.
      assert.deepEqual(root,sample(track,disarm,red))
      const [x,y,z,angle]=root
      const [px,py,pz]=sample(track,counter-.015,red)
      assert.ok(Math.hypot(x-px,y-py,z-pz)>.08)
      const later=sample(track,disarm+.175,red)
      if(red)assert.ok(later[3]-angle>1.3&&later[2]<z)
      else assert.ok(later[3]>angle&&later[2]>z)
    }
  }
  function checkRidge([x,y,z,angle],[a,b,c]:readonly number[],reach,red){
    const d=Math.hypot(x+reach*Math.sin(angle)-a,y+reach*Math.cos(angle)-b,z+(red?.057:-.057)-c)
    assert.ok(d<1e-6,'blades apart by '+d)
  }
})

test('the thrown sword lands after the riposte and bounces on its actual support points',()=>{
  const plan=forms.sunParry.plan
  for(let i=0;i<40;i++){
    const seed=(i*4229)>>>0
    const track=bout(plan(seed),riposte.duration)
    const [ground,skip]=track.impacts
    assert.ok(ground&&skip&&ground[3]>disarm+.4&&skip[3]>ground[3]+.15&&skip[3]<riposte.duration)
    for(const [x,y,z,t] of [ground,skip]){
      const nearest=sample(track,t,true)
      const [cx,cy,cz,a]=nearest
      // Only a point on the moving hull can send sparks off the floor.
      const along=(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)
      const across=(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a)
      assert.ok(along>=-1.18&&along<=3.17&&Math.abs(across)<.95&&Math.abs(cz-z)<.03)
      assert.equal(y,.032)
    }
    for(let f=Math.ceil(disarm*samplesPerSecond);f<track.count;f++){
      const [,y,,angle]=sample(track,f/samplesPerSecond,true)
      const c=Math.cos(angle)
      const height=Math.min(y+3.12*c,y-1.13*c,y+.45*c-.88*Math.abs(Math.sin(angle)))
      if(!(height>.022))assert.fail('support crossed floor at '+f+' for '+seed)
    }
  }
})

test('Slag Comet keeps the descent and crater layers on their own clocks when seeking',()=>{
  const idx=records.findIndex(r=>r.form==='slagComet'),{hit,duration}=records[idx]
  const root=new Group()
  const tick=runtimeOf('refraction').render(root,{...defaultState(first+idx),seed:11,lod:0})
  const names=['Falling iron','Shearing flame','Shed sparks','Crater sparks','Smoke of the crater']
  const active=obj=>obj.visible&&(!obj.parent||active(obj.parent))
  function layers(t){
    tick(t)
    return names.filter(name=>active(root.getObjectByName(name)))
  }
  try{
    assert.deepEqual(layers(hit-.1),names.slice(0,3))
    assert.deepEqual(layers(hit+.45),names.slice(2,4))
    assert.deepEqual(layers(hit+1.6),names.slice(3))
    assert.deepEqual(layers(duration-.2),names.slice(4))
    assert.deepEqual(layers(duration-.04),[])
    assert.deepEqual(layers(hit-.1),names.slice(0,3))
    assert.deepEqual(layers(hit+1.6),names.slice(3))
  }finally{
    tick.dispose()
    disposeTree(root)
  }
})
