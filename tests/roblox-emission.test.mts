import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {createVFX} from '../src/engine/engine.js'
import {volumeSource} from '../src/export/ports/roblox/geometry/gpu/volume/index.js'
import {sealSurface} from '../src/export/ports/roblox/geometry/gpu/volume/seal.js'
import {lightFootprint} from '../src/export/ports/roblox/geometry/gpu/footprint.js'
import {emitFlares,flareShape,markFlares} from '../src/export/ports/roblox/geometry/strips/flares.js'
import {tubes} from '../src/export/ports/roblox/geometry/strips/topology.js'

function visit(id,fn){
  const settings={...defaultState(id),seed:11}
  const fx=createVFX(settings)
  try{
    fx.update(settings.duration*.56,[0,0])
    let hits=0
    fx.group.traverse((o:import('../src/core/renderNode.js').RenderNode)=>{if(o.isMesh&&o.material?.isShaderMaterial&&fn(o,o.material))hits++})
    return hits
  }finally{fx.dispose()}
}

test('the flow volume follows the local vortex, never the projected ray-march box',()=>{
  const hits=visit(559,(mesh,material)=>{
    if(!material.uniforms.flowTex||mesh.geometry.type!=='BoxGeometry')return false
    const field=volumeSource(mesh,material,1)
    assert.ok(field)
    assert.match(field.vertex,/scatterExt\*density/)
    assert.match(field.vertex,/texture\(flowTex/)
    assert.doesNotMatch(field.vertex,/cameraPosition|gl_FragCoord|modelViewMatrix|projectionMatrix/)
    assert.equal(field.geometry.attributes.position.count,3000)
    assert.equal(field.geometry.index.count,5*20*29*6)
    assert.equal(mesh.geometry.attributes.position.count,24)
    field.geometry.dispose()
    return true
  })
  assert.equal(hits,1)
})

test('seal geometry preserves radial ridges and closes the last angular segment at every budget',()=>{
  for(let limit=16;limit<=260;limit++){
    const {vertices,indices}=sealSurface(null,limit)
    assert.ok(vertices.length<=limit&&indices.length>0)
    assert.equal(new Set(vertices).size,vertices.length)
    const n=vertices.findIndex(v=>v>=32)
    assert.ok(n>=3)
    assert.ok(vertices.some(v=>v===6*32))
    assert.ok(indices.includes(0)&&indices.includes(n-1))
    for(let i=0;i<indices.length;i+=3){
      const ids=indices.slice(i,i+3)
      assert.equal(new Set(ids).size,3)
      for(const id of ids)assert.ok(Number.isInteger(id)&&id>=0&&id<vertices.length)
      assert.ok(Math.max(...ids)-Math.min(...ids)<2*n)
    }
  }
  assert.ok(visit(1711,(mesh,material)=>{
    if(!material.fragmentShader.includes('float d=r-.825;'))return false
    const seal=volumeSource(mesh,material,mesh.geometry.instanceCount)
    assert.equal(seal.surface,sealSurface)
    assert.equal(seal.geometry.attributes.aStart,mesh.geometry.attributes.aStart)
    assert.equal(seal.fragment,material.fragmentShader)
    assert.doesNotMatch(seal.vertex,/cameraPosition|projectionMatrix|modelViewMatrix/)
    seal.geometry.dispose()
    return true
  }))
})

test('light widths change in the export pass only and retain the authored animation uniforms',()=>{
  for(const id of [538,1711,758,835,133,312,288]){
    const count=visit(id,(_,m)=>{
      const {vertexShader,fragmentShader}=m
      const copy=lightFootprint(m)
      assert.equal(m.vertexShader,vertexShader)
      assert.equal(m.fragmentShader,fragmentShader)
      if(copy===m)return false
      assert.equal(copy.uniforms,m.uniforms)
      assert.ok(copy.vertexShader!==vertexShader||copy.fragmentShader!==fragmentShader)
      return true
    })
    assert.ok(count,'no matching material for '+id)
  }
  for(const id of [349,641]){
    const count=visit(id,(_,m)=>{
      if(!m.uniforms.inward||!m.vertexShader.includes('vp=vec3(strand.xy,strand.w)'))return false
      assert.equal(lightFootprint(m),m)
      return true
    })
    assert.ok(count,'accretion stream missing for '+id)
  }
  const other={vertexShader:'void main(){}',fragmentShader:'void main(){}'}
  assert.equal(lightFootprint(other),other)
})

test('a short flare is a closed star or rim and never links to the adjacent stroke',()=>{
  const material={uniforms:{mid:{value:{isColor:true}},tip:{value:{isColor:true}}},
    vertexShader:'attrs.w==4.',fragmentShader:'skin<4.5'}
  const strips:{ends:number[],flares?:Map<number,boolean>}={ends:[3,6,14]}
  const g={attributes:{attrs:{getW:()=>4},modes:{getY:i=>i===0?9:0}}}
  markFlares(strips,g,material)
  assert.deepEqual([...strips.flares],[[0,true],[3,false]])
  const mesh=tubes(strips,390)
  assert.equal(mesh.flares.length,2)
  assert.equal(mesh.flares[0].first,mesh.ends.at(-1))
  assert.ok(mesh.vertices.length<=390)
  for(const row of mesh.flares){
    const edges=new Map()
    const {points,indices}=row.shape
    for(let i=0;i<indices.length;i+=3){
      for(let j=0;j<3;j++){
        const a=indices[i+j],b=indices[i+(j+1)%3]
        assert.ok(a>=0&&a<points.length&&a!==b)
        const key=Math.min(a,b)+','+Math.max(a,b)
        edges.set(key,1+(edges.get(key)??0))
      }
    }
    assert.ok([...edges.values()].every(n=>n===2))
  }
  const world=new Float32Array(36),colors=world.slice()
  world.set([4,3,2,1,6,3,2,1],16)
  colors[19]=1
  const shape=flareShape(false),positions=new Float32Array(shape.points.length*3)
  const rgba=new Uint8Array(shape.points.length*4)
  const paint=(_a,_b,_c,alpha,rgba,k)=>{rgba[k+3]=255*alpha}
  emitFlares({world,colors,material},0,[{start:0,first:0,shape}],positions,rgba,0,paint)
  assert.ok(rgba.some(v=>v>0))
  for(let k=0;k<3;k++){
    const values=positions.filter((_,i)=>i%3===k)
    assert.ok(Math.max(...values)>4-k&&Math.min(...values)<4-k)
  }
})
