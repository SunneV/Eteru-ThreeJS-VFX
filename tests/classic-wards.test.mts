import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {get,resolve,search,validate} from '../src/api/index.js'
import {effects} from '../src/catalog/collection.js'
import {phaseScore} from '../src/catalog/score.js'
import {disposeTree} from '../src/core/dispose.js'
import {stateFor} from '../src/core/document/state.js'
import {struck,wardLoops,wardModes} from '../src/core/wardModes.js'
import {wardOf} from '../src/effects/wards/ward.js'
import {contacts} from '../src/engine/events/index.js'
import {initialState,parseState} from '../src/ui/editorSettings.js'
import {variationLink} from '../src/ui/variation.js'
import {description,localizedPhases} from '../src/i18n/catalogText.js'
import {languages} from '../src/i18n/languages.js'
import {setLanguage} from '../src/i18n/runtime.js'

const wards=effects.filter(wardOf)
const defenses=effects.filter(e=>e.wardBreak)

test('classic wards keep stable IDs, expose distinct shape tags and carry no static default',async()=>{
  assert.equal(wards.length,49)
  assert.equal(defenses.length,89)
  for(const entry of defenses){
    const doc=await get(entry.id)
    assert.equal(doc.level,'effect')
    assert.equal(doc.taxonomy.type,'barrier',entry.short)
    assert.equal(doc.taxonomy.role,'defense')
    assert.ok(doc.taxonomy.tags.includes('cleave'))
    assert.equal(doc.taxonomy.tags.length,new Set(doc.taxonomy.tags).size)
    assert.equal(doc.seed,entry.id)
    assert.ok(validate(doc).ok)
    assert.notEqual(entry.shieldMode,'still')
    assert.equal(entry.loop,wardLoops(entry.shieldMode))
    assert.deepEqual(doc.inputs.shieldMode.enum,Object.keys(wardModes))
    assert.deepEqual(doc.inputs.wardBreak.enum,['burst','implode','cleave'])
    assert.equal(!!doc.inputs.wardShape,entry.id===833)
  }
  for(const [id,tag] of [[199,'tide'],[611,'droplet'],[809,'cyclone'],[823,'crescent'],[833,'peony'],
    [842,'hourglass'],[849,'smoke'],[4507,'raven'],[4515,'lotus'],[4532,'mobius']] as const){
    assert.ok(search('',{tag,type:'barrier'},{limit:100}).items.some(x=>x.id===id),tag)
  }
})

test('ward inputs bind through references without overwriting direct edits',async()=>{
  for(const id of [199,611,809,833,842,849,4507]){
    const doc=await get(id)
    doc.render.params.shieldMode='powered'
    assert.equal((await resolve(doc)).render.params.shieldMode,'powered')
    const baseValues={shieldMode:'break',wardBreak:'cleave'}
    const values:typeof baseValues & {wardShape?:string}=baseValues
    if(id===833)values.wardShape='peony'
    const scene={format:doc.format,level:'scene',name:'Ward',duration:6,actors:[{as:'guard',use:'fx:'+id,with:values}]}
    const result=await resolve(scene)
    const params=result.actors[0].effect.render.params
    for(const [key,value] of Object.entries(values))assert.equal(params[key],value)
  }
})

test('all response modes restore through links and JSON and put contact on the actual impact frame',()=>{
  for(const entry of wards)for(const shieldMode of Object.keys(wardModes)){
    const s=parseState({id:entry.id,shieldMode,seed:0xffffffff,wardBreak:'implode',wardShape:'peony',repeat:true})
    const link=new URL(variationLink(s,'http://127.0.0.1/'))
    const restored=initialState(null,link.searchParams,entry.id,false)
    assert.equal(restored.shieldMode,shieldMode)
    assert.equal(restored.wardBreak,'implode')
    assert.equal(restored.wardShape,s.wardShape)
    assert.equal(restored.loop,wardLoops(shieldMode))
    assert.equal(restored.repeat,true)
    assert.equal(restored.seed,s.seed)
    const hits=contacts(restored)
    assert.equal(hits.length,Number(struck(shieldMode)),entry.short+' '+shieldMode)
    if(hits.length){
      assert.equal(hits[0].at,.36)
      assert.equal(hits[0].breach,shieldMode==='break')
      assert.equal(phaseScore(restored).find(x=>x.title==='Contact')?.start,hits[0].at)
    }
  }
  assert.equal(parseState({id:199,shieldMode:'active'}).shieldMode,'powered')
  assert.equal(parseState({id:833,wardShape:'constructor',wardBreak:'nope'}).wardShape,'lotus')
  assert.equal(parseState({id:833,wardBreak:'nope'}).wardBreak,'burst')
})

function probe(e,options={}){
  const group=new Group(),state={...stateFor(e),lod:0,...options}
  const tick=wardOf(state)(group,state)
  try{
    const arrays=new Set()
    let meshes=0,clock
    group.traverse((o:RenderNode)=>{
      if(!o.geometry)return
      meshes++
      for(const attr of Object.values<import('three').BufferAttribute>(o.geometry.attributes))arrays.add(attr.array)
      if(o.geometry.index)arrays.add(o.geometry.index.array)
      const u=o.material.uniforms
      if(u?.age&&u?.shift&&u?.turn)clock=u
    })
    for(const a of arrays)assert.ok(a.every(Number.isFinite),e.short)
    const size=[...arrays].reduce((sum,a)=>sum+a.byteLength,0)
    assert.ok(size<2*1024*1024&&meshes<=12,e.short+' uses '+size+' bytes and '+meshes+' meshes')
    const times=[]
    for(const p of [.05,.36,.78,.36]){
      tick(state.duration*p,0,0)
      times.push([clock.turn.value,clock.age.value,clock.shift.value,clock.charge.value])
    }
    assert.deepEqual(times[1],times[3],e.short)
    assert.notDeepEqual(times[0],times[2],e.short)
    if(struck(e.shieldMode))assert.ok(Math.abs(times[1][1])<1e-8)
    return times
  }finally{disposeTree(group)}
}

test('every classic strike is finite, seekable, seed-sensitive and within the geometry budget',()=>{
  for(const e of wards){
    const reference=probe(e)
    assert.notEqual(reference[0][2],probe(e,{seed:e.id+17})[0][2])
    if(e.wardShape)probe(e,{wardShape:'peony'})
  }
})

test('ward descriptions and custom timeline cues are localized in every supported language',async t=>{
  t.after(()=>setLanguage('en'))
  const sample=wards.find(e=>e.id===199)
  for(const {code} of languages){
    await setLanguage(code)
    if(code==='en')continue
    for(const id of [199,809,833,842]){
      const e=wards.find(entry=>entry.id===id)
      assert.notEqual(description(e.name),e.name,code+' '+id)
    }
    for(const [shieldMode,wardBreak] of [['absorb','burst'],['impact','burst'],['break','cleave'],['break','implode']]){
      const phases=phaseScore({...stateFor(sample),shieldMode,wardBreak})
      const local=localizedPhases(phases)
      for(let i=0;i<local.length;i++)assert.notEqual(local[i].detail,phases[i].detail,code+' '+phases[i].detail)
    }
  }
})
