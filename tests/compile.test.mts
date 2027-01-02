import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdir,mkdtemp,readFile,rename,rm,utimes,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {promisify} from 'node:util'
import {fileURLToPath} from 'node:url'

const run=promisify(execFile)
const compiler=fileURLToPath(new URL('../build/compile.mjs',import.meta.url))

test('the compiler keeps ESM paths and only replaces or prunes its own outputs',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'Eteru VFX TS '))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5}))
  const local=(name:string)=>path.join(dir,name)
  const compile=(...args:string[])=>run(process.execPath,[compiler,...args],{cwd:dir,windowsHide:true})
  for(const name of ['src','examples','mcp','tests','scripts'])await mkdir(local(name))
  await writeFile(local('src/level.ts'),'export const level:number=3\n')
  await writeFile(local('src/external.d.ts'),'export declare const host:string\n')
  await writeFile(local('mcp/read.mts'),"import {level} from '../src/level.js'\nconsole.log(level)")
  await writeFile(local('src/manual.js'),'// retained')
  await writeFile(local('package.json'),'{"type":"module"}')
  await compile()
  const result=await run(process.execPath,[local('mcp/read.mjs')],{cwd:dir,windowsHide:true})
  assert.equal(result.stdout.trim(),'3')
  await assert.rejects(readFile(local('src/external.d.js')),{code:'ENOENT'})
  assert.doesNotMatch((await compile()).stderr,/Eteru VFX · compiled/)
  await rename(local('src/level.ts'),local('src/next.ts'))
  await compile()
  await assert.rejects(readFile(local('src/level.js')),{code:'ENOENT'})
  assert.equal(await readFile(local('src/manual.js'),'utf8'),'// retained')

  const foreign=local('src/next.js')
  await writeFile(foreign,'// local change')
  const later=new Date(Date.now()+60_000)
  await utimes(foreign,later,later)
  await assert.rejects(compile(),/Unmanaged output/)
  await assert.rejects(compile('--force'),/Unmanaged output/)
  assert.equal(await readFile(foreign,'utf8'),'// local change')
})
