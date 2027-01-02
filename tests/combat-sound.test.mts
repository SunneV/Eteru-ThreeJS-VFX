import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../scripts/cdp.mjs'
import {spacePlan,deployments} from '../src/combat/space/plan.js'
import {attacks,combatConfig,planCombat,reactions,variants} from '../src/combat/plan.js'
import {applyBarriers} from '../src/combat/defenses.js'
import {applyGroupWard} from '../src/combat/groupWard.js'
import {duelCues,takes as duelTakes} from '../src/combat/duelSound.js'
import {mixCues,places,sampleRate} from '../src/combat/mixer.js'
import {battleCues,takes as spaceTakes} from '../src/combat/space/sound.js'

test('both sound banks are local and hold exactly the takes the cue sheets ask for',()=>{
  for(const [folder,takes] of [['space',spaceTakes],['combat',duelTakes]] as const){
    const base=join('assets/audio',folder)
    const {effects}=JSON.parse(readFileSync(join(base,'source.json'),'utf8'))
    assert.deepEqual(Object.fromEntries(effects.map(e=>[e.id,e.takes])),takes)
    const files=effects.flatMap(e=>Array.from({length:e.takes},(_,k)=>e.id+'-'+(k+1)+'.mp3'))
    assert.deepEqual(readdirSync(base).filter(f=>f.endsWith('.mp3')).sort(),files.sort())
    for(const file of files)assert.ok(readFileSync(join(base,file)).length>1500,file)
  }
})

test('every attack is heard when it leaves, when it lands and in what it hits',()=>{
  const seen=new Set()
  for(const type of Object.keys(attacks))for(const variant of Object.keys(variants[type]??{'':0})){
    for(const power of ['quick','ultimate']){
      const config=combatConfig({type,variant,power,enemies:4,count:4,defenses:power==='quick'?Object.keys(reactions):Object.keys(reactions).reverse(),seed:31})
      const plan=applyBarriers(applyGroupWard(planCombat(config)))
      const cues=duelCues(plan,config.skin),name=[type,variant,power].join(' ')
      assert.deepEqual(cues,duelCues(plan,config.skin),name)
      for(const cue of cues){
        seen.add(cue.id)
        assert.ok(cue.clip.startsWith(cue.id+'-')&&Number(cue.clip.split('-')[1])<=duelTakes[cue.id],name+' '+cue.clip)
        assert.ok(cue.at>=0&&cue.at<plan.duration&&cue.gain>0&&cue.pitch>0&&Math.abs(cue.pan)<=1,name+' '+cue.id)
      }
      for(const e of plan.events){
        if(e.defense==='evade'||e.contact>=plan.duration)continue
        assert.ok(cues.some(c=>!c.bed&&Math.abs(c.at-e.contact)<.12),name+' lands without a sound')
      }
      const loud=cues.filter(c=>!c.bed)
      assert.ok(plan.beats.every(b=>loud.some(c=>c.at>=b.start-.01&&c.at<=b.release+.05)),name+' starts without a sound')
    }
  }
  // The rest needs a setting this sweep does not visit.
  const rare=['teleport','blink','charge_','shot_','hit_','clash','guard']
  const missing=Object.keys(duelTakes).filter(id=>!seen.has(id)&&!rare.some(r=>id.startsWith(r)))
  assert.deepEqual(missing,[])
})

test('every take places events in the right phase',()=>{
  const keys=new Set(Object.keys(spaceTakes))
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
  const bank=new Map([['bolt-1',{channels:[new Float32Array(sampleRate).fill(1)],hz:sampleRate}]])
  const cue={id:'bolt',clip:'bolt-1',pan:.8,at:.25,cross:0,gain:.87,pitch:.93}
  const [l,r]=mixCues(Array(9).fill(cue),bank,.8,places.space),fire=sampleRate/4
  assert.ok(l.subarray(0,fire).every(v=>v===0))
  assert.ok(r[fire]>l[fire]&&l[fire]>.01)
  assert.ok(r.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
  assert.equal(r.at(-1),0)
})

test('a riser ends just before its moment and the others hold their breath for the blow',()=>{
  const tone={channels:[new Float32Array(sampleRate*2).fill(.2)],hz:sampleRate}
  const bank=new Map([['rise-1',tone],['hum-1',tone],['hit-1',tone]]),at=1.4
  const cue=(id,more)=>({id,clip:id+'-1',pan:0,at,gain:1,pitch:1,send:0,...more})
  const dry={...places.field,wet:0},level=(pcm,t)=>Math.abs(pcm[Math.round(t*sampleRate)])
  const [rise]=mixCues([cue('rise',{swell:true})],bank,2.4,dry)
  assert.ok(level(rise,at-.1)>.05)
  assert.equal(level(rise,at),0)
  const sheet=[cue('hum',{at:.2}),cue('hit',{lead:.8})]
  const [both]=mixCues(sheet,bank,2.4,dry)
  assert.ok(level(both,at-.02)<level(both,.9)*.3)
  assert.ok(level(both,at+.02)>level(both,.9))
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
  await p.evaluate(`starts.length=0;document.querySelector('[data-battle="arena:fantasy"]').click()`)
  await until(btn+'.hidden===false')
  assert.equal(await p.evaluate('starts.length'),0)
  await press()
  await until('starts.length>0')
  const [stereo,,heard]=await p.evaluate('starts[0]')
  assert.equal(stereo,2)
  assert.equal(heard,true)
  assert.ok(await p.evaluate('performance.getEntriesByType("resource").some(e=>e.name.includes("assets/audio/combat/"))'))
  assert.deepEqual(p.errors,[])
})
