import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import '../src/runtime.js'
import * as api from '../src/api/index.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'
import {compileScene,instantiateScene} from '../src/core/scene.js'
import {sceneCamera} from '../src/core/sceneCamera.js'
import {motionRails} from '../src/core/rails.js'
import {mostLight,onGround} from '../src/core/lamps.js'

const entry=SCENE_BY_ID['new-year'],root=new URL('../',import.meta.url)
const read=async()=>JSON.parse(await readFile(new URL(entry.file,root),'utf8'))
const near=(a,b,e=1e-4)=>assert.ok(Math.abs(a-b)<=e,a+' differs from '+b)

const sub=(a,b)=>a.map((x,i)=>x-b[i]),length=v=>Math.hypot(...v),unit=v=>v.map(x=>x/length(v)),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0)

test('the New Year show flies past eighteen flags, each with its own place and its own moment',async()=>{
  const doc=await read(),flags=doc.actors.filter(a=>a.as.endsWith('_greeting')),wall=doc.actors.filter(a=>a.as.startsWith('flag_wall_'))
  assert.deepEqual(api.validate(doc).errors,[])
  assert.deepEqual(flags.slice(0,4).map(a=>a.as),['polish_greeting','american_greeting','german_greeting','british_greeting'])
  assert.equal(new Set(flags.map(a=>a.use)).size,18)
  assert.ok(flags.every(a=>a.with.greeting===2),'every flag says its greeting')
  assert.deepEqual(wall.map(a=>a.use).sort(),flags.map(a=>a.use).sort(),'the wall shows the same countries')
  assert.equal(new Set([...flags,...wall].map(a=>a.position.join())).size,36)
  // One flag opens while the next one breaks: the two pairs of the ramp around both blows say when.
  const moment=(a,second)=>{const pair=a.retime.find(p=>p[1]===second);return (a.at[0]+(a.at[1]-a.at[0])*pair[0])*doc.duration}
  // Between the moment it stands and the moment it breaks a flag waves at its own pace.
  for(const f of flags){const pace=(f.with.free-2.5)/(moment(f,f.with.free)-moment(f,2.5));assert.ok(pace>.8&&pace<1.25,f.as+' '+pace.toFixed(2))}
  for(let i=1;i<flags.length;i++)near(moment(flags[i-1],flags[i-1].with.free),moment(flags[i],1.35),.02)
})

test('every flag stands whole while its greeting is read, on a wide screen and on a phone held upright',async t=>{
  const doc=await read(),scene=instantiateScene(compileScene(await api.resolve(doc)),{settings:{style:'cinematic'},lod:2,palette:doc.palette})
  t.after(()=>scene.dispose())
  for(const a of doc.actors.filter(a=>a.as.endsWith('_greeting'))){
    const at=u=>(a.at[0]+(a.at[1]-a.at[0])*a.retime.find(p=>p[1]===u)[0])*doc.duration,turn=a.rotation[1]
    for(const time of [at(2.5),(at(2.5)+at(a.with.free))/2,at(a.with.free)-.1])for(const aspect of [16/9,9/19.5]){
      const {eye,aim,fov}=scene.getCamera(time,aspect),front=unit(sub(aim,eye)),right=unit([-front[2],0,front[0]]),up=[right[1]*front[2]-right[2]*front[1],right[2]*front[0]-right[0]*front[2],right[0]*front[1]-right[1]*front[0]],reach=Math.tan(fov*Math.PI/360)
      for(const x of [-4.7,4.7])for(const y of [2.4,8]){
        const v=sub([a.position[0]+Math.cos(turn)*x,a.position[1]+y,a.position[2]-Math.sin(turn)*x],eye),deep=dot(v,front)
        assert.ok(deep>0&&Math.abs(dot(v,right))<deep*reach*aspect&&Math.abs(dot(v,up))<deep*reach,a.as+' leaves the picture at '+time.toFixed(2)+' on '+aspect.toFixed(2))
      }
    }
  }
})

test('the width of a view opens the lens on a narrow screen only',()=>{
  const camera=sceneCamera({duration:2,shots:[{at:[0,1],eye:[0,2,9],aim:[0,1,0],fov:50,viewWidth:[30,90],ease:'linear'}],displayToSim:t=>t},new Map(),()=>null)
  const across=(time,aspect)=>Math.atan(Math.tan(camera(time,aspect).fov*Math.PI/360)*aspect)*360/Math.PI
  near(camera(0,16/9).fov,50);near(across(0,.5),30);near(across(1,.5),60);near(across(2,.5),90)
  near(camera(1).fov,50)
})

test('a path of the aim leads the look of a shot through its places',()=>{
  const path=[[0,2,9],[0,2,6],[1,2,3]],aimPath=[[0,1,0],[4,3,0],[6,1,-2]]
  const camera=sceneCamera({duration:2,shots:[{at:[0,1],path,aimPath,aim:[9,9,9],aimTo:[9,9,9],ease:'linear'}],displayToSim:t=>t},new Map(),()=>null)
  for(const [i,time] of [0,1,2].entries()){const q=camera(time,1);assert.deepEqual(q.eye,path[i]);assert.deepEqual(q.aim,aimPath[i])}
})

test('a shot with paths needs no eye and no aim, and its two paths stay in step',async()=>{
  const doc=await read(),flight=doc.shots.find(s=>s.aimPath),{eye,aim,...bare}=flight
  assert.ok(eye&&aim)
  assert.deepEqual(api.validate({...doc,shots:doc.shots.map(s=>s===flight?bare:s)}).errors,[])
  const {path,aimPath,...blind}=bare
  assert.deepEqual(api.validate({...doc,shots:doc.shots.map(s=>s===flight?blind:s)}).errors.map(e=>e.path.split('/').at(-1)),['eye','aim'])
  const {shots}=motionRails({shots:[flight,{at:[0,1],path:[[0,0,0],[1,0,0],[1,0,5],[9,0,5]]}],stage:{params:{motionRails:true}}})
  assert.deepEqual(shots[0].path,path)
  assert.equal(shots[1].path.length,16)
})

test('the fire near the ground lights it, not the brighter shell in the sky',()=>{
  const fire={position:[0,1.7,-.5],intensity:35},shell={position:[4,17,-26],intensity:55}
  assert.ok(onGround(fire)>onGround(shell))
  assert.equal(onGround(null),0)
  assert.ok(onGround({position:[0,.1,0],intensity:4})<=4,'a lamp on the ground is not endless')
  // The renderer has six lamps. The fire is among them, wherever it stands in the scene.
  const wall=Array.from({length:18},()=>shell),kept=mostLight([...wall,fire])
  assert.equal(kept.length,6)
  assert.equal(kept[0],fire)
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
  assert.deepEqual(shown(5),['midnight_clock','words_of_fire_1'])
  assert.ok(shown(doc.duration-4).includes('year_of_fire'))
  for(let time=0;time<doc.duration;time+=.4)assert.ok(shown(time).length,'nothing to see at '+time.toFixed(1))
  // One calm flight: from one picture to the next the eye moves less than half a metre and the look turns less than one degree.
  let last=null
  for(let time=0;time<doc.duration;time+=1/60){
    const {eye,aim}=scene.getCamera(time,16/9),look=unit(sub(aim,eye))
    if(last){assert.ok(length(sub(eye,last.eye))<.5,'the camera jumps at '+time.toFixed(2));assert.ok(dot(look,last.look)>Math.cos(Math.PI/180),'the camera is thrown at '+time.toFixed(2))}
    last={eye,look}
  }
})

test('the sound of the show is the one its source names',async()=>{
  const doc=await read(),source=JSON.parse(await readFile(new URL('assets/audio/scenes/source.json',root),'utf8')),row=source.files.find(f=>f.scene===entry.file)
  assert.ok(doc.sound.src.endsWith(row.file))
  assert.equal(createHash('sha256').update(await readFile(new URL(doc.sound.src,root))).digest('hex'),row.sha256)
})
