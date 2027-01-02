import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {flesh} from '../src/core/geometry/flesh.js'
import {cameraOf,runtimeOf} from '../src/core/registry.js'
import {HZ,FINGERS,fly} from '../src/packs/dragons/flight.js'
import {SCALE,plan} from '../src/packs/dragons/plan.js'
import {acted,roll,wings} from '../src/packs/dragons/acting.js'
import {breathOf} from '../src/packs/dragons/breath.js'
import {SEAM,bones,hornOf,lengths,rest,skinOf} from '../src/packs/dragons/rig.js'
import {SPIN,STORM} from '../src/packs/dragons/timing.js'

const ID=5065,{render}=runtimeOf('dragon'),{take,slams,leaves,opens,spits,widens,spent,lands,roars,leaps}=STORM
const stateOf=patch=>({...defaultState(ID),...patch}),v=()=>new Vector3()
const seeds=Array.from({length:40},(_,i)=>i*7919+3)
function built(state){
  const root=new Group(),tick=render(root,state),meshes=[]
  tick(state.duration*.7,0,0)
  root.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  const copies=m=>m.geometry.instanceCount<1e9?m.geometry.instanceCount??1:1
  const out={draws:meshes.length,names:meshes.map(m=>m.name),vertices:meshes.reduce((n,m)=>n+m.geometry.attributes.position.count*copies(m),0),
    print:JSON.stringify(meshes.map(m=>[m.name,copies(m),...['seat','trait'].map(k=>m.geometry.attributes[k]?Array.from(m.geometry.attributes[k].array.slice(0,200),(x:number)=>+x.toFixed(4)).join():'')])),picture:root.userData.picture}
  tick.dispose()
  return out
}
// Corners of a mesh that share a place count as one.
function open(geometry){
  const p=geometry.attributes.position,index=geometry.index.array,edges=new Map()
  let volume=0
  for(let i=0;i<index.length;i+=3){
    const [a,b,c]=[index[i],index[i+1],index[i+2]],A=v().fromBufferAttribute(p,a),B=v().fromBufferAttribute(p,b),C=v().fromBufferAttribute(p,c)
    volume+=A.dot(B.cross(C))/6
    for(const [x,y] of [[a,b],[b,c],[c,a]]){const key=Math.min(x,y)+'_'+Math.max(x,y);edges.set(key,(edges.get(key)??0)+(x<y?1:-1))}
  }
  const loose=[...edges].filter(([,n])=>n).map(([key])=>v().fromBufferAttribute(p,+key.split('_')[0]))
  return {open:loose.length,loose,volume}
}

test('flesh melts round cones into one closed body that keeps its bones',()=>{
  const body=flesh([{a:[0,0,0],b:[0,0,2],ra:.5,rb:.3,bone:0},{a:[0,0,1.6],b:[0,1.2,2.2],ra:.3,rb:.15,bone:1}],{size:.09,soft:.2,box:[[-.8,-.8,-.8],[.8,1.6,2.8]]}),{open:gaps,volume}=open(body)
  assert.equal(gaps,0,gaps+' open edges')
  assert.ok(volume>.8&&volume<2.2,'volume '+volume)
  const {bone,weight,normal}=body.attributes
  for(let i=0;i<weight.count;i++){
    assert.ok(Math.abs(weight.getX(i)+weight.getY(i)+weight.getZ(i)-1)<1e-3)
    assert.ok(bone.getX(i)<2)
    assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-3)
  }
})

test('the body is one mass on every level of detail and is laid out once',()=>{
  const size=[0,1,2].map(level=>{
    const parts=skinOf(level)
    assert.equal(skinOf(level),parts);assert.equal(hornOf(level),hornOf(level))
    // The hide ends inside of the head: only there it may be open.
    parts.forEach(g=>open(g).loose.forEach(({z})=>assert.ok(Math.abs(z-SEAM)<.45,`level ${level}: a hole at ${z.toFixed(2)}`)))
    return parts.reduce((n,g)=>n+g.attributes.position.count,0)+hornOf(level).attributes.position.count
  })
  assert.ok(size[0]<78000&&size[1]<size[0]*.55&&size[2]<size[1]*.5,size.join())
})

test('few draws, real levels of detail, a seed that decides',()=>{
  const near=built(stateOf({lod:0})),far=built(stateOf({lod:2}))
  assert.ok(near.draws<=27,near.draws+' draws: '+near.names.join(', '))
  assert.ok(near.vertices<310000,near.vertices+' vertices')
  assert.ok(far.vertices<near.vertices*.3,far.vertices+' of '+near.vertices)
  assert.equal(built(stateOf({lod:0})).print,near.print,'the same seed builds the same take')
  assert.equal(new Set(seeds.slice(0,6).map(seed=>built(stateOf({lod:2,seed})).print)).size,6)
  assert.equal(new Set(seeds.map(seed=>{const {side,wide}=plan(seed);return side*wide})).size,6,'two sides, three widths of the turn')
})

test('it flies with weight: bones keep their length, nothing jumps',()=>{
  for(const side of [1,-1]){
    const f=fly({side,wide:1.14}),a=v(),b=v()
    for(let t=0;t<take-.1;t+=.05)for(const w of [0,1]){
      assert.ok(Math.abs(f.joint(w,0,t,a).distanceTo(f.joint(w,1,t,b))/lengths.upper-1)<.12,'arm at '+t.toFixed(2))
      assert.ok(Math.abs(f.joint(w,1,t,a).distanceTo(f.joint(w,2,t,b))/lengths.lower-1)<.14,'forearm at '+t.toFixed(2))
      FINGERS.forEach((long,k)=>{const span=f.joint(w,2,t,a).distanceTo(f.joint(w,7+k,t,b));assert.ok(span>long*.45&&span<long*1.08,`finger ${k} at ${t.toFixed(2)}: ${span.toFixed(2)} of ${long}`)})
    }
    // The speed of the trunk changes from frame to frame like that of a body.
    // Only the ground may stop it at once.
    const at=[0,1,2].map(()=>v()),chest=rest[bones.indexOf('chest')]
    for(let i=2;i<f.count-2;i++){
      const t=i/HZ;[-1,0,1].forEach((d,j)=>f.point('chest',at[j].set(...chest as [number,number,number]),t+d/HZ,at[j]))
      const turn=at[0].add(at[2]).addScaledVector(at[1],-2).length()*HZ
      assert.ok(turn<(Math.abs(t-slams)<.25?9:4),`chest at ${t.toFixed(2)}: ${turn.toFixed(1)} m/s in one frame`)
    }
  }
})

test('it falls, turns once around itself without a jerk and only then opens its wings',()=>{
  const [from,to]=SPIN,step=1/60,whole=roll(to)-roll(from)
  assert.ok(Math.abs(whole-2*Math.PI)<.01,'one whole turn')
  let last=0,most=0
  for(let t=from;t<to;t+=step){
    const speed=(roll(t+step)-roll(t))/step
    assert.ok(speed>-.01,'it never turns back')
    most=Math.max(most,Math.abs(speed-last)/step);last=speed
  }
  assert.ok(most<20,'the turn speeds up by '+most.toFixed(1))
  // The end of the turn, when it is hardly to be seen any more, runs into the opening.
  for(let t=from+.1;t<to-.16;t+=.05)assert.ok(wings.fold(t)>.9,'folded at '+t.toFixed(2))
  assert.ok(opens>=to&&wings.fold(opens+.2)<.1)
  assert.ok(acted(from)===0&&acted(lands)===1)
})

test('the breath is a needle first and then a river',()=>{
  assert.equal(breathOf(spits-.01),0)
  assert.ok(breathOf(widens-.04)<.35&&breathOf(widens+.08)>1.4&&breathOf(spent-.1)>1)
  assert.equal(breathOf(spent+.3),0)
})

test('it stands on the ground and never sinks into it',()=>{
  const f=fly({}),p=v()
  for(let t=slams+.3;t<leaps-.1;t+=.1)for(const paw of ['forepawL','forepawR','hindpawL','hindpawR']){
    f.point(paw,p.set(...rest[bones.indexOf(paw)] as [number,number,number]),t,p)
    assert.ok(p.y>-.05&&p.y<.75,`${paw} at ${t.toFixed(1)}: ${p.y.toFixed(2)}`)
  }
  for(let t=0;t<take;t+=.1)for(const w of [0,1])for(let j=0;j<11;j++)assert.ok(f.joint(w,j,t,p).y>-.12,`joint ${j} at ${t.toFixed(1)}: ${p.y.toFixed(2)}`)
})

test('the camera stays over the ground and keeps the dragon in the picture',()=>{
  const {frame}=cameraOf({kind:'dragon'})
  for(const seed of seeds.slice(0,8)){
    const s=stateOf({seed,viewMode:'cinema'}),{side,wide}=plan(seed),f=fly({side,wide,scale:SCALE})
    for(let i=0;i<=100;i++){
      const t=i/100*take,{eye,aim,lens}=frame(s,i/100),to=v().set(...aim as [number,number,number]).sub(v().set(...eye as [number,number,number])),body=f.point('chest',v().set(...rest[bones.indexOf('chest')] as [number,number,number]),t,v()).multiplyScalar(SCALE).sub(v().set(...eye as [number,number,number]))
      assert.ok(eye[1]>1.5,'eye at '+t.toFixed(1)+': '+eye[1])
      assert.ok(to.angleTo(body)<lens*Math.PI/360*1.05,`seed ${seed} at ${t.toFixed(1)}: ${(to.angleTo(body)*57.3).toFixed(0)}° off`)
    }
  }
})

test('the place answers the blow and the breath',()=>{
  const root=new Group(),s=stateOf({lod:2}),tick=render(root,s),at=t=>{tick(t/take*s.duration,0,0);return {...root.userData.picture,light:root.userData.light?.intensity??0}}
  assert.ok(at(slams-.12).hush>.4&&at(slams+.1).hush<.1)
  assert.ok(at(slams+.03).shaft>.2)
  assert.ok(at(widens+.4).light>250&&at(widens-.06).hush>.5&&at(widens+.2).hush<.1)
  assert.ok(at(spent+.05).shaft>.2,'the ball goes off')
  assert.ok(leaves<opens&&opens<spits&&spits<spent&&spent<slams&&slams<roars&&roars<leaps)
  tick.dispose()
})
