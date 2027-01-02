import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {amount,contrastOf,difference,fingerprint,frameStats,outside,overlap} from '../mcp/render/look/frame.js'
import {codes,judge,limits,score} from '../mcp/look.mjs'
import {reviewHandler} from '../mcp/review.mjs'
import * as api from '../src/api/index.js'
import {effects} from '../src/catalog/collection.js'
import {inRuns,look,parseIds,readSurveys,report} from '../scripts/look.mjs'

const w=40,h=24
function picture(paint){
  const data=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(paint(x,y)??[0,0,0,0],(y*w+x)*4)
  return {width:w,height:h,data}
}
const box=(x0,y0,x1,y1,colour)=>picture((x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1?colour:null)

test('dark smoke in front of the studio counts as visible',()=>{
  const smoke=amount(contrastOf(box(10,6,20,12,[0,0,0,255])),w,h)
  assert.equal(smoke.coverage,60/(w*h))
  assert.equal(amount(contrastOf(box(10,6,20,12,[0,0,0,40])),w,h).coverage,0)
})

test('a frame knows its place, its white and its edges',()=>{
  const middle=frameStats(box(10,6,20,12,[255,120,40,255]))
  assert.deepEqual(middle.box,[.25,.25,.5,.5])
  assert.deepEqual(middle.edges,[0,0,0,0])
  assert.equal(middle.white,0)
  assert.ok(middle.colour>.8)
  assert.deepEqual(middle.tint.map(v=>+v.toFixed(2)),[1,.47,.16])
  const corner=frameStats(box(0,0,10,6,[255,255,255,255]))
  assert.equal(corner.white,60/(w*h))
  assert.ok(corner.edges[0]>.3&&corner.edges[3]>.15&&corner.edges[1]===0)
  assert.equal(frameStats(picture(()=>null)).box,null)
})

test('a wider view shows what the picture cuts off',()=>{
  // The middle half of the width and height is the picture.
  const inside=contrastOf(box(12,8,28,16,[255,255,255,255])),beside=contrastOf(box(0,8,10,16,[255,255,255,255]))
  assert.equal(outside(inside,w,h,.5),0)
  assert.equal(outside(beside,w,h,.5),1)
  assert.equal(outside(new Uint8Array(w*h),w,h,.5),0)
})

test('a fingerprint keeps the layout and the colour',()=>{
  const print=fingerprint(box(0,0,20,24,[200,100,0,255]),4,2)
  assert.deepEqual([...print.slice(0,12)],[200,100,0,200,100,0,0,0,0,0,0,0])
  assert.equal(print.length,24)
})

test('difference and overlap compare shapes, also mirrored',()=>{
  const left=contrastOf(box(4,6,14,18,[255,255,255,255])),right=contrastOf(box(26,6,36,18,[255,255,255,255]))
  assert.equal(difference(left,left),0)
  assert.equal(difference(left,right),1)
  assert.equal(difference(left,right,w),0)
  assert.equal(overlap(left,right),0)
  assert.equal(overlap(left,right,w),1)
})

// A sound effect: rises, peaks, fades, and looks different from each side.
function good(change={}){
  const energy=Array.from({length:48},(_,i)=>.06*Math.sin(Math.PI*(i+.5)/48)**2)
  const views=[.05,.045,.05,.045,.04].map((e,i)=>({t:1,name:['front','right','back','left','top'][i],coverage:.2,energy:e}))
  Object.assign(views[0],{back:.6,mirrored:.9,side:.5,own:.6})
  const frames=[.2,.6,1,1.4,1.8].map(t=>({t,coverage:.2,energy:.05,white:.01,outside:.04}))
  return {id:1,duration:2,loop:false,hits:[],step:2/48,energy,coverage:energy.map(e=>e*4),changes:energy.slice(1).map(()=>.02),
    frames,views,seeds:[.2,.3],cost:{calls:20,gpu:1,ready:300},errors:[],...change}
}
const found=survey=>judge(survey).map(f=>f.code)

test('a sound effect passes without a finding',()=>{
  assert.deepEqual(judge(good()),[])
  assert.equal(score([]),100)
})

test('each fault is found and named',()=>{
  const base=good(),flat=n=>Array(n).fill(0)
  assert.deepEqual(found({id:2,error:'boom'}),['error'])
  assert.deepEqual(found({id:2,error:'No answer',hang:true}),['hang'])
  assert.deepEqual(found(good({errors:['shader error']})),['error'])
  assert.deepEqual(found(good({energy:flat(48),coverage:flat(48)})),['empty'])
  assert.deepEqual(found(good({energy:base.energy.map(e=>e/50)})),['faint'])
  assert.deepEqual(found(good({coverage:base.coverage.map(c=>c/25)})).filter(c=>c==='small'),['small'])
  assert.ok(found(good({coverage:base.coverage.map((c,i)=>i<22?0:c)})).includes('late'))
  assert.ok(found(good({coverage:base.coverage.map((c,i)=>i>14&&i<34?0:c)})).includes('gap'))
  assert.ok(found(good({energy:base.energy.map((e,i)=>i>24?.06:e)})).includes('cut'))
  assert.ok(found(good({energy:base.energy.map((e,i)=>i>25?0:e)})).includes('vanish'))
  assert.deepEqual(found(good({changes:flat(47)})),['still'])
  assert.deepEqual(found(good({seeds:[0,.001]})),['seed'])
  assert.deepEqual(found(good({cost:{calls:300,gpu:null,ready:20000}})),['heavy','slow'])
  assert.deepEqual(found(good({frames:base.frames.map(f=>({...f,white:.2}))})),['white'])
  assert.deepEqual(found(good({frames:base.frames.map(f=>({...f,outside:.6}))})),['crop'])
  const thin=good();thin.views[1].energy=thin.views[3].energy=.001
  assert.deepEqual(found(thin),['flat'])
  const card=good();Object.assign(card.views[0],{back:.98,mirrored:.6,side:.97,own:.6})
  assert.deepEqual(found(card),['billboard'])
})

test('what an effect is meant to be is no finding',()=>{
  const still=good({changes:Array(47).fill(0)}),rain=good();rain.frames.forEach(f=>{f.outside=.6})
  assert.deepEqual(judge(still,{type:'barrier',playback:'still'}),[])
  assert.deepEqual(judge(rain,{type:'weather'}),[])
  assert.deepEqual(judge(rain,{type:'slash'}).map(f=>f.code),['crop'])
})

test('one burnt moment is a hit, not a fault',()=>{
  const survey=good();survey.frames[2].white=.4
  assert.deepEqual(judge(survey),[])
})

test('a loop is judged at its seam, not at its ends',()=>{
  const loop=good({loop:true,energy:Array(51).fill(.05),coverage:Array(51).fill(.2),changes:Array(50).fill(.02)})
  assert.deepEqual(judge(loop),[])
  loop.changes[47]=.4
  assert.deepEqual(found(loop),['loop'])
})

test('every finding explains itself',()=>{
  for(const finding of [...judge({error:'x'}),...judge(good({seeds:[0,0],cost:{calls:900}}))]){
    assert.ok(codes.includes(finding.code)&&finding.hint.length>20&&['fault','warn','note'].includes(finding.level))
  }
  assert.ok(score(judge({error:'x'}))===0&&Object.isExtensible(limits))
})

test('ids, runs and a stopped run',async()=>{
  const known=[1,2,3,7,9]
  assert.deepEqual(parseIds('2-7,9',known),[2,3,7,9])
  assert.deepEqual(parseIds(null,known),known)
  assert.throws(()=>parseIds('7-2',known),/range/)
  assert.throws(()=>parseIds('all',known),/range/)
  assert.deepEqual(inRuns(known,2),[[1,2],[3,7],[9]])
  const dir=await mkdtemp(path.join(os.tmpdir(),'vfx-look-'))
  try{
    const file=path.join(dir,'surveys.jsonl')
    await writeFile(file,JSON.stringify(good())+'\n{"id":2,"dura')
    const surveys=await readSurveys(file)
    assert.deepEqual([...surveys.keys()],[1])
    const {effects:seen,clean,rows}=report(surveys,new Map([[1,effects.find(e=>e.id===454)]]))
    assert.deepEqual([seen,clean,rows[0].name,rows[0].score],[1,1,'Frost Nova',100])
    assert.equal((await readSurveys(path.join(dir,'none.jsonl'))).size,0)
  }finally{await rm(dir,{recursive:true,force:true})}
})

test('sparks that flicker do not vanish, and one flash is not burnt twice',()=>{
  const base=good()
  const flicker=base.energy.map((e,i)=>i%3===1?.02:i%3?.008:.018)
  assert.ok(!found(good({energy:flicker})).includes('vanish'))
  const flash=t=>({...base.frames[0],t,white:.2})
  assert.ok(!found(good({frames:[flash(.5),flash(.53),{...base.frames[0],t:1}]})).includes('white'))
  assert.ok(found(good({frames:[flash(.5),flash(.7),{...base.frames[0],t:1}]})).includes('white'))
})

test('a busy loop can still jump, and a busy loop without a jump passes',()=>{
  const base=good()
  const n=base.energy.length,rows=(usual,seam)=>good({loop:true,energy:[...base.energy,.05,.05,.05],coverage:[...base.coverage,.1,.1,.1],
    changes:[...Array(n-1).fill(usual),seam,usual,usual]})
  assert.ok(found(rows(.6,.95)).includes('loop'))
  assert.ok(!found(rows(.6,.7)).includes('loop'))
  assert.ok(found(rows(.02,.1)).includes('loop'))
})

test('a run goes on after a stop, tries again what broke off and leaves a hang alone',async()=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'vfx-look-')),file=path.join(dir,'surveys.jsonl'),asked=[]
  let broken=1
  const create=()=>({close:async()=>{},kill(){},async look({seeds,sheet}){
    asked.push(seeds[0]-1)
    if(broken-->0)throw Error('CDP connection closed')
    return {a:1,sheet:sheet?Buffer.from('jpg'):null}
  }})
  const run=(extra?)=>look({ids:[1,2,3,4],out:dir,workers:1,rest:1,log(){},create,...extra})
  try{
    await writeFile(file,'{"id":1,"a":1}\n{"id":3,"error":"x","hang":true}\n{"id":4,"error":"x"}\n{"id":2,"du')
    await run()
    assert.deepEqual(asked.splice(0),[2,2,4])
    const rows=await readSurveys(file)
    assert.deepEqual([...rows.keys()].sort(),[1,2,3,4])
    assert.ok([1,2,4].every(id=>rows.get(id).a===1)&&rows.get(3).hang)
    await run({sheets:true})
    assert.deepEqual(asked.splice(0),[1,2,4])
    await run({sheets:true})
    assert.deepEqual(asked,[])
    await run({ids:[2],again:true})
    assert.deepEqual(asked,[2])
  }finally{await rm(dir,{recursive:true,force:true})}
})

test('the review looks at presets with extra layers, and survives an effect that hangs',async()=>{
  const asked=[],frame={width:96,height:96,data:new Uint8ClampedArray(96*96*4).fill(90)}
  let fail=null
  const handler=reviewHandler({ctx:{},source:({ref})=>api.get(ref),renderer:()=>({
    render:async({times})=>times.map(()=>({...frame,data:frame.data.slice()})),
    async look(request){asked.push(request);if(fail)throw fail;return {...good(),sheet:Buffer.from('jpg')}}
  })})
  const seen=await handler({ref:2,sides:true,size:96})
  assert.equal(asked[0].doc,null)
  assert.ok(asked[0].settings.mods.length&&asked[0].seeds.length===2)
  assert.deepEqual([seen.data.look.score,seen.images.length],[100,2])
  fail=Object.assign(Error('No answer in 150 s'),{hang:true})
  const stuck=await handler({ref:2,sides:true,size:96})
  assert.deepEqual(stuck.data.look.findings.map(f=>f.code),['hang'])
  assert.ok(stuck.data.checks.some(c=>c.code==='look-hang'&&c.level==='fault')&&stuck.images.length===1)
  assert.equal((await handler({ref:2,size:96})).data.look,undefined)
})
