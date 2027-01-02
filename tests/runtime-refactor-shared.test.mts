import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {scoreBatch,set3} from '../src/shared/scoreGeometry.js'
import {celestia} from '../src/shared/celestia.js'
import {spirit} from '../src/shared/spirit.js'
import {frontier} from '../src/shared/frontier.js'
import {frontierCraft} from '../src/shared/frontierCraft.js'
import {gestureWindows,spiritTechniques} from '../src/shared/spiritTechniques.js'
import {breathCatalog} from '../src/packs/breath/catalog.js'
import {curseCatalog} from '../src/packs/curse/catalog.js'

const settings=Object.freeze({
  colors:Object.freeze(['#112233','#667788','#ddeeff']),duration:3,style:'cinematic',
  density:.76,seed:12345,lod:0,quality:'high',variant:0
})

function contract(tools){
  return Object.fromEntries(Object.entries(tools).filter((entry):entry is [string,Function]=>typeof entry[1]==='function').map(([key,v])=>[key,v.length]))
}

test('standalone renderers preserve extension tools, arity and stable cue ordering',t=>{
  assert.deepEqual([celestia,spirit,frontier,frontierCraft,gestureWindows,spiritTechniques].map(f=>f.length),[3,3,3,7,2,7])
  const group=new T.Group()
  t.after(()=>disposeTree(group))
  const cues=[]
  const score=Object.freeze(['custom','wings','custom'])
  const sky=celestia(group,{...settings,score},(name,tools)=>{
    assert.equal(name,'custom')
    assert.deepEqual(contract(tools),{line:2,lance:5,flare:4,poly:3,oval:7,path:5,bolt:3,random:0})
    cues.push(tools)
    tools.oval(0,1.9,0,1,.6,0,.1,1,1,.38,Math.PI,.1)
    tools.poly(5,.9,1,0,.1,1,0,true,2)
    tools.lance([0,2,0],[1,1,1],.2,0,3,.1,.7,.21)
    tools.path(2,.18,0,2,u=>[u,1,1],.1,1)
    return true
  })
  assert.deepEqual(cues.map(c=>c.key),[0,2])
  assert.notEqual(cues[0],cues[1])
  assert.equal(cues[0].oval,cues[1].oval)
  const ink=spirit(group,{...settings,spiritScore:'05custom'},(shape,tools)=>{
    assert.equal(shape,'custom')
    assert.deepEqual(contract(tools),{stroke:1,line:2,ellipse:3,radial:2,polygon:3,burst:1,flash:1,random:0,jitter:0})
    tools.stroke(u=>[u,u],.17,0,.05,12,.2,.9)
    tools.ellipse(.56,.78,0,.12,1,0,.45,.72,.24,.64)
    return true
  })
  const force=frontier(group,settings,(_,tools)=>{
    const {path,arc,circle,spiral}=tools
    assert.deepEqual(contract({path,arc,circle,spiral}),{path:4,arc:3,circle:3,spiral:5})
    arc(6,tools.L,tools.R,.32,.53,.74,.12,16,2)
    circle(23,tools.C,1.13,.53,17,.03,3)
    spiral(29,tools.C,tools.G,1.64,.15,1.43,18,.28,4,.9)
  })
  assert.deepEqual([sky.length,ink.length,force.length],[1,3,1])
  for(const tick of [sky,ink,force])tick(.3,.4,-.17)
  for(const mesh of group.children)for(const attr of Object.values((mesh as RenderNode).geometry.attributes)){
    assert.ok(attr.array.every(Number.isFinite),mesh.name)
  }
})

test('all nine packs build independently from one frozen descriptor without runtime registration',async()=>{
  for(const kind of ['celestia','grimoire','umbra','spirit','breath','curse','frontier','prism','psyche']){
    const { [kind]:build }=await import('../src/packs/'+kind+'/index.js')
    const { [kind+'Catalog']:catalog }=await import('../src/packs/'+kind+'/catalog.js')
    const descriptor=Object.freeze({...catalog()[0],...settings})
    const groups=[new T.Group(),new T.Group()]
    try{
      const ticks=groups.map(group=>build(group,descriptor))
      const [a,b]=groups.map(group=>group.children[0])
      assert.notEqual((a as RenderNode).geometry.attributes.position.array,(b as RenderNode).geometry.attributes.position.array,kind)
      assert.deepEqual((a as RenderNode).geometry.attributes.position.array,(b as RenderNode).geometry.attributes.position.array,kind)
      assert.notEqual((a as RenderNode).material.uniforms,(b as RenderNode).material.uniforms,kind)
      const before=JSON.stringify((b as RenderNode).material.uniforms)
      ticks[0](.53,1.1,-.28)
      assert.equal(JSON.stringify((b as RenderNode).material.uniforms),before,kind)
      ticks[1](.53,1.1,-.28)
      assert.equal(JSON.stringify((a as RenderNode).material.uniforms),JSON.stringify((b as RenderNode).material.uniforms),kind)
    }finally{groups.forEach(disposeTree)}
  }
})

test('score builders keep independent exact-sized BufferAttributes and promote large indices',()=>{
  const batch=scoreBatch({position:3})
  const first=batch.reserve(2)
  set3(batch.data.position,first,.21,.34,.89)
  const end=batch.reserve(65535)+65534
  set3(batch.data.position,end,7,8,9)
  batch.index.push(first,first+1,end)
  const large=batch.finish()
  batch.reserve(3)
  batch.index.push(0,1,2)
  const small=batch.finish()
  try{
    assert.ok(large.index instanceof T.Uint32BufferAttribute)
    assert.ok(small.index instanceof T.Uint16BufferAttribute)
    assert.ok(large.attributes.position instanceof T.Float32BufferAttribute)
    assert.equal(large.attributes.position.count,65537)
    assert.equal(small.attributes.position.array.buffer.byteLength,36)
    assert.equal(large.attributes.position.getX(first),Math.fround(.21))
    assert.equal(large.attributes.position.getZ(end),9)
    assert.equal(small.attributes.position.getX(0),0)
  }finally{large.dispose();small.dispose()}
})

test('shared spirit palette and overrides give every descriptor its own editable arrays',()=>{
  const palette=Object.freeze({a:'Mist 001122 8090a0 ffffff'})
  const words=Object.freeze({arc:'sweep'})
  const rows='Mist A|a 3 S 03arc 44twin\nMist B|a 4 M 29arc'
  const [a,b]=spiritTechniques(rows,palette,words,'breath','water',3801,'Mist')
  assert.equal(a.name,'sweep → double strike')
  assert.equal(b.name,'sweep')
  a.colors[0]='#ccbbaa'
  a.mods.push('edit')
  assert.deepEqual(b.colors,['#001122','#8090a0','#ffffff'])
  assert.deepEqual(b.mods,[])
  assert.deepEqual(gestureWindows(b).map(w=>[w.start,w.rotation]),[[.29,0]])
})

test('nested score callbacks keep their original index origins and insertion order',t=>{
  const group=new T.Group()
  t.after(()=>disposeTree(group))
  frontier(group,settings,(_,tools)=>{
    let nested=true
    tools.path(0,20,.14,u=>{
      if(nested){
        nested=false
        tools.line(2,[3,1,1],[9,1,1],.13)
      }
      return [u,1,2]
    })
  },{psy:true})
  const ribbon=(group.children[0] as RenderNode).geometry
  assert.equal(ribbon.attributes.position.getX(0),3)
  assert.equal(ribbon.attributes.position.getX(26),0)
  assert.deepEqual([...ribbon.index.array.slice(0,6)],[0,1,2,2,1,3])

  spirit(group,{...settings,spiritScore:'05custom'},(_,tools)=>{
    let nested=true
    tools.stroke(u=>{
      if(nested){
        nested=false
        tools.line([3,1,1],[9,1,1],.13)
      }
      return [u,1,2]
    })
    return true
  },{domain:true})
  const stroke=(group.getObjectByName('Spirit · 7') as RenderNode).geometry
  // Existing custom scores start indexing before their curve is sampled.
  assert.deepEqual([...stroke.index.array.slice(72,78)],[0,1,2,2,1,3])
  assert.equal(stroke.attributes.position.getX(0),3)
  assert.equal(stroke.attributes.position.getX(26),0)
})

test('technique catalog descriptors can be reused after editing a returned palette or mod list',()=>{
  for(const [catalog,kind,firstId] of [[curseCatalog,'curse',3501],[breathCatalog,'breath',3801]] as const){
    const records=catalog(),expected=structuredClone(records)
    assert.equal(records.length,100)
    for(const [index,entry] of records.entries()){
      assert.equal(entry.id,firstId+index)
      assert.equal(entry.kind,kind)
      entry.colors[0]='#c0ffee'
      entry.mods.push('editor')
    }
    assert.deepEqual(catalog(),expected)
  }
})
