import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {inflateRawSync} from 'node:zlib'
import {build} from 'esbuild'
import {distSources,makeArchive,makeTemplate,publicPath,release,root} from '../scripts/assets.mjs'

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
})

test('source archive includes assets, manifests, src and mcp without base64 bloat',async()=>{
  const files=unpackZip(await makeArchive())
  for(const rel of [
    'assets/stills/manifest.json',
    'assets/plates/manifest.json',
    'assets/stills/featured/44.webp',
    'assets/plates/plate_night.webp',
    'src/ui/thumbs.js',
    'src/ui/stillManifest.js',
    'mcp/server.mjs'
  ]){
    assert.ok(files.has(release+'/'+rel),'Missing '+rel)
  }
  const stillsSrc=files.get(release+'/src/ui/frames.js').toString('utf8')
  assert.doesNotMatch(stillsSrc,/data:image\/webp;base64/)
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
