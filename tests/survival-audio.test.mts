import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createSurvivalAudio} from '../src/survival/audio.js'
import {ambience} from '../src/survival/audio/bank.js'
import {events,eventSample} from '../src/survival/audio/events.js'

const folder=new URL('../assets/audio/survival/',import.meta.url)
const manifest=JSON.parse(readFileSync(new URL('source.json',folder),'utf8'))
const sources=['slash','orbit','wave','dash','bolt','needles','orb','lightning','beam','meteor','shield_parry','aura','moonstep','moon_crown','amber','furrows']

function param(){
  return {
    value:1,
    setValueAtTime(v){this.value=v},
    linearRampToValueAtTime(v){this.value=v},
    setTargetAtTime(v){this.value=v},
    cancelScheduledValues(){}
  }
}

function graph({gate,broken,music=0}:{gate?:Promise<unknown>,broken?:string,music?:number}={}){
  const created=[],requests=[],playing=[],nodes=[]
  function node(fields={}){
    const value={
      connect(this:{out?:unknown},out){this.out=out;return out},
      disconnect(this:{disconnected?:boolean}){this.disconnected=true},
      ...fields
    }
    nodes.push(value)
    return value
  }
  function buffer(channels=2,length=280,sampleRate=8000){
    const data=Array.from({length:channels},()=>Float32Array.from({length},(_,i)=>i/length))
    return {getChannelData:c=>data[c],length,numberOfChannels:channels,sampleRate,duration:length/sampleRate}
  }
  const ctx={
    state:'suspended',currentTime:0,sampleRate:8000,destination:{},
    async resume(){this.state='running'},
    async close(){this.state='closed'},
    createBuffer:(c,n,sr)=>{const b=buffer(c,n,sr);for(let i=0;i<c;i++)b.getChannelData(i).fill(0);return b},
    createGain:()=>node({gain:param()}),
    createConvolver:()=>node({convolver:true}),
    createBiquadFilter:()=>node({frequency:param(),Q:param()}),
    createDynamicsCompressor:()=>node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()}),
    createStereoPanner:()=>node({pan:param()}),
    createBufferSource:()=>node({
      playbackRate:param(),
      start(this:{when:number,offset:number},when=ctx.currentTime,offset=0){this.when=when;this.offset=offset;playing.push(this)},
      stop(this:{stopTime:number},t){this.stopTime=t??ctx.currentTime}
    }),
    async decodeAudioData(bytes:ArrayBuffer){return {...buffer(),file:new TextDecoder().decode(bytes)}}
  }
  const audio=createSurvivalAudio({
    createContext(){created.push(ctx);return ctx},
    async fetchAsset(path,{signal}:RequestInit={}){
      const file=String(path).split('/').pop()
      requests.push({file,signal})
      if(gate)await gate
      return Object.assign(new Response(file,{status:file===broken?404:200}),{json:async()=>manifest})
    }
  })
  audio.setMusic(music)
  const sounds=()=>playing.filter(s=>!s.loop).map(s=>s.buffer.file)
  return {audio,created,ctx,requests,playing,nodes,sounds}
}

test('the bank and contact profiles cover the original Ogg recordings',()=>{
  const families=new Set(manifest.files.map(({file})=>{
    const data=readFileSync(new URL(file,folder))
    assert.equal(data.toString('ascii',0,4),'OggS')
    return file.replace(/_\d+\.ogg$/,'')
  }))
  const used=new Set([ambience,...Object.values(events).filter(e=>e.group.bus!=='pickup').map(e=>e.sample),...sources.map(s=>eventSample('hit',s))])
  assert.deepEqual(used,families)
})

test('preferences, disabled input and pre-gesture events never open a device or fetch files',async()=>{
  const {audio,requests,created,ctx,playing,nodes}=graph()
  audio.setVolume(.6)
  audio.setScene('portrait')
  audio.cue('click')
  audio.setEnabled(false)
  await audio.unlock()
  assert.equal(created.length+requests.length,0)
  audio.setEnabled(true)
  await Promise.all([audio.unlock(),audio.unlock()])
  assert.equal(created.length,1)
  assert.equal(requests.length,manifest.files.length+1)
  assert.equal(ctx.state,'running')
  assert.equal(playing.length,1)
  assert.ok(playing[0].loop&&playing[0].loopStart>0)
  const ir=nodes.find(n=>n.convolver).buffer
  assert.ok(ir.numberOfChannels===2&&ir.length>2*ctx.sampleRate)
  audio.dispose()
  audio.dispose()
  await audio.unlock()
  assert.equal(created.length,1)
  assert.equal(ctx.state,'closed')
  assert.ok(nodes.every(n=>n.disconnected))
})

test('music enters on gesture, crossfades on a run and keeps position through pause and level previews',async()=>{
  const {audio,requests,playing,nodes,ctx}=graph({music:.6})
  audio.setScene('portrait')
  assert.equal(requests.length,0)
  await audio.unlock()
  const songs=()=>playing.filter(s=>s.buffer.file?.endsWith?.('.mp3'))
  assert.equal(requests.filter(r=>r.file.endsWith('.mp3')).length,2)
  const [wind]=songs()
  assert.equal(wind.buffer.file,'windswept-dorian.mp3')
  assert.ok(wind.loop&&wind.loopStart>0)
  audio.setScene('play')
  const battle=songs().at(-1)
  assert.equal(battle.buffer.file,'stormy-polonaise.mp3')
  assert.ok(wind.stopTime>ctx.currentTime&&wind.stopTime<ctx.currentTime+1)
  const full=battle.out.out.gain.value
  audio.setScene('paused')
  assert.ok(battle.out.out.gain.value<full)
  audio.setScene('preview')
  audio.setScene('play')
  assert.equal(battle.out.out.gain.value,full)
  assert.equal(songs().length,2)
  audio.setMusic(0)
  assert.equal(battle.out.out.gain.value,0)
  audio.setMusic(.57)
  assert.equal(songs().length,2)
  audio.background(true)
  assert.equal(nodes.find(n=>n.out===ctx.destination).gain.value,0)
  audio.background(false)
  audio.setScene('results')
  assert.equal(songs().at(-1).buffer.file,'windswept-dorian.mp3')
  assert.ok(wind.disconnected)
  audio.dispose()
  assert.ok(nodes.every(n=>n.disconnected))
})

test('a late soundtrack cannot play the wrong scene or revive a disposed context',async()=>{
  let begin
  const {audio,playing,requests}=graph({gate:new Promise(resolve=>{begin=resolve}),music:.8})
  audio.setScene('portrait')
  const ready=audio.unlock()
  audio.setScene('play')
  audio.dispose()
  begin()
  await ready
  assert.ok(requests.every(r=>r.signal.aborted))
  assert.equal(playing.length,0)
})

test('a late bank never replays a stale horde',async()=>{
  let begin
  const {audio,ctx,sounds}=graph({gate:new Promise(resolve=>{begin=resolve})})
  const ready=audio.unlock()
  for(let i=0;i<128;i++)audio.cue('hit')
  ctx.currentTime=.24
  audio.cue('click')
  begin()
  await ready
  assert.deepEqual(sounds(),['select_1.ogg'])
  audio.dispose()
})

test('disposing while downloads are in flight aborts further work',async()=>{
  let begin
  const {audio,playing,requests}=graph({gate:new Promise(resolve=>{begin=resolve})})
  const ready=audio.unlock()
  audio.cue('swing')
  audio.dispose()
  begin()
  await ready
  assert.equal(requests.length,1)
  assert.ok(requests[0].signal.aborted)
  assert.equal(playing.length,0)
})

test('a missing take does not discard its siblings or break other effects',async t=>{
  const warn=t.mock.method(console,'warn',()=>{})
  const {audio,sounds}=graph({broken:'select_1.ogg'})
  await audio.unlock()
  audio.cue('click')
  audio.cue('swing')
  assert.deepEqual(sounds(),['select_2.ogg','wind_slash_1.ogg'])
  assert.equal(warn.mock.calls.length,1)
  audio.dispose()
})

test('contacts follow their source, clamp pan and alternate recorded takes',async()=>{
  const {audio,ctx,playing,sounds}=graph()
  await audio.unlock()
  for(const [source,family] of [['slash','staff'],['orb','fire'],['beam','lightning'],['bolt','frost'],['meteor','seismic']]){
    audio.cue('hit',-4,1,source)
    const voice=playing.at(-1)
    assert.equal(voice.buffer.file,'impact_'+family+'_1.ogg')
    assert.ok(voice.out.pan.value<-.5&&voice.out.pan.value>=-1)
    voice.onended()
    assert.ok(voice.disconnected&&voice.out.disconnected)
    ctx.currentTime+=.22
  }
  audio.cue('crit',1,Number.NaN,'slash')
  assert.equal(sounds().at(-1),'impact_staff_2.ogg')
  assert.ok(playing.at(-1).playbackRate.value<1)
  assert.ok(playing.at(-1).out.pan.value>0)
  audio.dispose()
})

test('a projectile detonation and its contacts use one take per instant',async()=>{
  const {audio,sounds}=graph()
  await audio.unlock()
  audio.cue('blast',.4,1,'orb')
  for(let i=0;i<128;i++)audio.cue('hit',.4,1,'orb')
  assert.deepEqual(sounds(),['impact_fire_1.ogg'])
  audio.dispose()
})

test('a paused upgrade click and reward can coincide and combat resumes cleanly',async()=>{
  const {audio,ctx,sounds}=graph()
  await audio.unlock()
  for(const scene of ['portrait','preview','results','paused']){
    audio.setScene(scene)
    audio.cue('swing')
  }
  audio.cue('click')
  audio.cue('reward')
  ctx.currentTime+=.03
  audio.setScene('play')
  audio.cue('swing')
  assert.deepEqual(sounds(),['select_1.ogg','incant_chime_1.ogg','wind_slash_1.ogg'])
  audio.dispose()
})

test('slow motion retimes active combat but keeps the ultimate and menu in real time',async()=>{
  const {audio,playing}=graph()
  await audio.unlock()
  audio.cue('swing')
  const blade=playing.at(-1),rate=blade.playbackRate.value
  audio.setSlowmo(1)
  assert.ok(blade.playbackRate.value<rate)
  audio.cue('ascend')
  const ascend=playing.at(-1)
  audio.cue('click')
  const click=playing.at(-1)
  audio.setSlowmo(0)
  assert.equal(blade.playbackRate.value,rate)
  assert.equal(ascend.playbackRate.value,events.ascend.rate)
  assert.equal(click.playbackRate.value,events.click.rate)
  audio.dispose()
})

test('master volume is clamped and mute cuts running voices without losing the setting',async()=>{
  const {audio,nodes,ctx,playing,sounds}=graph()
  await audio.unlock()
  const master=nodes.find(n=>n.out===ctx.destination)
  audio.setVolume(5)
  const full=master.gain.value
  audio.setVolume(.5)
  audio.cue('dash')
  assert.equal(master.gain.value,full*.5)
  audio.setEnabled(false)
  audio.cue('click')
  assert.equal(master.gain.value,0)
  assert.ok(playing.at(-1).stopTime<.1)
  audio.setEnabled(true)
  assert.equal(master.gain.value,full*.5)
  audio.setVolume(-1)
  audio.cue('hurt')
  assert.equal(sounds().length,1)
  audio.dispose()
})

test('pickup notes are independent, start before the bank, and never multiply under a magnet',async()=>{
  let begin
  const {audio,ctx,playing}=graph({gate:new Promise(resolve=>{begin=resolve})})
  const ready=audio.unlock()
  for(let i=0;i<256;i++){audio.cue('xp');audio.cue('coin')}
  assert.equal(playing.length,2)
  const [glass,gold]=playing
  assert.notEqual(glass.buffer,gold.buffer)
  for(const s of playing){
    const samples=s.buffer.getChannelData(0)
    assert.equal(samples[0],0)
    assert.equal(Math.abs(samples.at(-1)),0)
    assert.ok(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<1))
    assert.ok(samples.some(x=>x>.39))
    s.onended()
  }
  ctx.currentTime=.33
  audio.cue('coin')
  audio.cue('xp')
  assert.equal(playing.at(-2).buffer,gold.buffer)
  assert.equal(playing.at(-1).buffer,glass.buffer)
  assert.ok(playing.at(-1).playbackRate.value>glass.playbackRate.value)
  begin()
  await ready
  audio.dispose()
})

test('only audible XP notes climb a soft major third, with a rest after silence or a pause',async()=>{
  const {audio,ctx,playing}=graph()
  await audio.unlock()
  function note(t){
    ctx.currentTime=t
    for(let i=0;i<50;i++)audio.cue('xp')
    const s=playing.at(-1)
    s.onended()
    return s.playbackRate.value
  }
  const ladder=Array.from({length:16},(_,i)=>note(i*.2))
  assert.equal(ladder[0],1)
  for(let i=1;i<=8;i++)assert.ok(ladder[i]>ladder[i-1])
  assert.equal(ladder.at(-1),2**(4/12))
  assert.equal(note(4.1),1)
  assert.ok(note(4.31)>1)
  audio.setScene('paused')
  audio.setScene('play')
  assert.equal(note(4.55),1)
  audio.dispose()
})

test('a saturated horde leaves room for shield failure, injury and the ultimate',async()=>{
  const {audio,ctx,playing,sounds}=graph()
  await audio.unlock()
  for(let frame=0;frame<60;frame++){
    ctx.currentTime=frame/60
    for(let i=0;i<128;i++)audio.cue('hit',0,1,sources[i%sources.length])
    for(const id of ['xp','blast','orb','hostile','dash','block'])audio.cue(id)
  }
  audio.cue('swing')
  audio.cue('warning')
  assert.deepEqual(sounds().slice(-2),['wind_slash_1.ogg','gravity_well_1.ogg'])
  for(const id of ['break','hurt','ascend','angel','nova'])audio.cue(id)
  assert.deepEqual(sounds().slice(-5),['incant_break_1.ogg','impact_seismic_1.ogg','time_bubble_1.ogg','summon_spirits_1.ogg','sonic_boom_1.ogg'])
  for(const id of Object.keys(events))audio.cue(id)
  assert.ok(playing.length<=24)
  audio.dispose()
})

test('the finale preloads once, schedules after the hush and rejoins the same beat on resume',async()=>{
  const {audio,requests,playing,ctx}=graph({music:.65})
  audio.setScene('play')
  await audio.unlock()
  const bosses=()=>playing.filter(s=>s.buffer.file==='portal-of-doom.mp3')
  await Promise.all([audio.warmBoss(),audio.warmBoss()])
  assert.equal(requests.filter(r=>r.file.endsWith('.mp3')).length,3)
  assert.equal(bosses().length,0)
  ctx.currentTime=47.05
  audio.finale(.05)
  const [start]=bosses()
  assert.ok(Math.abs(start.when-48.08)<1e-6)
  assert.equal(start.offset,0)
  ctx.currentTime=49.14
  audio.finale(2.14)
  assert.equal(bosses().length,1)
  audio.setScene('paused')
  assert.ok(start.stopTime<49.2)
  ctx.currentTime+=.82
  audio.setScene('play')
  const resume=bosses().at(-1)
  assert.ok(Math.abs(resume.offset-1.06)<1e-6)
  assert.equal(resume.when,ctx.currentTime)
  for(let i=0;i<331;i++){
    ctx.currentTime+=1/60
    audio.finale(2.14+(i+1)/60)
  }
  assert.equal(bosses().length,2)
  audio.setScene('results')
  audio.setScene('play')
  assert.equal(playing.filter(s=>s.buffer.file?.endsWith?.('.mp3')).at(-1).buffer.file,'stormy-polonaise.mp3')
  audio.dispose()
})
