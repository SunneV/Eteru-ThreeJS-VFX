import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import '../src/runtime.js'
import {PerspectiveCamera,Vector3} from 'three'
import {effects,timeMarks,byId} from '../src/catalog/collection.js'
import {SCENES} from '../src/catalog/scenes.js'
import {filters,queryCards} from '../src/catalog/groups.js'
import {names} from '../src/i18n/lang.js'
import {contacts} from '../src/engine/events/index.js'
import {frameAt,phaseAt,lightAt,shotList} from '../src/engine/storyboard.js'
import {motionAt,createDirector} from '../src/engine/director.js'
import {renderFoley} from '../src/engine/foley.js'
import {headAt as beam} from '../src/packs/judgment/motion.js'
import {headAt as rock} from '../src/packs/bolide/motion.js'

const shots=effects.filter(e=>e.id>4560&&e.id<=4760)
const cfg=e=>({...e,style:'cinematic',viewMode:'cinema',shot:'auto',height:0,scale:1,rate:1,main:true,seed:e.id})
const view=new Vector3(0,2.68,0)
function makeCamera(aspect=16/9){
  const c=new PerspectiveCamera(37,aspect,.1,95)
  c.position.set(0,4.52,13.16)
  c.lookAt(view);c.updateMatrixWorld()
  return c
}
test('cinematic families keep their own titles, timelines and actual impact times',()=>{
  const select=group=>queryCards({...filters(),group})
  const recent=select('new')
  assert.equal(recent.length,663)
  for(const entry of select('space'))assert.ok(recent.some(e=>entry.id===e.id))
  assert.deepEqual(select('ultimates').map(e=>e.short),['Angel Strike','Dawn Pillar'])
  for(const entry of select('ultimates'))assert.ok(recent.some(e=>entry.id===e.id))
  assert.equal(select('combined').length,92)
  assert.equal(select('collections').length,1800)
  for(const key of ['judgment','bolide','siege','conflux','fracture'])assert.equal(select(key).length,40)
  assert.equal(new Set(shots.map(e=>names(e)[0])).size,200)
  for(const s of shots){
    const label='#'+s.id
    assert.equal(s.cine.rig,s.kind,label)
    assert.ok(s.cine.launch<s.cine.hit&&s.cine.hit<s.cine.wave,label)
    const list=shotList(s)
    assert.ok(list.length>=4,label)
    assert.ok(list.every(([v],i)=>i===0?v===0:v>list[i-1][0]&&v<1),label)
    for(const p of [s.cine.hit,s.cine.wave]){
      assert.ok(contacts(s).some(e=>Math.abs(e.at-p)<1e-6),label)
      assert.ok(timeMarks(s).some(([t])=>Math.abs(t-p)<1e-6),label)
    }
  }
})
test('all programmed shots restore projection and orbit transforms, including interrupted captures',()=>{
  const cam=makeCamera(),direct=createDirector(cam)
  const pose=cam.matrixWorld.clone(),projection=cam.projectionMatrix.clone()
  for(const entry of shots){
    const s=cfg(entry)
    for(const [a] of shotList(s)){
      for(const seconds of [s.duration*a,s.duration*a+.076]){
        direct(s,seconds,view,()=>{
          assert.ok(cam.projectionMatrix.elements.every(Number.isFinite),'#'+s.id)
          assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
          assert.ok(cam.position.y>=.119)
        })
        assert.ok(cam.projectionMatrix.equals(projection))
        assert.ok(cam.matrixWorld.equals(pose))
      }
    }
    const normal={...s,viewMode:'normal'}
    assert.deepEqual(frameAt(normal,1),frameAt(normal,s.duration*s.cine.hit+.012))
    assert.equal(motionAt(normal,s.duration*s.cine.hit+.048).hit,0)
  }
  assert.throws(()=>direct(cfg(shots[0]),2,view,()=>{throw Error('capture aborted')}),/capture aborted/)
  assert.ok(cam.projectionMatrix.equals(projection))
  assert.ok(cam.matrixWorld.equals(pose))
})
test('sky camera and point light follow the visible projectile until the landing cut',()=>{
  for(const aspect of [16/9,1,9/16]){
    const cam=makeCamera(aspect),direct=createDirector(cam)
    for(const e of shots.slice(0,80)){
      const s=cfg(e),c=s.cine
      for(const f of [.04,.35,.64,.85,.987]){
        const p=c.launch+(c.hit-c.launch)*f
        const h=(s.kind==='judgment'?beam:rock)(s,p)
        const point=new Vector3(...h)
        assert.ok(point.distanceTo(new Vector3(...lightAt(s,p*s.duration).point))<1e-5)
        direct(s,p*s.duration,view,()=>{
          const {x,y,z}=point.project(cam)
          assert.ok(Math.max(Math.abs(x),Math.abs(y))<.96&&z<1&&z>-1,'#'+s.id+' '+[aspect,f,x,y,z])
        })
      }
    }
  }
})
test('cuts wait for contact in stepped preview and continue to align after a seek',()=>{
  for(const e of shots){
    for(const cadence of ['8','15','24','60']){
      const s={...cfg(e),cadence,rate:1.75,repeat:true}
      const landing=s.duration*s.cine.hit
      const next=Math.ceil(landing*Number(cadence)-1e-7)/Number(cadence)
      assert.ok(phaseAt(s,(next-.001)/s.rate)<s.cine.hit)
      assert.ok(phaseAt(s,(next+.001)/s.rate)>=s.cine.hit-1e-8)
      const t=(next+.03)/s.rate
      assert.deepEqual(frameAt(s,t),frameAt(s,t+s.duration/s.rate))
    }
  }
})
test('sound effects render deterministically and do not play on stills',()=>{
  assert.equal(renderFoley(cfg(byId.get(4501))),null)
  for(const id of [4561,4601,4641,4681,4721]){
    const e=cfg(effects[id-1])
    const [l,r]=renderFoley(e)
    assert.equal(l.length,Math.ceil(e.duration*24000))
    assert.ok(l.every(x=>Number.isFinite(x)&&Math.abs(x)<=1)&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
    assert.ok(l.some(x=>Math.abs(x)>.08))
    assert.deepEqual(renderFoley(e)[0],l)
  }
})
test('the preview is initially muted and recording uses an isolated stereo source at the chosen speed', async t=>{
  const {createMonitor}=await import('../src/ui/monitor.js')
  const s={...cfg(shots[0]),rate:1.75}
  const monitor=createMonitor()
  let attached,startCount=0,stopCount=0
  const stream={addTrack(t){attached=t}}
  assert.equal(monitor.recording(s,stream),undefined)
  const track={kind:'audio'}
  const ctx=globalThis.AudioContext
  t.after(()=>{globalThis.AudioContext=ctx})
  Object.assign(globalThis,{AudioContext:class{
    resume(){}
    createBufferSource(){return {connect(){},disconnect(){},playbackRate:{},start(this:AudioBufferSourceNode){assert.equal(this.playbackRate.value,1.75);startCount++},stop(){stopCount++}}}
    createBuffer(channels,length,hz){assert.equal(channels,2);return {copyToChannel(values){assert.equal(values.length,length)}}}
    createMediaStreamDestination(){return {stream:{getAudioTracks:()=>[track]},disconnect(){}}}
  }})
  await monitor.toggle()
  const capture=monitor.recording(s,stream)
  assert.equal(attached,track)
  capture.start();capture.close()
  assert.equal(startCount,1);assert.equal(stopCount,1)
  await monitor.toggle()
  assert.equal(monitor.recording(s,stream),undefined)
})

test('a scene plays its own mix from the playhead and stays silent until it is asked to',async t=>{
  const {createMonitor}=await import('../src/ui/monitor.js')
  const asked=[],started=[],ctx=globalThis.AudioContext
  t.after(()=>{globalThis.AudioContext=ctx})
  Object.assign(globalThis,{AudioContext:class{
    currentTime=0
    resume(){}
    decodeAudioData(data){return Promise.resolve({duration:data.byteLength})}
    createBufferSource(){return {connect(){},disconnect(){},playbackRate:{},start(this:AudioBufferSourceNode,when,offset){started.push([this.buffer.duration,offset,this.playbackRate.value])},stop(){}}}
  }})
  const monitor=createMonitor(async url=>{asked.push(url);return new Response(new ArrayBuffer(52))})
  const scene={rate:1,energy:1,duration:52,repeat:false},track={src:'assets/audio/scenes/archmage-gothic-duel.mp3'}
  monitor.sync(scene,3,1,true,track)
  assert.deepEqual(asked,[],'nothing is fetched for a muted page')
  await monitor.toggle()
  monitor.sync(scene,3,1,true,track)
  await new Promise(resolve=>setTimeout(resolve))
  monitor.sync(scene,12.5,.5,true,track)
  monitor.sync({...scene},12.5,.5,true,track)
  assert.deepEqual(asked,['./'+track.src],'one request, also when the settings change')
  assert.deepEqual(started,[[52,12.5,.5]])
  monitor.dispose()
})

// The list of scenes and the loading screen both show it.
test('every scene has its own picture',()=>{
  for(const {id} of SCENES)assert.ok(existsSync(new URL('../assets/stills/studio/'+id+'.png',import.meta.url)),id)
})
test('both duels bring a mix as long as the scene',()=>{
  const {files}=JSON.parse(readFileSync(new URL('../assets/audio/scenes/source.json',import.meta.url),'utf8'))
  for(const {file,scene,sha256} of files){
    const doc=JSON.parse(readFileSync(new URL('../'+scene,import.meta.url),'utf8'))
    assert.equal(doc.sound.src,'assets/audio/scenes/'+file)
    const data=readFileSync(new URL('../'+doc.sound.src,import.meta.url))
    assert.equal(createHash('sha256').update(data).digest('hex'),sha256)
  }
})
