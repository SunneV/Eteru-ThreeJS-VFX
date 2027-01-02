import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch} from '../scripts/cdp.mjs'
import {prepare,readStatus} from '../scripts/review/prepare.mjs'
import {jobs,publishRecording,revised} from '../scripts/review/render.mjs'
import {filterRows,nextReview,previewLink,referenceTime,reviews} from '../scripts/review/model.js'
import {sequence,soundtrack} from '../scripts/review/sequence.mjs'
import {sampleRate} from '../src/combat/mixer.js'
import {reviewServer} from '../scripts/review/server.mjs'
import {initialState} from '../src/ui/editorSettings.js'
import {planCombat,readCombat} from '../src/api/index.js'
import {classes} from '../src/combat/space/classes.js'

function workspace(t){
  const dir=mkdtempSync(join(tmpdir(),'eteru-review-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:120}))
  const list=prepare(dir)
  return {dir,list}
}
async function host(t){
  const {dir,list}=workspace(t)
  const server=reviewServer(dir,8731)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const origin='http://127.0.0.1:'+(server.address() as import('node:net').AddressInfo).port
  const get=path=>fetch(origin+path)
  const state=async()=>await (await get('/state')).json()
  const send=(data,from=origin)=>fetch(origin+'/note',{method:'POST',headers:{origin:from,
    'Content-Type':'application/json'},body:JSON.stringify(data)})
  return {dir,list,origin,get,state,send}
}

test('the recorder, editor links, captions and selectable modes share a catalog',t=>{
  const {dir,list}=workspace(t),status=readStatus(dir)
  assert.equal(new Set(list.map(r=>r.id)).size,list.length)
  assert.equal(list.filter(r=>r.old==='still').length,40)
  assert.equal(list.filter(r=>r.kind==='spaceweapon').length,16)
  assert.equal(list.filter(r=>r.kind==='spacefield').length,18)
  for(const row of list){
    assert.ok(status.descriptions[row.id]?.length>20,String(row.id))
    assert.ok(row.seconds>0&&row.seconds<=120)
    assert.equal(new Set(row.modes).size,row.modes.length)
    for(const mode of row.modes){
      if(mode==='before')continue
      const params=new URLSearchParams(previewLink(row,mode))
      if(row.query){
        assert.ok(params.get('combat'))
        assert.ok(params.get('seed'))
        continue
      }
      const s=initialState(null,params,Number(params.get('fx')),false)
      assert.equal(s.id,row.id)
      assert.equal(s.repeat,true)
      assert.equal(s.seed,row.seed??row.id)
      if(mode==='cleave'||mode==='implode'){
        assert.equal(s.wardBreak,mode)
        assert.equal(s.shieldMode,'break')
      }else if(mode==='peony')assert.equal(s.wardShape,'peony')
      else if(mode==='focus'||mode==='spread')assert.equal(s.spread,Number(mode==='spread'))
      else assert.equal(s.shieldMode,mode==='default'?row.defaultMode:mode)
    }
  }
  assert.equal(jobs(list,{ids:'199',modes:'before,cleave'},true).length,2)
  assert.throws(()=>jobs(list,{modes:'before'}),/reference checkout/)
  assert.throws(()=>jobs(list,{ids:'999999'}),/Unknown preview/)
  assert.throws(()=>jobs(list,{ids:'199',modes:'invalid'}),/Unknown mode/)
  assert.throws(()=>jobs(list,{ids:'199,833',description:'one'}),/one ID/)
})

test('the battle gallery covers every hull and the six new field designs at a valid poster time',t=>{
  const {list}=workspace(t),hulls=new Set(),fields=new Set()
  for(const row of list.filter(r=>r.element==='Space Combat')){
    const plan=planCombat(readCombat(new URLSearchParams(row.query)))
    assert.ok(row.poster>=0&&row.poster<plan.duration,String(row.id))
    for(const unit of plan.units){
      hulls.add(unit.key)
      fields.add(unit.fieldId)
    }
  }
  assert.deepEqual([...hulls].sort(),Object.keys(classes).sort())
  for(const id of [5059,5060,5061,5062,5063,5064])assert.ok(fields.has(id),'field '+id)
})

test('battle references keep impact times and hold at the end while shield variants follow their phase',()=>{
  assert.equal(referenceTime(5.2,12.58,9.28,true),5.2)
  assert.equal(referenceTime(11,12.58,9.28,true),9.28)
  assert.equal(referenceTime(0,12.58,9.28,true),0)
  assert.equal(referenceTime(2,8,4,false),1)
})

test('the first complete battle stays available across identical and changed takes',t=>{
  const {dir}=workspace(t)
  const file=join(dir,'media','90012-default'),before=join(dir,'media','90012-before')
  const temp=file+'.incoming.'
  const extensions=['jpg','mp4','gif']
  function take(name){
    for(const ext of extensions)writeFileSync(temp+ext,name+'-'+ext)
    return publishRecording(file,temp,before)
  }
  assert.equal(take('initial'),false)
  assert.equal(take('initial'),false)
  assert.ok(!existsSync(before+'.gif'))
  assert.ok(take('revised'))
  assert.ok(take('final'))
  for(const ext of extensions){
    assert.equal(readFileSync(before+'.'+ext,'utf8'),'initial-'+ext)
    assert.equal(readFileSync(file+'.'+ext,'utf8'),'final-'+ext)
  }
})

test('the 1080p reel uses valid scene times and seamless sample-accurate sound cuts',t=>{
  const {list}=workspace(t),edit=sequence(list)
  assert.equal(edit.fps,60)
  assert.equal(edit.frames,edit.cuts.reduce((n,cut)=>n+cut.count,0))
  assert.ok(edit.duration>40&&edit.cuts.every(c=>c.plan.config.type==='space'))
  assert.throws(()=>sequence(list,60,[[90005,0,1]]),/Missing battle/)
  assert.throws(()=>sequence(list,60,[[90001,0,140]]),/Bad cut/)
  const pair=sequence(list,60,[[90009,1,2.54],[90015,1,2.4]])
  const flat=new Float32Array(sampleRate*4).fill(.25)
  const pcm=soundtrack(pair,()=>[flat,flat.map(x=>-x)])
  assert.equal(pcm.length,2*Math.round(pair.duration*sampleRate))
  const boundary=Math.round(pair.cuts[1].at*sampleRate)
  for(let i=boundary-4;i<boundary+sampleRate*.15;i+=13){
    assert.ok(Math.abs(pcm[i*2]-.25)<1e-6&&Math.abs(pcm[i*2+1]+.25)<1e-6)
  }
  assert.equal(pcm[0],0)
  assert.ok(Math.abs(pcm.at(-1))<.001)
})

test('queue skips approved effects, keeps unseen items neutral and reopens only revised work',()=>{
  const list=[1,2,3,4].map(id=>({id,name:'Barrier',old:'still',element:'Water'}))
  const baseState={list,notes:[{id:2,mode:'break',at:10,body:'👎 text'},{id:4,mode:'default',at:11,body:'👍'},
    {id:3,mode:'default',at:13,author:'Agent',body:'👍'}],media:{'3-default':1}}
  const state:typeof baseState & {reviewAt?:Record<number,number>}=baseState
  const review=reviews(state,new Set([1]))
  assert.equal(review.rating(1),'👍')
  assert.equal(review.rating(2),'👎')
  assert.equal(review.rating(2,'default'),'')
  assert.equal(review.rating(3),'')
  assert.equal(nextReview(list,4,state,review).id,3)
  assert.equal(nextReview(list,3,state,review),undefined)
  state.reviewAt={1:19,2:14}
  const changed=reviews(state,new Set([1]))
  const filtered=(filter,query='')=>filterRows(state,changed,{1:4,2:7},filter,query).map(x=>x.id)
  assert.deepEqual(filtered('bad'),[])
  assert.deepEqual(filtered('notes'),[])
  assert.deepEqual(filtered('unseen'),[3,4])
  assert.deepEqual(filtered('recheck'),[1,2])
  assert.deepEqual(filtered('classic','#2'),[2])
  assert.equal(changed.notes.get(2).length,1)
  assert.equal(changed.rating(2),'')
})

test('review storage rejects stale, foreign and oversized posts and keeps the previous text',async t=>{
  const {dir,state,get,send,origin}=await host(t)
  const note={id:199,mode:'break',body:'👎 test',frame:.36,after:0}
  assert.equal((await send(note,'https://example.com')).status,403)
  assert.equal((await send({...note,id:0})).status,400)
  assert.equal((await send({...note,mode:'constructor'})).status,400)
  assert.equal((await send({...note,body:'x'.repeat(8500)})).status,413)
  assert.equal((await send(note)).status,201)
  const old=await state()
  const at=old.notes[0].at+1
  revised(dir,199,'Updated animation',at)
  assert.equal((await send(note)).status,409)
  assert.equal((await send({...note,body:'👍 checked',after:at})).status,201)
  prepare(dir)
  const next=await state()
  assert.equal(next.descriptions[199],'Updated animation')
  assert.equal(next.reviewAt[199],at)
  assert.equal(next.notes.length,2)
  assert.equal(next.notes[0].frame,.36)
  assert.equal(next.notes[0].body,'👎 test')
  assert.equal(next.notes[1].body,'👍 checked')
  for(const file of ['/notes.jsonl','/agents/lead.json','/media/199-default.txt','/package.json']){
    assert.equal((await get(file)).status,404)
  }
  const bytes=Buffer.from('0123456789')
  assert.equal(next.media.reel,undefined)
  writeFileSync(join(dir,'media','90000-reel.mp4'),bytes)
  assert.ok((await state()).media.reel)
  assert.equal((await get('/media/90000-reel.mp4')).headers.get('Content-Type'),'video/mp4')
  writeFileSync(join(dir,'media','199-default.mp4'),bytes)
  const clip=await fetch(origin+'/media/199-default.mp4',
    {headers:{range:'bytes=3-5'}})
  assert.equal(clip.status,206)
  assert.equal(await clip.text(),'345')
})

test('browser: neutral review, vote with comment, advance, edit, previous feedback, fleet links and fixed viewport',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:45000
},async t=>{
  const {origin,state,dir}=await host(t)
  const browser=await launch({profile:join(tmpdir(),'eteru-review-browser')})
  t.after(()=>browser.close())
  const p=await browser.page()
  const until=async condition=>{
    for(let i=0;i<110;i++){
      if(await p.evaluate(condition))return
      await wait(50)
    }
    assert.fail(condition+' '+p.errors.join(', '))
  }
  await p.goto(origin+'/#199')
  await until("!!document.querySelector('.chosen .yes')")
  for(const [width,height] of [[1920,1080],[1366,668],[776,789]]){
    await p.call('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
    await wait(80)
    assert.ok(await p.evaluate("document.body.scrollHeight<=innerHeight&&document.querySelector('form').getBoundingClientRect().bottom<=innerHeight&&document.querySelector('nav').scrollHeight>document.querySelector('nav').clientHeight"))
  }
  assert.ok(await p.evaluate("!document.querySelector('#vote .active,.chosen .yes[aria-pressed=true],.chosen .no[aria-pressed=true]')"))
  await p.evaluate("document.querySelector('textarea').value='Test #199';document.querySelector('.chosen .no').click()")
  await until("location.hash!=='#199'&&!document.querySelector('textarea').value")
  assert.equal((await state()).notes[0].body,'👎 Test #199')
  await p.evaluate("document.querySelector('textarea').value='Test OK';document.querySelector('#vote button').click()")
  await until("document.querySelectorAll('.yes[aria-pressed=true]').length===1")
  assert.equal((await state()).notes[1].body,'👍 Test OK')
  revised(dir,199,'Updated')
  await until("document.querySelector('#recheckTab').innerText.endsWith('1')")
  await p.evaluate("document.querySelector('#recheckTab').click()")
  await until("document.querySelector('h1').innerText.includes('199')&&!document.querySelector('#vote .active')")
  await p.evaluate("document.querySelector('#notes button').click()")
  assert.match(await p.evaluate("document.querySelector('dialog').innerText"),/Test #199/)
  await p.evaluate("document.querySelector('dialog').close();document.querySelector('#battleTab').click()")
  await until("document.querySelector('#open').href.includes('combat=space')")
  assert.match(await p.evaluate("document.querySelector('h1').innerText"),/90012/)
  assert.ok(await p.evaluate("!document.querySelector('#speaker').hidden&&document.querySelector('#compare').hidden"))
  // Exercise the UI contract without depending on a local MP4 encoder.
  for(const mode of ['before','default'])writeFileSync(join(dir,'media','90012-'+mode+'.gif'),'ready')
  await until("!document.querySelector('#compare').hidden")
  await p.evaluate(`window.mainShot=document.querySelector('#pair video')
    document.querySelector('#pause').click()
    document.querySelector('#compare').click()
    document.querySelector('#speaker').click()`)
  assert.ok(await p.evaluate(`document.querySelectorAll('#pair video').length===2&&
    document.querySelector('#pair video').muted&&!mainShot.muted&&
    mainShot===document.querySelector('#pair figure:last-child video')&&
    document.querySelector('#pair a').href.endsWith('90012-before.gif')`))
  await p.evaluate("document.querySelector('#compare').click()")
  assert.ok(await p.evaluate("document.querySelectorAll('#pair video').length===1&&document.querySelector('#pair video')===mainShot"))
  await p.evaluate("document.querySelector('#teamTab').click()")
  await until("!document.querySelector('#agents').hidden&&document.querySelector('main').hidden")
  assert.equal(readFileSync(join(dir,'notes.jsonl'),'utf8').trim().split('\n').length,2)
  assert.deepEqual(p.errors,[])
})
