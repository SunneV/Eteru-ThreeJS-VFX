import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Group,Vector3,Vector4} from 'three'
import {detailOf,dice} from '../src/core/formKit/recipe.js'
import {phantom} from '../src/packs/dragons/duel/phantom.js'
import {maelstrom} from '../src/packs/dragons/duel/maelstrom.js'
import {tornado} from '../src/packs/dragons/duel/tornado.js'
import {duelVolume,fixedSurfaces} from '../src/export/ports/roblox/geometry/duel/index.js'
import {sources} from '../src/export/ports/roblox/geometry/source.js'
import {survey} from '../src/export/ports/roblox/geometry/measure.js'

function scene(){
  const group=new Group(),detail=detailOf({quality:'eco'})
  group.position.set(1,2,-3)
  group.scale.set(2,.8,1.3)
  group.rotation.set(.1,.22,-.13)
  const uniforms={uT:{value:11}}
  for(const name of ['deep','body','glow','deep2','body2','glow2'])uniforms[name]={value:new Color(.8,.3,.2)}
  const context={uniforms,detail}
  const actors=[0,1].map(kind=>phantom(group,{kind,...context}))
  const storm=tornado(group,{...context,roll:dice(7),at:[3,17]})
  const river=maelstrom(group,context)
  const arms={at:[2,1,-1],yaw:.63,lean:.18,sway:-.08,stream:.54,wind:[0,0,-.55],
    hands:[[-.65,2.4,.48],[.5,2.3,.73]],elbows:[[-.36,2.1,.3],[.44,2.2,.46]],
    palms:[[0,0,1],[0,0,1]],cuffs:[[-.58,2,.4],[.59,2,.56]],grip:[.75,.91],
    head:[.14,-.2],power:1,fire:.88,glow:[.14,.18]}
  for(const pose of actors)pose(arms)
  const at=new Vector3(3,8,2),a={mouth:new Vector3(-23,7,0),width:1.75,power:.91}
  const b={mouth:new Vector3(28,9,0),width:1.72,power:.94}
  river({t:11,at,size:7,a,b})
  storm({down:1,burns:.8})
  group.updateWorldMatrix(true,true)
  const meshes=[]
  group.traverse((o:RenderNode)=>{if(o.geometry?.type==='BoxGeometry')meshes.push(o)})
  for(const m of meshes)m.name=''
  return {meshes,group,arms,actors,storm,river,a,b,at,uniforms}
}
const position=(a,i)=>new Vector3().fromArray(a.world,4*i)
const near=(x,y)=>assert.ok(x.distanceTo(y)<1e-5)

test('Only the complete field signatures select analytical surfaces',()=>{
  const {meshes}=scene()
  assert.equal(meshes.length,4)
  for(const o of meshes){
    const original=o.material
    assert.ok(duelVolume(o,original,1))
    assert.equal(duelVolume(o,original,2),null)
    assert.equal(duelVolume(o,{...original,isShaderMaterial:true,fragmentShader:'void main(){}'},1),null)
    assert.equal(duelVolume(o,{...original,isShaderMaterial:true,uniforms:{}},1),null)
  }
})

test('All tiers have stable indexed geometry and deterministic random access',()=>{
  const {meshes,uniforms}=scene(),src=sources(meshes)
  try{
    for(let tier=0;tier<4;tier++){
      for(const row of src.items)row.volume.select(row,tier)
      uniforms.uT.value=11
      const first=src.read().map(a=>[a.world.slice(),a.colors.slice()])
      uniforms.uT.value=12
      src.read()
      uniforms.uT.value=11
      for(const [i,row] of src.read().entries()){
        assert.deepEqual(row.world,first[i][0])
        assert.deepEqual(row.colors,first[i][1])
        assert.ok(row.world.every(Number.isFinite)&&row.colors.every(Number.isFinite))
        assert.ok(row.indices.length%3===0&&row.indices.every(k=>k<row.n))
        assert.equal(new Set(row.indices).size,row.n)
        assert.ok(row.colors.some((v,j)=>j%4===3&&v>.1))
      }
    }
  }finally{src.dispose()}
})

test('Hands and palm fire follow each transformed mage, including a moved wrist',()=>{
  const {meshes,actors,arms}=scene(),src=sources(meshes)
  try{
    for(const delta of [0,.9]){
      const hands=arms.hands.map(([x,y,z])=>[x,y+delta,z])
      for(const pose of actors)pose({...arms,hands})
      for(const a of src.read().slice(0,2))for(let k=0;k<2;k++){
        const tags=a.volume.tiers[0].ranges
        const local=new Vector3(...hands[k]).add(new Vector3(arms.sway*1.13,0,arms.lean*.8))
        near(position(a,tags['wrist'+k]),local.clone().applyMatrix4(a.object.matrixWorld))
        const p=tags['palm'+k]
        near(position(a,p).lerp(position(a,p+5),.5),local.addScaledVector(new Vector3(...arms.palms[k]),.16).applyMatrix4(a.object.matrixWorld))
      }
    }
  }finally{src.dispose()}
})

test('Streams use the parent frame, fade independently and meet their whirl',()=>{
  const {meshes,group,river,a,at}=scene(),src=sources(meshes)
  try{
    const row=src.read()[3],tags=row.volume.tiers[0].ranges
    near(position(row,tags.river0),a.mouth.clone().applyMatrix4(group.matrixWorld))
    near(position(row,tags.core).lerp(position(row,tags.core+5),.5),at.clone().applyMatrix4(group.matrixWorld))
    const end=new Vector3(3,5,11)
    river({t:14,at,a:{...a,end},cone:1})
    src.read()
    near(position(row,tags.end0),end.clone().applyMatrix4(group.matrixWorld))
    for(let j=tags.arm0;j<row.n;j++)assert.equal(row.colors[4*j+3],0)
    river({t:15,at})
    assert.equal(src.read()[3].active,0)
  }finally{src.dispose()}
})

test('The vortex follows the air, opens for a guest and obeys the parent visibility',()=>{
  const {meshes,storm,uniforms}=scene(),src=sources(meshes)
  try{
    const row=src.read()[2],p=position(row,34),original=row.colors[4*34+3]
    assert.ok(original>0)
    const v=p.clone().applyMatrix4(row.object.parent.matrixWorld.clone().invert())
    storm({down:1,burns:.8,near:[new Vector4(...v.toArray(),4)]})
    src.read()
    assert.ok(row.colors[4*34+3]<original*.1)
    uniforms.uT.value=12.8
    src.read()
    assert.ok(position(row,34).distanceTo(p)>.1)
    storm({down:1,torn:.99})
    assert.equal(src.read()[2].active,0)
  }finally{src.dispose()}
})

test('Motion limits leave the common budget intact and charge only seen fields',()=>{
  const {meshes}=scene(),src=sources(meshes)
  try{
    survey(src.read())
    const rest={best:12}
    let previous=0
    for(const max of [3350,5600,9200]){
      const {pending,fixed,remaining}=fixedSurfaces([...src.items,rest],max)
      assert.deepEqual(pending,[rest])
      assert.equal(fixed.length,4)
      const used=fixed.reduce((n,a)=>n+a.n,0)
      assert.ok(used>previous&&used<=.3*max)
      assert.equal(used+remaining,max)
      previous=used
    }
    const few=fixedSurfaces(src.items,64)
    assert.equal(few.remaining,64)
    assert.equal(few.fixed.length,0)
  }finally{src.dispose()}
})
