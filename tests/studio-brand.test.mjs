import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {diagnostic,monitor} from '../mcp/diagnostics.mjs'
import {projectArchive,zip} from '../src/export/archive.js'
import {studioLogo} from '../src/ui/workspaceNav.js'
import {release} from '../scripts/assets.mjs'

test('the editor and both README themes show the same Eteru VFX wordmark',async()=>{
  const logo=studioLogo()
  assert.match(logo,/aria-label="Eteru VFX"/)
  const paths=svg=>Array.from(svg.matchAll(/<path [^>]* d="([^"]+)"/g),m=>m[1])
  const wordmark=paths(logo)
  assert.ok(wordmark.length)
  for(const theme of ['light','dark']){
    const svg=await readFile(new URL('../docs/media/eteru-on-'+theme+'.svg',import.meta.url),'utf8')
    assert.match(svg,/<title>Eteru VFX<\/title>/)
    assert.deepEqual(paths(svg).slice(-wordmark.length),wordmark)
  }
})

test('source export accepts old and current release archives but rejects arbitrary folders',async()=>{
  const source=async name=>new Uint8Array(await zip([{name:name+'/index.html',data:'studio'}]).arrayBuffer())
  assert.match(release,/^Eteru-VFX-/)
  for(const name of [release,'Eteru-ThreeJS-VFX-2026.12.24']){
    const out=projectArchive(await source(name),'{}')
    assert.equal(out.name,name+'.zip')
    assert.ok((await out.file.text()).includes(name+'/project.json'))
  }
  const other=await source('Other-2026.12.24')
  assert.throws(()=>projectArchive(other,'{}'),/Invalid Eteru VFX archive/)
})

test('Live reports outages and recovery without printing shared document data or repeating a failure',()=>{
  const lines=[]
  const log=diagnostic('Live',line=>lines.push(line))
  const report=monitor('Read stream',log)
  const error=new SyntaxError('private data')
  report()
  report(error)
  report(error)
  report()
  report()
  report(error)
  assert.equal(lines.length,3)
  assert.match(lines[0],/^\d{4}-\d\d-\d\dT\S+Z \[Eteru VFX\] \[Live\] Read stream failed SyntaxError$/)
  assert.match(lines[1],/Read stream recovered$/)
  assert.match(lines[2],/Read stream failed SyntaxError$/)
  log('one line\r\nnext')
  assert.match(lines.at(-1),/one line next$/)
})
