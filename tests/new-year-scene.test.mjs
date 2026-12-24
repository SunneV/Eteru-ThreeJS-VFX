import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {greetings as known} from '../src/packs/wonders/midnight/words.js'

const entry=SCENE_BY_ID['new-year'],root=new URL('../',import.meta.url)
const read=async()=>JSON.parse(await readFile(new URL(entry.file,root),'utf8'))
const near=(a,b,e=1e-4)=>assert.ok(Math.abs(a-b)<=e,a+' differs from '+b)

test('the New Year show greets once for every flag it knows',async()=>{
  const doc=await read(),greetings=doc.actors.filter(a=>a.use==='fx:4964')
  assert.deepEqual(api.validate(doc).errors,[])
  assert.deepEqual(greetings.map(a=>a.with.language).sort((a,b)=>a-b),known.map((_,i)=>i+1))
  // They go off one after another, never two at once: Poland and America have three beats, the others two.
  const starts=greetings.map(a=>a.at[0]*doc.duration)
  assert.deepEqual(greetings.slice(0,4).map(a=>known[a.with.language-1]),['pl','us','de','en'])
  for(let i=1;i<starts.length;i++)near(starts[i]-starts[i-1],i<3?1.2:.8,.02)
  assert.equal(new Set(greetings.map(a=>a.position.join())).size,greetings.length,'every greeting has its own place')
})

test('clock, greetings and year follow each other without a gap',async t=>{
  const doc=await read(),sched=compileScene(await api.resolve(doc)),scene=instantiateScene(sched,{settings:{style:'cinematic'},lod:2,palette:doc.palette})
  t.after(()=>scene.dispose())
  assert.equal(sched.duration,entry.duration)
  assert.equal(sched.shots.length,entry.shotCount)
  assert.equal(sched.actors.length,entry.actorCount)
  for(const [i,shot] of doc.shots.entries())near(shot.at[0],i?doc.shots[i-1].at[1]:0,1e-5)
  for(const [i,ch] of entry.chapters.entries())near(ch.timeRange[0],i?entry.chapters[i-1].timeRange[1]:0)
  const shown=time=>{scene.update(time,[0,0]);return sched.actors.filter(a=>scene.group.getObjectByName(a.as).visible).map(a=>a.as)}
  assert.deepEqual(shown(5),['midnight_clock'])
  assert.deepEqual(shown(doc.duration-4),['year_of_fire'])
  for(let time=0;time<doc.duration;time+=.4)assert.ok(shown(time).length,'nothing to see at '+time.toFixed(1))
  // The flight never jumps: between two pictures the eye moves less than a metre.
  let last=null
  for(let time=14;time<25;time+=1/60){
    const {eye}=scene.getCamera(time,1)
    if(last)assert.ok(Math.hypot(...eye.map((x,i)=>x-last[i]))<1,'the camera jumps at '+time.toFixed(2))
    last=eye
  }
})

test('the sound of the show is the one its source names',async()=>{
  const doc=await read(),source=JSON.parse(await readFile(new URL('assets/audio/scenes/source.json',root),'utf8')),row=source.files.find(f=>f.scene===entry.file)
  assert.ok(doc.sound.src.endsWith(row.file))
  assert.equal(createHash('sha256').update(await readFile(new URL(doc.sound.src,root))).digest('hex'),row.sha256)
})
