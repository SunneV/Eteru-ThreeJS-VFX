import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/blocks/runtime.js'
import {BLOCK_BY_ID} from '../src/blocks/catalog.js'
import {createComposition} from '../src/core/compose.js'

const kind='blk-cloud-parting-blast'
function blast(lod=0,seed=6225,peakAt=.21){
  return createComposition({
    format:'eteru-vfx/1',level:'effect',name:'Thermal front',duration:8.2,seed,
    palette:['#281c3e','#ff8e36','#ffecc4'],
    render:{kind,params:{domeRadius:17.5,cloudRadius:98,cloudAltitude:20,partRadius:30,peakAt,whiteoutPeak:.08,intensity:.97}}
  },{lod,style:'cinematic'})
}
const mesh=(fx,key)=>fx.group.getObjectByName('blast-'+key)
const uniforms=fx=>mesh(fx,'ground-dome').material.uniforms

test('the thermal front rises into the cloud deck, then clears the camera and exposes the opening',()=>{
  const fx=blast()
  const {uAir,uRadius,uLift,uWave,uSteam,uOpen}=uniforms(fx)
  const at=p=>fx.update(p*8.2)
  try{
    at(.06)
    const early=uRadius.value
    assert.equal(uAir.value,0)
    assert.equal(uLift.value,0)
    assert.equal(mesh(fx,'cloud-sea').visible,false)
    at(.21)
    assert.ok(uRadius.value>early)
    assert.ok(fx.getPostFx().whiteout>.079)
    assert.ok(fx.getLights()[0].intensity>10)
    at(.38)
    assert.equal(uAir.value,1)
    assert.ok(uLift.value>20)
    const radius=uWave.value
    assert.ok(radius>uRadius.value)
    assert.ok(uSteam.value>.9)
    at(.48)
    assert.ok(uWave.value>radius)
    const state=[uRadius.value,uWave.value,uOpen.value]
    at(.69)
    for(const key of ['ground-dome','ejecta'])assert.equal(mesh(fx,key).visible,false)
    assert.ok(mesh(fx,'cloud-sea').visible)
    assert.ok(uOpen.value>state[2])
    at(.93)
    assert.equal(uOpen.value,30)
    assert.equal(mesh(fx,'wilson-ring').visible,false)
    at(.48)
    assert.deepEqual([uRadius.value,uWave.value,uOpen.value],state)
    at(1)
    fx.group.traverseVisible((node:RenderNode)=>assert.ok(!node.isMesh,'invisible layers must not write depth'))
  }finally{fx.dispose()}
})

test('density and embers are seeded, shared across materials and released exactly once',()=>{
  const [a,b,c]=[6225,6225,6226].map(seed=>blast(0,seed))
  const texture=fx=>uniforms(fx).uVolume.value
  const data=fx=>texture(fx).image.data
  const embers=fx=>mesh(fx,'ejecta').geometry.attributes.aSeed.array
  let releases=0
  texture(a).addEventListener('dispose',()=>releases++)
  try{
    assert.equal(data(a).byteLength,48**3)
    assert.deepEqual(data(a),data(b))
    assert.notDeepEqual(data(a).subarray(0,16),data(c).subarray(0,16))
    assert.deepEqual(embers(a),embers(b))
    assert.notDeepEqual(embers(a).subarray(0,16),embers(c).subarray(0,16))
    a.group.traverse((o:RenderNode)=>{
      if(o.isMesh)assert.equal(o.material.uniforms.uVolume.value,texture(a))
    })
  }finally{a.dispose();b.dispose();c.dispose()}
  assert.equal(releases,1)
})

test('all blast LODs stay within their published vertex and draw budgets even at the latest legal peak',()=>{
  for(let lod=0;lod<4;lod++){
    const fx=blast(lod,6225,.75)
    const budget=BLOCK_BY_ID[kind].budgets['lod'+lod]
    try{
      let verts=0
      fx.group.traverse((node:RenderNode)=>{if(node.geometry)verts+=node.geometry.attributes.position.count})
      assert.ok(verts<=budget.verts,'LOD '+lod+' has '+verts+' vertices')
      for(let i=0;i<=100;i++){
        fx.update(i*8.2/100)
        let draws=0
        fx.group.traverseVisible((o:RenderNode)=>{if(o.isMesh)draws++})
        assert.ok(draws<=budget.draws)
        for(const {value} of Object.values<import('three').IUniform>(uniforms(fx))){
          if(typeof value==='number')assert.ok(Number.isFinite(value))
        }
      }
    }finally{fx.dispose()}
  }
})
