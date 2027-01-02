import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {openWorkspace} from '../mcp/workspace.mjs'
import {editorLease,finishEntry,historyEntry} from '../mcp/liveReview.mjs'
import {createHandlers} from '../mcp/tools.mjs'
import {changeList} from '../src/core/changeList.js'

const sample={format:'eteru-vfx/1',name:'Shared',level:'composition',duration:3,layers:[{as:'star',use:'fx:4824'}]}
async function setup(t){
  const dir=await mkdtemp(path.join(tmpdir(),'eteru-review-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const workspace=await openWorkspace(dir)
  return {dir,workspace,editor:editorLease(dir),api:createHandlers({workspace})}
}

test('sharing is opt-in, tab-specific and stale revisions cannot edit a newer project',async t=>{
  const {editor,api,workspace}=await setup(t)
  const snapshot={client:'tab1',revision:'one',doc:sample,selectedLayer:'star',playhead:0.78}
  await assert.rejects(api.vfx_editor(),/No shared project/)
  await editor.write(snapshot)
  await assert.rejects(editor.write({...snapshot,client:'tab2'}),/Another tab/)
  await editor.write({client:'tab2',stop:true})
  const {data}=await api.vfx_editor()
  assert.equal(data.selectedLayer,'star')
  assert.equal(data.playhead,0.78)
  assert.equal(data.client,undefined)
  const args={ref:'editor:active',revision:data.revision,patch:{duration:6}}
  const change=await api.vfx_edit(args)
  assert.equal(change.data.doc.duration,6)
  assert.equal(change.data.proposal,true)
  const updated=finishEntry(historyEntry('vfx_edit',args),change.data,change.changes)
  assert.equal(updated.revision,'one')
  assert.deepEqual(updated.changes,[{field:'duration',from:'3',to:'6'}])
  assert.deepEqual((await api.vfx_editor()).data.doc,sample)
  assert.deepEqual(await workspace.listDrafts(),[])
  await editor.write({...snapshot,revision:'two'})
  await assert.rejects(api.vfx_edit(args),/revision/)
  await editor.write({client:'tab1',stop:true})
  await assert.rejects(api.vfx_editor(),/No shared project/)
})

test('change history names the edited layer and shows path coordinates as vectors',()=>{
  const initial={layers:[{as:'trail',motion:{points:[[0,1,0],[1,1,1]]}}]}
  const updated=structuredClone(initial)
  updated.layers[0].motion.points[1][1]=3
  assert.deepEqual(changeList(initial,updated),[
    {field:'layers / trail / motion / points / #2',from:'1, 1, 1',to:'1, 3, 1'}])
})

test('Live proposals can display a referenced workspace draft without publishing the draft directory',async t=>{
  const {api}=await setup(t)
  const first=await api.vfx_edit({ref:'fx:4824',patch:{duration:4},save_as:'star'})
  const mix=await api.vfx_compose({name:'Flight',duration:4,layers:[{as:'star',use:first.data.saved}]})
  assert.equal(mix.data.doc.layers[0].use,'draft:star')
  assert.equal(mix.liveDoc.layers[0].effect.render.kind,'legends')
  assert.equal((await api.vfx_validate({doc:mix.liveDoc})).data.ok,true)
})

test('tool history persists across clients, coalesces progress and bounds retained snapshots',async t=>{
  const {workspace,dir}=await setup(t)
  for(let i=0;i<32;i++){
    const entry=historyEntry('vfx_edit',{ref:'fx:4824'})
    await workspace.setLiveStatus(entry)
    await workspace.setLiveStatus(finishEntry(entry,{doc:sample,saved:'draft:test-'+i}))
  }
  const other=await openWorkspace(dir)
  const entry=historyEntry('vfx_validate')
  await other.setLiveStatus(finishEntry(entry,{ok:false,errors:[{message:'Bad effect'}]}))
  const {history}=JSON.parse(await readFile(workspace.liveFile,'utf8'))
  assert.equal(history.length,30)
  assert.equal(history[0].state,'error')
  assert.equal(history[1].ref,'draft:test-31')
  assert.equal(history.filter(row=>row.doc).length,6)
  assert.equal(history.some(row=>row.state==='cooking'),false)
})
