import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'
import {spacePlan,deployments} from '../src/combat/space/plan.js'
import {battleCues,mixBattle,sampleRate} from '../src/combat/space/sound.js'

test('the sound bank is local and every take places events in the right phase',()=>{
  const base='assets/audio/space'
  const {effects}=JSON.parse(readFileSync(join(base,'source.json')))
  const keys=new Set(effects.map(clip=>clip.id))
  assert.equal(keys.size,effects.length)
  for(const id of keys)assert.ok(readFileSync(join(base,id+'.mp3')).length>3000)
  for(const preset of Object.values(deployments)){
    const plan=spacePlan({...preset,seed:79}),cues=battleCues(plan)
    assert.deepEqual(cues,battleCues(plan))
    for(const cue of cues){
      assert.ok(keys.has(cue.id),cue.id)
      assert.ok(cue.at>=0&&cue.at<plan.duration&&cue.gain>0&&cue.pitch>0&&Math.abs(cue.pan)<=1)
      if(cue.id==='jump')assert.ok(plan.units.some(u=>u.arrival===cue.at))
      if(cue.id==='core')assert.ok(plan.units.some(u=>u.core===cue.at))
      if(cue.id==='field'||cue.id==='fracture')assert.ok(plan.shots.some(s=>s.contact===cue.at))
      if(cue.id==='breach')assert.ok(plan.strikes.some(s=>s.contact===cue.at)||plan.units.some(u=>cue.at>=u.destroyed&&cue.at<u.core))
    }
    const straight=battleCues(spacePlan({...preset,entry:'none'}))
    assert.ok(!straight.some(c=>['jump','ignition'].includes(c.id)))
  }
})

test('the stereo render is bounded, sample-aligned, panned and fades to a clean loop',()=>{
  const bank=new Map([['bolt',{samples:new Float32Array(sampleRate).fill(1),hz:sampleRate}]])
  const cue={id:'bolt',pan:.8,at:.25,cross:0,gain:.87,pitch:.93}
  const [l,r]=mixBattle(Array(9).fill(cue),bank,.8),fire=sampleRate/4
  assert.ok(l.subarray(0,fire).every(v=>v===0))
  assert.ok(r[fire]>l[fire]&&l[fire]>.01)
  assert.ok(r.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
  assert.equal(r.at(-1),0)
})

test('browser: M toggles real decoded stereo at the current playhead, with no request before opt-in',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:85000
},async ctx=>{
  const server=await serve()
  ctx.after(()=>server.close())
  const edge=await launch({profile:resolve('build','sound-profiles'),args:['--autoplay-policy=no-user-gesture-required']})
  ctx.after(()=>edge.close())
  const p=await edge.page({init:`
    performance.setResourceTimingBufferSize(15000)
    window.starts=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      const b=this.buffer
      starts.push([b.numberOfChannels,b.duration,b.getChannelData(0).some(x=>Math.abs(x)>.01)])
      return start.apply(this,args)
    }
  `})
  const until=async condition=>{
    for(let i=0;i<380;i++){
      if(p.errors.length)assert.fail(p.errors.join('\\n'))
      if(await p.evaluate(condition))return
      await wait(60)
    }
    assert.fail(condition)
  }
  await p.goto(server.origin+'/?combat=space&tactic=eclipse&seed=247')
  const btn='document.querySelector("[data-battle=sfx]")'
  const fetched='performance.getEntriesByType("resource").filter(e=>e.name.includes("assets/audio/space/")).length'
  await until(btn+'?.getAttribute("aria-pressed")==="false"')
  assert.equal(await p.evaluate(fetched),0)
  const press=()=>p.call('Input.dispatchKeyEvent',{type:'keyDown',key:'m',code:'KeyM',windowsVirtualKeyCode:77})
  await press()
  await until(btn+'.getAttribute("aria-pressed")==="true"')
  await until('starts.length>0')
  const [channels,duration,signal]=await p.evaluate('starts[0]')
  assert.equal(channels,2)
  assert.equal(signal,true)
  assert.ok(duration>9)
  assert.ok(await p.evaluate(fetched+'>=4'))
  await press()
  await until(btn+'.getAttribute("aria-pressed")==="false"')
  await p.evaluate(`document.querySelector('[data-battle="arena:fantasy"]').click()`)
  await until(btn+'.hidden')
  assert.deepEqual(p.errors,[])
})
