import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {combatConfig,planCombat} from '../src/combat/plan.js'
import {combatCatalog} from '../src/combat/catalog.js'
import {createCombat} from '../src/combat/runtime.js'
import {createSlots,live,strikeOf} from '../src/combat/strike/slots.js'
import {natures} from '../src/combat/strike/natures/index.js'
import {strikeMarks,strikePost} from '../src/combat/strike/post.js'
import {tremor} from '../src/combat/strike/kick.js'

const layers=group=>{
  const found=[]
  group.getObjectByName('Strikes').traverse(o=>{if(o.isMesh)found.push(o)})
  return found
}

test('every element owns its paths, its mark and its flash, and no two share them',()=>{
  const seen=new Map()
  for(const [name,n] of Object.entries(natures)){
    assert.ok(n.picture,name+' answers in the picture')
    for(const [part,code] of [['spikes',n.spikes.place],['embers',n.embers.path],['scar',n.scar.mark]]){
      assert.ok(code?.includes('{'),`${name} has ${part}`)
      assert.ok(!seen.has(part+code),`${name} and ${seen.get(part+code)} share ${part}`)
      seen.set(part+code,name)
    }
  }
  assert.deepEqual(Object.keys(natures).sort(),['eclipse','fire','ice','light','lunar','wind'])
})

test('all hits of an attack share one batch per layer, on every element and quality',()=>{
  for(const skin of Object.keys(natures)){
    const count={}
    for(const compact of [false,true]){
      const take=createCombat({type:'lightning',variant:'thunder',skin,compact,defenses:['hit','ward','hit'],enemies:3})
      const meshes=layers(take.group)
      assert.ok(meshes.length<=9,`${skin} draws ${meshes.length} layers`)
      count[compact]=meshes.reduce((n,m)=>n+(m.geometry.instanceCount??1)*(m.geometry.index?.count??m.geometry.attributes.position.count),0)
      take.dispose()
    }
    assert.ok(count.true<count.false*.62,`${skin}: the light variant keeps ${(count.true/count.false).toFixed(2)}`)
  }
})

test('a strike is a function of time: seeking back gives the same slots',()=>{
  const c=combatConfig(combatCatalog.find(e=>e.id==='volley-rain').config),plan=planCombat(c)
  for(const e of plan.events)e.end??=new T.Vector3(e.id,1,2),e.heading??=new T.Vector3(1,0,0)
  const slots=createSlots(c,plan),read=()=>JSON.stringify(slots.uniforms.uPoint.value.map((p,k)=>p.w<0?null:[p,slots.uniforms.uCast.value[k]]))
  const middle=plan.events[3].contact+.2
  slots.update(middle)
  const first=read()
  assert.ok(slots.active.length>0&&slots.active.length<=live)
  slots.update(plan.duration);slots.update(0);slots.update(middle)
  assert.equal(read(),first)
})

test('power and seed change the reach, and even a quick hit is larger than the person',()=>{
  const event={seed:5,defense:'hit'},reach=power=>strikeOf(event,combatConfig({type:'orb',power})).reach
  const steps=['quick','normal','heavy','ultimate'].map(reach)
  for(let i=1;i<steps.length;i++)assert.ok(steps[i]>steps[i-1])
  assert.ok(steps[0]>2)
  const c=combatConfig({type:'orb'}),sizes=new Set([1,2,3,4,5].map(seed=>strikeOf({...event,seed},c).reach.toFixed(3)))
  assert.ok(sizes.size>3)
})

test('drawn frames belong to a heavy eclipse, at most one pair in a second',()=>{
  const point=new T.Vector3(),strikes=[1,1.3,1.6,2.3].map(contact=>({mode:0,e:{contact,end:point,heading:point}}))
  for(const [skin,nature] of Object.entries(natures))for(const power of ['quick','normal','heavy','ultimate']){
    const marks=strikeMarks({type:'orb',power},strikes,nature),drawn=marks.filter(m=>m.drawn)
    if(skin!=='eclipse'||power==='quick'||power==='normal'){assert.equal(drawn.length,0);continue}
    assert.deepEqual(drawn.map(m=>+(m.at-nature.delay).toFixed(3)),[1,2.3])
    const post=strikePost(marks,nature)
    assert.equal(post(1+nature.delay+.02).impactInk,1)
    assert.equal(post(1+nature.delay+.1).impactInk,0)
  }
})

test('the light sinks before a blow and comes back after it',()=>{
  const point=new T.Vector3(),strikes=[{mode:0,e:{contact:2,end:point,heading:point}}]
  for(const nature of Object.values(natures)){
    const post=strikePost(strikeMarks({type:'orb',power:'heavy'},strikes,nature),nature)
    assert.equal(post(1),null)
    assert.ok(post(1.99+(nature.delay??0)).exposureBoost<.97)
    assert.ok(post(2.6+(nature.delay??0)).exposureBoost>.99)
    assert.equal(post(4),null)
  }
})

test('a strike on a shield opens in front of it and leaves the light to it',()=>{
  const heading=new T.Vector3(1,0,0),front=new T.Vector3(-1,0,0),end=new T.Vector3(0,1,0)
  const c=combatConfig({type:'orb'}),base={id:0,seed:3,contact:1,hold:0,heading,end}
  const at=event=>{
    const slots=createSlots(c,{events:[{...base,...event}]})
    slots.update(1.1)
    return {x:slots.uniforms.uPoint.value[0].x,way:slots.uniforms.uAxis.value[0].x,share:slots.uniforms.uShare.value[0]}
  }
  const body=at({defense:'hit'}),holds=at({defense:'ward'}),breaks=at({defense:'shatter',barrier:{breaks:true,normal:front}})
  assert.equal(body.x,0)
  for(const guarded of [holds,breaks]){
    assert.ok(guarded.x<-.2,'on the side of whoever struck')
    assert.equal(guarded.way,1)
    assert.ok(guarded.share<body.share)
  }
})

test('a dash draws its element behind the runner, a teleport or standing still does not',()=>{
  const trail=config=>{
    const take=createCombat({type:'slash',variant:'chain',skin:'fire',enemies:1,defenses:['hit'],...config})
    const root=take.group.getObjectByName('Spell stride'),beat=take.plan.beats[0]
    take.update((beat.start+beat.ready)/2)
    const seen=!!root?.visible
    take.update(take.plan.duration)
    const after=!!root?.visible
    take.dispose()
    return [seen,after]
  }
  assert.deepEqual(trail({motion:'dash'}),[true,false])
  assert.deepEqual(trail({motion:'teleport'}),[false,false])
})

test('the place goes dark for a spell without a flicker, deeper for a stronger one',()=>{
  const point=new T.Vector3(),strikes=[{mode:0,e:{launch:1.6,contact:2,hold:.8,end:point,heading:point}}]
  let before=0
  for(const power of ['quick','normal','heavy','ultimate']){
    const post=strikePost(strikeMarks({type:'beam',power},strikes,natures.fire),natures.fire),at=t=>post(t)?.hush??0
    assert.equal(at(1),0)
    assert.ok(at(1.99)>before+.1,power+' is darker than the one below it')
    before=at(1.99)
    assert.ok(at(2.07)<at(1.99)*.62,'the blow lights the place up')
    assert.ok(at(2.7)>at(2.07),'and the beam takes the light again')
    assert.equal(at(4.2),0)
    for(let t=1;t<4.3;t+=1/60){
      const step=Math.abs(at(t+1/60)-at(t))
      assert.ok(step<(t>1.97&&t<2.05?.4:.075),`${power} jumps by ${step.toFixed(3)} at ${t.toFixed(2)}`)
    }
  }
})

test('the ground trembles as long as a beam pushes, and then it stops',()=>{
  assert.ok(tremor(0,1)>.9)
  assert.ok(tremor(.8,1)>.3&&tremor(.8,0)<.05)
  assert.ok(tremor(1.4,1)<.02)
})

test('a beam is a needle first, and its whole width arrives with the blow',()=>{
  const take=createCombat({type:'beam',variant:'channel',skin:'fire',power:'ultimate',enemies:1,defenses:['hit'],count:1})
  const [e]=take.plan.events,shaft=take.group.getObjectByName('Beam shaft').material.uniforms
  const at=t=>{take.update(t);return {front:shaft.uWide.value[0].x,girth:shaft.uFrom.value[0].w,far:shaft.uFrom.value[0]&&Math.hypot(...['x','y','z'].map(k=>shaft.uTo.value[0][k]-shaft.uFrom.value[0][k]))}}
  const flight=e.contact-e.launch,thin=at(e.launch+flight*.43),late=at(e.contact-.004),blow=at(e.contact+.1)
  assert.ok(thin.front<.05,'nothing but the needle is out')
  assert.ok(Math.abs(late.front-late.far)<late.far*.06,'the wide front is there')
  assert.ok(late.girth>1,'thicker than the one who casts it')
  assert.ok(blow.girth>late.girth*1.2,'and it swells when it hits')
  take.dispose()
})
