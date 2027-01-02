import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFile,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {build} from 'esbuild'
import {atlas} from '../src/packs/atlas/pack.js'
import {launch,probe,serve} from '../scripts/cdp.mjs'

// A minimal local fixture exercises the optional side-by-side viewer without
// a separately installed effects library. Both renderers use real WebGL.
async function comparison(dir){
  await mkdir(path.join(dir,'effects'),{recursive:true})
  const entry={id:atlas[0].id,title:'Preview',slug:'lifecycle',name:'Lifecycle',
    category:'screen',methods:[],duration:20,camera:[6,1],defaults:{},parameters:{}}
  await writeFile(path.join(dir,'manifest.json'),JSON.stringify([entry]))
  await writeFile(path.join(dir,'effects','lifecycle.js'),`
    export default function(){
      window.loads++
      return {
        update(){window.ticks++},
        reset(){window.resets++},
        dispose(){window.disposals++}
      }
    }
  `)
  await copyFile('scripts/atlas-compare.html',path.join(dir,'index.html'))
  await build({entryPoints:['scripts/atlas-compare.js'],bundle:true,format:'esm',target:'es2022',
    minify:true,outfile:path.join(dir,'compare.js')})
}

interface ProbeResources {
  loads:number
  ticks:number
  disposals:number
  resets:number
  observers:number
  programs:number
}
declare global {
  interface Window extends Pick<ProbeResources,'loads'|'ticks'|'disposals'|'resets'> {
    resources:()=>ProbeResources
    __vfxProbe:{programs:()=>number}
  }
}
function observe(){
  const observers=new Set()
  window.loads=window.ticks=window.disposals=window.resets=0
  window.ResizeObserver=class extends ResizeObserver{
    override observe(node){observers.add(this);super.observe(node)}
    override disconnect(){observers.delete(this);super.disconnect()}
  }
  window.resources=()=>({loads:window.loads,disposals:window.disposals,ticks:window.ticks,resets:window.resets,
    observers:observers.size,programs:window.__vfxProbe.programs()})
}

test('browser: the optional atlas comparison closes both previews once on navigation',{
  skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:120000
},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'atlas-comparison-'))
  let browser,server
  t.after(async()=>{
    server?.close()
    await browser?.close()
    await rm(dir,{recursive:true,force:true,maxRetries:4})
  })
  const directory=path.join(dir,'public')
  await comparison(directory)
  server=await serve({directory,workspace:path.join(dir,'workspace')})
  browser=await launch({profile:path.join(dir,'profile')})
  const page=await browser.page({init:probe+';('+observe.toString()+')()'})
  await page.goto(server.origin+'/')
  const result=await page.evaluate('('+String(async function(){
    const wait=()=>new Promise(resolve=>setTimeout(resolve,30))
    const hide=persisted=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted}))
    for(let i=0;i<200&&window.ticks<2;i++)await wait()
    const before=window.resources()
    hide(true)
    document.getElementById('restart').click()
    const reused=window.resources()
    hide(false)
    hide(false)
    const closed=window.resources()
    await wait()
    await wait()
    return {before,reused,closed,after:window.resources()}
  })+')()')
  assert.deepEqual(page.errors,[])
  const {before,reused,closed,after}=result
  assert.ok(before.observers>=2&&before.ticks>=2&&before.programs>0)
  assert.equal(reused.resets,1)
  assert.equal(reused.disposals,0)
  assert.equal(closed.disposals,1)
  assert.equal(closed.observers,0)
  assert.equal(closed.programs,0)
  assert.deepEqual(after,closed)
})
