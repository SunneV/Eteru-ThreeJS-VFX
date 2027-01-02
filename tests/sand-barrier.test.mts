import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import {Group} from 'three'
import '../src/runtime.js'
import {get,settings} from '../src/api/index.js'
import {effects} from '../src/catalog/collection.js'
import {stateFor} from '../src/core/document/state.js'
import {disposeTree} from '../src/core/dispose.js'
import {wardLoops} from '../src/core/wardModes.js'
import {wardOf,buildWardSurface,wardSite} from '../src/effects/wards/ward.js'
import {createRenderer} from '../mcp/render/browser.mjs'

const preset=id=>stateFor(effects.find(e=>e.id===id))

test('the sand rampart catches the incoming comet on the bronze lens at both detail levels',()=>{
  const sand=preset(842)
  assert.notEqual(wardOf(sand),wardOf(preset(809)))
  for(const lod of [0,3]){
    let reference
    for(const seed of [842,0,0xffffffff]){
      const geo=buildWardSurface({...sand,seed,lod})
      try{
        const {position,traits}=geo.attributes,site=wardSite(position)
        let contact=-1
        for(let i=0;i<position.count;i++){
          if(position.getX(i)===site.x&&position.getY(i)===site.y&&position.getZ(i)===site.z)contact=i
        }
        assert.ok(contact>=0&&site.z>1.8)
        assert.equal(traits.getY(contact),20)
        if(reference){
          assert.deepEqual(site,reference.site)
          assert.notDeepEqual(position.array,reference.positions)
        }else reference={site,positions:position.array}
      }finally{geo.dispose()}
    }
  }
})

test('stone and translucent panels share one indexed grid, including a split at maximum density',()=>{
  let original
  for(const lod of [0,3]){
    const s={...preset(842),density:1.6,lod,shieldMode:'break',wardBreak:'cleave',loop:false}
    const group=new Group()
    const tick=wardOf(s)(group,s)
    try{
      const rock=(group.getObjectByName('Dunes and sandstone') as RenderNode).geometry
      const glass=(group.getObjectByName('Solar hourglass') as RenderNode).geometry
      const flow=(group.getObjectByName('Granular flow') as RenderNode).geometry
      assert.equal(rock.attributes.position,glass.attributes.position)
      assert.equal(rock.index,glass.index)
      assert.equal(rock.drawRange.count,glass.drawRange.start)
      assert.equal(rock.drawRange.count+glass.drawRange.count,rock.index.count)
      assert.ok(flow.instanceCount>4000)
      if(!lod)original=flow.instanceCount
      else assert.ok(flow.instanceCount<.5*original)
      const arrays=new Set<import('three').TypedArray>()
      group.traverse((o:RenderNode)=>{
        if(!o.geometry)return
        for(const v of Object.values<import('three').BufferAttribute>(o.geometry.attributes))arrays.add(v.array)
        if(o.geometry.index)arrays.add(o.geometry.index.array)
      })
      const size=[...arrays].reduce((sum,array)=>sum+array.byteLength,0)
      assert.ok(size<2*1024*1024&&group.children.length<=6,String(size))
      tick(s.duration*.36)
      assert.ok(Math.abs((group.children[0] as RenderNode).material.uniforms.age.value)<1e-8)
      tick(s.duration)
      assert.ok((group.children[0] as RenderNode).material.uniforms.age.value>.63)
    }finally{disposeTree(group)}
  }
})

function difference(a,b){
  let delta=0,energy=0
  for(let i=0;i<a.data.length;i++){
    if(i%4===3)continue
    delta+=Math.abs(a.data[i]-b.data[i])
    energy+=a.data[i]
  }
  assert.ok(energy>1e5)
  return delta/energy
}

test('WebGL: the solar hourglass flows, absorbs, bursts, collapses and splits on a repeatable clock',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const renderer=createRenderer({root:process.cwd(),profiles:process.env.VFX_BROWSER_PROFILES||path.resolve('build','sand-profiles')})
  t.after(()=>renderer.close())
  const {state:s}=await settings(await get(842))
  async function frame(shieldMode,wardBreak='burst',seed=842){
    const settings={...s,mood:'none',viewMode:'normal',seed,shieldMode,wardBreak,loop:wardLoops(shieldMode)}
    const times=[.57,.14,.57].map(x=>x*s.duration/(s.energy*s.rate))
    const [post,pre,repeat]=await renderer.render({settings,times,width:288,height:180,transparent:true})
    const drift=difference(post,repeat),motion=difference(post,pre)
    assert.ok(drift<.003,JSON.stringify({shieldMode,wardBreak,drift}))
    assert.ok(shieldMode==='still'?motion<.003:motion>.035,JSON.stringify({shieldMode,wardBreak,motion}))
    return post
  }
  const powered=await frame('powered')
  assert.ok(difference(powered,await frame('powered','burst',174))>.07)
  await frame('still')
  await frame('raise')
  assert.ok(difference(await frame('absorb'),await frame('impact'))>.09)
  const burst=await frame('break'),cut=await frame('break','cleave'),collapse=await frame('break','implode')
  for(const [a,b] of [[burst,cut],[burst,collapse],[cut,collapse]])assert.ok(difference(a,b)>.1)
})
