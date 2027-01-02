import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import lock from '../ids.lock.json' with {type:'json'}
import * as api from '../src/api/index.js'
import {benchSynthetic,buildCatalogIndex} from '../scripts/index.mjs'
import {makeTemplate} from '../scripts/assets.mjs'
import {createIndexClient} from '../src/catalog/indexClient.js'

const root=fileURLToPath(new URL('../',import.meta.url))

test('sharded index + bucketed client query real catalog and pass 100k budgets',async()=>{
  const built=await buildCatalogIndex()
  assert.equal(built.manifest.total,Object.keys(lock).length)
  assert.equal(built.manifest.shards.length,3)
  assert.equal(built.manifest.buckets,256)

  const client=createIndexClient({fetchJson:async rel=>JSON.parse(built.files.get(rel))})
  const byIdRes=await client.search('#4767')
  assert.equal(byIdRes.total,1)
  assert.equal(byIdRes.items[0].id,4767)

  const fireRes=await client.search('fire',{limit:10})
  assert.ok(fireRes.total>50&&fireRes.items.length===10)

  const bench=benchSynthetic(100000)
  assert.ok(bench.budgets.totalGzipOk,'totalGzipBytes='+bench.totalGzipBytes)
  assert.ok(bench.budgets.startupDownload1MOk,'startup='+bench.manifestGzipBytes)
  assert.ok(bench.budgets.searchOk,'searchMaxMs='+bench.searchMaxMs)
})

test('per-component threejs-module export is slim and runs in Node across 8 packs',async()=>{
  const full=await makeTemplate()
  const dir=path.join(root,'tmp-step6-export-test')
  await rm(dir,{recursive:true,force:true})
  await mkdir(dir,{recursive:true})
  try{
    // Include both finishers to exercise each choreography in the slim export.
    const ids=[1001,2733,4401,4505,4785,4824,4886,4926,4927]
    const sizes={}
    for(const id of ids){
      const doc=await api.get(id)
      const res=await api.exportDoc(doc,'threejs-module',{
        loadTemplate:kinds=>makeTemplate(kinds)
      })
      const file=res.files[0]
      sizes[doc.render.kind]=file.data.length
      assert.ok(file.data.length<full.length*0.65,'Expected slim template for '+doc.render.kind+': '+file.data.length+' vs '+full.length)

      const mjsPath=path.join(dir,file.name)
      await writeFile(mjsPath,file.data)
      const mod=await import(pathToFileURL(mjsPath).href)
      const fx=mod.createEffect({lod:1})
      fx.update(0.45)
      fx.group.updateMatrixWorld(true)
      let meshes=0
      fx.group.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)meshes++;assert.ok(o.matrixWorld.elements.every(Number.isFinite))})
      assert.ok(meshes>0,'Expected rendered geometry for #'+id)
      if(doc.render.kind==='atlas')assert.ok(fx.group.getObjectByName('Medium')?.count>0)
      fx.dispose()
    }
  }finally{
    await rm(dir,{recursive:true,force:true})
  }
})
