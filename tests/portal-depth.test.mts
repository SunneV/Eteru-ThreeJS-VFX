import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import '../src/runtime.js'
import {effects} from '../src/catalog/collection.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {specific} from '../src/ui/inspector.js'

test('switching a portal or a rift to the void keeps the depth slider available',()=>{
  for(const entry of effects.filter(e=>e.kind==='portal'||e.kind==='rift')){
    const state=defaultState(entry.id)
    for(const realm of [state.realm,1,0]){
      const keys=[]
      specific({...state,realm},{range:key=>{keys.push(key);return ''},optionsList:()=>''})
      assert.equal(keys.filter(key=>key==='depth').length,1,entry.short+' / '+realm)
      assert.ok(keys.includes('aperture'))
    }
  }
})

test('the gate shelf keeps the selected world and its depth across looks, including realm zero',()=>{
  const gates=effects.filter(e=>e.kind==='portal'||e.kind==='rift')
  assert.ok(gates.some(e=>e.kind==='portal'&&e.realm===0))
  for(const entry of gates){
    for(const style of ['cinematic','natural','stylized','toon']){
      const config={...defaultState(entry.id),style,seed:11,lod:2,density:.12,depth:1.35}
      const effect=createVFX(config)
      try{
        effect.update(.84)
        let world
        effect.group.traverse((o:RenderNode)=>{
          const u=o.material?.uniforms
          if(u?.realmCode&&u.realmDepth)world=u
        })
        const label=entry.short+' / '+style
        assert.equal(world?.realmCode.value,entry.realm,label)
        assert.equal(world.realmDepth.value,config.depth,label)
      }finally{effect.dispose()}
    }
  }
})

test('WebGL: the void portal resolves an image in every display style',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const root=fileURLToPath(new URL('../',import.meta.url))
  const renderer=createRenderer({root,profiles:'build/portals/browser'})
  t.after(()=>renderer.close())
  const {id}=effects.find(e=>e.kind==='portal'&&e.realm===0)
  for(const style of ['cinematic','natural','stylized','toon','cartoon','ink']){
    const settings={...defaultState(id),style,lod:0,seed:11}
    const [{data}]=await renderer.render({settings,width:232,height:144,times:[1.67],transparent:true})
    let lit=0
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]>16&&data[i]+data[i+1]+data[i+2]>48)lit++
    }
    assert.ok(lit>100,style+' did not resolve the portal')
  }
})
