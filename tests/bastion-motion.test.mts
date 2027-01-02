import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {Group} from 'three'
import '../src/runtime.js'
import {disposeTree} from '../src/core/dispose.js'
import {motionAt,autoShot} from '../src/engine/director.js'
import {bastionCatalog} from '../src/packs/bastion/catalog.js'
import {bastion} from '../src/packs/bastion/renderer.js'
import {barrierContacts} from '../src/packs/bastion/contacts.js'
import {barrierTime,lanceAt,pulsePattern} from '../src/packs/bastion/pulse.js'
import {bastionPick,drawBarrier} from '../src/packs/bastion/flat.js'
import {createRenderer} from '../mcp/render/browser.mjs'
import {judge} from '../mcp/look.mjs'
import {cutNormal,fractureOf} from '../src/packs/bastion/fracture.js'
import {featherCount,ravenPoint} from '../src/packs/bastion/raven.js'
import {get,settings,edit} from '../src/api/index.js'

const barriers=bastionCatalog()
const state=(variant,shieldMode,extra={})=>({...barriers[variant],style:'cinematic',
  seed:901,rate:1,density:1,lod:0,shieldMode,viewMode:'cinema',shot:'auto',...extra})
const mesh=(g,name)=>g.getObjectByName(name)
const sample=(r,fn)=>{
  const g=new Group()
  try{return fn(g,bastion(g,r))}finally{disposeTree(g)}
}

test('all forty powered barriers carry seeded light in a fixed frame and seek back to the same phase',()=>{
  assert.equal(barriers.length,40)
  for(const entry of barriers){
    const s=state(entry.variant,entry.shieldMode)
    assert.equal(s.shieldMode,'powered')
    assert.equal(autoShot(s),'fixed')
    assert.deepEqual(motionAt(s,.1),motionAt(s,1.9))
    sample(s,(g,tick)=>{
      const skin=mesh(g,'Rigid contact surface'),u=skin.material.uniforms
      assert.equal(mesh(g,'Converging lance'),undefined)
      const points=skin.geometry.attributes.position.array.slice()
      tick(0)
      const first=u.clock.value
      tick(.23*s.duration,30,-15)
      assert.notEqual(u.clock.value,first)
      assert.deepEqual(u.pulse.value.toArray(),pulsePattern(s))
      assert.notDeepEqual(u.pulse.value.toArray(),pulsePattern({...s,seed:902}))
      assert.deepEqual(skin.geometry.attributes.position.array,points)
      tick(s.duration)
      assert.equal(u.clock.value,first)
      assert.equal(u.force.value,0)
    })
  }
})

test('absorption pulls toward the picked surface without spawning outward shards or damaging the field',()=>{
  for(const lod of [0,3]){
    const s=state(3,'absorb',{lod,impactX:.28,impactY:-.14})
    const [pick,at]=bastionPick.aim(s,.28,-.14,[.28,-.14,-2.62])
    assert.equal(pick.shieldMode,'absorb')
    assert.equal(pick.impactZ,-2.62)
    assert.equal(barrierContacts(s)[0].at,at)
    const site=mode=>sample({...s,shieldMode:mode},g=>mesh(g,'Rigid contact surface').material.uniforms.site.value.toArray())
    assert.deepEqual(site('absorb'),site('impact'))
    assert.ok(site('absorb')[2]>1)
    sample(s,(g,tick)=>{
      const charge=mesh(g,'Inward charge'),lance=mesh(g,'Converging lance')
      assert.equal(mesh(g,'Refractive spall'),undefined)
      assert.equal(mesh(g,'Compression shell'),undefined)
      tick(0)
      assert.equal(charge.visible,false)
      tick(s.duration*.36+.41)
      assert.equal(lance.visible,false)
      assert.equal(charge.visible,true)
      assert.equal(charge.material.uniforms.crack.value,0)
      tick(s.duration*.9)
      assert.equal(charge.visible,false)
      tick(s.duration*.36+.41)
      assert.equal(charge.visible,true)
    })
  }
})

test('only a breach carries the lance and head past the contact, with an independent fade for fragments',()=>{
  assert.ok(lanceAt(-.5,true)>0)
  assert.equal(lanceAt(0,true),0)
  for(const mode of ['break','impact','absorb']){
    const s=state(2,mode)
    sample(s,(g,tick)=>{
      tick(.36*s.duration+.5)
      const lance=mesh(g,'Converging lance'),head=mesh(g,'Helical lance head')
      const distance=lance.material.uniforms.approachOffset
      assert.equal(head.material.uniforms.approachOffset,distance)
      assert.equal(distance.value<0,mode==='break')
      assert.equal(lance.visible,mode==='break')
      assert.equal(head.visible,mode==='break')
      if(mode!=='absorb')assert.equal(mesh(g,'Impact streaks').visible,true)
      tick(.36*s.duration+1.6)
      assert.equal(lance.visible,false)
    })
  }
  for(const mode of ['impact','absorb','break']){
    sample(state(0,mode,{force:0}),g=>assert.equal(mesh(g,'Converging lance'),undefined))
    sample(state(0,mode,{spall:0}),g=>{
      assert.equal(mesh(g,'Impact streaks'),undefined)
      assert.equal(mesh(g,'Inward charge'),undefined)
    })
  }
})

test('all shapes split around the selected site or implode into it, while old documents keep the breach',()=>{
  assert.equal(fractureOf({shieldMode:'break'}),'burst')
  assert.equal(fractureOf({shieldMode:'break',wardBreak:'unknown'}),'burst')
  assert.equal(fractureOf({shieldMode:'powered',wardBreak:'implode'}),'none')
  for(const entry of barriers){
    assert.equal(entry.wardBreak,'burst')
    for(const wardBreak of ['cleave','implode']){
      const s=state(entry.variant,'break',{lod:entry.variant%4,wardBreak,impactX:.23,impactY:-.14})
      sample(s,(group,tick)=>{
        const skin=mesh(group,'Rigid contact surface')
        const second=mesh(group,'Separated half')
        const lance=mesh(group,'Converging lance')
        const u=skin.material.uniforms
        tick(.46*s.duration)
        assert.equal(lance.visible,false)
        assert.equal(lance.material.uniforms.approachOffset.value,0)
        if(wardBreak==='cleave'){
          const right=second.material.uniforms
          assert.equal(second.geometry,skin.geometry)
          assert.equal(second.userData.pickShield,false)
          assert.equal(right.cutNormal,u.cutNormal)
          assert.deepEqual(right.cutNormal.value.toArray(),cutNormal(s))
          assert.equal(Math.abs(right.cutSide.value),1)
          assert.equal(u.cutSide.value,-right.cutSide.value)
          assert.equal(right.site,u.site)
          assert.equal(right.fracture,u.fracture)
          assert.equal(u.fracture.value,0)
        }else{
          assert.equal(second,undefined)
          assert.equal(mesh(group,'Compression shell'),undefined)
          assert.equal(mesh(group,'Inward charge').visible,true)
          assert.ok(u.fracture.value>0)
        }
        const partial=u.fracture.value
        tick(s.duration)
        assert.equal(u.fracture.value,1)
        assert.equal(u.shine.value,0)
        tick(.46*s.duration)
        assert.equal(u.fracture.value,partial)
        assert.equal(u.shine.value,1)
      })
    }
  }
})

test('the three break styles survive document edits and playback',async()=>{
  for(const wardBreak of ['burst','implode','cleave']){
    const {doc,validation}=await edit(4507,{loop:false,render:{params:{shieldMode:'break',wardBreak}}})
    assert.equal(validation.ok,true)
    const {state:s}=await settings(doc)
    assert.equal(s.shieldMode,'break')
    assert.equal(s.wardBreak,wardBreak)
    assert.equal(s.loop,false)
  }
})

test('raven vanes are paired, tapered and rigid while their rim light progresses',()=>{
  assert.equal(featherCount,74)
  for(let i=0;i<featherCount/2;i++){
    const [x,y,z]=ravenPoint(.5,.46,i)
    assert.deepEqual(ravenPoint(.5,.46,i+featherCount/2),[-x,y,z])
    const span=v=>Math.hypot(...ravenPoint(0,v,i).map((a,j)=>a-ravenPoint(1,v,i)[j]))
    assert.ok(span(1)<.001&&span(.51)>.27)
  }
  const s=state(6,'powered')
  sample(s,(group,tick)=>{
    const pane=mesh(group,'Rigid contact surface')
    const {part,position}=pane.geometry.attributes
    assert.equal(new Set(part.array).size,featherCount)
    const first=position.array.slice()
    const orientation=group.rotation.clone()
    tick(.17*s.duration)
    const clock=pane.material.uniforms.clock.value
    tick(.73*s.duration,19,-37)
    assert.ok(group.rotation.equals(orientation))
    assert.deepEqual(position.array,first)
    assert.notEqual(pane.material.uniforms.clock.value,clock)
  })
})

test('both render paths share the build, strike and recovery clock and support a frozen still',()=>{
  const s=state(14,'raise')
  assert.equal(barrierTime(s,0).build,0)
  assert.equal(barrierTime(s,.44*s.duration).build,1)
  assert.equal(barrierTime(s,s.duration).build,0)
  const still=state(14,'still')
  assert.deepEqual(barrierTime(still,.5),barrierTime(still,3))
  const draw=(mode,time,wardBreak?,variant=2)=>{
    const coords=[]
    const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})},{
      get:(obj,key)=>obj[key]??((...args)=>{coords.push(...args)})
    })
    drawBarrier(ctx,state(variant,mode,{wardBreak}),time)
    assert.ok(coords.every(Number.isFinite))
    return coords
  }
  assert.deepEqual(draw('still',.1),draw('still',1.8))
  assert.notDeepEqual(draw('powered',.1),draw('powered',1.8))
  assert.notDeepEqual(draw('break',2.4),draw('absorb',2.4))
  assert.deepEqual(draw('absorb',2.4),draw('absorb',2.4))
  for(const v of [2,3,6,35]){
    const cut=draw('break',2.83,'cleave',v)
    const collapse=draw('break',2.83,'implode',v)
    assert.notDeepEqual(cut,collapse)
    assert.deepEqual(cut,draw('break',2.83,'cleave',v))
  }
})

const browserOptions={
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
}
function browser(t){
  const renderer=createRenderer({root:process.cwd(),profiles:process.env.VFX_BROWSER_PROFILES||path.resolve('build','bastion-profiles')})
  t.after(()=>renderer.close())
  return renderer
}

test('WebGL: layered glass keeps its colour and motion at a fixed camera and an arbitrary seed',browserOptions,async t=>{
  const renderer=browser(t)
  for(const id of [4503,4504,4507,4515,4536]){
    const {state:s}=await settings(await get(id),{})
    const times=[.13,.37,.13].map(f=>f*s.duration/(s.energy*s.rate))
    const render=seed=>renderer.render({settings:{...s,mood:'none',viewMode:'normal',seed},times,width:256,height:160,transparent:true})
    const [first,second,repeat]=await render(id)
    const [other]=await render(id+337)
    let visible=0,white=0,change=0,seedChange=0,replay=0
    for(let i=0;i<first.data.length;i+=4){
      const rgb=first.data.subarray(i,i+3)
      if(Math.max(...rgb)<55)continue
      visible++
      if(Math.min(...rgb)>248)white++
      for(let j=i;j<i+3;j++){
        change+=Math.abs(first.data[j]-second.data[j])
        seedChange+=Math.abs(first.data[j]-other.data[j])
        replay+=Math.abs(first.data[j]-repeat.data[j])
      }
    }
    const evidence=JSON.stringify({id,visible,white,change,seedChange,replay})
    assert.ok(visible>450&&white<.22*visible,evidence)
    assert.ok(change>visible*6&&seedChange>visible*6,evidence)
    assert.ok(replay<visible*2,evidence)
  }
})

test('WebGL: cut and collapse stay distinct on flat glass and feathered vanes when rewound',browserOptions,async t=>{
  const renderer=browser(t)
  for(const id of [4503,4507]){
    const {state:s}=await settings(await get(id))
    const times=[.535,.62,.535].map(f=>f*s.duration/(s.energy*s.rate))
    const draw=wardBreak=>renderer.render({settings:{...s,mood:'none',viewMode:'normal',
      shieldMode:'break',loop:false,wardBreak},times,width:256,height:160,transparent:true})
    const [cut,,again]=await draw('cleave')
    const [imploded]=await draw('implode')
    const count=f=>{
      let n=0
      for(let i=0;i<f.data.length;i+=4)if(Math.max(f.data[i],f.data[i+1],f.data[i+2])>56)n++
      return n
    }
    const a=count(cut),b=count(imploded)
    assert.ok(a>600&&b>120&&b<.9*a,JSON.stringify({id,a,b}))
    assert.ok(Math.abs(count(again)-a)<a*.02)
  }
})

test('WebGL: dense panels retain visible currents at thumbnail scale across different seeds',browserOptions,async t=>{
  const renderer=browser(t)
  for(const id of [4511,4513,4515,4523,4525,4529,4538]){
    const {state:s}=await settings(await get(id))
    const result=await renderer.look({settings:s,duration:s.duration/(s.rate*s.energy),seeds:[id+1,id+2]})
    const findings=judge(result,{}).filter(f=>['error','still','seed','loop','white'].includes(f.code))
    assert.deepEqual(findings,[],String(id))
  }
})
