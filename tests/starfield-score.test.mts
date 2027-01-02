import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate} from 'node:timers/promises'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {battleThemes,createScore,portTheme} from '../src/starfield/score.js'

function rig(t,wins=0){
  const decks=[],gains=[]
  const node=props=>({...props,connect(target){return target},disconnect(){this.closed=true}})
  const ctx={
    currentTime:10,
    createGain(){
      const gain=node({gain:{value:1,events:[],cancelScheduledValues(){this.events=[]},
        setTargetAtTime(value,start,time){this.events.push([value,start,time])}}})
      gains.push(gain)
      return gain
    },
    createMediaElementSource(song){return song.source=node({})}
  }
  function media(){
    const song={
      paused:true,currentTime:0,duration:180,ended:false,
      play(this:{paused:boolean,request?:Promise<void>}){this.paused=false;return this.request},
      pause(){this.paused=true},load(this:{loaded?:boolean}){this.loaded=true},
      removeAttribute(name){delete this[name]}
    }
    decks.push(song)
    return song
  }
  const score=createScore(ctx,{},wins,media)
  t.after(()=>score.dispose())
  return {score,gains,decks,current:()=>decks.filter(d=>d.src).map(d=>d.src.split('/').pop())}
}

test('the port march and three battle recordings match the supplied originals',async()=>{
  const base=new URL('../assets/audio/starfield/',import.meta.url)
  const manifest=await readFile(new URL('README.md',base),'utf8')
  assert.deepEqual([portTheme,...battleThemes].map(t=>t.file),[
    'fleet-march-to-the-frontier.mp3','cosmic-armada.mp3','armada-final.mp3','galactic-war-finale.mp3'
  ])
  for(const {file} of [portTheme,...battleThemes]){
    const data=await readFile(new URL(file,base))
    assert.ok(manifest.split('\n').find(row=>row.includes(file))?.includes(createHash('sha256').update(data).digest('hex')))
  }
})

test('port views share one theme, a flight selects once and no third stream can remain active',async t=>{
  const {score,decks,current}=rig(t)
  score.scene(null)
  score.volume(0,false)
  assert.deepEqual(decks,[])
  score.volume(.65,false)
  await setImmediate()
  assert.deepEqual(current(),[portTheme.file])
  decks[0].currentTime=85
  score.scene(null)
  score.volume(.4,false)
  assert.equal(decks[0].currentTime,85)
  for(const theme of battleThemes){
    const flight={}
    score.scene(flight)
    score.scene(flight)
    await setImmediate()
    assert.deepEqual(current(),[portTheme.file,theme.file])
    score.scene(null)
    await setImmediate()
    assert.deepEqual(current(),[theme.file,portTheme.file])
  }
  score.dispose()
  assert.ok(decks.every(s=>s.paused&&s.loaded&&!s.src&&s.source.closed&&!s.onerror&&!s.ontimeupdate))
})

test('the next battle song starts before a long encounter ends, port repeats only its own song',async t=>{
  const {score,decks,current}=rig(t,2)
  score.scene({})
  score.volume(.65,false)
  await setImmediate()
  decks[0].duration=0
  decks[0].ontimeupdate()
  assert.deepEqual(current(),[battleThemes[2].file])
  decks[0].duration=180
  decks[0].currentTime=179
  decks[0].ontimeupdate()
  decks[0].onended()
  await setImmediate()
  assert.deepEqual(current(),[battleThemes[2].file,battleThemes[0].file])
  score.scene(null)
  await setImmediate()
  decks.at(-1).ended=true
  decks.at(-1).onended()
  await setImmediate()
  assert.deepEqual(current(),[portTheme.file,portTheme.file])
})

test('pause plus immediate resume invalidates a stale play request without rewinding',async t=>{
  const {score,decks,gains}=rig(t)
  score.volume(.45,false)
  await setImmediate()
  const song=decks[0],wait=Promise.withResolvers()
  song.currentTime=85
  score.volume(.45,true)
  song.request=wait.promise
  score.volume(.45,false)
  score.volume(0,false)
  assert.ok(song.paused)
  song.request=null
  score.volume(.45,false)
  wait.reject(new Error('pre-empted by a tap'))
  await setImmediate()
  assert.equal(song.currentTime,85)
  assert.equal(song.paused,false)
  assert.equal(song.source.closed,undefined)
  score.accent(true)
  const changes=gains[1].gain.events
  assert.ok(changes[0][0]<.5&&changes[1][0]===1&&changes[1][1]>changes[0][1])
})

test('blocked playback can retry on a gesture, a missing track skips once, a dead bank stays quiet',async t=>{
  const {score,decks,current}=rig(t)
  score.scene({})
  score.volume(.6,false)
  score.volume(.6,true)
  decks[0].request=Promise.reject(new DOMException('gesture required','NotAllowedError'))
  score.volume(.6,false)
  decks[0].paused=true
  await setImmediate()
  decks[0].request=null
  score.volume(.6,false)
  await setImmediate()
  assert.equal(decks[0].paused,false)
  for(let i=0;i<3;i++){
    assert.deepEqual(current(),[battleThemes[i].file])
    const stale=decks[i].onerror
    stale()
    stale()
    await setImmediate()
  }
  assert.equal(decks.length,3)
  assert.deepEqual(current(),[])
  score.scene(null)
  assert.deepEqual(current(),[portTheme.file])
})
