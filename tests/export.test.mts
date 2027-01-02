import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {inflateRawSync} from 'node:zlib'
import {build} from 'esbuild'
import {readLock} from '../scripts/ids.mjs'
import {bundleEditor,distSources,editorPreloads,makeArchive,makeTemplate,publicPath,release,root} from '../scripts/assets.mjs'

function unpackZip(buf){
  const files=new Map()
  let offset=0
  while(offset+30<=buf.length&&buf.readUInt32LE(offset)===0x04034b50){
    const length=buf.readUInt32LE(offset+18)
    const nameEnd=offset+30+buf.readUInt16LE(offset+26)
    const start=nameEnd+buf.readUInt16LE(offset+28)
    const name=buf.toString('utf8',offset+30,nameEnd)
    const packed=buf.subarray(start,start+length)
    const format=buf.readUInt16LE(offset+8)
    files.set(name,format===8?inflateRawSync(packed):packed)
    offset=start+length
  }
  return files
}

test('publicPath serves assets and examples while rejecting traversal and dotfiles',()=>{
  assert.equal(publicPath('assets/stills/manifest.json'),true)
  assert.equal(publicPath('assets/plates/plate_night.webp'),true)
  assert.equal(publicPath('examples/basic.html'),true)
  assert.equal(publicPath('index.html'),true)
  assert.equal(publicPath('dist/index.html'),false)
  assert.equal(publicPath('.git/config'),false)
  for(const name of ['src/main.js.123.tmp','mcp/local.env','mcp/access-token.json','tests/api.token.lock',
    'scripts/cert.pem','src/.private/data.js','examples/node_modules/tmp/file.js','docs/../tools/x.mts',
    '.vfx-workspace/docker.json','docker/site.key']){
    assert.equal(publicPath(name),false,name)
  }
})

test('source archive includes assets, manifests, src and mcp without base64 bloat',async()=>{
  const files=unpackZip(await makeArchive())
  for(const rel of [
    'assets/stills/manifest.json',
    'assets/plates/manifest.json',
    'assets/stills/featured/44.webp',
    'assets/plates/plate_night.webp',
    'src/ui/thumbs.js',
    'src/ui/thumbs.ts',
    'tools/compile.mts',
    'tsconfig.strict.json',
    'docker/activate.sh',
    'deploy.bat',
    'src/ui/stillManifest.js',
    'mcp/server.mjs'
  ]){
    assert.ok(files.has(release+'/'+rel),'Missing '+rel)
  }
  const stillsSrc=files.get(release+'/src/ui/frames.js').toString('utf8')
  assert.doesNotMatch(stillsSrc,/data:image\/webp;base64/)
})

test('preloads deduplicate shared modules and leave lazy packs and external imports alone',()=>{
  const dep=path=>({path,kind:'import-statement'})
  const shared='dist/chunks/common.js'
  const outputs={
    'dist/app.js':{imports:[dep('dist/chunks/main.js'),dep(shared),{kind:'dynamic-import',path:'dist/chunks/optional.js'}]},
    'dist/chunks/main.js':{bytes:500,imports:[dep(shared),{...dep('three'),external:true}]},
    [shared]:{bytes:999,imports:[dep('dist/chunks/basis.js')]},
    'dist/chunks/basis.js':{bytes:100,imports:[dep(shared)]},
    'dist/chunks/optional.js':{bytes:9000,imports:[]}
  }
  const rest=['./chunks/common.js','./chunks/main.js','./chunks/basis.js']
  assert.deepEqual(editorPreloads({outputs},'dist'),['./app.js',...rest])
  const classic='dist/chunks/classic.js'
  outputs['dist/app.js'].imports.push({kind:'dynamic-import',path:classic})
  outputs[classic]={entryPoint:'src/effects/classic/runtime.js',bytes:800,imports:[dep(shared)]}
  assert.deepEqual(editorPreloads({outputs},'dist'),['./app.js','./chunks/classic.js',...rest])
  assert.deepEqual(editorPreloads({outputs},'dist'),editorPreloads({outputs},path.join(root,'dist')))
})

test('the split production catalog initializes its packs before resolving reaction sources',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'vfx-catalog-'))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:3}))
  const html=await readFile(path.join(root,'index.html'),'utf8')
  const entry=html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/i)?.[1]
  assert.ok(entry)
  const {outputFiles,metafile}=await bundleEditor(entry,dir,{metafile:true})
  const preloads=editorPreloads(metafile,dir)
  const paths=new Set(outputFiles.map(f=>f.path))
  assert.ok(preloads.length&&preloads.length<paths.size-1)
  assert.ok(preloads.every(rel=>paths.has(path.resolve(dir,rel))))
  const initial=new Set(preloads.map(rel=>path.resolve(dir,rel)))
  const classic=Object.keys(metafile.outputs).find(file=>metafile.outputs[file].entryPoint==='src/effects/classic/runtime.js')
  assert.ok(classic)
  assert.equal(preloads[0],'./app.js')
  assert.equal(path.resolve(dir,preloads[1]),path.resolve(root,classic))
  for(const name of ['src/export/atlasTools.js','src/ui/combatStudio.js','src/combat/runtime.js']){
    const chunks=Object.keys(metafile.outputs).filter(file=>metafile.outputs[file].inputs[name]?.bytesInOutput>0)
    assert.ok(chunks.length,'missing optional module '+name)
    if(name!=='src/combat/runtime.js')assert.ok(chunks.some(file=>metafile.outputs[file].entryPoint===name),'missing entry '+name)
    assert.ok(chunks.every(file=>!initial.has(path.resolve(root,file))),name+' loaded before use')
  }
  const catalog=Object.keys(metafile.outputs).find(name=>metafile.outputs[name].inputs['src/catalog/collection.js']?.bytesInOutput>0)
  assert.ok(catalog,'catalog missing from the production build')
  await writeFile(path.join(dir,'package.json'),'{"type":"module"}')
  await Promise.all(outputFiles.map(async f=>{
    await mkdir(path.dirname(f.path),{recursive:true})
    await writeFile(f.path,f.contents)
  }))
  // Loading just this chunk exposes accidental dependence on side effects
  // from unrelated UI chunks. Public IDs must match the unbundled catalog.
  const chunk=await import(pathToFileURL(path.resolve(root,catalog)).href)
  const {effects,keyOfId}=await import('../src/catalog/collection.js')
  const lock=readLock()
  // esbuild may rename exports, or expose the ID map instead of the array.
  const candidates=Object.values(chunk).map(v=>v instanceof Map?[...v.values()]:v)
  const records=candidates.find((v):v is {id:number,kind:string}[]=>Array.isArray(v)&&v.length===effects.length&&v.every(e=>Number.isSafeInteger(e?.id)&&e.kind))
  assert.ok(records,'missing preset records in the production catalog')
  assert.deepEqual(Object.fromEntries(records.map(e=>[e.id,keyOfId(e.id)])),
    Object.fromEntries(Object.entries<{key:string}>(lock).map(([id,e])=>[id,e.key])))
  assert.deepEqual(JSON.parse(JSON.stringify(records)),JSON.parse(JSON.stringify(effects)))
})

test('distSources replaces source.js cleanly for multi-file dist builds',async()=>{
  const {outputFiles}=await build({
    absWorkingDir:root,
    entryPoints:['src/export/source.js'],
    bundle:true,
    format:'esm',
    write:false,
    plugins:[distSources()]
  })
  const text=outputFiles[0].text
  assert.doesNotMatch(text,/import\.meta\.url|__eteru_vfx\//)
  assert.match(text,/source\.zip/)
  assert.match(text,/effect\.mjs/)
  const template=await makeTemplate()
  assert.ok(template.length>100000)
  const manifest=JSON.parse(await readFile(path.join(root,'assets/stills/manifest.json'),'utf8'))
  assert.ok(Object.keys(manifest.sets.featured).length>=24)
})
