import test from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../src/api/index.js'
import {createBlockLayer} from '../src/catalog/creativeConvert.js'
import {cameraPose} from '../src/core/cameraKeys.js'
import {evalMotionAt} from '../src/core/creativeMotion.js'
import {authorTools,createAuthorHandlers} from '../mcp/author.mjs'
import {createHandlers,tools as registered} from '../mcp/tools.mjs'

const close = (x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)
const xyz = (p,want)=>p.forEach((v,i)=>close(v,want[i]))
function project() {
  const effects = [
    createBlockLayer('blk-charge-orb',{name:'orb',position:[1,2,3],at:[.1,.4]}),
    createBlockLayer('blk-shockwave-ring',{name:'ring',at:[.45,.8],beatAnchor:'strike'})
  ]
  const result={format:'eteru-vfx/1',name:'Meteor',level:'composition',layers:effects,duration:4,
    beats:[{id:'strike',at:.45}],cameraTrack:{keys:[{at:.88,eye:[0,6,9],aim:[0,0,0],fov:51}]}}
  return result as typeof result & {timeWarp?:{at:[number,number],rate:number,rampSeconds?:number}[]}
}
function setup(shared=project()) {
  const writes = []
  const tools = createAuthorHandlers({
    async source(args) {
      if (args.ref==='editor:active') {
        if (args.revision!=='lease-7') throw Error('Stale revision')
        args.selectedLayer = 'ring'
        return shared
      }
      return args.doc ?? api.get(args.ref)
    },
    ctx:{},
    async propose(args,doc,extra) {
      const validation=api.validate(doc)
      assert.ok(validation.ok,JSON.stringify(validation.errors))
      writes.push(args.save_as)
      return {data:{doc,validation,proposal:true,revision:args.revision,...extra},text:doc.name}
    }
  })
  return {tools,writes}
}

test('the MCP registry applies a fitted stroke to only the shared selection and checks the revision again',async()=>{
  const doc = project()
  let reads = 0
  const workspace = {editorSnapshot:async()=>({doc,revision:++reads<=3?'r1':'r2',selectedLayer:'ring'})}
  const handlers = createHandlers({workspace})
  for (const {name} of authorTools) assert.equal(registered.filter(tool=>tool.name===name).length,1)
  const samples = Array.from({length:101},(_,i)=>[i*.1,Math.sin(i*.12),0])
  const args = {ref:'editor:active',revision:'r1',edits:[{handle:'stroke',value:samples}]}
  const {data} = await handlers.vfx_gizmo(args)
  assert.equal(data.revision,'r1')
  assert.equal(data.proposal,true)
  assert.equal(data.instantiable,true)
  assert.ok(data.doc.layers[1].motion.points.length<=16)
  assert.deepEqual(data.doc.layers[0],doc.layers[0])
  assert.equal(doc.layers[1].motion,undefined)
  await assert.rejects(handlers.vfx_gizmo(args),/revision/)
})

test('published references become independent drafts and editor selection follows the checked snapshot',async()=>{
  const doc = project(),before = structuredClone(doc)
  const {tools,writes} = setup(doc)
  assert.deepEqual(Object.keys(tools),authorTools.map(t=>t.name))
  const args = {ref:'editor:active',revision:'lease-7',edits:[
    {handle:'move',axis:'xz',delta:[1,-2]},
    {handle:'rotate',axis:'y',value:90},
    {handle:'scale',value:1.75},
    {handle:'radius',value:2.5},
    {handle:'spread',value:70},
    {handle:'array',value:{count:5,stagger:.07}},
    {handle:'layer',value:{colorRole:'accent'}}
  ]}
  const {data} = await tools.vfx_gizmo(args)
  const [untouched,ring] = data.doc.layers
  assert.deepEqual(doc,before)
  assert.deepEqual(untouched,before.layers[0])
  assert.equal(ring.transform.position[0],1)
  assert.equal(ring.transform.position[2],-2)
  close(ring.transform.rotation[1],Math.PI/2)
  close(ring.transform.scale,1.75)
  assert.equal(ring.effect.render.params.maxRadius,2.5)
  assert.equal(ring.array.arcDeg,70)
  assert.equal(ring.array.count,5)
  assert.equal(ring.colorRole,'accent')
  assert.equal(data.revision,'lease-7')
  await assert.rejects(tools.vfx_gizmo({...args,revision:'old'}),/Stale revision/)
  const draft = await tools.vfx_gizmo({ref:28,save_as:'untouched-source',edits:[{handle:'move',axis:'z',delta:2}]})
  assert.equal(draft.data.doc.origin,'fx:28')
  assert.equal(draft.data.doc.id,undefined)
  assert.ok(draft.data.doc.layers.every(l=>!l.mod))
  assert.deepEqual(writes,[undefined,'untouched-source'])
})

test('moving an edited spline translates the complete trajectory, including both endpoints',async()=>{
  const {tools} = setup()
  const {data:{doc}} = await tools.vfx_gizmo({doc:project(),layer:'orb',edits:[
    {handle:'path',value:[[0,1,0],[1,2,1],[2,1,2]]},
    {handle:'knot',index:0,action:'insert',value:[.2,1.5,.5]},
    {handle:'knot',index:2,axis:'xy',delta:[1,2]},
    {handle:'knot',index:1,action:'remove'},
    {handle:'path',action:'reverse'},
    {handle:'from',axis:'y',value:3},
    {handle:'to',axis:'z',value:1},
    {handle:'motion',value:{ease:'linear',bend:true,frontAxis:'+X'}},
    {handle:'move',delta:[0,1,2]}
  ]})
  const layer = doc.layers[0]
  assert.deepEqual(layer.motion.points,[[2,4,4],[2,5,3],[0,2,3]])
  assert.deepEqual(layer.motion.from,layer.transform.position)
  assert.deepEqual(layer.motion.to,[0,2,3])
  xyz(evalMotionAt(layer.motion,layer.transform.position,undefined,.5).position,[2,5,3])
})

test('camera, marker, warp and transition handles retain existing keys and linked offsets',async()=>{
  const {tools} = setup()
  const {data:{doc}} = await tools.vfx_gizmo({doc:project(),layer:'orb',edits:[
    {handle:'duration',value:6},{handle:'clip',value:[.12,.33]},
    {handle:'start',delta:.01},{handle:'end',value:.37},{handle:'speed',value:1.25},
    {handle:'marker',id:'strike',delta:.1},{handle:'marker',id:'launch',value:{at:.13,label:'Lift'}},
    {handle:'timeWarp',value:{at:[.5,.7],rate:.5,rampSeconds:.1}},
    {handle:'postFx',value:{at:[.48,.65],impactInk:.6}},
    {handle:'camera',value:{shake:.7,holdMs:90,impactBlur:.8,at:.55}},
    {handle:'cameraKey',at:.55,value:{eye:[1,4,7],aim:[0,1,0],fov:43,roll:4}},
    {handle:'cameraKey',index:0,value:{eye:[2,4,7]}},
    {handle:'envelope',value:{inStyle:'scale',fadeIn:.05}},
    {handle:'apex',value:1.4},{handle:'to',value:[0,0,0]}
  ]})
  assert.equal(doc.duration,6)
  assert.deepEqual(doc.layers[0].at,[.13,.37])
  assert.deepEqual(doc.layers[1].at,[.55,.9])
  assert.deepEqual(doc.beats.map(m=>m.id),['launch','strike'])
  assert.deepEqual(doc.cameraTrack.keys.map(k=>k.at),[.55,.88])
  assert.equal(doc.cameraTrack.keys[1].fov,51)
  assert.deepEqual(cameraPose(doc.cameraTrack,.55).eye,[2,4,7])
  assert.equal(doc.cameraTrack.holdMs,90)
  assert.equal(doc.layers[0].motion.arcHeight,1.4)
  assert.equal(doc.layers[0].envelope.inStyle,'scale')
  assert.equal(doc.timeWarp[0].rate,.5)
  assert.equal(doc.postFx[0].impactInk,.6)
})

test('track copies, grouping, splitting and reordering use the editor timeline operations',async()=>{
  const {tools} = setup()
  const {data:{doc}} = await tools.vfx_gizmo({doc:project(),layer:'orb',edits:[
    {handle:'duplicate',id:'echo'},{handle:'move',layer:'echo',axis:'z',delta:2},
    {handle:'merge',value:['orb','echo']},{handle:'split',layer:'group'},
    {handle:'reorder',layer:'echo',index:0},{handle:'params',layer:'echo',value:{radius:.54}}
  ]})
  assert.deepEqual(doc.layers.map(l=>l.as),['echo','orb','ring'])
  assert.deepEqual(doc.layers[0].transform.position,[1,2,5])
  assert.equal(doc.layers[0].effect.render.params.radius,.54)
  assert.notEqual(doc.layers[1].effect.render.params.radius,.54)
})

test('a failed batch cannot publish a partial edit or silently select the wrong layer',async()=>{
  const {tools,writes} = setup()
  const doc = project(),before = structuredClone(doc)
  const reject = (edit,why)=>assert.rejects(tools.vfx_gizmo({doc,layer:'orb',edits:[{handle:'duration',value:5},edit]}),why)
  await assert.rejects(tools.vfx_gizmo({doc,edits:[{handle:'move',axis:'x',value:1}]}),/Specify layer/)
  await reject({handle:'move',layer:'missing',value:[0,1,2]},/Unknown layer/)
  await reject({handle:'move',axis:'xz',value:[0]},/2 finite/)
  await reject({handle:'scale',value:-1},/positive/)
  await reject({handle:'cameraKey',at:.4,value:{fov:100}},/fov/)
  await reject({handle:'end',value:.05},/non-empty/)
  await reject({handle:'marker',id:'strike',value:.98},/linked clip/)
  await reject({handle:'path',value:Array(17).fill([0,1,2])},/16 knots/)
  await reject({handle:'params',value:JSON.parse('{"__proto__":{"bad":true}}')},/forbidden/)
  await assert.rejects(tools.vfx_variants({doc,layer:'orb',styles:['heavy','heavy']}),/distinct styles/)
  assert.deepEqual(doc,before)
  assert.equal(writes.length,0)
})

test('direction preserves other tracks, uses exact requested knots and predicts the visible contact',async()=>{
  const {tools} = setup()
  const source = project(),path = [[-3,1,0],[-1,2.5,.2],[1,2,0],[3,.25,.5]]
  const {data:{doc,plan}} = await tools.vfx_director({doc:source,layer:'orb',duration:5,path,impact:.6,style:'heavy'})
  assert.deepEqual(doc.layers[1],source.layers[1])
  assert.deepEqual(doc.layers[0].motion.points,path)
  assert.equal(plan.impactSeconds,3)
  assert.equal(plan.added.length,4)
  assert.ok(doc.cameraTrack.keys.some(k=>k.at===.88))
  assert.equal(doc.cameraTrack.at,.6)
  assert.equal(doc.beats.find(m=>m.id==='impact').at,.6)
  const instance = await api.instantiate(doc)
  try {
    instance.update(3,[0,0])
    const layers = instance.getLayerStates()
    xyz(layers[0].livePosition,path.at(-1))
    for (const as of plan.added.slice(-2)) {
      const layer = layers.find(l=>l.as===as)
      assert.ok(layer.active)
      xyz(layer.livePosition,path.at(-1))
    }
    assert.ok(instance.getPostFx().bloomSpike>0)
  } finally { instance.dispose() }
})

test('existing slow motion keeps camera, particle contact and post cue together on the display clock',async()=>{
  const {tools} = setup()
  const source = project()
  source.timeWarp = [{at:[.16,.54],rate:.4,rampSeconds:.07}]
  const {data:{doc,plan}} = await tools.vfx_director({doc:source,layer:'orb',duration:4,impact:.55,to:[1,2,3]})
  assert.ok(plan.simImpact<plan.impact)
  close(doc.cameraTrack.at,.55)
  close(plan.impactSeconds,2.2)
  assert.deepEqual(doc.timeWarp,source.timeWarp)
  const fx = await api.instantiate(doc)
  try {
    fx.update(plan.impactSeconds,[0,0])
    xyz(fx.getLayerStates()[0].livePosition,[1,2,3])
    assert.ok(fx.getPostFx().impact>0)
  } finally {fx.dispose()}
})

test('every variant plays and changes timing, motion and lens while only the first is proposed',async()=>{
  const {tools,writes} = setup()
  const {data:{doc,variants}} = await tools.vfx_variants({ref:4813,styles:['swift','heavy','spiral','precise'],save_as:'first'})
  assert.equal(variants.length,4)
  assert.deepEqual(writes,['first'])
  assert.deepEqual(doc,variants[0].doc)
  for (const field of [d=>d.layers[0].motion.points,d=>d.cameraTrack.keys,d=>d.cameraTrack.at]) {
    assert.equal(new Set(variants.map(v=>JSON.stringify(field(v.doc)))).size,4)
  }
  for (const {doc:d,plan} of variants) {
    assert.ok(api.validate(d).ok)
    const fx = await api.instantiate(d)
    try {
      fx.update(plan.impactSeconds,[0,0])
      xyz(fx.getLayerStates()[0].livePosition,[2.4,.28,0])
      assert.ok(fx.getPostFx().impact>0)
    } finally {fx.dispose()}
  }
})

test('stationary directions have distinct footprints, light hierarchies and native block budgets',async()=>{
  const {tools} = setup()
  const cases = {
    healing:['blk-aura-halo','blk-runic-ring','blk-light-pulse'],
    shield:['blk-hex-barrier','blk-runic-ring'],
    'ground-marker':['blk-runic-ring'],
    atmosphere:['blk-volume-plume','blk-dust-shaft'],
    detonation:['blk-impact-flash','blk-runic-ring','blk-shockwave-ring','blk-volume-plume']
  }
  for (const [purpose,expected] of Object.entries(cases)) {
    const {data:{doc,plan}} = await tools.vfx_director({ref:4813,purpose,to:[2,0,-1]})
    assert.equal(plan.purpose,purpose)
    assert.equal(plan.core.preserved,false)
    assert.ok(plan.choreography && plan.lighting)
    assert.deepEqual(doc.layers.map(l=>l.effect.render.kind),expected)
    assert.ok(doc.layers.every(l=>!l.motion))
    for (const l of doc.layers) {
      assert.equal(l.transform.position[0],2)
      if (l.effect.render.kind==='blk-volume-plume') {
        const {height,radius,density}=l.effect.render.params
        assert.ok(height>0 && radius>0 && density>0)
      }
    }
    if (purpose!=='detonation') {
      assert.equal(doc.cameraTrack.shake+doc.cameraTrack.holdMs+doc.cameraTrack.impactBlur+doc.cameraTrack.travel,0)
      assert.equal(doc.postFx,undefined)
    }
    if (purpose==='ground-marker') assert.equal(doc.layers[0].effect.render.params.stackCount,1)
    const fx = await api.instantiate(doc)
    try {
      fx.update(plan.impactSeconds,[0,0])
      assert.ok(fx.getLayerStates()[0].active)
      assert.ok(fx.getLights().length<=1)
      if (purpose!=='detonation') assert.equal(fx.getPostFx().whiteout,0)
    } finally {fx.dispose()}
  }
})

test('stationary variants can retain an explicit original core and reject flight-only inputs',async()=>{
  const {tools} = setup()
  const args = {ref:4813,purpose:'shield',preserve_core:true}
  const {data:{variants}} = await tools.vfx_variants(args)
  for (const {doc,plan} of variants) {
    assert.equal(plan.purpose,'shield')
    assert.equal(plan.core.preserved,true)
    assert.equal(doc.layers[0].effect.render.kind,'atelier')
    assert.equal(doc.layers[1].effect.render.params.breach,false)
  }
  assert.equal(new Set(variants.map(v=>v.doc.layers[1].effect.render.params.radius)).size,3)
  await assert.rejects(tools.vfx_director({...args,from:[0,1,1]}),/Stationary/)
  const {data} = await tools.vfx_director({ref:4813})
  assert.equal(data.plan.purpose,'projectile')
  assert.equal(data.plan.core.preserved,true)
})
