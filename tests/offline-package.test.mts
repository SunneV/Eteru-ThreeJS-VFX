import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {build} from 'esbuild'
import {checked} from '../scripts/windowsRuntime.mjs'

test('the Windows bundle checks pinned runtime bytes before archiving them',()=>{
  const example={url:'file',sha256:'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'}
  assert.equal(checked(Buffer.from('abc'),example).toString(),'abc')
  assert.throws(()=>checked(Buffer.from('abcd'),example),/Unexpected SHA-256/)
})

test('offline ZIP server runs outside a checkout, streams ranges and only serves dist', {timeout:30000},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'Eteru VFX offline '))
  const dist=path.join(dir,'dist')
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5}))
  await mkdir(dist)
  await writeFile(path.join(dist,'index.html'),'studio')
  await writeFile(path.join(dist,'sample file.js'),'0123456789')
  await build({entryPoints:['scripts/offline.mjs'],bundle:true,platform:'node',target:'node20',
    format:'esm',outfile:path.join(dir,'server.mjs')})
  const child=spawn(process.execPath,['server.mjs'],{
    cwd:dir,env:{...process.env,PORT:'0',NO_OPEN:'1'},windowsHide:true,stdio:['ignore','pipe','pipe']
  })
  const finished=once(child,'close')
  try{
    const origin=await new Promise<string>((resolve,reject)=>{
      let output=''
      child.once('error',reject)
      child.once('exit',()=>reject(Error(output||'Server exited before listening')))
      child.stderr.on('data',data=>{output+=data})
      child.stdout.on('data',data=>{
        output+=data
        const url=output.match(/http:\/\/127\.0\.0\.1:\d+\//)
        if(url)resolve(url[0])
      })
    })
    const get=(name:string,opts?:RequestInit)=>fetch(origin+name,opts)
    assert.equal(await (await get('')).text(),'studio')
    const head=await get('sample%20file.js',{method:'HEAD'})
    assert.match(head.headers.get('Content-Type')??'',/^text\/javascript/)
    assert.equal(head.headers.get('Content-Length'),'10')
    assert.equal(await head.text(),'')
    for(const [range,expected] of [['1-3','123'],['7-','789'],['-2','89'],['6-12','6789']]){
      const res=await get('sample%20file.js',{headers:{Range:'bytes='+range}})
      assert.equal(res.status,206)
      assert.equal(await res.text(),expected)
    }
    const invalid=await get('sample%20file.js',{headers:{Range:'bytes=10-11'}})
    assert.equal(invalid.status,416)
    assert.equal(invalid.headers.get('Content-Range'),'bytes */10')
    assert.equal((await get('server.mjs')).status,404)
    assert.equal((await get('runtime/node.exe')).status,404)
    assert.equal((await get('',{method:'POST'})).status,405)
    assert.equal((await get('%')).status,400)
  }finally{
    child.kill()
    await finished
  }
})
