import {test} from 'node:test'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {launch,serve} from '../scripts/cdp.mjs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'

test('browser: review local MCP changes before applying, reject and undo without modifying the original', {
  skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:180000
},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'eteru-live-'))
  const prev=process.env.VFX_WORKSPACE
  process.env.VFX_WORKSPACE=dir
  t.after(async()=>{
    if(prev==null)delete process.env.VFX_WORKSPACE
    else process.env.VFX_WORKSPACE=prev
    await rm(dir,{recursive:true,force:true,maxRetries:3})
  })
  const server=await serve()
  t.after(()=>server.close())
  const browser=await launch({profile:path.join(dir,'profile')})
  const out=process.env.VFX_REVIEW_REPORT
  const page=await browser.page()
  const wait=t=>new Promise(r=>setTimeout(r,t))
  const run=code=>page.evaluate(code)
  const capture=async (name)=>{if(!out)return;const {data}=await page.call('Page.captureScreenshot',{format:'png'});await writeFile(out+'/'+name+'.png',Buffer.from(data,'base64'))}
  const el=q=>'document.querySelector('+JSON.stringify(q)+')'
  async function until(code){
   for(let i=0;i<100&&!page.errors.length;i++){
     if(await run('!!('+code+')'))return
     await wait(120)
   }
   throw Error('Timeout '+code+' '+page.errors.join(' '))
  }
  const click=async q=>{await until(el(q));await run(el(q)+'.click()');await wait(400)}
  const tool=(name,args={},fail=false)=>{
   const req=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})
   const res=spawnSync(process.execPath,['mcp/server.mjs'],{input:req+'\n',encoding:'utf8',windowsHide:true})
   assert.equal(res.status,0,res.stderr)
   const r=JSON.parse(res.stdout).result
   assert.equal(r.isError,fail,r.content.at(-1).text.slice(0,200))
   return r.structuredContent
  }
  try{
   await page.call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
   const forbidden=await fetch(server.origin+'/__eteru_vfx/live/editor',{method:'POST',headers:{Origin:'https://example.com','X-Eteru-Studio':'editor'},body:'{}'})
   assert.equal(forbidden.status,403)
   await page.goto(server.origin+'/?creative=new')
   await until(el('#crShelfQuery'))
   await wait(650)
   await click('[data-cr="shelfMode:blocks"]')
   await click('[data-cr="addBlock:blk-beam-tube"]')
   await click('#creativeInspector [data-dock="right"]')
   assert.ok(await run('document.querySelector("#view").clientWidth < innerWidth-200'))
   await click('#btnLive')
   assert.equal(await run('document.querySelector("#view").clientWidth'),1920)
   await click('[data-live="connect"]')
   tool('vfx_editor',{},true)
   await click('[data-ai="share"]')
   const orig=tool('vfx_editor')
   assert.ok(orig.selectedLayer)
   tool('vfx_search',{query:'Hoshi Fall'})
   const proposal=tool('vfx_edit',{ref:'editor:active',revision:orig.revision,patch:[
      {op:'replace',path:'/name',value:'Northern Current'},
      {op:'replace',path:'/duration',value:6.25},
      {op:'add',path:'/layers/0/effect/palette',value:['#083b47','#17ddf0','#c1efff']},
      {op:'replace',path:'/layers/0/transform/scale',value:.65}
    ]})
   assert.equal(proposal.proposal,true)
   await until(el('[data-ai="apply"]:not(:disabled)'))
   await until(el('.aiFrame canvas:not([hidden])'))
   await wait(900)
   assert.equal(tool('vfx_editor').doc.duration,orig.doc.duration)
   await capture('ai-review')
   await click('[data-ai="play"]')
   await click('[data-ai="before"]')
   await until(el('.aiFrame canvas:not([hidden])'))
   await click('[data-ai="after"]')
   await click('[data-ai="apply"]')
   await wait(1100)
   assert.equal(tool('vfx_editor').doc.duration,6.25)
   await click('[data-result="Applied"]')
   assert.match(await run(el('.aiDiff')+'.textContent'),/3\.6 → 6\.25/)
   await capture('ai-applied')
   await click('[data-ai="undo"]')
   await wait(1000)
   const restored=tool('vfx_editor')
   assert.deepEqual(restored.doc,orig.doc)
   assert.notEqual(restored.revision,orig.revision)
   tool('vfx_edit',{ref:'editor:active',revision:orig.revision,patch:{duration:7.7}},true)
   tool('vfx_edit',{ref:'editor:active',revision:restored.revision,patch:{duration:7.7}})
   await click('[data-ai="reject"]')
   assert.equal(tool('vfx_editor').doc.duration,orig.doc.duration)
   tool('vfx_library',{action:'list'},true)
   await click('[data-ai="library"]')
   const list=tool('vfx_library',{action:'list'})
   assert.equal(list.total,1)
   const {id}=list.items[0]
   const versions=tool('vfx_library',{action:'versions',id})
   assert.ok(versions.total>=3)
   const past=versions.items.find(v=>v.name==='Northern Current')
   assert.equal(tool('vfx_get',{ref:past.ref}).doc.duration,6.25)
   assert.deepEqual(tool('vfx_editor').doc,orig.doc)
   await click('[data-ai="library"]')
   tool('vfx_library',{action:'get',id},true)
   const takes=tool('vfx_variants',{ref:'editor:active',revision:restored.revision,styles:['swift','heavy','spiral']})
   assert.equal(takes.variants.length,3)
   await click('[data-ai="variant"][data-index="1"]')
   await click('[data-ai="split"]')
   await until(el('.aiSecond:not([hidden])'))
   assert.equal(await run('document.querySelectorAll(".aiFrame canvas").length'),2)
   await run('(()=>{const e=document.querySelector(".aiWipe");e.value=42;e.dispatchEvent(new Event("input",{bubbles:true}))})()')
   assert.equal(await run(el('.aiFrame')+'.style.getPropertyValue("--wipe")'),'42%')
   await capture('ai-split')
   await click('[data-ai="apply"]')
   await wait(1200)
   assert.deepEqual(tool('vfx_editor').doc,takes.variants[1].doc)
   await click('[data-ai="undo"]')
   await wait(950)
   assert.deepEqual(tool('vfx_editor').doc,orig.doc)
   const direct={ref:'editor:active',direct:true,edits:[{handle:'duration',value:4.7}]}
   tool('vfx_gizmo',{...direct,revision:tool('vfx_editor').revision},true)
   await click('[data-ai="direct"]')
   const shared=tool('vfx_editor')
   assert.equal(shared.allowHandles,true)
   tool('vfx_playback',{revision:shared.revision,action:'seek',time:.73})
   await wait(1200)
   const paused=tool('vfx_editor')
   assert.equal(paused.playing,false)
   assert.equal(paused.playhead,.73)
   tool('vfx_playback',{revision:shared.revision,action:'play'})
   await wait(1100)
   assert.equal(tool('vfx_editor').playing,true)
   tool('vfx_gizmo',{...direct,revision:shared.revision})
   await wait(1750)
   assert.equal(tool('vfx_editor').doc.duration,4.7)
   await click('[data-ai="undo"]')
   await wait(1000)
   assert.deepEqual(tool('vfx_editor').doc,orig.doc)
   await click('[data-ai="share"]')
   tool('vfx_editor',{},true)
   await click('[data-live="disconnect"]')
   await page.goto(server.origin+'/?combat=wave')
   await click('[data-battle="type:special"]')
   await until('location.search.includes("combat=special")')
   assert.ok(await run('location.search.includes("variant=angelic")'))
   await click('[data-battle="power:heavy"]')
   await click('[data-battle="wingMotion:butterfly"]')
   const url=await run('location.href')
   assert.match(url,/wingMotion=butterfly/)
   assert.match(url,/power=heavy/)
   await page.goto(server.origin+'/?library=attacks')
   await click('[data-school="Special"]')
   await until(el('button[data-play="special-angelic"] img')+'.naturalWidth===456')
   await capture('combat-special-library')
   await click('button[data-play="special-angelic"]')
   await until('location.search.includes("combat=special")')
   await capture('combat-special-active')
   await page.goto(url)
   await until(el('[data-battle="wingMotion:butterfly"][aria-pressed=true]'))
   await until(el('[data-battle="power:heavy"][aria-pressed=true]'))
  }finally{
   await capture('ai-end')
   await browser.close()
   assert.deepEqual(page.errors,[])
  }
})
