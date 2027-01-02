import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {stateFor} from '../src/core/document/state.js'
import {cameraOf} from '../src/core/registry.js'
import {arc,stageMovement} from '../src/engine/lenses.js'
import {rail} from '../src/engine/battleCamera.js'
import {orbitFrame,railFrame,setFrameMotion} from '../src/engine/cameraFrames.js'
import {contacts} from '../src/engine/events/index.js'
import {variantId} from '../src/packs/electric/catalog.js'
import {arrowAnchor} from '../src/effects/classic/camera.js'
import {volleyContacts} from '../src/effects/ballistics/contacts.js'
import {integrityAt,planIntegrity,shotPlan} from '../src/effects/ballistics/plan.js'

function near(actual,expected){
  assert.equal(actual.length,expected.length)
  for(const [i,n] of expected.entries())assert.ok(Math.abs(actual[i]-n)<1e-12,actual[i]+' != '+n)
}
const volley=id=>({...stateFor(effects.find(e=>e.id===id)),viewMode:'cinema',main:true,direction:72,wind:2.4,gusts:.28})

test('orbit and rail keep their public units, field order and ownership across seeks',()=>{
  assert.equal(arc.length,4)
  assert.equal(rail.length,5)
  const orbit=arc(2,0,9,0,42,-.15,.8,-1)
  assert.deepEqual(Object.keys(orbit),['eye','aim','lens','bank','rush','half'])
  assert.deepEqual(orbit,{eye:[-1,2,9],aim:[-1,2,0],lens:42,bank:-.15,rush:.8,half:9*Math.tan(42*Math.PI/360)})
  const copy=orbitFrame(2,0,9,0,42,-1)
  assert.equal(setFrameMotion(copy,-.15,.8),copy)
  assert.deepEqual(copy,orbit)
  assert.notEqual(copy.aim,orbit.aim)
  assert.deepEqual(arc(2,.5,9,.4),orbitFrame(2,.5,9,.4,38,0))
  const aim=Object.freeze([1,2,3])
  const path=rail(aim,0,3,4,36,-.4,.21)
  assert.deepEqual(Object.keys(path),['eye','aim','lens','bank','half','rush'])
  assert.equal(path.aim,aim)
  assert.deepEqual(path,{eye:[1,5,7],aim,lens:36,bank:-.4,half:5*Math.tan(36*Math.PI/360),rush:.21})
  assert.deepEqual(setFrameMotion(railFrame(aim,0,3,4,36),-.4,.21),path)
  assert.notEqual(rail(aim,0,3,4,36).eye,path.eye)
})

test('custom stage hooks retain the receiver and all ten inputs during a nested seek',t=>{
  const state=Object.freeze({kind:'electric',id:4786,duration:1.75,loop:false,smoothing:.39})
  const camera=cameraOf(state),original=camera.move,seen=[]
  t.after(()=>{camera.move=original})
  camera.move=function(...args){
    assert.equal(this,camera)
    assert.equal(args.length,10)
    assert.equal(args[0],state)
    seen.push(args)
    if(seen.length===1)stageMovement(state,.7,.52,.33)
    args[1].pan=args[2]
  }
  const pose=stageMovement(state,.5,.5,.91)
  const reach=.91*(.76+.24*.875)
  assert.equal(seen.length,2)
  assert.deepEqual(seen[0].slice(2),[.5,.91,1,-1,reach,reach,1,Math.sin(Math.PI)])
  assert.equal(pose,seen[0][1])
  assert.notEqual(pose,seen[1][1])
  assert.equal(pose.pan,.5)
  assert.equal(seen[1][1].pan,.7)
})

// Frozen frame samples from the original camera hooks. Input weights differ
// deliberately so a positional mix-up cannot hide behind equal defaults.
test('external callers can still use the authored movement hooks directly',()=>{
  const poses=[
    ['lichtenberg',[-.0761991936,9.758401532682191,1.6141457460555972,-1.846872,0,0,.03312586363035881]],
    ['ionBeam',[.056124902343749665,-1.298,1.4366,-.1416,.5172294921874969,0,.6100454039027358]],
    ['chain',[0,2.891,1.1534,-.1416,0,0,.2596]],
    ['barrage',[-.006736066936425,.2124,1.03776,.177,-.04939782420045,0,.259439513647386]],
    ['ladder',[0,-.5985,1.3402,-.06231636,0,0,0]],
    ['cage',[-.333036,2.016,1.02835,0,0,0,0]],
    ['meteor',[0,0,.9978304279883382,.02495007813411085,0,0,0]],
    ['vault',[.25283334758627823,0,.8608,.6177,0,0,0]],
    ['atelier',[-.3299476364183866,.7418550333333332,1,-.2772,0,0,0]]
  ] as const
  for(const [name,expected] of poses){
    const kind=variantId[name]==null?name:'electric'
    const state=Object.freeze({kind,variant:variantId[name]??2,markStyle:'vault-prism'})
    const frame={yaw:0,lift:0,zoom:1,aim:0,pan:0,bank:0,rush:0}
    const camera=cameraOf(state)
    assert.equal(camera.move.length,kind==='electric'?10:7)
    assert.equal(camera.move(state,frame,.48,1.08,.72,-1,.87,.63,.94,.58),undefined)
    near(Object.values(frame),expected)
  }
})

test('direct volley seeks snapshot contact edits and do not overwrite earlier frames',()=>{
  for(const id of [1001,4549]){
    const state=volley(id),camera=cameraOf(state)
    state.contacts=[{at:.66,type:'impact',power:.8,point:Object.freeze([1,.8,-1])}]
    const start=camera.frame(state,.17,.42)
    const snapshot=structuredClone(start)
    state.contacts=[{at:.16,type:'impact',power:.7,breach:true,point:[.6,.3,-1]}]
    const end=camera.frame(state,.91,2.8)
    assert.equal(contacts(state)[0].at,.66)
    assert.deepEqual(start,snapshot)
    assert.notEqual(end.aim,start.aim)
    assert.deepEqual(camera.frame(state,.17,.42),snapshot)
    const repeated=camera.frame(state,.91,2.8)
    assert.deepEqual(repeated,end)
    assert.notEqual(repeated.aim,end.aim)
  }
})

test('barrier contacts use the plan for this state, including simultaneous arrivals and healing',()=>{
  for(const interval of [0,.071]){
    const state={...volley(4549),count:24,interval,healing:.1,damagePerHit:.61}
    const paths=shotPlan(state)
    const expected=paths.filter(p=>!p.passes).map(p=>{
      const health=integrityAt(state,p.hit,...p.uv as [number,number])
      assert.equal(planIntegrity(paths,state,p.hit,...p.uv as [number,number]),health)
      return [p.i,health<=0]
    })
    assert.deepEqual(volleyContacts(state).map(e=>[e.index,e.breach]),expected)
    state.seed=(state.seed??state.id)+39
    assert.notEqual(shotPlan(state),paths)
    for(const entry of volleyContacts(state)){
      const sample=shotPlan(state)[entry.index]
      assert.equal(entry.breach,integrityAt(state,sample.hit,...sample.uv as [number,number])<=0)
    }
  }
})

test('arrow tracking keeps the caller vector and applies the parent transform once',()=>{
  const parent=new Group(),node=new Group(),target=new Vector3()
  parent.position.set(1,2,-3)
  node.name='Flight anchor'
  parent.add(node)
  const state={kind:'projectile',seed:212,direction:72,wind:2.4,gusts:.28,energy:1.02,rate:1.04}
  assert.equal(arrowAnchor(state,node,.673,target),target)
  near(target.toArray(),[-.587038300277611,4.189329377354617,-2.6171392644404396])
  arrowAnchor({...state,reboundPath:true},node,.673,target)
  near(target.toArray(),[.1086062431929995,3.357501915582981,-2.7357111407958543])
  node.name='Custom anchor'
  node.position.set(1,2,3)
  assert.equal(arrowAnchor(state,node,.673,target),target)
  assert.deepEqual(target.toArray(),[2,4,0])
})
