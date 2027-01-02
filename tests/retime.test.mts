import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {effects,byId} from '../src/catalog/collection.js'
import {phaseScore,authoredScore} from '../src/catalog/score.js'
import {sourceSeconds,onRoll,inSource,validTiming,displayedCue} from '../src/engine/retime.js'
import {createVFX} from '../src/engine/engine.js'
import {layout,portFiles} from '../src/export/atlas.js'
import {contacts} from '../src/engine/events/index.js'
import {shotPlan} from '../src/effects/ballistics/plan.js'
import {stateOf} from '../src/api/export.js'
import {validateSettings} from '../src/core/document/validate.js'
import {cameraOf} from '../src/core/registry.js'
import {shotCurves} from '../src/ui/impactTrack.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y)
const tide={...byId.get(4767),seed:4767,main:true,rate:1,repeat:true,wind:0,gusts:0,direction:0,
  style:'cinematic',quality:'eco',lod:3,height:0,scale:1,density:1,turbulence:1}
const phases=authoredScore(tide)
const timing=phases.slice(1).map(({start})=>[start,start===tide.cine.hit?7.53/tide.duration:start])
const edited={...tide,phaseTiming:timing}
test('duration in seconds fits the complete native cycle, even at non-unit energy',()=>{
  const clipSeconds=5.75
  for(const n of [0,-5,Infinity,NaN,120.1,'3'])assert.equal(validateSettings({clipSeconds:n}).ok,false)
  assert.equal(validateSettings({clipSeconds,holdMs:120,impactBlur:.7}).ok,true)
  const s=stateOf({...tide,energy:1.4},{clipSeconds,phaseTiming:timing,rate:2})
  const fx=createVFX(s)
  try{
    near(fx.duration,clipSeconds)
    near(s.duration,tide.duration)
    fx.update(clipSeconds*7.53/tide.duration)
    let stamp
    fx.group.traverse((o:RenderNode)=>{stamp??=o.material?.uniforms?.seconds?.value})
    near(stamp,7.29)
    const files=portFiles(s,layout(s,{}),null,'bevy')
    const read=name=>JSON.parse(files.find(f=>f.name===name).data)
    near(read('effect.json').phases.find(x=>x.title==='Cavity').from,clipSeconds*7.53/tide.duration)
    near(read('project.json').settings.clipSeconds,clipSeconds)
  }finally{fx.dispose()}
})
test('the impact plot uses the edited cue and the same shake, lens and blur as the renderer',()=>{
  const s=stateOf(byId.get(4824),{clipSeconds:6,holdMs:180,impactBlur:.37,phaseTiming:[[.26,.4],[.28,.45]]})
  const track=cameraOf(s).impactTrack(s)
  const [lens,shift,blur]=shotCurves(s,track)
  near(track.hold,.03)
  near(blur.at,.4)
  near(blur.peak,.37)
  assert.ok(lens.peak<0&&shift.peak>0)
  const zero=shotCurves({...s,shake:0,travel:0,impactBlur:0},track)
  assert.ok(zero.every(c=>c.peak===0&&!c.path.includes('NaN')))
})
test('phase timing is reversible, cycle-local and invertible across speed changes',()=>{
  assert.equal(validTiming(timing,phases),true)
  for(const a of [null,[],[1],timing.slice(1),timing.map(([a])=>[a,0]),timing.map(([a])=>[a,NaN])])
    assert.equal(validTiming(a,phases),false)
  for(let i=0;i<=100;i++)near(onRoll(edited,inSource(edited,i/100)),i/100)
  near(sourceSeconds(edited,7.53),7.29)
  near(sourceSeconds(edited,17.93),17.69)
  near(sourceSeconds(edited,7.53/2,2),7.29/2)
  near(displayedCue(edited,edited.cine.hit,0),7.53/10.4)
  near(inSource(edited,displayedCue(edited,edited.cine.hit,15)),Math.ceil(7.29*15)/(10.4*15))
  near(sourceSeconds({...edited,repeat:false},12),12)
  near(phaseScore(edited).find(e=>e.title==='Cavity').start*10.4,7.53)
})
test('exported effect, atlas, project and phase manifest keep the edited contact',()=>{
  const fx=createVFX(edited)
  try{
    const stamp=()=>{let age;fx.group.traverse((o:RenderNode)=>{age??=o.material?.uniforms?.seconds?.value});return age}
    fx.update(7.53);near(stamp(),7.29)
    fx.update(9.4);fx.setLOD(2);fx.update(7.53);near(stamp(),7.29)
    fx.setTransform(1,0,2);fx.update(7.53/2);near(stamp(),7.29)
    const zip=portFiles(edited,layout(edited,{range:[.5,.9]}),null,'bevy')
    const get=file=>JSON.parse(zip.find(f=>f.name===file).data)
    near(get('effect.json').phases.find(x=>x.title==='Cavity').from,7.53-5.2)
    assert.deepEqual(get('project.json').settings.phaseTiming,timing)
  }finally{fx.dispose()}
})
test('eight independent water scores expose real contacts and variation changes flight, keeping the hit',()=>{
  const water=effects.filter(e=>e.kind==='breaker')
  assert.equal(water.length,8)
  assert.equal(new Set(water.map(e=>e.cine.hit)).size,8)
  for(const s of water){
    assert.ok(phaseScore(s).some(p=>p.start===s.cine.hit))
    assert.ok(contacts(s).some(e=>e.at===s.cine.wave))
  }
  const fire=byId.get(1174)
  const [a,b]=[3,52].map(seed=>shotPlan({...fire,seed})[0])
  assert.notDeepEqual(a.p1,b.p1)
  near(a.hit,b.hit)
})
