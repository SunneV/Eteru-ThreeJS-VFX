import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DataUtils,Group} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {defaultState} from '../src/api/state.js'
import {runtimeOf} from '../src/core/registry.js'
import {records} from '../src/packs/butterflies/list.js'
import {forms} from '../src/packs/butterflies/runtime.js'
import {outlines} from '../src/packs/butterflies/insect/outlines.js'
import {margin} from '../src/packs/butterflies/insect/margin.js'
import {beats,launchAt} from '../src/packs/butterflies/insect/beats.js'
import {rig} from '../src/packs/butterflies/insect/flight.js'
import {suite} from './lib/choreography.mjs'

const first=5092
suite({kind:'butterflies',first,term:'lepidoptera',count:16,records,forms,textureOwners:Object.keys(forms)})

// Sample both lobes at the same angles. Overlap is area weighted in the
// plane of each unfolded wing, independent of pigment and body markings.
function lobes(outline){
  const grid=margin(outline,{size:1,count:8,path:1,layout:1})
  const data=Array.from(grid.image.data,DataUtils.fromHalfFloat)
  grid.dispose()
  const areas=[]
  for(const k of [0,2]){
    let j=k
    for(let i=0;i<320;i++){
      const angle=Math.PI*(.5-i/319)
      while(j+4<data.length&&Math.atan2(data[j+1],data[j])>angle)j+=4
      areas.push(j>k&&j+4<data.length?data[j]**2+data[j+1]**2:0)
    }
  }
  return areas
}

test('forewing and hindwing contours distinguish every species in silhouette',()=>{
  const masks=[]
  assert.deepEqual(Object.keys(outlines).sort(),Object.keys(forms).sort())
  for(const [form,shape] of Object.entries(outlines)){
    const radii=lobes(shape)
    for(const [name,mask] of masks){
      let both=0,either=0
      for(const [i,d] of radii.entries()){
        both+=Math.min(mask[i],d)
        either+=Math.max(mask[i],d)
      }
      assert.ok(both/either<.9,form+' vs '+name+' overlap '+both/either)
    }
    masks.push([form,radii])
  }
})

test('the uploaded half-float margins never fold back over the hinge',()=>{
  for(const [form,shape] of Object.entries(outlines)){
    for(const seed of [0,1,7,11,12,16,19,47,94,142,411,4294967295]){
      const map=margin(shape,forms[form].plan(seed))
      const p=Array.from(map.image.data,DataUtils.fromHalfFloat)
      map.dispose()
      for(let j=4;j<p.length;j+=2){
        if(!(p[j-4]*p[j+1]<p[j-3]*p[j]))assert.fail(form+' folded at '+j+' seed '+seed)
      }
    }
  }
})

test('flight origins and downstrokes line up with the two world contacts',()=>{
  for(const record of records){
    const {form,birth,origin,hit,height,duration}=record
    for(const seed of [0,11,13,45629,4294967295]){
      const own=forms[form].plan(seed)
      const {follow,uniforms}=rig({record,own,duration,recipe:{seed,variant:records.indexOf(record)}},outlines[form])
      const p=[0,0,0]
      for(const [t,h] of [[birth,origin],[hit,height]]){
        follow(t,p)
        const error=Math.hypot(p[0],p[1]-h,p[2])
        assert.ok(error<.012,form+' missed by '+error)
      }
      for(const k of ['uRoute','uMargin','flapMap'])uniforms[k].value.dispose()
    }
  }
})

test('the coiled forewings lead the hindwings, the rim lags the shoulder and the first stroke lifts the body',()=>{
  for(const [variant,record] of records.entries()){
    const {form,birth,duration}=record
    for(const seed of [0,11,12,47,4294967295]){
      const own=forms[form].plan(seed),recipe={seed,variant},s={own,recipe,record,duration}
      const {uniforms}=rig(s,outlines[form])
      const {width:n,height,data}=uniforms.uRoute.value.image
      const {width:frames,data:hinges}=uniforms.flapMap.value.image
      const step=(height-2)/4,tag=form+' '+seed
      const at=(row,t,lane)=>DataUtils.fromHalfFloat(data[(row*n+Math.round(t*60))*4+lane])
      const launch=launchAt(record,own)
      const [beat]=beats(s).strokes
      assert.equal(beat[0],launch,tag)
      assert.ok(at(0,launch+.21,1)-at(0,launch,1)>.32,tag+' lift')
      const delays=[]
      for(let wing=0;wing<4;wing++){
        const root=2+wing*step,tip=root+step-1
        const hinge=t=>DataUtils.fromHalfFloat(hinges[(wing*2*frames+Math.round(t/duration*(frames-1)))*4])
        assert.ok(hinge(launch-.21)-hinge(launch+.04)>.72,tag+' pressure stroke')
        assert.ok(at(tip,birth+.115,1)>.67&&at(tip,birth+.115,2)<.07,tag+' wrap')
        let lag=0,bend=0,last=0,halfway
        for(let f=Math.round(birth*60);f<=(launch+.3)*60;f++){
          const t=f/60,open=at(tip,t,2)
          assert.ok(open>=last-.001&&open-last<.14,tag+' discontinuous tip at '+t)
          if(open>=.5&&halfway===undefined)halfway=t
          lag=Math.max(lag,at(root,t,2)-open)
          bend=Math.max(bend,Math.abs(at(tip,t,3)))
          last=open
        }
        assert.ok(lag>.24&&at(tip,launch,2)>.98,tag+' unfurl')
        assert.ok(bend>.009&&bend<.23,tag+' elastic response')
        delays.push(halfway)
      }
      assert.ok(Math.max(...delays.slice(0,2))<Math.min(...delays.slice(2)),tag+' rear pair')
      for(const k of ['uRoute','uMargin','flapMap'])uniforms[k].value.dispose()
    }
  }
})

test('sixteen different wing rhythms preserve the contact and key order',()=>{
  for(const seed of [0,1,2,7,11,12,33,99,133,256,4294967295]){
    const patterns=new Set()
    for(const [variant,record] of records.entries()){
      const own=forms[record.form].plan(seed)
      const {strokes,keys}=beats({own,record,recipe:{seed,variant}})
      assert.ok(keys.every(([t,a],i)=>Number.isFinite(t+a)&&(!i||t>keys[i-1][0])),record.form)
      const strongest=strokes.reduce((a,b)=>a[2]>b[2]?a:b)
      assert.equal(strongest[0],record.hit)
      patterns.add(strokes.map(([t])=>Math.round((t-record.hit)*1000)).join(','))
    }
    assert.equal(patterns.size,records.length)
  }
})

test('release follows the last wing beat and gives even the last scale time to land',()=>{
  const holds=new Set()
  for(const [variant,record] of records.entries()){
    const {form,hit,shed,home}=record
    // The latest erosion sample leaves at 0.917 * 1.05 + 0.219 / 2.
    // Arrivals vary by 90 ms and the shortest return path takes 230 ms.
    assert.ok(home-.09-(shed+.917*1.05+.219/2)>=.23,form)
    holds.add(Math.round((shed-hit)*1000))
    for(const seed of [0,11,12,4294967295]){
      const {strokes}=beats({own:forms[form].plan(seed),record,recipe:{seed,variant}})
      assert.ok(strokes.at(-1)[0]<shed+.17,form)
    }
  }
  assert.ok(holds.size>records.length/2)
})

test('each habitat catches its own scales and stays within the environment budget',()=>{
  const {render}=runtimeOf('butterflies')
  for(const [variant,{form,home,birth,hit,shed}] of records.entries()){
    const root=new Group(),state={...defaultState(first+variant),seed:11,lod:0,density:1}
    const tick=render(root,state),dust:RenderNode=root.getObjectByName('Scales carried on the downstroke')
    const body=root.getObjectByName('Thorax and articulated limbs'),wings=root.getObjectByName('Four hinged wings')
    const skip=new Set([dust,body,wings])
    assert.ok(forms[form].world.landing.includes('vec3 landing('),form)
    const {trait}=dust.geometry.attributes
    const slots=new Set()
    for(let i=0;i<trait.count;i++)if(trait.getW(i)>=0)slots.add(trait.getW(i))
    assert.equal(slots.size,forms[form].plan(state.seed).count)
    const scene=[]
    root.traverse((m:RenderNode)=>{if(m.isMesh&&!skip.has(m))scene.push(m.geometry)})
    const cost=scene.reduce((n,g)=>n+g.attributes.position.count*(Number.isFinite(g.instanceCount)?g.instanceCount:1),0)
    assert.ok(scene.length>0&&scene.length<=8&&cost<=85000,form+' cost '+cost)
    for(const [t,bird,scale] of [[0,false,false],[hit,true,true],[home+.31,false,false],
      [shed,true,true],[birth+.24,true,false],[0,false,false]]){
      tick(t)
      assert.deepEqual([body.visible,wings.visible,dust.visible],[bird,bird,scale],form+' @ '+t)
    }
    tick.dispose()
    disposeTree(root)
  }
})
