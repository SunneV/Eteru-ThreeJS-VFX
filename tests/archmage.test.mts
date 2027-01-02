import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group} from 'three'
import '../src/runtime.js'
import {decide} from '../src/packs/archmage/decide.js'
import {spells} from '../src/packs/archmage/spells.js'
import {defaultState} from '../src/api/state.js'
import {allBlocks,defaultsForBlock} from '../src/core/blocks.js'
import {cameraOf,runtimeOf} from '../src/core/registry.js'

const first=4931,blocks=new Map(allBlocks().map(b=>[b.id,b]))
const stateOf=(i,patch?)=>({...defaultState(first+i),...patch})
const at=(spot,t)=>typeof spot==='function'?spot(t):spot
const seeds=Array.from({length:80},(_,i)=>i*7919+3)
// What a layer is, without the moving places it was given.
const shape=layers=>JSON.stringify(layers,(key,v)=>typeof v==='function'?[0,.7,1.9].map(v):v)

test('every new block of the two duels is part of a spell in the library',()=>{
  const used=new Set(spells.flatMap(s=>s.build(decide(1,s)).map(l=>l.block)))
  for(const file of ['archmage-gothic-duel','meadow-aqueduct-duel']){
    const {actors}=JSON.parse(readFileSync(new URL('../scenes/'+file+'.scene.json',import.meta.url),'utf8'))
    for(const kind of new Set<string>(actors.map(a=>a.effect?.render?.kind))){
      const spell=/^blk-(force|spell|sun|ward|comet|wind-crescent|flight-wake|twin-gale|nova|event-horizon|impact-(burst|mark)|cloud-parting|butterfly)/.test(kind??'')
      if(spell)assert.ok(used.has(kind),kind+' has no effect of its own')
    }
  }
})

test('a spell only uses settings its blocks know, inside their limits, for every seed',()=>{
  for(const spell of spells)for(const seed of seeds){
    const layers=spell.build(decide(seed,spell))
    for(const {block,at:[start,end],params,from,to} of layers){
      const spec=blocks.get(block)?.params,who=spell.short+' '+block+' seed '+seed
      assert.ok(spec,block)
      assert.ok(start>=0&&end>start&&end<=spell.duration+1e-6,who+' '+start+'–'+end)
      for(const [key,v] of Object.entries<import('../src/core/parameterTypes.js').ParameterSpec>(params)){
        assert.ok(key in spec,who+' '+key)
        if(typeof v==='number')assert.ok(v>=spec[key].minimum&&v<=spec[key].maximum,who+' '+key+' '+v)
        if(spec[key].enum)assert.ok(spec[key].enum.includes(v),who+' '+key+' '+v)
      }
      for(const p of [from,to].filter(Boolean).flatMap(p=>[at(p,0),at(p,1.3)]))assert.ok(p.length===3&&p.every(Number.isFinite)&&p[1]>-.1,who)
    }
  }
})

test('the seed decides what the spell declares, the same way every time',()=>{
  for(const spell of spells){
    const seen=seeds.map(seed=>decide(seed,spell)),{layout,count}=spell.seed
    assert.deepEqual(decide(seeds[5],spell),seen[5])
    if(layout)assert.equal(new Set(seen.map(v=>v.layout)).size,layout,spell.short+' layouts')
    if(count){
      const counts=seen.map(v=>v.count)
      assert.deepEqual([Math.min(...counts),Math.max(...counts)],count,spell.short+' counts')
    }
    // A declared choice changes the layers, an undeclared one stays the same.
    const base={layout:0,count:count?.[0]??1,turn:1,size:1,path:.5,order:.5,pattern:5,rhythm:.5,reach:1,power:1}
    const change={layout:{layout:1},count:{count:base.count+1},direction:{turn:-1},size:{size:1.12},path:{path:.95},order:{order:.95},pattern:{pattern:8},rhythm:{rhythm:.95}}
    for(const [key,patch] of Object.entries(change)){
      const differs=shape(spell.build({...base,...patch}))!==shape(spell.build(base))
      assert.equal(differs,key in spell.seed,spell.short+' '+key)
    }
    assert.ok(new Set(seeds.map((s,i)=>shape(spell.build(seen[i])))).size>12,spell.short)
  }
})

test('a shot covers more than ten metres and grows with the reach',()=>{
  for(const spell of spells.filter(s=>s.shot)){
    const wide=seeds.map(seed=>{
      const xs=spell.build(decide(seed,spell)).flatMap(l=>[l.place,l.from,l.to].filter(Boolean).map(p=>at(p,0)[0]))
      return Math.max(...xs)-Math.min(...xs)
    })
    assert.ok(Math.min(...wide)>10,spell.short+' '+Math.min(...wide))
    assert.equal(decide(1,spell,{spellReach:1.5}).reach,1.5)
  }
})

test('every spell plays, seeks back to the same picture and frees what it built',()=>{
  spells.forEach((spell,i)=>{
    const state=stateOf(i),{render}=runtimeOf('archmage'),root=new Group()
    assert.equal(state.short,spell.short)
    const tick=render(root,{...state,lod:0}),fire=()=>root.children.map(o=>o.visible).join()+JSON.stringify(root.userData.light)
    tick(spell.duration*.4);const before=fire()
    assert.ok(root.children.some(o=>o.visible),spell.short)
    tick(spell.duration*.9);tick(spell.duration*.4)
    assert.equal(fire(),before,spell.short)
    tick.dispose()
    assert.equal(root.children.length,0)
  })
})

test('the camera keeps the spell in front of it and turns round with it',()=>{
  spells.forEach((spell,i)=>{
    const camera=cameraOf(stateOf(i))
    for(const seed of seeds.slice(0,12))for(const p of [0,.2,.45,.7,1]){
      const {eye,aim,lens,half}=camera.frame(stateOf(i,{seed}),p)
      assert.ok([...eye,...aim,lens,half].every(Number.isFinite)&&eye[1]>.5&&half>.3,spell.short)
      assert.ok(Math.hypot(...eye.map((x,j)=>x-aim[j]))>2,spell.short)
    }
  })
  assert.ok(Object.keys(defaultsForBlock('blk-force-beam')).includes('radius'))
})
test('a narrow screen never sends the camera behind the mountains',async()=>{
  const {effectView}=await import('../src/engine/director.js'),api=await import('../src/api/index.js')
  for(const id of [4927,4931,4932,4938,4939,4940,4941,4944,4946]){
    const {state}=await api.settings(await api.get(id),{viewMode:'cinema',shot:'auto'})
    for(const aspect of [1,9/16])for(const k of [.15,.4,.7]){
      const {eye,fov}=effectView(state,state.duration*k,aspect)
      assert.ok(Math.hypot(eye[0],eye[2])<22,`${id} stands ${Math.hypot(eye[0],eye[2]).toFixed(1)} m away at ${aspect}`)
      assert.ok(fov<118,`${id} looks through a lens of ${fov.toFixed(0)} degrees`)
    }
  }
})
