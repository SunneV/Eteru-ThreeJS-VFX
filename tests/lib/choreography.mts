import type {RenderNode} from '../../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Group} from 'three'
import '../../src/runtime.js'
import {entryOf,recordOf,search} from '../../src/api/catalog.js'
import {defaultState} from '../../src/api/state.js'
import {cameraOf,runtimeOf} from '../../src/core/registry.js'
import seedWords from '../../src/i18n/en/seedPlan.js'
import {createVFX} from '../../src/engine/engine.js'
import {disposeTree} from '../../src/core/dispose.js'

// Three creates a fresh UUID per texture. Compare the simulated wing motion
// encoded in the data texture, never the identity of its GPU resource.
function valueOfCell({value}){
  if(value?.isTexture&&value.image?.data){
    const {width,height,depth,data}=value.image
    // Shared 3D noise is independent of the recipe and can span several MB.
    return [width,height,depth,Array.from(depth?data.subarray(0,128):data)]
  }
  return value?.toArray?.()??value
}

export function suite({kind,first=undefined,term,count,records,forms,textureOwners}){
  const {render}=runtimeOf(kind)
  const ids=records.map((record,i)=>record.id??first+i)
  const variation=(i,patch)=>({...defaultState(ids[i]),seed:11,density:1,...patch})

  test(kind+' keeps seed ranges private when callers edit search results',()=>{
    for(const [i,r] of records.entries()){
      const before=structuredClone(r.seed)
      const plan=forms[r.form].plan(11)
      const lookup=()=>search('#'+ids[i]).items.find(e=>e.id===ids[i]).seedDecides
      const result=lookup()
      assert.deepEqual(result,before)
      result.count.fill(1)
      result.layout=0
      assert.deepEqual(lookup(),before,r.short)
      assert.deepEqual(forms[r.form].plan(11),plan,r.short)
    }
  })

  test(kind+' has '+count+' searchable forms with physical contacts and a preview inside the take',()=>{
    const results=search(term,{},{limit:60})
    assert.equal(results.total,count)
    assert.deepEqual(results.items.map(e=>e.id).sort((a,b)=>a-b),ids)
    assert.deepEqual(Object.keys(forms).sort(),records.map(r=>r.form).sort())
    assert.equal(new Set(records.map(r=>r.short)).size,records.length)
    for(const [i,r] of records.entries()){
      const preset=recordOf(ids[i])
      assert.equal(preset.short,r.short)
      const query=r.reference??r.short
      assert.ok(search(query).items.some(item=>item.id===preset.id),query)
      assert.equal(preset.variant,i,r.short)
      assert.equal(preset.name.split('. ').length,2,r.short)
      assert.deepEqual(entryOf(preset).seedDecides,r.seed,r.short)
      assert.ok(r.previewAt>0&&r.previewAt<r.duration,r.short)
      assert.ok(r.hit>.2*r.duration&&r.hit<.8*r.duration,r.short)
      assert.ok(r.phases.some(([at,name])=>at===r.hit&&name==='Impact'),r.short)
      assert.deepEqual(r.phases,[...r.phases].sort((a,b)=>a[0]-b[0]),r.short)
      const hits=preset.contacts
      assert.deepEqual(hits,[...hits].sort((a,b)=>a.at-b.at),r.short)
      assert.ok(hits.every(h=>h.at>0&&h.at<1&&h.point.length===3&&h.point.every(Number.isFinite)),r.short)
      const strongest=hits.reduce((a,b)=>a.power>b.power?a:b)
      assert.equal(strongest.at,r.hit/r.duration,r.short)
      assert.deepEqual(strongest.point,r.point,r.short)
    }
  })

  test(kind+' / 400 seeds cover every advertised count, layout and kind of variation',()=>{
    for(const {form,short,seed:claims} of records){
      const {plan}=forms[form]
      const plans=Array.from({length:400},(_,i)=>plan(i*7919+3))
      assert.deepEqual(plan(3),plans[0],short)
      assert.ok(Object.keys(claims).length>=5,short)
      for(const [key,claim] of Object.entries<true|number|number[]>(claims)){
        const name=short+' / '+key
        assert.ok(Object.hasOwn(seedWords,key),name)
        const values=[...new Set(plans.map(p=>p[key]))]
        assert.ok(values.every(Number.isFinite)&&values.length>1,name)
        if(claim===true)continue
        const [lo,hi]=Array.isArray(claim)?claim:[0,claim-1]
        assert.deepEqual(values.sort((a,b)=>a-b),Array.from({length:hi-lo+1},(_,i)=>i+lo),name)
      }
    }
  })

  function sample(state){
    const root=new Group(),tick=render(root,state),meshes=[]
    root.traverse((m:RenderNode)=>{if(m.isMesh)meshes.push(m)})
    const record=records[state.variant],time=record.previewAt*state.duration/record.duration
    const pose=()=>{
      tick(time,.23,-.33)
      const snapshot=[root.userData.light,root.userData.picture,root.scale.toArray()]
      const seen=new Set()
      for(const m of meshes){
        const attributes=Object.values<import('three').BufferAttribute>(m.geometry.attributes).map(a=>Array.from(a.array.slice(0,32)))
        const fresh=Object.values<import('three').IUniform>(m.material.uniforms).filter(u=>!seen.has(u))
        fresh.forEach(u=>seen.add(u))
        const cells=fresh.map(valueOfCell)
        snapshot.push([m.name,m.visible,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray(),cells,attributes])
      }
      return JSON.stringify(snapshot,(_,v)=>{
        if(typeof v==='number')assert.ok(Number.isFinite(v),state.short+' nonfinite value')
        return v
      })
    }
    const picture=pose()
    tick(state.duration*.981,2,1)
    tick(state.duration*.031,-1,-1)
    assert.ok(pose()===picture,state.short+' changed after a seek')
    const vertices=meshes.reduce((sum,{geometry:g})=>sum+g.attributes.position.count*(Number.isFinite(g.instanceCount)?g.instanceCount:1),0)
    tick.dispose()
    disposeTree(root)
    return {draws:meshes.length,vertices,picture}
  }

  for(const [i,r] of records.entries())test(r.short+' rebuilds, retimes and lowers detail',()=>{
    const near=sample(variation(i,{lod:0})),far=sample(variation(i,{lod:2}))
    assert.ok(near.draws>0&&near.draws<=12,near.draws+' draws')
    assert.ok(near.vertices>0&&near.vertices<150000,near.vertices+' vertices')
    assert.ok(far.vertices>0&&far.vertices<near.vertices*.4,far.vertices+' of '+near.vertices)
    assert.ok(sample(variation(i,{lod:0})).picture===near.picture,'rebuild')
    assert.ok(sample(variation(i,{lod:0,duration:r.duration*2})).picture===near.picture,'retime')
    assert.ok(sample(variation(i,{lod:2,seed:12})).picture!==far.picture,'another seed')
    sample(variation(i,{lod:1,spellReach:1.5,hitPower:.4}))
  })

  test(kind+' has a usable overview, a camera path and a scaled stage',()=>{
    for(const [i,r] of records.entries()){
      const state=variation(i,{viewMode:'normal'}),camera=cameraOf(state)
      assert.deepEqual(camera.overview(state),camera.frame(state,1))
      if(r.mirror){
        const pan=travel=>camera.frame({...state,viewMode:'cinematic',travel,seed:0},.5)
        const a=pan(0),b=pan(1e-8)
        for(const field of ['eye','aim'])assert.ok(Math.abs(a[field][0]-b[field][0])<1e-5,r.short)
      }
      for(const p of [0,.24,r.hit/r.duration,.82,1]){
        const moving={...state,viewMode:'cinematic'}
        const {eye,aim,lens,half}=camera.frame(moving,p)
        assert.ok([...eye,...aim,lens,half].every(Number.isFinite)&&eye[1]>0&&half>1.5,r.short)
        const tall=camera.frame({...moving,spellReach:1.5},p)
        assert.ok(Math.abs(tall.half-1.5*half)<.00001,r.short)
      }
    }
  })

  test(kind+' / WebGL: one-shots leave no solid floor and return to the same pose after a seek',{
    skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:240000
  },async t=>{
    const {createRenderer}=await import('../../mcp/render/browser.mjs')
    const root=fileURLToPath(new URL('../../',import.meta.url))
    const renderer=createRenderer({root,profiles:'build/'+kind+'/browser'})
    t.after(()=>renderer.close())
    const coverage=frame=>{
      let alpha=0
      for(let i=3;i<frame.data.length;i+=4)alpha+=frame.data[i]
      return alpha/(255*frame.width*frame.height)
    }
    for(const [i,{short,duration,previewAt}] of records.entries()){
      const render=(seed,times)=>renderer.render({settings:variation(i,{seed,lod:0}),times,width:216,height:126,transparent:true})
      // Sample before the exact end, where a looping preview might already have restarted.
      const [frame,end,start,again]=await render(11,[previewAt,duration-1/60,0,previewAt])
      assert.ok(coverage(frame)>.04,short+' empty preview')
      assert.ok(coverage(start)<.003&&coverage(end)<.003,short+' visible at the seam')
      assert.ok(frame.data.every((c,j)=>c===again.data[j]),short+' changed after a seek')
      const [other]=await render(12,[previewAt])
      assert.ok(other.data.some((c,j)=>c!==frame.data[j]),short+' ignored the seed')
      // A late shard once survived the last visible frame on the low-detail path.
      const [last]=await renderer.render({settings:variation(i,{seed:0,lod:2}),times:[duration-1/60],
        width:216,height:126,transparent:true})
      assert.equal(coverage(last),0,short+' left a trace at the end of the take')
    }
  })

  test(kind+' releases every per-instance texture once when levels leave the cache',()=>{
    let textures=0
    for(const [i,record] of records.entries()){
      if(!textureOwners.includes(record.form))continue
      const fx=createVFX(variation(i,{lod:0})),calls=new Map()
      for(const lod of [0,1,2,1,3]){
        fx.setLOD(lod)
        fx.update(record.previewAt)
        fx.group.traverse((m:RenderNode)=>{
          for(const {value} of Object.values<import('three').IUniform>(m.material?.uniforms??{})){
            if(!value?.isTexture||value.userData.shared||calls.has(value))continue
            calls.set(value,0)
            value.addEventListener('dispose',()=>calls.set(value,calls.get(value)+1))
          }
        })
      }
      fx.dispose()
      fx.dispose()
      assert.ok(calls.size>=4,record.short)
      for(const value of calls.values())assert.equal(value,1,record.short)
      textures+=calls.size
    }
    assert.ok(textures>=4*textureOwners.length)
  })
}
