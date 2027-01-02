import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {wrapPlayEnvelope} from '../src/core/glsl/envelope.js'
import {createVFX} from '../src/engine/engine.js'
import {volumeSource} from '../src/export/ports/roblox/geometry/gpu/volume/index.js'

type MeshNode=RenderNode & Required<Pick<RenderNode,'geometry'|'material'>>
type Parts = Record<string,{o:MeshNode,count:number,shape:ReturnType<typeof volumeSource>}>
function inspect<V>(id,options,visit:(parts:Parts)=>V){
  const state={...defaultState(id),...options}
  const fx=createVFX(state),list:Parts={}
  try{
    fx.update(state.duration*.58,[0,0])
    fx.group.traverse((node:RenderNode)=>{
      if(!node.isMesh||!node.material.isShaderMaterial)return
      const o=node as MeshNode
      const count=o.instanceMatrix?.count??o.geometry.instanceCount??1
      const shape=volumeSource(o,o.material,count)
      if(shape?.importance)list[o.name]={o,count,shape}
    })
    return visit(list)
  }finally{
    for(const {shape} of Object.values(list))shape.geometry.dispose()
    fx.dispose()
  }
}

function checkFaces(g,closed){
  const n=g.attributes.position.count,index=g.index.array
  assert.ok(index.length>0&&index.length%3===0)
  const edges=new Map()
  for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
    const a=index[i+k],b=index[i+(k+1)%3]
    assert.ok(a<n&&b<n&&a!==b)
    const key=Math.min(a,b)*n+Math.max(a,b)
    edges.set(key,(edges.get(key)??0)+1)
  }
  for(const count of edges.values())assert.ok(count===2||!closed&&count===1)
}

const tree=['Boughs','Gifts','Lamps','Tinsel'],glitch=['Slices','Cubes']
for(const [id,names] of [[4962,[...tree,...glitch,'Gift']],[4961,tree],[4960,glitch]] as const){
  test('seeded gift surfaces in world space '+id,()=>inspect(id,{},list=>{
    assert.deepEqual(Object.keys(list).sort(),[...names].sort())
    for(const [name,{o,count,shape}] of Object.entries(list)){
      const {geometry:g,vertex,fragment}=shape
      assert.notEqual(g,o.geometry)
      assert.doesNotMatch(vertex+fragment,/gl_FragCoord|modelViewMatrix|projectionMatrix|cameraPosition|eyePoint/)
      assert.match(vertex,/gl_Position=modelMatrix\*/)
      assert.match(fragment,/gl_FragColor=rbFlux/)
      assert.ok(shape.importance>0)
      checkFaces(g,['Boughs','Cubes','Slices','Lamps'].includes(name))
      const again=volumeSource(o,o.material,count)
      assert.deepEqual(g.index.array,again.geometry.index.array)
      assert.deepEqual(g.attributes.position.array,again.geometry.attributes.position.array)
      if(name==='Boughs'){
        const {seat,trait}=o.geometry.attributes,keys=new Set()
        for(let i=0;i<count;i++)keys.add([seat.getX(i),seat.getY(i),trait.getX(i)].join('/'))
        assert.equal(shape.instances,keys.size)
        assert.equal(g.attributes.seat.count,keys.size)
        assert.equal(g.attributes.trait.count,keys.size)
        assert.ok(keys.size<count)
        assert.equal(g.attributes.position.count,14)
        assert.deepEqual(g.attributes.seat.array,again.geometry.attributes.seat.array)
      }else if(name==='Gift'||name==='Gifts'){
        assert.equal(new Set(g.attributes.part.array).size,name==='Gift'?6:2)
        assert.equal(shape.whole,true)
        assert.match(vertex,/pose\(p,n\)/)
      }else if(glitch.includes(name)){
        assert.equal(g.attributes.position.count,32)
        assert.equal(shape.whole,true)
        assert.match(vertex,/pose\(p,n\)/)
        assert.equal(g.attributes.seat,o.geometry.attributes.seat)
        assert.equal(g.attributes.trait,o.geometry.attributes.trait)
      }
      again.geometry.dispose()
    }
  }))
}

test('the seed changes the real bough axes and disabling scenery omits them',()=>{
  function axes(seed){return inspect(4962,{seed},list=>list.Boughs.shape.geometry.attributes.seat.array.slice())}
  assert.deepEqual(axes(4962),axes(4962))
  assert.notDeepEqual(axes(4962),axes(23))
  inspect(4962,{scenery:0},list=>{
    for(const key of tree)assert.equal(list[key],undefined)
    assert.ok(list.Gift&&list.Cubes)
  })
})

test('gift adapters respect play envelopes at low detail and reject incomplete contracts',()=>inspect(4962,{lod:2},list=>{
  assert.ok(list.Gift&&list.Boughs&&list.Slices&&list.Cubes)
  for(const {o,count,shape} of Object.values(list)){
    const material={...o.material,uniforms:{...o.material.uniforms,uPlayEnvelope:{value:.41}},
      vertexShader:o.material.vertexShader,fragmentShader:wrapPlayEnvelope(o.material.fragmentShader)}
    const once=volumeSource(o,material,count)
    assert.ok(once,o.name)
    assert.equal(once.geometry.attributes.position.count,shape.geometry.attributes.position.count)
    assert.equal(once.fragment.match(/gl_FragColor\.a\s*\*=\s*uPlayEnvelope/g)?.length,1)
    once.geometry.dispose()
    assert.equal(volumeSource(o,{...material,vertexShader:'void main(){}'},count),null)
    assert.equal(volumeSource(o,{...material,uniforms:{}},count),null)
  }
}))
