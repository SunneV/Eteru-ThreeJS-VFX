import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {inflateRawSync} from 'node:zlib'
import {build} from 'esbuild'
import {browserThree} from '../scripts/three-vendor.mjs'
import {makeArchive,makeTemplate,noticeText,release,root} from '../scripts/assets.mjs'

const read=file=>readFile(path.join(root,file),'utf8')
// Resolve the package walking up if needed (worktrees share parent node_modules).
function resolveThreeDir(){
  try{return path.dirname(path.dirname(fileURLToPath(import.meta.resolve('three'))))}catch{}
  let dir=root
  for(let i=0;i<5;i++){
    const candidate=path.join(dir,'node_modules','three')
    if(existsSync(path.join(candidate,'LICENSE')))return candidate
    const parent=path.dirname(dir)
    if(parent===dir)break
    dir=parent
  }
  throw Error('Could not resolve node_modules/three')
}
const threeDir=resolveThreeDir()
const credits=['LICENSE','NOTICE','THIRD_PARTY.md','assets/flags/LICENSE',
  'vendor/three.LICENSE.txt','vendor/nixie-fx.LICENSE.txt','vendor/bree-serif.LICENSE.txt','vendor/nunito.LICENSE.txt',
  'vendor/watercolor-plants.LICENSE.txt']

test('release metadata and local copies of the Three.js files agree',async()=>{
  const pkg=JSON.parse(await read('package.json'))
  const lock=JSON.parse(await read('package-lock.json')).packages
  assert.equal(pkg.license,'Apache-2.0')
  assert.equal(lock[''].license,pkg.license)
  assert.equal(lock['node_modules/three'].license,'MIT')
  assert.equal(lock['node_modules/three'].version,pkg.dependencies.three)
  assert.equal(lock['node_modules/esbuild'].license,'MIT')
  assert.equal(lock['node_modules/linkedom'].license,'ISC')
  for(const [local,upstream] of [
    ['three.LICENSE.txt','LICENSE'],['OrbitControls.js','examples/jsm/controls/OrbitControls.js'],
  ]){
    // A Windows checkout may use CRLF while the npm tarball keeps LF.
    const same=(await read('vendor/'+local)).replaceAll('\r\n','\n')===(await readFile(path.join(threeDir,upstream),'utf8')).replaceAll('\r\n','\n')
    assert.ok(same,'Review changed vendor file '+local)
  }
  for(const name of ['three.core','three.module']){
    const local=await read('vendor/'+name+'.min.js')
    assert.ok(local.replaceAll('\r\n','\n')===await browserThree(name),'Run node scripts/three-vendor.mjs to update '+name)
  }
  const notice=await read('NOTICE')
  assert.match(notice,/NixieFX 0\.1\.25/)
  assert.match(notice,/TypeTogether.*Reserved Font Names "Bree" and "Bree Serif"/)
  assert.match(notice,/The Nunito Project Authors/)
})

test('source archive and offline credits retain complete license texts',async()=>{
  const files=new Map()
  const archive=await makeArchive()
  // The release ZIP32 writer emits local headers without data descriptors.
  let offset=0
  while(archive.readUInt32LE(offset)===0x04034b50){
    const length=archive.readUInt32LE(offset+18)
    const nameEnd=offset+30+archive.readUInt16LE(offset+26)
    const start=nameEnd+archive.readUInt16LE(offset+28)
    const name=archive.toString('utf8',offset+30,nameEnd)
    const packed=archive.subarray(start,start+length)
    const format=archive.readUInt16LE(offset+8)
    files.set(name,format===8?inflateRawSync(packed):packed)
    offset=start+length
  }
  const text=await noticeText()
  for(const name of credits){
    const expected=await read(name)
    assert.ok(text.includes(expected),'Missing offline notice '+name)
    assert.equal(files.get(release+'/'+name)?.toString('utf8'),expected,name)
  }
  assert.equal([...files.keys()].some(n=>n.includes('/node_modules/')),false)
  assert.ok(files.has(release+'/assets/stills/manifest.json'))
  assert.ok(files.has(release+'/assets/plates/manifest.json'))
  for(const name of ['docs/media/eteru-on-light.svg','docs/media/eteru-on-dark.svg']){
    assert.equal(files.get(release+'/'+name)?.toString('utf8'),await read(name),name)
  }
})

test('ESM export retains Eteru VFX notices and an external Three.js dependency',async()=>{
  const template=await makeTemplate()
  assert.match(template.slice(0,200),/SPDX-License-Identifier: Apache-2.0/)
  for(const file of ['LICENSE','NOTICE','vendor/three.LICENSE.txt']){
    assert.ok(template.includes(await read(file)),'Missing module notice '+file)
  }
  assert.match(template,/from ["']three["']/)
})

test('review dependency inventory when the browser bundle gains an external input',async()=>{
  const {metafile}=await build({
    absWorkingDir:root,entryPoints:['src/ui/app.js'],bundle:true,
    write:false,format:'esm',metafile:true
  })
  const inputs=Object.keys(metafile.inputs).map(name=>name.replaceAll('\\','/').replace(/^.*\/node_modules\//,'node_modules/'))
  const external=inputs.filter(name=>!name.startsWith('src/')).sort()
  assert.deepEqual(external,[
    'node_modules/three/build/three.core.js',
    'node_modules/three/build/three.module.js',
    'vendor/OrbitControls.js',
    'vendor/nixie-fx.js'
  ])
})
