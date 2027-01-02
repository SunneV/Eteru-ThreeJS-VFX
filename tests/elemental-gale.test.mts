import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {effects} from '../src/catalog/collection.js'
import {createVFX} from '../src/engine/engine.js'

const walls=effects.filter(row=>row.kind==='elemental'&&row.short.startsWith('Gale Wall ·'))

function sample(fx,time){
  fx.update(time)
  const values=[]
  fx.group.traverseVisible(node=>{
    if(!node.isMesh)return
    const u=node.material.uniforms
    if(u.eddy)values.push([node.name,u.t.value,u.phase.value,...u.eddy.value.toArray(),...u.drift.value.toArray()])
    if(u.air)values.push([node.name,u.seconds.value,...u.air.value.toArray()])
  })
  return values
}

test('every Gale Wall and its atmospheric layers join at the same pose and survive a backwards seek',()=>{
  assert.equal(walls.length,10)
  for(const row of walls){
    for(const style of ['cinematic','natural','stylized','toon']){
      const fx=createVFX({...defaultState(row.id),style,wind:4.7,gusts:.72,direction:32})
      const start=sample(fx,0)
      assert.ok(start.length>=3,row.short)
      const mid=sample(fx,.43*fx.duration)
      assert.notDeepEqual(mid,start)
      assert.deepEqual(sample(fx,fx.duration),start,row.short)
      assert.deepEqual(sample(fx,fx.duration*2),start,row.short)
      assert.deepEqual(sample(fx,.43*fx.duration),mid,row.short)
      fx.dispose()
    }
  }
})

test('the Gale Wall clock leaves other wind effects and finite takes alone',()=>{
  const wall=walls[0]
  const slash=effects.find(row=>row.kind==='elemental'&&row.short.startsWith('Gust Slash ·'))
  for(const [row,loop] of [[slash,false],[wall,false]]){
    const fx=createVFX({...defaultState(row.id),loop,repeat:false})
    fx.update(.42)
    const flow:RenderNode=fx.group.getObjectByName('Elemental · flow')
    assert.ok(flow)
    assert.equal(flow.material.uniforms.eddy,undefined)
    assert.equal(flow.material.uniforms.t.value,.42)
    fx.dispose()
  }
})

// Weight transparent edges by coverage. A colour change at zero alpha is invisible.
function distance(a,b){
  let sum=0
  for(let i=0;i<a.data.length;i+=4){
    const aa=a.data[i+3],ba=b.data[i+3]
    sum+=Math.abs(aa-ba)
    for(let j=0;j<3;j++)sum+=Math.abs(a.data[i+j]*aa-b.data[i+j]*ba)/255
  }
  return sum
}

const browser=process.env.VFX_BROWSER_TESTS==='1'
test('WebGL: the wind crossing the seam moves by one normal frame', {
  skip:!browser&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async context=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const root=fileURLToPath(new URL('../',import.meta.url))
  const renderer=createRenderer({root,profiles:'build/gale-loop/browser'})
  context.after(()=>renderer.close())
  for(const row of walls){
    const settings={...defaultState(row.id),quality:'ultra',viewMode:'normal',mood:'none',shake:0}
    const dt=1/60,d=settings.duration/(settings.rate*settings.energy)
    const [last,first,next,middle,seek]=await renderer.render({settings,width:288,height:162,transparent:true,
      times:[d-dt,0,dt,d*.41,0]})
    assert.equal(distance(first,seek),0,row.short)
    const step=distance(first,next)
    assert.ok(step>0&&distance(middle,first)>step,row.short)
    const ratio=distance(last,first)/step
    assert.ok(ratio>.65&&ratio<1.5,row.short+' seam ratio '+ratio)
  }
})
