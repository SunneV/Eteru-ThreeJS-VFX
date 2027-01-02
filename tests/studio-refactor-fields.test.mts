import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {editField} from '../src/ui/creativeFields.js'
import {sameData} from '../src/ui/editorData.js'
import {createCreativeStudio} from '../src/ui/creativeStudio.js'

function freeze(value){
  if(value&&typeof value==='object'){
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}
function makeDoc(){
  return {
    level:'composition',duration:4,name:'Demo',palette:['#112233','#556677','#aabbcc'],
    beats:[{id:'one',at:.25,label:'Start'}],postFx:[{at:[.2,.3],bloomSpike:2}],
    colorDirector:{enabled:true,mode:'harmony',primaryHue:42},
    layers:Array.from({length:64},(_,i)=>({
      as:'layer'+i,at:[.1,.5],speed:1,
      transform:{position:[0,1,2],rotation:[0,0,0],scale:1},
      array:{count:1,pattern:'single'},envelope:{fadeIn:.25,fadeOut:.2},
      motion:{mode:'linear',from:[0,1,2],to:[1,2,3],ease:'smooth'},
      effect:{palette:['#112233','#556677','#aabbcc'],render:{kind:'blk-sparks',params:{speed:1}}}
    }))
  }
}

test('inspector operations leave all previous revisions intact and copy only edited branches',()=>{
  const doc=freeze(makeDoc()),selected=doc.layers[19]
  const operations=[
    ['pos:0',3,l=>l.motion.from[0],3],['rot:1',90,l=>l.transform.rotation[1],1.5708],
    ['scale',2,l=>l.transform.scale,2],['winEnd',3,l=>l.at[1],.75],
    ['arr:count',3,l=>l.array.pattern,'fan'],['mot:from:1',4,l=>l.motion.from[1],4],
    ['mot:to:1',4,l=>l.motion.to[1],4],['mot:ease','linear',l=>l.motion.ease,'linear'],
    ['edge:in:style','off',l=>l.envelope.fadeIn,0],['env:decayShift',.42,l=>l.envelope.decayShift,.42],
    ['blkParam:speed',.33,l=>l.effect.render.params.speed,.33],
    ['layerColor:1','#fefefe',l=>l.effect.palette[1],'#fefefe']
  ] as const
  for(const [field,value,read,expected] of operations){
    const next=editField(doc,selected,field,value)
    assert.equal(read(next.layers[19]),expected,field)
    assert.notEqual(next.layers[19],selected)
    assert.equal(next.layers[18],doc.layers[18])
    assert.equal(next.layers[20],doc.layers[20])
    assert.equal(next.beats,doc.beats)
    if(!field.startsWith('layerColor')&&!field.startsWith('blkParam'))assert.equal(next.layers[19].effect,selected.effect)
  }
  assert.equal(editField(doc,selected,'beat:one:label','Launch').beats[0].label,'Launch')
  assert.equal(editField(doc,selected,'cue:postFx:0:start',2).postFx[0].at[0],.5)
  assert.equal(editField(doc,selected,'dir:primaryHue',62).colorDirector.primaryHue,62)
  assert.equal(editField(doc,selected,'shot:at',2).cameraTrack.at,.5)
  assert.equal(editField(doc,selected,'docName','New').layers,doc.layers)
  assert.deepEqual(doc,makeDoc())
})

test('history compares plain nested data independently of key order and ignores unset settings',()=>{
  const doc=makeDoc()
  const copy=structuredClone(doc)
  assert.ok(sameData(doc,copy))
  assert.ok(sameData({a:doc,b:4},{b:4,a:copy,clipSeconds:undefined}))
  assert.ok(!sameData([],{}))
  assert.ok(!sameData({a:null},{}))
  copy.layers.at(-1).effect.render.params.speed=1.1
  assert.ok(!sameData(doc,copy))
})

test('closing the inspector cancels queued camera writes and drops old canvas bindings',async ()=>{
  const {window,document}=parseHTML('<html><body><main><canvas id="view"></canvas></main></body></html>')
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:900})
  // Linkedom exposes only a select getter. Browser controls also accept assignment.
  Object.defineProperty(window.HTMLSelectElement.prototype,'value',{set(){},configurable:true})
  const raw=makeDoc()
  let orbitChanged,commits=0
  const stage={
    cameraTool(_tool,fn){orbitChanged=fn},
    cameraFrame(){return {eye:[0,1,2],aim:[0,1,0],fov:36,roll:0}}
  }
  const studio=createCreativeStudio({
    stageEl:document.querySelector('main'),getStage:()=>stage,getTime:()=>0,
    getState:()=>({viewMode:'cinema'}),getDoc:()=>({raw}),getDuration:()=>raw.duration,
    onCommitDoc(){commits++}
  })
  studio.setActive(true)
  studio.setCameraMode(true)
  orbitChanged()
  studio.dispose()
  studio.dispose()
  assert.equal(orbitChanged,null)
  const canvas=document.querySelector('canvas')
  canvas.dispatchEvent(Object.assign(new window.Event('dragover'),{dataTransfer:{types:['application/x-eteru-layer']}}))
  assert.equal(canvas.classList.contains('dropReady'),false)
  await new Promise(done=>setTimeout(done,210))
  assert.equal(commits,0)
})
