import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readdir,readFile,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {inflateRawSync} from 'node:zlib'
import lock from '../ids.lock.json' with {type:'json'}
import * as api from '../src/api/index.js'
import * as coreDoc from '../src/core/document/index.js'
import {defineKind,kindFields} from '../src/core/registry.js'
import {keyOf as lockKeyOf} from '../src/catalog/identity.js'
import {effects,durationFor} from '../src/catalog/collection.js'
import {defaultState} from '../src/api/state.js'
import {applyLook} from '../src/engine/looks.js'
import {project} from '../src/export/files.js'
import {layout,portFiles,timeForFrame} from '../src/export/atlas.js'

// ZIP entries of an archive written by src/export/archive.js.
function readZip(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out=new Map()
  for(let at=0;view.getUint32(at,true)===0x04034b50;){
    const method=view.getUint16(at+8,true),size=view.getUint32(at+18,true),n=view.getUint16(at+26,true),extra=view.getUint16(at+28,true)
    const name=new TextDecoder().decode(bytes.subarray(at+30,at+30+n)),data=bytes.subarray(at+30+n+extra,at+30+n+extra+size)
    out.set(name,method===8?new Uint8Array(inflateRawSync(data)):data)
    at+=30+n+extra+size
  }
  return out
}
const text=bytes=>new TextDecoder().decode(bytes)
// Deterministic stand-in for the browser renderer.
const fakeFrames=async ({times,width,height})=>times.map((t,i)=>{
  const data=new Uint8Array(width*height*4)
  for(let p=0;p<width*height;p++){
    const x=p%width,y=Math.floor(p/width)
    data.set([(x*7+i*31)&255,(y*5+t*40)&255,(x^y)&255,x<2||y<2?0:255],p*4)
  }
  return {width,height,data}
})
const palette=['#1b0b3a','#ff5a1f','#fff2b0']

test('every published preset round-trips through an eteru-vfx/1 document',async()=>{
  const keys=new Set()
  let compositions=0,undefinedFields=0
  for(const record of effects){
    const doc=await api.get(record.id)
    // In memory the round trip is exact, -0 included. A field holding
    // undefined is the same as no field (JSON has no undefined).
    const fields=Object.fromEntries(Object.entries(record).filter(([,v])=>v!==undefined))
    undefinedFields+=Object.keys(record).length-Object.keys(fields).length
    assert.deepStrictEqual(api.toRecord(doc),fields,'#'+record.id)
    // Through JSON text it equals the record as JSON (-0 becomes 0 there,
    // as in every saved project).
    const json=JSON.parse(JSON.stringify(doc))
    assert.deepStrictEqual(api.toRecord(json),JSON.parse(JSON.stringify(record)),'#'+record.id+' via JSON')
    assert.equal(doc.level,record.mods.length?'composition':'effect')
    if(doc.level==='composition'){
      compositions++
      assert.deepEqual(doc.layers.slice(1).map(l=>l.effect.render.kind),record.mods)
    }
    const check=api.validate(doc)
    assert.ok(check.ok,'#'+record.id+' '+JSON.stringify(check.errors.slice(0,3)))
    assert.ok(!keys.has(doc.key),'unique key '+doc.key)
    keys.add(doc.key)
  }
  assert.equal(keys.size,Object.keys(lock).length)
  // Six classic layer stacks are now self-contained surface renderers.
  // Lotus of Light draws its own petals and dropped the loose leaf layer.
  assert.equal(compositions,866)
  assert.equal(effects.filter(e=>e.surfaceResponse&&e.surfaceResponse!=='shore'&&!e.mods.length).length,6)
  assert.equal(undefinedFields,1)
})

test('references, search and schema',async()=>{
  const doc=await api.get(4401)
  assert.equal(doc.key,'babylon:zenith-awakening')
  for(const ref of ['#4401','fx:4401',' 4401 ','key:babylon:zenith-awakening'])assert.deepEqual(await api.get(ref),doc)
  assert.equal(doc.render.params.source,'sun')
  await assert.rejects(api.get(99999),{code:'not_found'})
  await assert.rejects(api.get('key:nope:nope'),{code:'not_found'})
  await assert.rejects(api.get('draft:x'),{code:'not_found'})

  const fire=api.search('fire',{},{limit:5})
  assert.equal(fire.items.length,5)
  assert.ok(fire.total>100&&fire.next==='5')
  assert.ok(fire.items.every(e=>e.ref==='fx:'+e.id&&e.name&&e.kind&&e.palette.length===3))
  assert.deepEqual(api.search('fire',{},{limit:5,cursor:fire.next}).items.map(e=>e.id),
    api.search('fire',{},{limit:10}).items.slice(5).map(e=>e.id))
  assert.deepEqual(api.search('#4767').items.map(e=>e.id),[4767])
  const barriers=api.search('',{type:'barrier',element:'light'},{limit:200})
  assert.ok(barriers.total>0&&barriers.items.every(e=>e.type==='barrier'&&e.element==='Light'))
  const family=api.search('',{family:api.search('ember arrow',{kind:'volley'}).items[0].family},{limit:50})
  assert.ok(family.total>1&&family.items.every(e=>e.kind==='volley'))

  assert.equal(api.schema('kinds').kinds.length,134)
  assert.ok(api.schema('babylon').properties.source.enum.includes('sun'))
  assert.equal(api.schema('volley').properties.count.maximum,24)
  assert.ok(api.schema('effect').required.includes('render'))
  assert.ok(api.schema('settings').properties.style.enum.includes('toon'))
  assert.throws(()=>api.schema('nope'),{code:'not_found'})
})

test('validation reports paths, params and composition rules',async()=>{
  const doc=await api.get(4767)
  const errors=doc=>api.validate(doc).errors.map(e=>e.path+' '+e.message)
  assert.match(errors({...doc,palette:['red','#000000','#ffffff']})[0],/^\/palette\/0 must match/)
  assert.match(errors({...doc,render:{...doc.render,params:{...doc.render.params,sise:1}}})[0],/^\/render\/params\/sise is not a known field/)
  assert.match(errors({...doc,render:{...doc.render,params:{...doc.render.params,density:9}}})[0],/density must be ≤ 2/)
  assert.match(errors({...doc,id:999999})[0],/no published item/)
  const base={format:'eteru-vfx/1',level:'composition',name:'Mix'}
  const layer=(as,extra)=>({as,...extra})
  assert.match(errors({...base,layers:[layer('a',{use:'fx:1'}),layer('a',{use:'fx:2'})]})[0],/duplicate name/)
  assert.match(errors({...base,layers:[layer('a',{use:'fx:99999'})]})[0],/unknown reference/)
  assert.match(errors({...base,layers:[layer('a',{use:'fx:1',effect:{level:'effect',render:{kind:'dust'}}})]})[0],/exactly one/)
  const spark={level:'effect',render:{kind:'sparks',params:{}}}
  assert.match(errors({...base,layers:[layer('a',{use:'fx:1'}),layer('b',{mod:true,effect:{level:'effect',render:{kind:'volley',params:{}}}})]}).join(),/mod layers use one of/)
  assert.match(errors({...base,layers:[layer('a',{use:'fx:1'}),layer('b',{mod:true,at:[0,.5],effect:spark})]}).join(),/share the main clock/)
  assert.ok(api.validate({...base,layers:[layer('a',{use:'fx:1'}),layer('b',{mod:true,effect:spark})]}).ok)
  const warn=api.validate({...base,layers:[layer('a',{use:'fx:1',override:{size:2}})]})
  assert.ok(warn.ok&&warn.warnings[0].message.includes('override'))
  const scene={format:'eteru-vfx/1',level:'scene',name:'Volley vs barrier',
    actors:[{as:'barrier',use:'fx:4767'},{as:'volley',use:'fx:1001',spawn:{count:5,interval:.085,to:'barrier.impact'}}],
    links:[{on:'volley.contact',do:'barrier.impact',with:{force:'$event.power'}},{on:'ghost.break',spawn:{use:'fx:1'}}],
    outcome:{rule:'integrity',barrier:'barrier',result:'auto'}}
  assert.deepEqual(errors(scene),['/links/1/on unknown actor "ghost"'])
})

test('edit applies merge patches and JSON Patch, published items become drafts',async()=>{
  const {doc,changed,validation}=await api.edit(4767,{palette})
  assert.ok(changed&&validation.ok)
  assert.equal(doc.id,undefined);assert.equal(doc.key,undefined)
  assert.equal(doc.origin,'fx:4767')
  assert.deepEqual(doc.palette,palette)
  const ops=await api.edit(doc,[{op:'test',path:'/origin',value:'fx:4767'},{op:'replace',path:'/render/params/size',value:1.3},
    {op:'add',path:'/taxonomy/tags',value:['ember']},{op:'copy',from:'/palette/2',path:'/palette/1'}])
  assert.equal(ops.doc.render.params.size,1.3)
  assert.deepEqual(ops.doc.taxonomy.tags,['ember'])
  assert.equal(ops.doc.palette[1],palette[2])
  await assert.rejects(api.edit(doc,[{op:'test',path:'/origin',value:'fx:1'}]),{code:'invalid_patch'})
  await assert.rejects(api.edit(doc,[{op:'remove',path:'/nope/0'}]),{code:'invalid_patch'})
  await assert.rejects(api.edit(doc,JSON.parse('{"__proto__":{"x":1}}')),{code:'invalid_patch'})
  const same=await api.edit(4767,{name:'Heart of the Tide'})
  assert.equal(same.changed,false);assert.equal(same.doc.id,4767)
  const bad=await api.edit(4767,{render:{params:{size:'big'}}})
  assert.ok(!bad.validation.ok&&bad.validation.errors[0].path==='/render/params/size')
  // Derived header fields of a resolved document are not carried into edits.
  const resolved=await api.resolve(4401)
  assert.deepEqual(resolved.derived,['phases','events'])
  const edited=await api.edit(resolved,{palette})
  assert.equal(edited.doc.phases,undefined);assert.equal(edited.doc.derived,undefined)
})

test('resolve inlines references, binds inputs and unfolds legacy stacks',async()=>{
  const library=new Map([['comp:hot-orb',{format:'eteru-vfx/1',level:'composition',name:'Hot orb',
    inputs:{tint:{type:'palette',default:palette,bind:['palette']},size:{type:'number',min:.2,max:3,default:1.4,bind:['layers[0].params.size']}},
    layers:[{as:'core',use:'fx:4773'}]}]])
  const ctx={library:{get:ref=>library.get(ref)}}
  const orb=await api.resolve('comp:hot-orb',ctx)
  assert.deepEqual(orb.palette,palette)
  assert.equal(orb.layers[0].effect.render.params.size,1.4)
  assert.equal(orb.layers[0].from,'fx:4773')
  assert.equal(orb.origin,'fx:4773')
  assert.equal(orb.duration,12.28)

  const mix={format:'eteru-vfx/1',level:'composition',name:'Fireball',layers:[
    {as:'orb',use:'comp:hot-orb',with:{size:2}},
    {as:'flame',use:'key:kiln:windblown-flame',at:[.05,1],with:{palette:'$palette'},transform:{scale:.8}}]}
  const resolved=await api.resolve(mix,ctx)
  assert.equal(resolved.layers[0].composition.layers[0].effect.render.params.size,2)
  assert.deepEqual(resolved.layers[1].effect.palette,palette)
  const mixInst=await api.instantiate(mix,{},ctx)
  mixInst.update(0.4)
  assert.equal(mixInst.layers.length,2)
  mixInst.dispose()
  await assert.rejects(api.resolve({...mix,layers:[{as:'x',use:'fx:1',with:{bogus:1}}]}),/unknown input "bogus"/)
  await assert.rejects(api.resolve({...mix,layers:[{as:'x',use:'comp:loop'}]},{library:{get:()=>({format:'eteru-vfx/1',level:'composition',name:'L',layers:[{as:'y',use:'comp:loop'}]})}}),/cycle/)

  // #543 is orb + bolt; one more mod layer folds into the same legacy stack.
  const stacked={format:'eteru-vfx/1',level:'composition',name:'Charged',layers:[{as:'base',use:'fx:543'},
    {as:'sparks',mod:true,effect:{level:'effect',render:{kind:'sparks',params:{}}}}]}
  const {state}=await api.settings(stacked)
  assert.equal(state.id,543);assert.equal(state.kind,'orb')
  assert.deepEqual(state.mods,['bolt','sparks'])
  const fx=await api.instantiate(stacked)
  fx.update(1.2)
  assert.deepEqual(fx.group.children[0].children.map(o=>o.name),['orb','bolt','sparks'])
  fx.dispose()

  const scene={format:'eteru-vfx/1',level:'scene',name:'Volley vs barrier',actors:[{as:'barrier',use:'fx:4767'},{as:'volley',use:'fx:1001'}],
    links:[{on:'volley.contact',do:'barrier.impact'}]}
  assert.ok(api.validate(scene).ok)
  assert.equal((await api.resolve(scene)).actors[1].effect.render.kind,'volley')
  const sceneInst=await api.instantiate(scene)
  sceneInst.update(0.5)
  sceneInst.dispose()
  const sched=await api.compileScene(scene)
  assert.equal(sched.format,'eteru-scene-schedule/1')
  assert.equal(sched.actors.length,2)
})

test('json-project equals the editor project of the same state',async()=>{
  const out=await api.exportDoc((await api.edit(4767,{palette})).doc,'json-project')
  // The editor: defaultState(id), then a colour edit replaces state.colors.
  assert.equal(out.files[0].data,project({...defaultState(4767),colors:palette}))
  assert.equal(out.files[0].name,'eteru-threejs-vfx-4767-heart-of-the-tide.json')
  assert.equal((await api.exportDoc(4401,'json-project')).files[0].data,project(defaultState(4401)))
  // A look change brings its profile and the look's duration (app.js ?style).
  const id=effects.find(e=>e.id<1001&&durationFor({...defaultState(e.id),...applyLook(defaultState(e.id),'toon')})!==e.duration).id
  const s=defaultState(id)
  Object.assign(s,applyLook(s,'toon'),{duration:durationFor({...s,style:'toon'})})
  assert.equal((await api.exportDoc(id,'json-project',{settings:{style:'toon'}})).files[0].data,project(s))
  await assert.rejects(api.exportDoc(4767,'json-project',{settings:{style:'sepia'}}),/style must be one of/)
})

test('threejs-module of an edited preset imports in Node and plays',async()=>{
  const {makeTemplate}=await import('../scripts/assets.mjs')
  const {doc}=await api.edit(4773,{palette,render:{params:{size:1.2}}})
  const out=await api.exportDoc(doc,'threejs-module',{template:await makeTemplate()})
  assert.match(out.files[0].name,/^eteru-threejs-vfx-4773-cinder-sphere\.mjs$/)
  // Inside the repository so the bare "three" import resolves from node_modules.
  const dir=path.resolve('.vfx-workspace','test-api-'+process.pid)
  await mkdir(dir,{recursive:true})
  try{
    const file=path.join(dir,out.files[0].name)
    await writeFile(file,out.files[0].data)
    const module=await import(pathToFileURL(file).href)
    assert.deepEqual(module.preset.colors,palette)
    assert.equal(module.preset.size,1.2)
    assert.equal(module.preset.id,4773)
    const fx=module.createEffect()
    for(const t of [0,1.5,4,1.5])fx.update(t)
    assert.ok(fx.group.children.length>0)
    let meshes=0
    fx.group.traverse(o=>{if(o.isMesh||o.isPoints)meshes++})
    assert.ok(meshes>0)
    fx.dispose()
  }finally{await rm(dir,{recursive:true,force:true})}
  await assert.rejects(api.exportDoc(4773,'threejs-module'),{code:'needs_template'})
})

test('baked exports use the editor atlas layout and port files',async()=>{
  const opts={frames:fakeFrames,size:128,columns:4}
  const out=await api.exportDoc(4767,'bevy',{...opts,unpack:true})
  assert.equal(out.files[0].name,'Eteru-ThreeJS-VFX-4767-bevy-shaders.zip')
  const entries=readZip(out.files[0].data)
  const {state}=await api.settings(4767)
  const config={...state,viewMode:'normal',shot:'fixed',repeat:false}
  const spec=layout(config,{size:128,columns:4,interpolate:true,loop:false,range:null})
  const expected=portFiles(config,spec,entries.get('atlas.png'),'bevy','WebGL 2')
  assert.deepEqual([...entries.keys()],expected.map(f=>f.name))
  for(const f of expected.slice(1))assert.equal(text(entries.get(f.name)),f.data,f.name)
  assert.ok(entries.has('Bevy/effect.wesl'))
  assert.deepEqual(api.pngSize(entries.get('atlas.png')),{width:512,height:512})
  // Tile i holds frame i at timeForFrame(spec, i) with 2-px extruded gutters.
  const atlas=await api.decodePng(entries.get('atlas.png'))
  const frames=await fakeFrames({times:Array.from({length:16},(_,i)=>timeForFrame(spec,i)),width:124,height:124})
  const at=(img,x,y)=>Array.from(img.data.subarray((y*img.width+x)*4,(y*img.width+x)*4+4))
  assert.deepEqual(at(atlas,128*1+2+10,128*2+2+20),at(frames[9],10,20))
  assert.deepEqual(at(atlas,128*1,128*2),at(frames[9],0,0))
  assert.deepEqual(at(atlas,128*2-1,128*3-1),at(frames[9],123,123))
  assert.ok(out.files.some(f=>f.name==='Eteru-ThreeJS-VFX-4767-bevy-shaders/Bevy/effect.wesl'))

  const legacy=readZip((await api.exportDoc(4767,'bevy-018',opts)).files[0].data)
  assert.ok(legacy.has('Bevy/effect.wgsl')&&text(legacy.get('Bevy/effect.wgsl')).includes('#import bevy_pbr::forward_io::VertexOutput'))
  const all=readZip((await api.exportDoc(4767,'all-engines',opts)).files[0].data)
  for(const name of ['Bevy/effect.wesl','Godot/effect.gdshader','Unity/effect.shader','Unreal/effect.hlsl'])assert.ok(all.has(name),name)

  const still=await api.exportDoc(4767,'png-alpha',{frames:fakeFrames,size:256})
  assert.deepEqual(api.pngSize(still.files[0].data),{width:256,height:256})
  const sheet=await api.exportDoc(4767,'spritesheet',{frames:fakeFrames})
  assert.deepEqual(api.pngSize(sheet.files[0].data),{width:2048,height:2048})
  assert.match(sheet.files[0].name,/-4x4-10\.400s\.png$/)
  const gif=await api.exportDoc(4767,'gif',{frames:fakeFrames,width:384,fps:12,range:[0,.2]})
  assert.equal(text(gif.files[0].data.subarray(0,6)),'GIF89a')
  await assert.rejects(api.exportDoc(4767,'bevy'),{code:'needs_renderer'})
  await assert.rejects(api.exportDoc(4767,'webm'),{code:'unsupported'})
  const index=await api.exportDoc(4767,'index-js')
  assert.match(index.files[0].data,/"id": 4767, "name": "Heart of the Tide"/)
})

test('PNG encoder round-trips pixels',async()=>{
  const width=37,height=19,data=new Uint8Array(width*height*4).map((_,i)=>(i*97+(i>>7)*13)&255)
  const png=await api.encodePng({width,height,data})
  const back=await api.decodePng(png)
  assert.deepEqual([back.width,back.height],[width,height])
  assert.deepEqual(back.data,data)
})

test('core/document is pure, validates all preset keys, and respects registry params/interface',async()=>{
  const dir=path.resolve('src/core/document')
  const files=(await readdir(dir)).filter(f=>f.endsWith('.js'))
  assert.deepEqual(files.sort(),['adapter.js','index.js','parameterSchema.js','patch.js','resolve.js','schema.js','state.js','validate.js'])
  for(const file of files){
    const text=await readFile(path.join(dir,file),'utf8')
    const code=text.replace(/\/\/.*$/gm,'')
    assert.ok(!/\bfrom\s*['"](?:three|\.\.\/(?:api|catalog|export|ui|packs|effects|mcp)|.*\/(?:ui|api|catalog)\/)/.test(code),file+' must not import three, ui, api, catalog, export, packs, or mcp')
    assert.ok(!/\b(?:window|document)\./.test(code),file+' must not reference DOM globals')
  }
  assert.ok('params' in kindFields&&'interface' in kindFields)
  const probe=defineKind({kind:'probe',params:{pulse:{type:'number',minimum:0,maximum:2}},interface:{inputs:{},anchors:{origin:[0,0,0]},events:[],actions:['start']}})
  assert.equal(probe.kind,'probe')

  for(const record of effects){
    assert.deepEqual(coreDoc.undeclaredRecordKeys(record),[],'#'+record.id+' has undeclared keys')
  }
  assert.deepEqual(coreDoc.undeclaredRecordKeys({...effects[0],sise:1}),['sise'])
  assert.equal((await api.get(43)).key,lockKeyOf(43))
  assert.equal((await api.get(410)).key,lockKeyOf(410))
  assert.equal(api.schema('babylon')['x-presets'],100)
  assert.equal(api.schema('kinds').kinds.find(k=>k.kind==='babylon').presets,100)
})
