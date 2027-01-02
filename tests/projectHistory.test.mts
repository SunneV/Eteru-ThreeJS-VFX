import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {parseHTML} from 'linkedom'
import {launch,serve} from '../scripts/cdp.mjs'
import {createBlankCreativeDoc} from '../src/catalog/creativeConvert.js'
import {savedList} from '../src/ui/studioLibrary.js'

test('My FX shows the current version and treats the project name as text',async()=>{
  const {document}=parseHTML('<main id="creativeShelf"><span class="crLibraryCount"></span><section></section></main>')
  const grid=document.querySelector('section')
  const doc={name:'Sky <img src=x> "echo"',duration:7,layers:[]}
  await savedList(grid,{active:'one',list:async()=>[{id:'one',doc,updated:1,versionId:14}]},'sky')
  assert.equal(grid.querySelector('img'),null)
  assert.equal(grid.querySelector('b').textContent,doc.name)
  const button=grid.querySelector('[data-cr="history:one"]')
  assert.equal(button.textContent,'v14')
  assert.match(button.getAttribute('aria-label'),/Version history/)
})

test('browser: My FX upgrades v1, archives writes atomically and restores older versions across reloads',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'eteru-version-test-'))
  const prev=process.env.VFX_WORKSPACE
  process.env.VFX_WORKSPACE=dir
  const report=process.env.VFX_REVIEW_REPORT
  let server,browser
  t.after(async()=>{
    await browser?.close()
    server?.close()
    if(prev==null)delete process.env.VFX_WORKSPACE
    else process.env.VFX_WORKSPACE=prev
    await rm(dir,{recursive:true,force:true,maxRetries:3})
  })
  server=await serve()
  browser=await launch({profile:path.join(dir,'profile')})
  const page=await browser.page()
  const run=code=>page.evaluate(code)
  const el=q=>'document.querySelector('+JSON.stringify(q)+')'
  async function until(code){
    for(let i=0;i<160&&!page.errors.length;i++){
      if(await run('!!('+code+')'))return
      await new Promise(resolve=>setTimeout(resolve,80))
    }
    throw Error('Timed out: '+code+' '+page.errors.join(' '))
  }
  async function click(q){await until(el(q));await run(el(q)+'.click()')}
  async function capture(name){
    if(!report)return
    await mkdir(report,{recursive:true})
    await new Promise(resolve=>setTimeout(resolve,240))
    await run('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>r(true))))')
    const {data}=await page.call('Page.captureScreenshot',{format:'png'})
    await writeFile(path.join(report,name+'.png'),Buffer.from(data,'base64'))
  }

  await page.call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false})
  const original=createBlankCreativeDoc('Solar Bloom')
  const row={id:'legacy',updated:Date.now()-3_600_000,doc:original}
  await page.goto(server.origin+'/assets/dummy.svg')
  await run(`new Promise((resolve,reject)=>{
    const req=indexedDB.open('eteru-creative-projects',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('projects',{keyPath:'id'})
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const tx=req.result.transaction('projects','readwrite')
      tx.objectStore('projects').add(${JSON.stringify(row)})
      tx.oncomplete=()=>{req.result.close();resolve(true)}
      tx.onabort=()=>reject(tx.error)
    }
  })`)
  async function reopen(){
    await page.goto(server.origin+'/?project=legacy')
    await until(el('[data-cr="shelfMode:mine"]'))
    await run(`import('/src/ui/myEffects.js').then(({myEffects})=>{
      window.testLibrary=myEffects(()=>{},()=>{})
      testLibrary.select('legacy')
    })`)
  }
  await reopen()
  assert.deepEqual(await run("testLibrary.version('legacy','1')"),original)
  const edited={...original,duration:5.25,name:'Solar Bloom · Amber'}
  const blue={...edited,duration:6.5,name:'Solar Bloom · Glacial',colorDirector:{...edited.colorDirector,primaryHue:202,accentHue:250}}
  await run(`Promise.all([testLibrary.save(${JSON.stringify(edited)}),testLibrary.save(${JSON.stringify(blue)}),
    testLibrary.save(${JSON.stringify(blue)}),testLibrary.rename('legacy','Solar Bloom · Finale')])`)
  const versions=()=>run("testLibrary.versions('legacy')")
  const saved=await versions()
  assert.deepEqual(saved.map(v=>v.versionId),[4,3,2,1])
  assert.equal(saved[0].current,true)
  assert.ok(saved.every(v=>!('doc' in v)))
  assert.deepEqual(await run("testLibrary.version('legacy',2)"),edited)

  // Simulate a storage failure *after* the snapshot has been staged.
  await run(`(async()=>{
    const orig=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args){
      if(this.name==='projects')throw new DOMException('Full','QuotaExceededError')
      return orig.apply(this,args)
    }
    try{await testLibrary.save(${JSON.stringify(original)})}
    finally{IDBObjectStore.prototype.put=orig}
  })()`)
  assert.deepEqual(await versions(),saved)
  await reopen()
  await click('[data-cr="shelfMode:mine"]')
  await click('[data-cr="history:legacy"]')
  await until(el('#crProjectHistory canvas'))
  await click('#crProjectHistory [data-version="2"]')
  await until(el('#crProjectHistory .historyRestore:not(:disabled)'))
  await until(el('#crProjectHistory canvas'))
  await click('#crProjectHistory .historyPlayer button')
  await until(el('#crProjectHistory [aria-label="Pause preview"]'))
  await click('#crProjectHistory .historyPlayer button')
  await run(`(()=>{const s=document.querySelector('#crProjectHistory input')
    s.value='1.87';s.dispatchEvent(new Event('input'))})()`)
  await capture('project-history-preview')
  assert.deepEqual(await versions(),saved)
  await click('#crProjectHistory .historyRestore')
  await until('!document.querySelector("#crProjectHistory")')
  assert.deepEqual((await versions()).map(v=>v.versionId),[5,4,3,2,1])
  await reopen()
  const restored=await run("testLibrary.read('legacy')")
  assert.equal(restored.restoredFrom,2)
  assert.deepEqual(restored.doc,edited)
  assert.deepEqual(await run("testLibrary.version('legacy',3)"),blue)
  assert.equal(await run("testLibrary.version('legacy',4).then(d=>d.name)"),'Solar Bloom · Finale')
  await click('[data-cr="shelfMode:mine"]')
  await click('[data-cr="history:legacy"]')
  await until(el('#crProjectHistory canvas'))
  assert.equal(await run(el('#crProjectHistory .restoredFrom')+'.textContent'),'Restored from v2')
  await capture('project-history-restored')
  await click('#crProjectHistory .historyCopy')
  await until('!document.querySelector("#crProjectHistory")')
  const list=await run('testLibrary.list()')
  const copy=list.find(p=>p.id!=='legacy')
  assert.equal(copy.versionId,1)
  assert.deepEqual(copy.doc,{...edited,name:edited.name+' copy'})
  // Independent connections must archive the real preceding version, not a
  // stale in-memory copy from one tab.
  const peer=await browser.page()
  await peer.goto(server.origin+'/assets/dummy.svg')
  const copyId=JSON.stringify(copy.id)
  await Promise.all([
    run(`testLibrary.rename(${copyId},'Flame')`),
    peer.evaluate(`import('/src/ui/projectHistoryStore.js').then(m=>m.writeProject(${copyId},{name:'Frost'}))`)
  ])
  const parallel=await run(`testLibrary.versions(${copyId})`)
  assert.deepEqual(parallel.map(v=>v.versionId),[3,2,1])
  assert.deepEqual(parallel.map(v=>v.name).sort(),['Flame','Frost',copy.doc.name].sort())
  assert.deepEqual(peer.errors,[])
  await peer.close()
  await run(`(async()=>{
    const prior=window.confirm
    window.confirm=()=>true
    try{await testLibrary.remove('legacy')}finally{window.confirm=prior}
  })()`)
  assert.deepEqual(await versions(),[])
  assert.equal(await run("testLibrary.version('legacy',3)"),undefined)
  assert.deepEqual((await run('testLibrary.list()')).map(p=>p.id),[copy.id])
  assert.deepEqual(page.errors,[])
})
