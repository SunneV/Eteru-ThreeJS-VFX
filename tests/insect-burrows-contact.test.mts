import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {skeleton} from '../src/packs/insects/armature.js'
import * as earwig from '../src/packs/insects/burrows/earwig/motion.js'
import {land,lift} from '../src/packs/insects/burrows/earwig/score.js'
import * as ant from '../src/packs/insects/burrows/leafcutter/motion.js'
import {bite,free} from '../src/packs/insects/burrows/leafcutter/score.js'
import {at,edge,top,width} from '../src/packs/insects/burrows/leafcutter/blade.js'
import * as scarab from '../src/packs/insects/burrows/scarab/motion.js'
import {stride} from '../src/packs/insects/burrows/scarab/legs.js'
import {sink,summit,descent} from '../src/packs/insects/burrows/scarab/score.js'
import * as mole from '../src/packs/insects/burrows/molecricket/motion.js'
import {floor,hit} from '../src/packs/insects/burrows/molecricket/score.js'
import {length} from '../src/packs/insects/burrows/molecricket/spade.js'

function sweep(species,id,run){
  for(const [seed,power] of [[0,.4],[id,1],[11,1.6],[4294967295,1.6]]){
    const p=species.plan(seed)
    run(p,species.motion(p,power))
  }
}

function contacts(locate){
  const skin=skeleton(1),toe=new Vector3()
  const {uAttitude,uChest,uBones}=skin.uniforms
  return (f,check)=>{
    skin.pose(f,locate)
    for(let i=0;i<6;i++){
      toe.copy(uBones.value[i*5+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
      check(toe,i,uBones.value)
    }
  }
}

test('earwig hooks reach both folded packets before the first transverse hinge opens',()=>{
  sweep(earwig,5211,(p,sample)=>{
    const f=sample(3.43,{}),a=f.tail
    const l=.702*p.pincer*Math.cos(f.bite)+.081*Math.sin(f.bite)-.021
    const x=-1.024-.628*Math.sin(a)/a-l*Math.cos(a)+.023*Math.sin(a)
    const y=.628*(1-Math.cos(a))/a+l*Math.sin(a)+.023*Math.cos(a)
    const z=.133+.702*p.pincer*Math.sin(f.bite)-.081*Math.cos(f.bite)
    const gap=Math.hypot(x+.174+.798*Math.cos(f.raise+.023),y-.158-.798*Math.sin(f.raise+.023),z-.146)
    assert.ok(gap<.021&&f.shell>.99&&f.a===0&&f.b===0)
    const open=sample(4.79,{}),close=sample(9.42,{})
    assert.ok(open.left>.99&&open.right>.99&&open.b>.99)
    assert.ok(close.left<.01&&close.right<.01&&close.shell>.94)
    assert.ok(sample(10.47,{}).shell<.01)
  })
})

test('earwig transfers support in order and never tunnels into the springing cork',()=>{
  assert.ok(earwig.contact(lift+.04,0)<earwig.contact(lift+.04,2))
  assert.ok(earwig.contact(land-.088,0)>earwig.contact(land-.088,2))
  sweep(earwig,5211,(p,sample)=>{
    const feet=contacts(earwig.stride(p)),f:{t?:number,stem?:number}={}
    for(let frame=0;frame<=768;frame++){
      f.t=frame/60
      sample(f.t,f)
      let support=0
      feet(f,({x,y,z})=>{
        const gap=y-earwig.cork(x,z,f.stem)
        assert.ok(gap>-.000002)
        if(gap<.000002)support++
      })
      if(f.t<lift-.1||f.t>land)assert.ok(support>=3)
      if(f.t>lift+.55&&f.t<land-.63)assert.equal(support,0)
    }
  })
})

test('one tooth follows the shrinking connection and carries the same leaf corner after release',()=>{
  sweep(ant,5214,(p,sample)=>{
    const f:Partial<Record<'cut'|'sag'|'x'|'dx'|'y'|'dy'|'z'|'dz'|'haulX'|'haulY'|'haulZ',number>>={}
    for(let i=Math.ceil(60*bite);i<=796;i++){
      const t=i/60
      sample(t,f)
      const x=at(p,f.cut),z=edge(p,x),y=top(x,z,f.sag)
      const gap=t<=free?Math.hypot(f.x+f.dx-x,f.y+f.dy-y,f.z+f.dz-z)
        :Math.hypot(f.x+f.dx-f.haulX,f.y+f.dy-f.haulY,f.z+f.dz-f.haulZ)
      assert.ok(gap<.00001)
    }
    assert.ok(sample(7.7,{}).lean>1.5)
  })
})

test('all twelve ant feet stay on their own side of the cut while the minim travels',()=>{
  sweep(ant,5214,(p,sample)=>{
    const large=contacts(ant.stride(p)),small=contacts(ant.stride(p,true))
    const f:{ride?:number,sag?:number}={},rider:{walk?:number,sag?:number}={}
    for(let i=0;i<=804;i++){
      sample(i/60,f)
      rider.walk=f.ride
      rider.sag=f.sag
      ant.minim(p,rider,f.sag)
      large(f,({x,y,z})=>{
        assert.ok(z<=edge(p,x)&&z>=-width(x))
        assert.ok(y>=top(x,z,f.sag)-.00001)
      })
      small(rider,({x,y,z})=>{
        assert.ok(z>=edge(p,x)&&z<=width(x))
        assert.ok(y>=top(x,z,f.sag)-.00001)
      })
    }
  })
})

test('rolling, climbing and the summit turn exchange contact between sand and sphere',()=>{
  sweep(scarab,5215,(p,sample)=>{
    const feet=contacts(stride(p)),f:Partial<Record<'bx'|'origin'|'spin'|'by',number>>={}
    let previous=Infinity
    for(let i=0;i<=828;i++){
      const t=i/60
      sample(t,f)
      assert.ok(f.bx<=previous+.000001)
      assert.ok(Math.abs(f.origin-f.bx-p.radius*f.spin)<.000001)
      previous=f.bx
      let ground=0,ball=0
      feet(f,({x,y,z},j,bones)=>{
        const gap=Math.hypot(x-f.bx,y-f.by,z)-p.radius
        assert.ok(gap>-.000001)
        if(j<2){
          assert.ok(bones[5*j+2].distanceTo(bones[5*j+4])<.00001)
          if(y-scarab.sand(x,z,f)<.000001)ground++
        }
        if(gap<.000001)ball++
      })
      if(t<sink||t>11.5)assert.ok(ground>=1&&ball>=2)
      if(t>summit&&t<descent)assert.ok(ground===0&&ball>=3)
    }
    assert.ok(Math.abs(sample(descent,{}).yaw)>6.28)
    assert.ok(scarab.motion(p,1.6)(4.38,{}).sink>scarab.motion(p,.4)(4.38,{}).sink)
  })
})

test('each paired excavation widens the passage, the lowest dactyl clears the floor',()=>{
  sweep(mole,5217,(p,sample)=>{
    const feet=contacts(mole.stride(p)),f:{t?:number,face?:number}={}
    let face=-Infinity
    for(let i=0;i<=816;i++){
      f.t=i/60
      sample(f.t,f)
      assert.ok(f.face>=face)
      face=f.face
      feet(f,({x,y,z},j,bones)=>{
        if(j<2)assert.ok(Math.abs(bones[j*5+1].distanceTo(bones[j*5+4])-length)<.00001)
        assert.ok(y>=floor(x,z)-.000002)
      })
    }
    for(const beat of mole.beats(p)){
      const closed=sample(beat,{}),spread=sample(beat+.237,{})
      assert.ok(spread.open>.97&&closed.reach>.94)
      assert.ok(spread.face>closed.face+.19)
    }
    const before=sample(hit-.02,{}),after=sample(hit+.166,{})
    assert.ok(after.fall>0&&after.bow!==before.bow&&after.load!==before.load)
  })
})
