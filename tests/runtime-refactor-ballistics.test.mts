import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {stateFor} from '../src/core/document/state.js'
import {disposeTree} from '../src/core/dispose.js'
import {positionAt,surfacePoint} from '../src/core/ballistics.js'
import {integrityAt,shotPlan} from '../src/effects/ballistics/plan.js'
import {fieldChart} from '../src/effects/ballistics/flatFieldChart.js'
import {damageAt} from '../src/effects/ballistics/impactField.js'
import {drawBlade,drawVolley} from '../src/effects/ballistics/combat.js'
import {fractureBed} from '../src/shared/fractureBed.js'

const recipe=(id,changes={})=>({...stateFor(effects.find(e=>e.id===id)),seed:id,lod:0,...changes})

test('surface and flight samples support reusable output without aliasing default samples',()=>{
  const state=recipe(4549),paths=shotPlan(state)
  const through=paths.find(p=>p.passes)
  assert.ok(through)
  const scratch=new Float64Array(3)
  const end=surfacePoint(...through.uv as [number,number],state.target)
  assert.equal(surfacePoint(...through.uv as [number,number],state.target,scratch),scratch)
  assert.deepEqual(Array.from(scratch),end)
  for(const u of [0,.28,.8,1,1.3]){
    const position=positionAt(through,u,1,-1,.37)
    assert.equal(positionAt(through,u,1,-1,.37,scratch),scratch)
    assert.deepEqual(Array.from(scratch),position)
    assert.notEqual(position,positionAt(through,u,1,-1,.37))
  }
  assert.deepEqual(end,through.end)
  assert.notEqual(end,surfacePoint(...through.uv as [number,number],state.target))
  assert.equal(surfacePoint.length,3)
  assert.equal(positionAt.length,2)
  assert.equal(integrityAt.length,4)
})

// Independently scan all cells in chart order. The accelerated path must
// preserve the original tie break and winding when several shots overlap.
function expectedDamage(state,time,paths,cells){
  const active=paths.filter(path=>!path.passes&&path.hit<=time)
  const holes=[],scars=[]
  const distance=(cell,path)=>(cell.u-path.uv[0])**2+(cell.v-path.uv[1])**2
  for(const cell of cells){
    if(!active.some(path=>distance(cell,path)<4.4*state.woundRadius**2))continue
    const health=integrityAt(state,time,cell.u,cell.v)
    if(health<=0)holes.push(cell)
    else if(health<.96)scars.push({cell,health})
  }
  for(const path of active){
    if(integrityAt(state,time,...path.uv as [number,number])>0)continue
    const nearest=cells.reduce((best,c)=>distance(c,path)<distance(best,path)?c:best)
    if(!holes.includes(nearest))holes.push(nearest)
  }
  return {holes,scars}
}

test('cached contact neighborhoods match a full scan across impact, healing and rewind',()=>{
  for(const id of [4549,4550,4551,4552,4553,4554,4555]){
    const s=recipe(id,{count:12,damagePerHit:.72,healing:.39})
    const chart=fieldChart(s.target),paths=shotPlan(s)
    assert.equal(fieldChart(s.target),chart)
    for(const t of [0,paths[3].hit,s.duration*.83,s.duration+8,paths[1].hit,paths[3].hit]){
      const {holes,scars,active}=damageAt(chart,s,t,paths)
      const expected=expectedDamage(s,t,paths,chart.cells)
      assert.deepEqual([...holes],expected.holes)
      assert.deepEqual(scars,expected.scars)
      assert.equal(active.length,paths.filter(p=>!p.passes&&p.hit<=t).length)
    }
  }
})

test('a contact cache is local to the path, target, impact location and wound radius',()=>{
  const s=recipe(4549,{count:1,damagePerHit:1.5})
  const paths=shotPlan(s),path=paths[0],time=path.hit
  const contact=()=>damageAt(fieldChart(s.target),s,time,paths).active[0].contact
  const first=contact()
  assert.equal(contact(),first)
  path.uv[0]=1.36
  const moved=contact()
  assert.notEqual(moved.nearest,first.nearest)
  s.woundRadius=.13
  assert.ok(contact().nearby.length<moved.nearby.length)
  s.target='glass'
  assert.equal(contact().chart,fieldChart('glass'))
})

function capture(draw,state,time){
  const commands=[],stack=[]
  const baseCtx={globalAlpha:.87}
  const ctx:typeof baseCtx & {createRadialGradient?:(...args:number[])=>unknown,save?:()=>void,restore?:()=>void}=baseCtx
  for(const op of ['beginPath','moveTo','lineTo','fill','stroke','closePath','quadraticCurveTo',
    'arc','ellipse','fillRect','clip','translate','rotate','scale']){
    ctx[op]=(...args)=>commands.push([op,...args,ctx.globalAlpha])
  }
  ctx.createRadialGradient=(...args)=>{
    commands.push(['gradient',...args])
    return {addColorStop:(...args)=>commands.push(['stop',...args])}
  }
  ctx.save=()=>stack.push(ctx.globalAlpha)
  ctx.restore=()=>{ctx.globalAlpha=stack.pop()}
  draw(ctx,state,time,-.28,.6)
  assert.equal(stack.length,0)
  assert.equal(ctx.globalAlpha,.87)
  return commands
}

test('blade scores and guided volleys restore their sampled paths across seeks and seed changes',()=>{
  for(const [id,draw] of [[2147,drawBlade],[2297,drawBlade],[1108,drawVolley],[4555,drawVolley]]){
    const state=recipe(id),time=.57*state.duration
    const initial=capture(draw,state,time)
    assert.ok(initial.length>50)
    capture(draw,state,.83*state.duration)
    capture(draw,{...state,seed:state.seed+81,lod:3},time)
    assert.deepEqual(capture(draw,state,time),initial)
  }
})

test('fracture slabs stay idle before impact and rebuild after mutable shoreline edits',t=>{
  const root=new Group(),state=recipe(4601,{reaction:'shore',shore:.15})
  const tick=fractureBed(root,state)
  t.after(()=>disposeTree(root))
  const slabs=root.children.slice(2)
  const versions=()=>slabs.map((o:RenderNode)=>o.instanceMatrix.version)
  const matrices=()=>slabs.map((o:RenderNode)=>o.instanceMatrix.array.slice(0,16*o.count))
  tick(-1,.11,0,0,1.1)
  const idle=versions()
  tick(-.1,.19,0,0,1.1)
  assert.deepEqual(versions(),idle)
  tick(.25,.62,0,0,1.1)
  const struck=matrices()
  assert.ok(struck.every(sample=>sample.length>0))
  state.shore=1
  tick(.25,.62,0,0,1.1)
  assert.ok(slabs.every(o=>o.count===0))
  state.shore=.15
  state.seed++
  tick(.25,.62,0,0,1.1)
  assert.notDeepEqual(matrices(),struck)
  state.seed--
  tick(-.25,.25,0,0,1.1)
  assert.ok(slabs.every(o=>o.count===0))
  tick(.25,.62,0,0,1.1)
  assert.deepEqual(matrices(),struck)
})
