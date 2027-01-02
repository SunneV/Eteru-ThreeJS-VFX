import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {setImmediate} from 'node:timers/promises'
import {createAudio,recordingCount} from '../src/starfield/audio.js'

function param(){
  return {
    value:1,
    setValueAtTime(value){this.value=value},
    linearRampToValueAtTime(value){this.value=value},
    setTargetAtTime(value){this.value=value}
  }
}
function graph({gate,broken}:{gate?:unknown,broken?:string}={}){
  const nodes=[],requests=[],playing=[]
  const node=props=>{
    const item={connect(out){this.out=out;return out},disconnect(){this.closed=true},...props}
    nodes.push(item)
    return item
  }
  function buffer(count,length,sampleRate){
    const channels=Array.from({length:count},()=>new Float32Array(length))
    return {getChannelData:i=>channels[i],numberOfChannels:count,length,sampleRate,duration:length/sampleRate}
  }
  const ctx={
    state:'suspended',currentTime:0,sampleRate:8000,destination:{},
    async resume(){this.state='running'},
    async close(){this.state='closed'},
    createBuffer:buffer,
    createGain:()=>node({gain:param()}),
    createDynamicsCompressor:()=>node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}),
    createStereoPanner:()=>node({pan:param()}),
    createBufferSource:()=>node({
      playbackRate:param(),
      start(){playing.push(this)},
      stop(time=ctx.currentTime){this.stopTime=time}
    }),
    async decodeAudioData(bytes:ArrayBuffer){
      const take=new TextDecoder().decode(bytes)
      const file=take.split('-')[0]
      return {...buffer(2,file==='drive'?48000:100,8000),file,take}
    }
  }
  let created=0
  const audio=createAudio({
    createContext(){created++;return ctx},
    async fetchAsset(path,{signal}:RequestInit={}){
      const file=String(path).split('/').pop().split('.')[0]
      requests.push({signal,path,file})
      if(gate)await gate
      return new Response(file,{status:file===broken?404:200})
    }
  })
  return {audio,ctx,nodes,requests,playing,created:()=>created}
}
const arms=['beam','ion','rail','torpedo','broadside','pulse']

test('unlock is synchronous and the only gesture that opens audio or reads local files',async()=>{
  const {audio,ctx,requests,playing,created}=graph()
  audio.play('engine',{power:.32})
  audio.play('alert')
  audio.enable(false)
  audio.unlock()
  audio.enable(true)
  assert.equal(created(),0)
  assert.equal(requests.length,0)
  assert.equal(audio.unlock(),undefined)
  audio.unlock()
  assert.equal(ctx.state,'running')
  assert.equal(created(),1)
  await setImmediate()
  assert.deepEqual(playing.map(p=>p.buffer.file),['drive'])
  assert.equal(requests.length,recordingCount)
  assert.equal(requests.length,new Set(requests.map(r=>r.file)).size)
  for(const {path} of requests){
    assert.match(path,/^\.\/assets\/audio\/space\/[a-z]+-\d+\.mp3$/)
    assert.ok(existsSync(new URL('../'+path,import.meta.url)))
  }
  audio.dispose()
})

test('console sweeps work during download and a stale burst never catches up',async()=>{
  const {promise,resolve}=Promise.withResolvers<void>()
  const {audio,ctx,playing}=graph({gate:promise})
  audio.unlock()
  for(let i=0;i<100;i++)audio.play('shot',{weapon:'rail'})
  for(const cue of ['click','buy','scan','alert','shieldUp','shieldDown','victory']){
    ctx.currentTime+=.82
    audio.play(cue)
    const source=playing.at(-1),data=source.buffer.getChannelData(0)
    assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<1))
    assert.ok(data.some(v=>v>.27))
    assert.equal(Math.abs(data[0])+Math.abs(data.at(-1)),0)
    source.onended()
    assert.ok(source.closed&&source.out.closed&&source.out.out.closed)
  }
  assert.equal(playing.length,7)
  audio.play('jump')
  resolve()
  await setImmediate()
  assert.deepEqual(playing.slice(7).map(p=>p.buffer.file),['jump'])
  audio.dispose()
})

test('six weapons have distinct reports, bounded pan, power and a more distant enemy mix',async()=>{
  const {audio,ctx,playing}=graph()
  audio.unlock()
  await setImmediate()
  audio.play('shot',{weapon:'beam',power:0})
  audio.play('shot',{power:NaN})
  audio.play('constructor')
  assert.equal(playing.length,0)
  for(const weapon of arms)audio.play('shot',{weapon,pan:-5})
  assert.deepEqual(playing.map(p=>p.buffer.file),['arc','plasma','rail','missile','battery','bolt'])
  const hero=playing[0]
  assert.ok(hero.out.pan.value>=-1&&hero.out.pan.value<-.5)
  hero.onended()
  ctx.currentTime=.4
  audio.play('shot',{weapon:'beam',pan:Infinity,enemy:true})
  const enemy=playing.at(-1)
  assert.equal(enemy.out.pan.value,0)
  assert.ok(enemy.out.out.gain.value<hero.out.out.gain.value)
  assert.ok(enemy.playbackRate.value<hero.playbackRate.value)
  audio.dispose()
})

test('throttle modifies a single crossfaded loop and mute cannot bypass a pause',async()=>{
  const {audio,ctx,nodes,playing}=graph()
  audio.unlock()
  audio.play('engine',{power:.1})
  await setImmediate()
  const master=nodes.find(n=>n.out===ctx.destination),drive=playing[0]
  assert.ok(drive.loop&&drive.loopStart>0&&drive.loopEnd<drive.buffer.duration)
  const quiet=drive.out.out.gain.value,idle=drive.playbackRate.value
  for(let i=0;i<100;i++)audio.play('engine',{power:i/90,pan:i/90})
  const full=drive.out.out.gain.value
  assert.ok(full>quiet&&drive.playbackRate.value>idle&&drive.out.pan.value>0)
  audio.play('hull')
  audio.pause(true)
  assert.ok(playing[1].stopTime<.08)
  audio.enable(false)
  audio.pause(false)
  audio.play('jump')
  assert.equal(master.gain.value,0)
  audio.pause(true)
  audio.enable(true)
  assert.equal(master.gain.value,0)
  audio.pause(false)
  assert.ok(master.gain.value>0)
  audio.play('engine',{power:0})
  assert.equal(drive.out.out.gain.value,0)
  assert.equal(playing.length,2)
  audio.dispose()
  assert.ok(nodes.every(n=>n.closed))
})

test('salvos leave dedicated space for alerts, shield failure and the result',async()=>{
  const {audio,ctx,playing}=graph()
  audio.unlock()
  await setImmediate()
  audio.play('engine')
  for(let frame=0;frame<60;frame++){
    ctx.currentTime=frame/60
    for(const weapon of arms)audio.play('shot',{weapon})
    for(const cue of ['hull','shield','click','buy'])audio.play(cue)
  }
  assert.equal(playing.length,12)
  for(const cue of ['break','explosion','alert','defeat'])audio.play(cue)
  assert.deepEqual(playing.slice(-4).map(s=>s.buffer.file),['fracture','core',undefined,'shear'])
  assert.equal(playing.length,16)
  audio.dispose()
})

test('a long salvo alternates all four field recordings before repeating',async()=>{
  const {audio,ctx,playing}=graph()
  audio.unlock()
  await setImmediate()
  for(let i=0;i<5;i++){
    ctx.currentTime=i*.25
    audio.play('shield')
    playing.at(-1).onended()
  }
  assert.deepEqual(playing.map(s=>s.buffer.take),['field-1','field-2','field-3','field-4','field-1'])
  audio.dispose()
})

test('a lone surviving fracture take alternates pitch and a heavy hull pitches the same engine down',async t=>{
  t.mock.method(console,'warn',()=>{})
  const {audio,ctx,playing}=graph({broken:'fracture-1'})
  audio.unlock()
  await setImmediate()
  audio.play('engine',{power:.7,mass:.78})
  const motor=playing[0],light=motor.playbackRate.value
  audio.play('engine',{power:.7,mass:4.2})
  assert.ok(motor.playbackRate.value<light*.92)
  const rates=[]
  for(let i=0;i<5;i++){
    ctx.currentTime=i*.25
    audio.play('break',{mass:i===4?4.2:.78})
    const source=playing.at(-1)
    assert.equal(source.buffer.take,'fracture-2')
    rates.push(source.playbackRate.value)
    source.onended()
  }
  assert.ok(rates[0]>rates[1]&&rates[1]<rates[2]&&rates[2]>rates[3])
  assert.ok(rates[4]<Math.min(...rates.slice(0,4)))
  assert.equal(playing.length,6)
  audio.dispose()
})

test('a late decode cannot restart cancelled voices and disposal aborts all remaining work',async()=>{
  const {promise,resolve}=Promise.withResolvers<void>()
  const {audio,ctx,requests,playing,created}=graph({gate:promise})
  audio.unlock()
  audio.play('shot')
  audio.play('engine')
  audio.dispose()
  audio.dispose()
  resolve()
  await setImmediate()
  audio.unlock()
  assert.equal(created(),1)
  assert.equal(ctx.state,'closed')
  assert.equal(playing.length,0)
  assert.ok(requests.length<=4&&requests.every(r=>r.signal.aborted))
})

test('one broken clip does not silence the fleet or replay effects interrupted by pause',async t=>{
  const warn=t.mock.method(console,'warn',()=>{})
  const {audio,playing}=graph({broken:'rail-1'})
  audio.unlock()
  audio.play('explosion')
  audio.pause(true)
  audio.pause(false)
  await setImmediate()
  audio.play('shot',{weapon:'rail'})
  audio.play('shield')
  assert.equal(warn.mock.calls.length,1)
  assert.deepEqual(playing.map(s=>s.buffer.take),['rail-2','field-1'])
  audio.dispose()
})

test('browser: a full salvo has headroom, cockpit clicks stay even and pause leaves silence',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:60000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-sound')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/assets/audio/space/source.json')
  const result=await page.evaluate(`(async()=>{
    const {createAudio}=await import('/src/starfield/audio.js')
    const hz=32000,ctx=new OfflineAudioContext(2,2*hz,hz)
    let decoded=0
    const decode=ctx.decodeAudioData.bind(ctx)
    ctx.decodeAudioData=async data=>{
      const buffer=await decode(data)
      decoded++
      return buffer
    }
    const audio=createAudio({createContext:()=>ctx,fetchAsset:(file,opts)=>fetch(new URL(file,location.origin),opts)})
    audio.unlock()
    for(let i=0;i<200&&decoded<${recordingCount};i++)await new Promise(r=>setTimeout(r,25))
    function salvo(){
      const pan=-1
      for(const weapon of ${JSON.stringify(arms)})audio.play('shot',{weapon,pan})
      for(const cue of ['engine','hull','shield','break','explosion','alert','shieldUp','click','victory'])audio.play(cue,{pan})
    }
    const schedule=[[0,()=>audio.play('click')],[.16,()=>audio.play('click')],[.4,salvo],[.54,salvo],[1.3,()=>audio.pause(true)]]
    const events=schedule.map(([t,fn])=>ctx.suspend(t).then(()=>{fn();return ctx.resume()}))
    const out=await ctx.startRendering()
    await Promise.all(events)
    audio.dispose()
    const peak=(c,from,to)=>out.getChannelData(c).subarray(from*hz,to*hz).reduce((a,v)=>Math.max(a,Math.abs(v)),0)
    return {decoded,first:peak(0,0,.12),next:peak(0,.16,.29),left:peak(0,.4,1.3),right:peak(1,.4,1.3),paused:peak(0,1.5,2)}
  })()`,25000)
  assert.deepEqual(page.errors,[])
  assert.equal(result.decoded,recordingCount)
  assert.ok(result.first>.03&&Math.abs(result.first-result.next)<.01)
  assert.ok(result.left<.98&&result.left>result.right*1.35&&result.right>.02)
  assert.ok(result.paused<1e-5)
})
