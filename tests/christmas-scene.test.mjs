import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'
import {clipClock} from '../src/core/clipClock.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {effectView} from '../src/engine/director.js'

const entry=SCENE_BY_ID['christmas-eve']
const read=async()=>JSON.parse(await readFile(new URL('../'+entry.file,import.meta.url),'utf8'))
const near=(a,b,e=1e-4)=>assert.ok(Math.abs(a-b)<=e,a+' differs from '+b)

test('a speed ramp passes its marks, never turns back, cuts and holds',()=>{
  const clock=clipClock([[0,14],[.1,15],[.1,1],[.5,6],[.8,6],[1,9]],20)
  near(clock.local(0),14)
  near(clock.local(.0999),15,.01)
  near(clock.local(.1),1)
  near(clock.local(.65),6)
  near(clock.local(1),9)
  let last=clock.local(.1)
  for(let u=.1;u<=1;u+=.002){
    const now=clock.local(u)
    assert.ok(now>=last-1e-9,'runs back at '+u)
    last=now
  }
  // Wind and lamps take the time of the window, whatever the story does.
  near(clock.local(.65)+clock.beyond(.65),14+.65*20)
  near(clock.local(clock.when(4)),4,.05)
  assert.equal(clipClock(undefined,20),null)
})

test('shots need a view of their own or an effect that has one',async()=>{
  const doc=await read(),broken=change=>{const copy=structuredClone(doc);change(copy);return api.validate(copy)}
  assert.deepEqual(api.validate(doc).errors,[])
  assert.match(broken(d=>{delete d.shots[0].camera}).errors[0].path,/shots\/0\/eye/)
  assert.match(broken(d=>{d.shots[0].camera='nobody'}).errors[0].path,/shots\/0\/camera/)
  assert.match(broken(d=>{d.shots[0].lens=3}).errors[0].path,/shots\/0/)
  assert.match(broken(d=>{d.actors[0].retime=[[0,0],[.5,3],[.4,4]]}).errors[0].path,/retime\/2/)
})

test('Christmas Eve shows one story after another through the eyes of its effects',async t=>{
  const doc=await read(),sched=compileScene(await api.resolve(doc)),scene=instantiateScene(sched,{settings:{style:'cinematic'},lod:1,palette:doc.palette})
  t.after(()=>scene.dispose())
  assert.equal(sched.duration,entry.duration)
  assert.equal(sched.shots.length,entry.shotCount)
  assert.equal(sched.actors.length,entry.actorCount)
  // Shots, chapters and gifts follow each other without a gap.
  for(const [i,shot] of doc.shots.entries())near(shot.at[0],i?doc.shots[i-1].at[1]:0,1e-6)
  for(const [i,ch] of entry.chapters.entries())near(ch.timeRange[0],i?entry.chapters[i-1].timeRange[1]:0)
  assert.equal(new Set(doc.actors.filter(a=>a.use==='fx:4962').map(a=>a.with.inside)).size,10,'ten different wonders')
  const shown=time=>{scene.update(time,[0,0]);return sched.actors.filter(a=>scene.group.getObjectByName(a.as).visible).map(a=>a.as)}
  assert.deepEqual(shown(8),['christmas_tree'])
  assert.deepEqual(shown(21).sort(),['red_spider_lily','tree_left_of_gifts'])
  assert.deepEqual(shown(45),['tree_with_wishes'])
  // A shot of the gift is what the gift shows of itself at that second.
  const gift=sched.actors.find(a=>a.as==='red_spider_lily'),time=21.3,part=(time/sched.duration-gift.at[0])/(gift.at[1]-gift.at[0])
  const alone={...await api.get(4962),seed:21},{state}=await api.settings({...alone,render:{...alone.render,params:{...alone.render.params,inside:3,scenery:0}}},{style:'cinematic'})
  for(const aspect of [16/9,9/16]){
    const own=effectView(state,gift.clock.local(part),aspect),pose=scene.getCamera(time,aspect)
    own.eye.forEach((x,i)=>near(pose.eye[i],x,1e-3))
    near(pose.fov,own.fov,1e-3)
  }
  assert.ok(scene.getCamera(time,9/16).fov>scene.getCamera(time,16/9).fov,'a narrow screen takes a wider lens')
  scene.update(21.3,[0,0])
  assert.ok(scene.getLights().length>=2,'gift and tree light the snow')
  scene.update(sched.duration-.05,[0,0])
  assert.ok(scene.getPostFx().fadeBlack>.5)
})

const small=async(doc,options={})=>{
  const sched=compileScene(await api.resolve({format:'eteru-vfx/1',level:'scene',name:'Small',...doc}))
  return {sched,scene:instantiateScene(sched,{settings:{style:'cinematic'},lod:2,...options})}
}

test('the frame of a cut shows only what comes next',async t=>{
  const doc=await read(),sched=compileScene(await api.resolve(doc)),scene=instantiateScene(sched,{settings:{style:'cinematic'},lod:2})
  t.after(()=>scene.dispose())
  for(const [i,shot] of doc.shots.entries()){
    if(!i)continue
    const time=shot.at[0]*sched.duration
    scene.update(time,[0,0])
    const gifts=sched.actors.filter(a=>scene.group.getObjectByName(a.as).visible).map(a=>a.as)
    assert.ok(gifts.includes(shot.camera)&&!gifts.includes(doc.shots[i-1].camera),'cut '+i+' shows '+gifts)
  }
})

test('a ramp moves the events, a solo uses the camera of its effect, lamps stand by their effect',async t=>{
  const effect={format:'eteru-vfx/1',level:'effect',name:'Tick',duration:2,render:{kind:'sparks'},palette:['#ffffff','#ffffff','#ffffff'],events:[{at:.5,type:'contact'}]}
  const ramp=compileScene(await api.resolve({format:'eteru-vfx/1',level:'scene',name:'Ramp',duration:10,actors:[{as:'a',at:[0,1],retime:[[0,0],[.8,1],[1,2]],effect}],shots:[]}))
  near(ramp.events.find(e=>e.actor==='a').t,8,.02)
  const cut=compileScene(await api.resolve({format:'eteru-vfx/1',level:'scene',name:'Cut',duration:10,actors:[{as:'a',at:[0,1],retime:[[0,0],[.5,.6],[.5,1.4],[1,2]],effect}],shots:[]}))
  assert.equal(cut.events.filter(e=>e.actor==='a').length,0,'a second that was cut out has no hit')
  const {scene}=await small({duration:4.9,shots:[{at:[0,1],camera:'plain'}],actors:[{as:'lance',at:[0,1],use:'fx:4931',position:[5,0,0]},{as:'tree',at:[0,1],use:'fx:4961'},{as:'plain',at:[0,1],use:'fx:1',position:[20,0,0]}]})
  t.after(()=>scene.dispose())
  // An effect without a camera is filmed from a place in front of it.
  assert.ok(Math.abs(scene.getCamera(1,1).aim[0]-20)<2)
  scene.isolate('tree')
  assert.ok(scene.getCamera(4.5,16/9).eye[2]>8,'the tree fits into its solo')
  scene.isolate('lance')
  scene.update(1.9,[0,0])
  const light=scene.getLights()[0],alone=await small({duration:4.9,shots:[],actors:[{as:'lance',at:[0,1],use:'fx:4931'}]})
  t.after(()=>alone.scene.dispose())
  alone.scene.update(1.9,[0,0])
  near(light.position[0],alone.scene.getLights()[0].position[0]+5,.05)
})
