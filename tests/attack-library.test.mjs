import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {attackBag} from '../src/combat/shuffle.js'
import {combatCatalog} from '../src/combat/catalog.js'
import {createHandlers} from '../mcp/tools.mjs'
import {readCombat} from '../src/combat/links.js'

test('shuffle exhausts each family once, avoids adjacent duplicates and handles filter changes',()=>{
  const draw=attackBag(()=>.34)
  let current=combatCatalog[0].id
  for(const rows of [combatCatalog,combatCatalog.filter(e=>e.family==='Magic'),combatCatalog.filter(e=>e.type==='orb')]){
    for(let i=0;i<4;i++){
      const pass=new Set()
      for(let j=0;j<rows.length;j++){
        const next=draw(rows,current)
        assert.notEqual(next.id,current)
        pass.add(next.id)
        current=next.id
      }
      assert.equal(pass.size,rows.length)
    }
  }
  assert.equal(draw([],current),null)
  assert.equal(draw([combatCatalog[0]],current),combatCatalog[0])
})

test('all attack entries use local rendered previews and the same recipes in the editor and MCP',async()=>{
  const api=createHandlers({})
  const {data}=await api.vfx_search({scope:'attacks',limit:100})
  assert.equal(data.total,combatCatalog.length)
  for(const item of data.items){
    const file=await readFile(new URL('../assets/stills/attacks/'+item.id+'.png',import.meta.url))
    assert.equal(file.readUInt32BE(16),456)
    assert.equal(file.readUInt32BE(20),252)
    assert.deepEqual(readCombat(new URLSearchParams(item.previewUrl)),item.combat)
  }
  const fire=await api.vfx_search({scope:'attacks',query:'kula ognia',filters:{family:'Magic',type:'orb'}})
  assert.ok(fire.data.items.some(e=>e.id==='orb-detonate'))
})
