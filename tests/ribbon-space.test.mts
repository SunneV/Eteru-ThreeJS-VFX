import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import '../src/blocks/runtime.js'
import {createComposition} from '../src/core/compose.js'

const sample=(key,t)=>Object.freeze(key==='hero.weapon_base'
  ?[1.2*Math.sin(t),1+.2*t,.9*Math.cos(t)]
  :[2.4*Math.sin(t),1.6+.3*t,1.9*Math.cos(t)])

function ribbon(kind,from='hero.weapon_base',to='hero.weapon_tip'){
  return createComposition({format:'eteru-vfx/1',level:'effect',name:'Socket sweep',duration:2,seed:42,
    render:{kind,params:{from,to,trailSpan:.25,width:.38,ribbonCount:3,spread:.24}}},{anchors:{sample}})
}

function attach(fx){
  const parent=new Group()
  parent.position.set(3.1,-.28,1.7)
  parent.rotation.set(.37,-.91,-.77)
  parent.scale.set(1.11,1.45,.82)
  parent.add(fx.group)
  fx.group.position.set(.13,2.1,-.52)
  fx.group.rotation.set(.24,.56,-.63)
  fx.group.scale.set(.74,1.65,1.22)
  return parent
}

for(const kind of ['blk-ribbon-slash','blk-motion-trail']){
  test(kind+' keeps every historical socket in world space under moving parent transforms',()=>{
    const fx=ribbon(kind),parent=attach(fx)
    const mesh:RenderNode=fx.group.getObjectByName(kind==='blk-ribbon-slash'?'ribbon-slash':'motion-ribbon-0')
    const points=mesh.geometry.attributes.position
    try{
      for(const [tScene,x] of [[3.5,3],[1.24,-1.7],[.09,4.7],[3.5,.9]]){
        parent.position.x=x
        parent.rotation.y=x*.75
        fx.update(.8,[0,0],{tScene})
        const steps=points.count/2-1
        for(let i=0;i<=steps;i++){
          const time=Math.max(0,tScene-(1-i/steps)*.25)
          for(const [side,key] of ['hero.weapon_base','hero.weapon_tip'].entries()){
            const got=mesh.localToWorld(new Vector3().fromBufferAttribute(points,2*i+side))
            const want=new Vector3().fromArray(sample(key,time))
            assert.ok(got.distanceTo(want)<2e-6,key+' at '+time+' missed by '+got.distanceTo(want))
          }
        }
      }
      parent.scale.x=0
      fx.update(.6)
      assert.ok(points.array.every(Number.isFinite),'temporarily hidden rig generated invalid vertices')
    }finally{fx.dispose()}
  })

  test(kind+' keeps procedural fallback geometry in local space',()=>{
    const fx=ribbon(kind,'','')
    const points=(fx.group.children[0] as RenderNode).geometry.attributes.position
    try{
      fx.update(.7)
      const expected=points.array.slice()
      attach(fx)
      fx.update(.7)
      assert.deepEqual(points.array,expected)
    }finally{fx.dispose()}
  })
}

test('single-socket motion trails preserve width and secondary offsets in world space',()=>{
  const plain=ribbon('blk-motion-trail','hero.weapon_base','')
  const moved=ribbon('blk-motion-trail','hero.weapon_base','')
  attach(moved)
  try{
    for(const fx of [plain,moved])fx.update(.79)
    for(let i=0;i<3;i++){
      const name='motion-ribbon-'+i
      const src=(plain.group.getObjectByName(name) as RenderNode).geometry.attributes.position
      const mesh:RenderNode=moved.group.getObjectByName(name),dest=mesh.geometry.attributes.position
      for(let j=0;j<src.count;j++){
        const world=mesh.localToWorld(new Vector3().fromBufferAttribute(dest,j))
        assert.ok(world.distanceTo(new Vector3().fromBufferAttribute(src,j))<2e-6)
      }
    }
  }finally{plain.dispose();moved.dispose()}
})
