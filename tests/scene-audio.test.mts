import test from 'node:test'
import assert from 'node:assert/strict'
import {createMonitor} from '../src/ui/monitor.js'

const state={rate:1,energy:1,duration:50,repeat:false}
const mix={src:'mix.mp3'}
const tick=()=>new Promise(resolve=>setImmediate(resolve))

function audio(t,blocked=false){
  const original=globalThis.AudioContext
  const loads=[],starts=[],stops=[]
  let scene=false,allowed=!blocked
  Object.assign(globalThis,{AudioContext:class{
    state='suspended'
    currentTime=0
    async resume(){if(allowed)this.state='running'}
    async decodeAudioData(data){return {duration:data.byteLength}}
    createBufferSource(){
      return {
        playbackRate:{},connect(){},disconnect(){},
        start(this:AudioBufferSourceNode,_,offset){starts.push([offset,this.playbackRate.value,this.buffer.duration])},
        stop(){stops.push(true)}
      }
    }
  }})
  const player=createMonitor(async url=>{
    loads.push(url)
    return new Response(new ArrayBuffer(50))
  },()=>scene)
  t.after(()=>{player.dispose();globalThis.AudioContext=original})
  return {player,loads,starts,stops,enter(){scene=true},leave(){scene=false},allow(){allowed=true}}
}

test('scene audio warms up before playback and tracks the selected chapter without a second request',async t=>{
  const {player,loads,starts,stops,enter,leave}=audio(t)
  assert.equal(player.enabled,false)
  player.beginScene()
  enter()
  player.warmScene(mix)
  await tick()
  assert.equal(player.enabled,true)
  assert.deepEqual(loads,['./mix.mp3'])
  assert.deepEqual(starts,[])
  player.sync(state,29.2,1,true,mix)
  player.sync(state,29.2,1,true,mix)
  assert.deepEqual(starts,[[29.2,1,50]])
  leave()
  player.sync(state,0,1,true)
  assert.equal(player.enabled,false)
  assert.equal(stops.length,1)
  enter()
  player.sync(state,32,.5,true,mix)
  assert.deepEqual(starts.at(-1),[32,.5,50])
  assert.equal(loads.length,1)
})

test('a blocked direct link joins the live playhead on a gesture, without starting an old cue',async t=>{
  const {player,starts,enter,allow}=audio(t,true)
  player.beginScene()
  enter()
  player.warmScene(mix)
  await tick()
  player.sync(state,0,1,true,mix)
  player.sync(state,2,1,true,mix)
  assert.deepEqual(starts,[])
  allow()
  player.wake()
  player.sync(state,6.25,1.5,true,mix)
  assert.deepEqual(starts,[[6.25,1.5,50]])
})

test('user mute survives a scene change and is independent of effect preview audio',async t=>{
  const {player,loads,starts,enter,leave,allow}=audio(t,true)
  player.beginScene()
  enter()
  player.warmScene(mix)
  assert.equal(await player.toggle(),false)
  leave()
  allow()
  assert.equal(await player.toggle(),true)
  player.beginScene()
  enter()
  const next={src:'next.mp3'}
  player.wake()
  player.warmScene(next)
  await tick()
  player.sync(state,1,1,true,next)
  assert.equal(player.enabled,false)
  assert.deepEqual(loads,['./mix.mp3'])
  assert.deepEqual(starts,[])
  assert.equal(await player.toggle(),true)
  player.sync(state,1,1,true,next)
  await tick()
  player.sync(state,1.5,1,true,next)
  assert.deepEqual(starts,[[1.5,1,50]])
})

test('lack of Web Audio never prevents a scene from loading',t=>{
  const {player,enter}=audio(t)
  globalThis.AudioContext=undefined
  player.beginScene()
  enter()
  assert.equal(player.enabled,false)
  player.warmScene(mix)
  player.sync(state,1,1,true,mix)
})
