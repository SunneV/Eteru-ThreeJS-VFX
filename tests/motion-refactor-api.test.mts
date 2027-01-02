import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {createCombat} from '../src/combat/runtime.js'
import {createAngelStrike,bindAngelStrike} from '../src/combat/angelStrike.js'
import {createAngelWings,bindAngelWings} from '../src/combat/angelWings.js'
import {createBarrierOverlay,bindBarrierOverlay} from '../src/combat/barrierOverlay.js'
import {barrierCatalog} from '../src/combat/barrierCatalog.js'
import {mistForces,bindMistForces,wakeSamples} from '../src/combat/mistForces.js'

function encounter(t,recipe){
  const fx=createCombat({seed:71,compact:true,count:1,enemies:1,...recipe})
  t.after(()=>fx.dispose())
  return fx
}

const palette=config=>config.colors.map(c=>new T.Color(c))
const wingBuffers=rig=>rig.roots.map(root=>root.children[0].instanceMatrix.array)

test('a caller keeps its wing sample while the renderer reuses an isolated clock per rig',t=>{
  const fx=encounter(t,{type:'special'})
  const group=new T.Group(),colors=palette(JSON.parse(fx.previewKey))
  t.after(()=>disposeTree(group))
  const options={wingSpan:1,wingPitch:29,wingMotion:'falcon'}
  const viewer=createAngelWings(group,colors,true),render=bindAngelWings(group,colors,true,options)
  assert.equal(viewer.update.length,4)
  const beat=fx.plan.beats[0],power=fx.plan.config.power
  const pose=time=>{
    fx.cast.update(time)
    const back=fx.cast.hero.backFrame()
    const sample=viewer.update(time,beat,back,power,options.wingSpan,options.wingMotion,options.wingPitch)
    const clock=render.update(time,beat,back,power)
    assert.deepEqual(clock,sample)
    assert.deepEqual(wingBuffers(viewer),wingBuffers(render))
    return {sample,clock}
  }
  const first=pose(beat.angel.hover),snapshot={...first.sample}
  options.wingMotion='flutter';options.wingSpan=1.36;options.wingPitch=42
  for(const time of [beat.angel.hover,beat.angel.contact,beat.ready,beat.angel.hover]){
    const next=pose(time)
    assert.equal(first.clock,next.clock)
    assert.notEqual(first.sample,next.sample)
    assert.deepEqual(first.sample,snapshot)
  }
})

test('the original angel strike factory still produces the complete contact and camera sequence',t=>{
  assert.equal(createAngelStrike.length,7)
  const fx=encounter(t,{type:'special'})
  const {plan,cast}=fx,config=JSON.parse(fx.previewKey),colors=palette(config)
  const beat=plan.beats[0],event=plan.events[0]
  function setup(named){
    const group=new T.Group(),emissions=[],lights=[]
    const emit=(p,v,w,h,c,glow)=>emissions.push([...p,...v,w,h,c.getHex(),glow])
    const light=(p,strength,color,radius)=>lights.push([...p,strength,color,radius])
    const rig=named?bindAngelStrike({group,colors,c:config,plan,cast,emit,light}):
      createAngelStrike(group,colors,config,plan,cast,emit,light)
    t.after(()=>{rig.dispose();disposeTree(group)})
    return time=>{
      cast.update(time)
      emissions.length=lights.length=0
      rig.update(time,beat,event,true)
      return {lights,emissions,post:rig.post(),wings:wingBuffers(rig),
        camera:rig.camera(time,{mode:'cinema',width:1,height:1},1.6)}
    }
  }
  const standalone=setup(false),bound=setup(true)
  for(const time of [0,beat.angel.hover,event.contact+.18,event.contact,beat.ready]){
    assert.deepEqual(standalone(time),bound(time))
  }
})

test('ward projection preserves optional contact defaults and hidden states for both surface types',()=>{
  const center=new T.Vector3(-3,1.3,-1),normal=new T.Vector3(1,.17,.22).normalize()
  const point=center.clone().add(new T.Vector3(.05,-.2,.25))
  for(const native of [true,false]){
    const {id}=barrierCatalog.find(item=>Boolean(item.native)===native)
    const a=new T.Group(),b=new T.Group()
    const old=createBarrierOverlay(a,id),next=bindBarrierOverlay(b,id)
    try{
      assert.equal(old.update.length,4)
      for(const contact of [{},{point},{point,age:.14},{point,age:.5,gain:0},{gain:.42},{point,age:.14,gain:.81}]){
        const args=[.93,center,normal,1.13]
        old.update(...args as [number,number[],number[],number],contact.point,contact.age,contact.gain)
        next.update(...args as [number,number[],number[],number],contact)
        assert.equal(a.children[0].visible,b.children[0].visible)
        if(!a.children[0].visible)continue
        const frame=root=>{
          const u=root.children.find(child=>child.visible).material.uniforms
          return [root.position.toArray(),root.quaternion.toArray(),root.scale.toArray(),
            (u.site??u.hitA??u.contact).value.toArray(),(u.hit??u.phaseA??u.age).value]
        }
        assert.deepEqual(frame(a.children[0]),frame(b.children[0]))
      }
    }finally{old.dispose();next.dispose()}
  }
})

test('mist samples keep positional arity and independent wave payloads outside the reusable GPU records',t=>{
  const fx=encounter(t,{type:'volley',variant:'rain',shots:24,enemies:4,defenses:['hit','evade']})
  const ext=[],gpu=[],waves=[],sizes=new Set(),motionRecords=new Set(),profiles=new Set(),fronts=new Set()
  const capture=([a,b,r,v,push,spin,clear,heat,reach,pulse]:[number[],number[],number,number[],number,number,number,number,number,object?])=>
    [...a,...b,r,...v,push,spin,clear,heat,reach,pulse&&{...pulse}]
  const sampler=mistForces(fx.plan,fx.cast,(...args)=>{
    sizes.add(args.length)
    const pulse=args[9]
    if(pulse?.band)waves.push(pulse)
    else if(pulse)assert.ok(wakeSamples.includes(pulse))
    ext.push(capture(args as Parameters<typeof capture>[0]))
  })
  const writer=bindMistForces(fx.plan,fx.cast,(a,b,motion,shape,front)=>{
    motionRecords.add(motion);profiles.add(shape)
    if(front?.band)fronts.add(front)
    gpu.push(capture([a,b,shape.radius,motion.velocity,motion.push,motion.spin,shape.clear,shape.heat,shape.reach,front]))
  })
  const shot=fx.plan.events[0],dt=1/60
  for(const time of [shot.launch+.09,shot.contact+.08,shot.contact+.11,shot.launch+.09]){
    for(const input of [sampler,writer]){
      input.reset(time-dt)
      input.step(time,dt)
    }
  }
  assert.deepEqual(ext,gpu)
  assert.deepEqual(sizes,new Set([9,10]))
  assert.ok(waves.length>1)
  assert.equal(new Set(waves).size,waves.length)
  assert.deepEqual([motionRecords.size,profiles.size,fronts.size],[1,1,1])
})
