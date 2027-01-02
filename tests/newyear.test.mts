import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {byId} from '../src/catalog/collection.js'
import {disposeTree} from '../src/core/dispose.js'
import {cameraOf,controlsOf,runtimeOf} from '../src/core/registry.js'
import {common,editorTerms} from '../src/i18n/en/index.js'
import {languages as tongues} from '../src/i18n/languages.js'
import * as clock from '../src/packs/wonders/midnight/clock.js'
import * as rocket from '../src/packs/wonders/midnight/rocket.js'
import * as year from '../src/packs/wonders/midnight/year.js'
import {CLOCK,HIGH,TICKS,tickAt,WISH,YEAR} from '../src/packs/wonders/midnight/timing.js'
import {greetings,languageIn,languages,wishOf} from '../src/packs/wonders/midnight/words.js'
import {countries} from '../src/shared/flags/countries.js'

// Each part of the show with its marks in seconds: the last one is the blow.
const show=[
  {id:4963,kind:'midnight',part:clock,when:CLOCK,hits:[tickAt(TICKS),CLOCK.blow]},
  {id:4964,kind:'wish',part:rocket,when:WISH,hits:[WISH.blow]},
  {id:4965,kind:'yearfire',part:year,when:YEAR,hits:[YEAR.light,YEAR.blow]}
]
const seeds=Array.from({length:180},(_,i)=>i*7919+3),stateOf=(id,patch?)=>({...defaultState(id),...patch})
const copies=g=>g.instanceCount<1e9?g.instanceCount??1:1
const total=(meshes,of)=>meshes.reduce((n,m)=>n+of(m),0)
function built(state){
  const root=new Group(),tick=runtimeOf(state.kind).render(root,state),meshes=[]
  tick(state.duration*.3,0,0)
  root.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  return {root,tick,meshes,free(){tick.dispose();disposeTree(root)}}
}
// Everything the script hands to the shaders at a moment.
const plain=v=>typeof v==='number'?+v.toFixed(5):ArrayBuffer.isView(v)||Array.isArray(v)?Array.from(v as ArrayLike<unknown>,plain):v?.isTexture?'texture':v?.toArray?v.toArray().map(plain):null
const inputs=({root,meshes})=>JSON.stringify([root.userData.light,meshes.map(m=>Object.entries<import('three').IUniform>(m.material.uniforms??{}).map(([k,u])=>[k,plain(u.value)]))])

test('the three parts of the show keep their numbers, and their blows fall on the moments of the show',()=>{
  assert.equal(TICKS,12)
  assert.ok(Math.abs(tickAt(TICKS)-CLOCK.strike)<1e-9&&CLOCK.blow-CLOCK.strike>1.5,'the clock holds its breath before it breaks')
  assert.ok(WISH.written>WISH.blow&&WISH.fall-WISH.written>.8,'the letters stand long enough to be read')
  for(const {id,kind,when,hits} of show){
    const entry=byId.get(id),{contacts,phases,duration}=entry
    assert.deepEqual([entry.kind,duration,entry.loop],[kind,when.last,false])
    assert.deepEqual(contacts.map(c=>c.type),hits.map(()=>'impact'))
    contacts.forEach((c,i)=>assert.ok(Math.abs(c.at*duration-hits[i])<.002,entry.short+' '+c.at*duration))
    assert.equal(contacts.at(-1).power,1,entry.short+' ends in its strongest blow')
    assert.ok(phases[0][0]===0&&phases.every((p,i)=>!i||p[0]>phases[i-1][0])&&phases.at(-1)[0]<1,entry.short)
    assert.ok(Math.abs(phases.find(p=>p[1]==='Impact')[0]*duration-when.blow)<.002,entry.short)
  }
})

test('the greeting is written in the sixteen languages of the studio, in the order of its menu, and for two more countries',()=>{
  assert.deepEqual(languages,tongues.map(l=>l.code))
  assert.equal(languages.length,16)
  assert.deepEqual(greetings,[...languages,'us','br'])
  // The countries of the greetings come first in the list of flags, the rest of Europe after them.
  assert.deepEqual([...greetings].sort(),countries.slice(0,18).sort(),'every greeting has a flag')
  const pages=new Set()
  for(const code of greetings){
    const {places,wide,high}=wishOf(code)
    assert.ok(places.length>=150&&places.length<=600,code+' has '+places.length+' places')
    assert.ok(places.every(p=>p.length===3&&p.every(Number.isFinite)),code)
    assert.ok(places.every(([x,y,way])=>Math.abs(x)<=wide/2+1e-9&&Math.abs(y)<=high/2+1e-9&&way>=0&&way<=Math.PI),code)
    // One line of text is one high, and a greeting has one or two of them.
    assert.ok(wide>1.5&&wide<8&&high>.7&&high<2.6,code+' '+wide+' x '+high)
    for(const j of [0,1]){
      const reach=places.map(p=>p[j])
      assert.ok(Math.abs(Math.min(...reach)+Math.max(...reach))<.2,code+' is off its middle')
    }
    pages.add(JSON.stringify(places))
  }
  assert.ok(pages.size>=16&&pages.size<=greetings.length)
  assert.equal(wishOf('en'),wishOf('en'),'a greeting is read once')
})

test('every flag burns in two or three bright colours',()=>{
  for(const code of greetings){
    const {colors}=wishOf(code)
    assert.ok(colors.length>=2&&colors.length<=3&&new Set(colors).size===colors.length,code)
    for(const hex of colors){
      assert.match(hex,/^#[0-9a-f]{6}$/,code)
      assert.ok(Math.max(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)))>=200,code+' '+hex+' is dark')
    }
  }
})

test('the owner picks the language, or the seed does',()=>{
  greetings.forEach((code,i)=>assert.equal(languageIn(i+1,7),code))
  languages.forEach((code,i)=>assert.equal(languageIn(0,i),code))
  assert.equal(languageIn(0,16),languages[0])
  assert.equal(languageIn(99,0),greetings.at(-1))
  assert.equal(new Set(seeds.map(seed=>languageIn(0,rocket.plan(seed).tongue))).size,16,'every language comes up')
  // The picker names them in the same order, in words the studio can translate.
  const known=new Set([...Object.values(editorTerms),...Object.values(common)]),rows=id=>controlsOf(byId.get(id)).clip.filter(r=>r.type==='select')
  const [picker]=rows(4964),names=new Intl.DisplayNames(['en'],{type:'language'})
  const spoken={en:'British English',us:'American English',pt:'European Portuguese',br:'Brazilian Portuguese'}
  assert.deepEqual(Object.values(picker.options),['The seed decides',...greetings.map(code=>spoken[code]??names.of(code))])
  for(const {id} of show)for(const {label,options} of rows(id))
    for(const text of [label,...Object.values(options)])assert.ok(known.has(text)||/^\d{4}$/.test(text),text+' has no words')
})

for(const {id,kind,part,when,hits} of show){
  const entry=byId.get(id),moments=[0,...hits.flatMap(t=>[t-.08,t+.06]),(when.blow+when.last)/2,when.last]

  test(entry.short+': few draws, and fewer copies far away',()=>{
    const levels=[0,1,2].map(lod=>{
      const take=built(stateOf(id,{lod})),{tick,meshes}=take
      for(const t of moments)assert.doesNotThrow(()=>tick(t,.4,-.2),kind+' at '+t)
      assert.ok(meshes.length>0&&meshes.length<=12,meshes.length+' draws: '+meshes.map(m=>m.name).join(', '))
      for(const m of meshes)for(const [name,{array}] of Object.entries<import('three').BufferAttribute>(m.geometry.attributes))assert.ok(array.every(Number.isFinite),m.name+' '+name)
      // A number that went wrong in the script would stand in the text of a shader.
      for(const {name,material} of meshes)for(const text of [material.vertexShader,material.fragmentShader])
        assert.doesNotMatch((text??'').replace(/\/\/.*/g,''),/NaN|Infinity|undefined/,name)
      const size={draws:meshes.length,copies:total(meshes,m=>copies(m.geometry)),corners:total(meshes,m=>m.geometry.attributes.position.count*copies(m.geometry))}
      take.free()
      return size
    })
    for(const [i,far] of levels.slice(1).entries())
      for(const key of ['draws','copies','corners'])assert.ok(far[key]<=levels[i][key],`${key}: ${levels.map(l=>l[key]).join(' ')}`)
    assert.ok(levels[0].corners<260000,levels[0].corners+' corners')
    assert.ok(levels[2].corners<levels[0].corners*.6,levels.map(l=>l.corners).join(' '))
  })

  test(entry.short+': any second can be asked for, in any order',()=>{
    const take=built(stateOf(id,{lod:2})),{tick,root}=take,seen=moments.map(t=>{tick(t);return inputs(take)})
    for(const i of [...moments.keys()].reverse()){tick(moments[i]);assert.equal(inputs(take),seen[i],kind+' at '+moments[i])}
    tick(when.blow+.1)
    assert.ok(root.userData.light?.intensity>0,'its blow lights the stage')
    take.free()
  })

  test(entry.short+': the seed changes what the editor says it changes',()=>{
    const plans=seeds.map(seed=>part.plan(seed)),pictures=new Set(plans.map(p=>JSON.stringify(p)))
    assert.equal(pictures.size,seeds.length)
    assert.equal(JSON.stringify(part.plan(77)),JSON.stringify(part.plan(77)))
    const claims=Object.entries<number|true|number[]>(controlsOf(entry).seedPlan(entry))
    assert.ok(claims.length>=5,entry.short)
    for(const [key,claim] of claims){
      const values=plans.map(p=>p[key])
      assert.ok(values.every(v=>v!==undefined),key+' is missing from the plan')
      if(claim===true)assert.ok(new Set(values.map(v=>JSON.stringify(v))).size>1,key)
      else if(Array.isArray(claim))assert.ok(Math.min(...values)===claim[0]&&Math.max(...values)===claim[1],key+' '+Math.min(...values)+'-'+Math.max(...values))
      else assert.deepEqual([...new Set(values)].sort((a,b)=>a-b),Array.from({length:claim},(_,i)=>i),key)
    }
    const takes=[3,7922,15841].map(seed=>{const take=built(stateOf(id,{lod:2,seed})),print=inputs(take)+take.meshes.map(m=>copies(m.geometry));take.free();return print})
    assert.equal(new Set(takes).size,takes.length)
  })

  test(entry.short+': it frees everything it built',()=>{
    const take=built(stateOf(id,{lod:2})),held=new Set<{type:string}>(),count=take.meshes.length
    for(const {geometry,material} of take.meshes)for(const thing of [geometry,material,...Object.values<import('three').IUniform>(material.uniforms??{}).map(u=>u.value).filter(v=>v?.isTexture)])
      if(!thing.userData?.shared&&!held.has(thing)){held.add(thing);thing.addEventListener('dispose',()=>held.delete(thing))}
    assert.ok(held.size>count)
    take.free()
    assert.equal(held.size,0,[...held].map(h=>h.type).join())
  })

  test(entry.short+': the camera follows its marks and never stands in the ground',()=>{
    assert.ok(part.fit>.5&&part.fit<=1.6)
    assert.ok(part.camera[0][0]===0&&part.camera.at(-1)[0]===1&&part.camera.every((k,i)=>!i||k[0]>part.camera[i-1][0]),'marks in order from 0 to 1')
    const s=stateOf(id)
    for(let p=0;p<=1.0001;p+=.02){
      const {eye,aim,lens,half}=cameraOf(s).frame(s,Math.min(1,p))
      assert.ok([...eye,...aim,lens,half].every(Number.isFinite)&&eye[1]>=1&&half>2,entry.short+' '+p.toFixed(2))
    }
  })
}

test('the rocket writes every language with the same few draws',()=>{
  for(let language=1;language<=greetings.length;language++){
    const take=built(stateOf(4964,{lod:2,language})),{tick,meshes}=take
    tick(WISH.written+.3)
    assert.ok(meshes.length<=12&&meshes.every(m=>Object.values<import('three').BufferAttribute>(m.geometry.attributes).every(a=>a.array.every(Number.isFinite))),greetings[language-1])
    take.free()
  }
})

test('a greeting may stand without its flag, and a shell high in the air leaves the ground alone',()=>{
  const drawn=patch=>{const take=built(stateOf(4964,{lod:2,language:1,...patch})),names=take.meshes.map(m=>m.name);take.free();return names}
  assert.ok(drawn({flag:1}).includes('Sparks of the flag')&&!drawn({flag:0}).some(name=>/flag/.test(name)))
  assert.ok(drawn({aloft:0}).includes('Lit ground')&&!drawn({aloft:1}).includes('Lit ground'))
  const lights=[0,1].map(aloft=>{const take=built(stateOf(4964,{lod:2,aloft}));take.tick(.12);const intensity=take.root.userData.light?.intensity??0;take.free();return intensity})
  assert.ok(lights[0]>0&&lights[1]===0,'no launch lights the grass: '+lights)
})

test('every flag hangs clear over its greeting, and both fit into a square picture',()=>{
  for(let language=1;language<=greetings.length;language++){
    const name=greetings[language-1],take=built(stateOf(4964,{lod:2,language})),of=part=>take.meshes.find(m=>m.name===part).material.uniforms,flag=of('Sparks of the flag'),{sheet,drop}=of('Stars')
    const {pole,cloth,staff,when}=flag,low=pole.value.y-cloth.value.y/2,high=pole.value.y+staff.value.y,over=HIGH-drop.value+sheet.value.y
    assert.ok(low-over>.65&&low-over<1,name+' leaves '+(low-over).toFixed(2))
    // The eye stands thirteen metres away and sees four and a half to each side.
    const {eye,aim,lens}=cameraOf(stateOf(4964)).frame(stateOf(4964),WISH.written/WISH.last),half=Math.hypot(eye[1]-aim[1],eye[2])*Math.tan(lens*Math.PI/360)
    assert.ok(high<aim[1]+half-.15&&pole.value.x>-half+.3&&pole.value.x+cloth.value.x<half-.3&&sheet.value.x<half,name)
    // It is complete soon after the last letter, and lets go with the letters.
    assert.ok(when.value.x===WISH.blow&&when.value.x+when.value.y<1.2&&Math.abs(when.value.z-WISH.fall)<.2,name)
    take.free()
  }
})

test('any year burns, and its wishes can stay away',()=>{
  function checksum(data:ArrayLike<number>){
    let sum=0
    for(let i=0;i<data.length;i++)sum+=data[i]*(i%97+1)
    return sum
  }
  const prints=new Set()
  for(const number of [0,7,476,1111,1999,2027,2028,9999]){
    const take=built(stateOf(4965,{lod:2,year:number})),{meshes}=take
    assert.ok(meshes.every(m=>Object.values<import('three').BufferAttribute>(m.geometry.attributes).every(a=>a.array.every(Number.isFinite))),String(number))
    prints.add(JSON.stringify(meshes.map(m=>Object.values<import('three').BufferAttribute>(m.geometry.attributes).map(a=>checksum(a.array)))) +
      JSON.stringify(meshes.map(m=>Object.values<import('three').IUniform>(m.material.uniforms).filter(u=>u.value?.isTexture).map(u=>checksum(u.value.image.data)))))
    take.free()
  }
  assert.equal(prints.size,8,'two years look the same')
  const all=built(stateOf(4965,{lod:0,wishes:1})),alone=built(stateOf(4965,{lod:0,wishes:0}))
  assert.ok(total(alone.meshes,m=>copies(m.geometry))<total(all.meshes,m=>copies(m.geometry)))
  all.free();alone.free()
})
