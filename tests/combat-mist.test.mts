import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {variants,planCombat} from '../src/combat/plan.js'
import {combatLink,readCombat} from '../src/combat/links.js'
import {createCombat} from '../src/combat/runtime.js'
import {mistForces} from '../src/combat/mistForces.js'
import {mistHeight} from '../src/combat/mist.js'
import {mistObstacles} from '../src/combat/mistObstacles.js'
import {mistSettings} from '../src/combat/mistSettings.js'

const recipe={type:'slash',motion:'dash',count:3,seed:179,enemies:1,defenses:['hit']}
function impulses(t,options,offset=.13){
  const fx=createCombat({...recipe,count:1,...options})
  t.after(()=>fx.dispose())
  const event=fx.plan.events[0],waves=[]
  const input=mistForces(fx.plan,fx.cast,(a,b,r,v,push,spin,clear,heat,reach,{band,bias,seed}:{band?:number,bias?:number,seed?:number}={})=>{
    assert.ok([...a,...b,...v,r,push,spin,clear,heat,reach].every(Number.isFinite))
    if(band)waves.push({r,push,spin,heat,bias,seed,along:v.dot(event.heading)})
  })
  const at=event.contact+offset
  input.reset(at-1/30)
  input.step(at,1/30)
  return waves.find(x=>x.seed===event.id)
}

test('low layers keep their spacing and the upper samples spread out smoothly',()=>{
  const heights=Array.from({length:8},(_,i)=>Math.round(mistHeight(i)*1000))
  assert.deepEqual(heights,[135,405,675,965,1295,1665,2075,2525])
})

test('links preserve the mist controls without changing the combat plan',()=>{
  const input={...recipe,mistHeight:130,mistGlow:0,mistDensity:125,mistGust:83}
  const parsed=readCombat(new URLSearchParams(combatLink(input)))
  assert.deepEqual(mistSettings(parsed),mistSettings(input))
  assert.deepEqual(planCombat(parsed),planCombat(recipe))
  assert.deepEqual(mistSettings({mistDensity:-1,mistHeight:0,mistGlow:9999,mistGust:NaN}),
    {mist:true,mistDensity:0,mistHeight:40,mistGlow:200,mistGust:100})
})

test('mist is a view option and cannot change a seeded attack',()=>{
  for(const mist of [true,false]){
    const link=combatLink({...recipe,mist})
    assert.equal(readCombat(new URLSearchParams(link)).mist,mist)
    assert.deepEqual(planCombat({...recipe,mist}),planCombat(recipe))
  }
  assert.equal(readCombat(new URLSearchParams('mist=0')).mist,false)
})

test('each attack variant emits a finite, distinct impulse at the point of contact',t=>{
  for(const [type,choices] of Object.entries(variants)){
    const strengths=new Set()
    for(const variant of Object.keys(choices)){
      const wave=impulses(t,{type,variant})
      assert.ok(wave?.r>0&&wave.heat>0&&wave.push>0,type+' '+variant)
      strengths.add(wave.push)
    }
    assert.equal(strengths.size,Object.keys(choices).length,type)
  }
})

test('blast travels outward, responds to force, reflects off a guard and misses an evading target',t=>{
  const hit=impulses(t,{force:180})
  assert.ok(hit.r>impulses(t,{force:180},.04).r)
  assert.ok(hit.push>impulses(t,{force:30}).push)
  assert.ok(hit.along>0)
  assert.ok(impulses(t,{defenses:['guard']}).along<0)
  assert.equal(impulses(t,{defenses:['evade']}),undefined)
  assert.equal(impulses(t,{type:'meteor',variant:'fall'}).bias,0)
})

test('an airborne bolt sweeps the physical flight segment before impact',t=>{
  const fx=createCombat({...recipe,type:'crossbow'})
  t.after(()=>fx.dispose())
  const e=fx.plan.events[0],at=(e.launch+e.contact)*.5
  const trail=[]
  const input=mistForces(fx.plan,fx.cast,(a,b,r,v,push,spin,clear,heat,reach,{band}:{band?:number}={})=>{
    if(!band&&heat>0&&a.y>.9)trail.push([a.distanceTo(b),v.dot(e.heading)])
  })
  input.reset(at-1/30)
  input.step(at,1/30)
  assert.ok(trail.some(([distance,dot])=>distance>0&&dot>0))
})

test('body, shield and barrier masks track the pose and the breaking beam hold',t=>{
  for(const defense of ['guard','ward','shatter','fracture','hit']){
    const fx=createCombat({...recipe,type:'beam',power:'heavy',count:1,defenses:[defense]})
    t.after(()=>fx.dispose())
    const mask=mistObstacles(fx.plan,fx.cast)
    const {normals,solidCount}=mask.uniforms
    const {contact,hold}=fx.plan.events[0]
    const kinds=time=>{
      fx.cast.update(time)
      mask.update(time,1/60)
      return normals.value.slice(0,solidCount.value).map(n=>n.w)
    }
    assert.deepEqual(kinds(contact+hold/2),defense==='hit'?[0,0]:[0,0,1],defense)
    if(['shatter','fracture'].includes(defense))assert.deepEqual(kinds(contact+hold+.01),[0,0])
  }
})

test('a dodged bolt keeps stirring air beyond the target until it fades',t=>{
  const fx=createCombat({...recipe,type:'crossbow',count:1,defenses:['evade']})
  t.after(()=>fx.dispose())
  const e=fx.plan.events[0],distances=[]
  const input=mistForces(fx.plan,fx.cast,(a,b,r,v,push,spin,clear,heat,reach,{band}:{band?:number}={})=>{
    if(!band&&heat>0&&a.y>.9)distances.push(b.clone().sub(e.end).dot(e.heading))
  })
  input.reset(e.contact)
  input.step(e.contact+.14,1/60)
  assert.ok(distances.some(d=>d>1.5))
})

test('late enable, seek, redraw and teardown use real checkpoints and release every flow target',t=>{
  const fx=createCombat({...recipe,mist:false})
  t.after(()=>fx.dispose())
  fx.attachRenderer({extensions:{has:()=>false}},'auto')
  assert.equal(fx.mistSupported,false)
  const targets=new Set(),released=new Set(),calls=[]
  const renderer={
    extensions:{has:()=>true},capabilities:{maxTextureSize:2048},shadowMap:{needsUpdate:true},
    getRenderTarget(){return this.rt??null},
    setRenderTarget(rt){this.rt=rt},
    getClearAlpha:()=>.6,getClearColor:out=>out.copy(new Color(0x776655)),
    autoClear:true,clear(){},setClearColor(){},
    render(mesh){
      const rt=this.rt
      if(!targets.has(rt)){
        targets.add(rt)
        rt.addEventListener('dispose',()=>released.add(rt))
      }
      assert.ok(rt.height<=2048)
      const u=mesh.material.uniforms
      if(mesh.geometry.isInstancedBufferGeometry){
        assert.ok(mesh.geometry.instanceCount<=mesh.geometry.attributes.motion.count)
        calls.push(u.clock.value)
      }else if(mesh.material.fragmentShader.includes('gl_FragColor=readCell(cell());')){
        assert.ok(u.field.value?.isTexture,'restore requires an initialized snapshot')
      }
    }
  } satisfies ThisType<{rt?:import('three').WebGLRenderTarget}>
  fx.attachRenderer(renderer,'ultra')
  fx.update(1.7)
  const point=fx.cast.hero.point('weapon_tip')
  assert.equal(fx.atmosphere,undefined)
  fx.setMist(true)
  fx.update(1.7)
  assert.equal(calls.length,102)
  assert.deepEqual(fx.cast.hero.point('weapon_tip'),point)
  assert.equal(renderer.autoClear,true)
  assert.equal(renderer.getRenderTarget(),null)
  fx.update(1.7)
  assert.equal(calls.length,102)
  fx.update(1.2)
  assert.equal(calls.length,114)
  fx.setMist(true,{mistGlow:50})
  fx.update(1.2)
  assert.equal(calls.length,114,'optical changes reuse the flow')
  fx.setMist(true,{mistGust:150})
  fx.update(1.2)
  assert.equal(calls.length,186,'a new force replays the flow to the same time')
  const previous=fx.atmosphere,allocated=targets.size
  const next=createCombat({...recipe,type:'crossbow',variant:'burst',count:1})
  t.after(()=>next.dispose())
  next.attachRenderer(renderer,'ultra',fx)
  assert.equal(fx.atmosphere,undefined)
  assert.equal(next.atmosphere,previous)
  next.update(1.2)
  assert.equal(calls.length,258,'switching must replay from zero, ignoring the previous checkpoint')
  assert.equal(targets.size,allocated,'the new flight reuses targets and checkpoints')
  next.setMist(false)
  assert.equal(next.atmosphere,undefined)
  assert.equal(released.size,targets.size)
})
