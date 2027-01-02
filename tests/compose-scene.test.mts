import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {makeTemplate} from '../scripts/assets.mjs'
import {openWorkspace} from '../mcp/workspace.mjs'
import {createHandlers} from '../mcp/tools.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const exLib={
  async get(ref){
    const m=String(ref).match(/^(comp|scene):(.+)$/)
    if(!m)return null
    const ext=m[1]==='scene'?'.scene.json':'.composition.json'
    const dirs=m[1]==='scene'?['tests/fixtures','scenes','examples']:['examples','tests/fixtures']
    for(const d of dirs){
      try{return JSON.parse(await readFile(path.join(root,d,m[2]+ext),'utf8'))}catch{}
    }
    throw Error('Missing fixture '+ref)
  }
}

test('composition runtime maps time windows, anchors, $inputs, mute/solo and disposes cleanly',async()=>{
  const doc=await exLib.get('comp:fireball')
  assert.ok(api.validate(doc).ok)
  const inst=await api.instantiate(doc,{settings:{style:'cinematic'}},{library:exLib})
  assert.equal(inst.layers.length,4)
  inst.update(0)
  inst.update(1.2)
  assert.ok(inst.layers.every(l=>l.active))
  // Backward seek must produce deterministic state
  inst.update(2.1)
  inst.update(0.8)
  const snapA=inst.layers.map(l=>l.u)
  inst.update(0.8)
  const snapB=inst.layers.map(l=>l.u)
  assert.deepEqual(snapA,snapB)
  // $palette input binding overrides children
  const recolored=await api.edit(doc,{inputs:{palette:{type:'palette',default:['#051028','#22ccff','#ffffff'],bind:['layers[0].palette','layers[1].palette']}}})
  assert.ok(recolored.validation.ok)
  const inst2=await api.instantiate(recolored.doc,{},{library:exLib})
  inst2.update(0.6)
  inst.dispose()
  inst2.dispose()
})

test('scene compiler is deterministic and barrier strength flips protect <-> break outcome',async()=>{
  const protectDoc=await exLib.get('scene:volley-vs-barrier-protect')
  const breakDoc=await exLib.get('scene:volley-vs-barrier-break')
  const reuseDoc=await exLib.get('scene:fireball-reuse')
  for(const d of [protectDoc,breakDoc,reuseDoc])assert.ok(api.validate(d,{refExists:()=>true}).ok)

  const schedProtectA=await api.compileScene(protectDoc,{library:exLib})
  const schedProtectB=await api.compileScene(protectDoc,{library:exLib})
  assert.equal(JSON.stringify(schedProtectA.events),JSON.stringify(schedProtectB.events))
  assert.equal(schedProtectA.outcome.result,'protect')
  assert.equal(schedProtectA.outcome.breakAt,null)
  assert.equal(schedProtectA.linkSpawns.length,0)

  const schedBreak=await api.compileScene(breakDoc,{library:exLib})
  assert.equal(schedBreak.outcome.result,'break')
  assert.ok(Number.isFinite(schedBreak.outcome.breakAt)&&schedBreak.outcome.breakAt>0)
  assert.equal(schedBreak.linkSpawns.length,1)

  const schedReuse=await api.compileScene(reuseDoc,{library:exLib})
  assert.equal(schedReuse.spawns[0].paths.length,7)
  assert.equal(schedReuse.outcome.result,'protect')

  // Playback seek invariance (0.4 -> 3.2 -> 0.4 matches first 0.4)
  const sceneInst=await api.instantiate(breakDoc,{},{library:exLib})
  sceneInst.update(1.6)
  const diagA=JSON.stringify(sceneInst.getDiagnostics())
  sceneInst.update(3.5)
  sceneInst.update(1.6)
  const diagB=JSON.stringify(sceneInst.getDiagnostics())
  assert.equal(diagA,diagB)
  sceneInst.dispose()
})

test('scene exports to standalone threejs-module .mjs and executes in Node',async()=>{
  const breakDoc=await exLib.get('scene:volley-vs-barrier-break')
  const exp=await api.exportDoc(breakDoc,'threejs-module',{loadTemplate:kinds=>makeTemplate(kinds)},{library:exLib})
  assert.equal(exp.files.length,1)
  const dir=path.join(root,'tmp-step7-scene-export')
  await rm(dir,{recursive:true,force:true})
  await mkdir(dir,{recursive:true})
  try{
    const mjsPath=path.join(dir,exp.files[0].name)
    await writeFile(mjsPath,exp.files[0].data)
    const mod=await import(pathToFileURL(mjsPath).href)
    const fx=mod.createEffect()
    assert.equal(fx.outcome.result,'break')
    fx.update(1.8)
    fx.group.updateMatrixWorld(true)
    fx.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    fx.dispose()
  }finally{
    await rm(dir,{recursive:true,force:true})
  }
})

test('MCP compose round-trips a scene draft and updates workspace live status',async()=>{
  const dir=path.join(root,'tmp-step7-mcp')
  await rm(dir,{recursive:true,force:true})
  const ws=await openWorkspace(dir)
  try{
    const handlers=createHandlers({workspace:ws,template:makeTemplate,renderer:()=>{throw Error('unused')}})
    const res=await handlers.vfx_compose({
      level:'scene',
      name:'MCP Volley Test',
      actors:[
        {as:'barrier',use:'fx:4505',position:[2.2,0,0],with:{shieldMode:'impact',strength:0.7}},
        {as:'volley',use:'comp:fireball',spawn:{count:4,pattern:'fan',interval:0.12,from:[-3.5,1.4,0],to:'barrier.impact'}}
      ],
      links:[{on:'volley.contact',do:'barrier.impact',with:{force:'$event.power'}}],
      outcome:{rule:'integrity',barrier:'barrier',result:'auto'}
    })
    assert.equal(res.data.validation.ok,true)
    assert.equal(res.data.instantiable,true)
    assert.equal(res.data.saved,'draft:mcp-volley-test')
    const live=JSON.parse(await readFile(ws.liveFile,'utf8'))
    assert.equal(live.state,'ready')
    assert.equal(live.ref,'draft:mcp-volley-test')
    assert.equal(live.doc.level,'scene')
  }finally{
    await rm(dir,{recursive:true,force:true})
  }
})

test('TsubuNova MIT RE scenes & prismatic fields instantiate and relay deterministically',async()=>{
  for(const ref of ['comp:aurora-weave','comp:astral-bloom','scene:solar-vortex','scene:pulse-relay']){
    const doc=await exLib.get(ref)
    assert.equal(api.validate(doc).ok,true,ref+' validates cleanly')
    const inst=await api.instantiate(doc,{settings:{style:'cinematic',mood:'night'}},{library:exLib})
    inst.update(inst.duration*0.35,[0,0])
    const s1=inst.group.children.length
    inst.update(inst.duration*0.8,[0,0])
    inst.update(inst.duration*0.35,[0,0])
    assert.equal(inst.group.children.length,s1)
    inst.dispose()
  }
  const relay=await exLib.get('scene:pulse-relay')
  const sched=await api.compileScene(relay,{library:exLib})
  assert.ok(sched.linkSpawns.length>=1,'pulse-relay triggers downstream linkSpawns')
})
