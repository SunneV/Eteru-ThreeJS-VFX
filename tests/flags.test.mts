import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {defaultState} from '../src/api/state.js'
import {byId,categoryKeyOf,categoryKeys,categories,effects} from '../src/catalog/collection.js'
import {disposeTree} from '../src/core/dispose.js'
import {cameraOf,controlsOf,runtimeOf} from '../src/core/registry.js'
import {catalogTerms,common,editorTerms} from '../src/i18n/en/index.js'
import {catalog,names} from '../src/packs/flags/list.js'
import {lightsIn,plan} from '../src/packs/flags/show.js'
import {SHOW,showOf} from '../src/packs/flags/timing.js'
import {burning,countries,isBlack,lightsOf,mapOf,starsOf} from '../src/shared/flags/countries.js'
import {formationOf} from '../src/shared/flags/formation.js'
import {CELLS} from '../src/shared/flags/maps.data.js'
import {breaks,smouldering} from '../src/shared/flags/signs.js'

// The ids of the flags lie in two blocks. The Space Game stands between them.
const ids=countries.map((_,i)=>i<51?4966+i:5045+i-51),seeds=Array.from({length:160},(_,i)=>i*7919+3)
const order=('Poland United-States Germany United-Kingdom Japan South-Korea China Spain Portugal Brazil France Turkey Thailand Ukraine Italy Czechia Hungary Russia '+
  'Netherlands Belgium Sweden Norway Denmark Finland Ireland Iceland Switzerland Austria Greece Croatia Slovakia Slovenia Serbia Bosnia-and-Herzegovina Montenegro North-Macedonia Albania Kosovo '+
  'Bulgaria Romania Moldova Lithuania Latvia Estonia Belarus Luxembourg Malta Cyprus Georgia Armenia Azerbaijan '+
  'Canada India Australia Philippines Mexico Argentina Indonesia Pakistan Bangladesh Vietnam South-Africa Egypt Nigeria').split(' ').map(n=>n.replaceAll('-',' '))
const stateOf=(id,patch?)=>({...defaultState(id),...patch}),copies=g=>g.instanceCount<1e9?g.instanceCount??1:1
// Sparks of a field near and far, as an effect and over a greeting.
const levels=[2300,1850,1200,980,600,480]
const nearest=(spots,[x,y]:number[])=>spots.reduce((best,s)=>{const d=Math.hypot((s[0]-x)*1.5,s[1]-y);return d<best[0]?[d,s]:best},[9])
const total=(meshes,of)=>meshes.reduce((n,m)=>n+of(m),0)
function built(state){
  const root=new Group(),tick=runtimeOf(state.kind).render(root,state),meshes=[]
  tick(3,0,0)
  root.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  return {root,tick,meshes,free(){tick.dispose();disposeTree(root)}}
}
const plain=v=>typeof v==='number'?+v.toFixed(5):ArrayBuffer.isView(v)||Array.isArray(v)?Array.from(v as ArrayLike<unknown>,plain):v?.toArray?v.toArray().map(plain):null
const inputs=({root,meshes})=>JSON.stringify([root.userData.light,meshes.map(m=>Object.entries<import('three').IUniform>(m.material.uniforms??{}).map(([k,u])=>[k,plain(u.value)]))])
const sparksOf=({meshes})=>meshes.find(m=>m.name==='Sparks of the flag').geometry
const kindsIn=geometry=>{
  const {array,itemSize}=geometry.attributes.seat,found={}
  for(let i=0;i<geometry.instanceCount;i++){const kind=Math.floor(array[i*itemSize+2]/16);found[kind]=(found[kind]??0)+1}
  return found
}
// The colour that is baked at a place of a flag.
function toneAt(code,u,v){
  const [,runs]=mapOf(code),bytes=Buffer.from(runs,'base64'),cell=Math.min(CELLS[1]-1,Math.floor((1-v)*CELLS[1]))*CELLS[0]+Math.min(CELLS[0]-1,Math.floor(u*CELLS[0]))
  let at=0
  // A byte is a colour in three bits and how often it follows itself in five.
  for(const byte of bytes){at+=(byte>>3)+1;if(at>cell)return byte&7}
}

test('64 flags stand on a shelf of their own, one for each country',()=>{
  assert.equal(countries.length,64)
  assert.deepEqual(names,order)
  assert.deepEqual(effects.filter(e=>categoryKeyOf(e)==='flags').map(e=>e.id),ids)
  assert.equal(categories[categoryKeys.indexOf('flags')],'Flags')
  assert.equal(catalogTerms.flags,'Flags')
  const seen=new Set()
  ids.forEach((id,i)=>{
    const entry=byId.get(id)
    assert.deepEqual([entry.kind,categoryKeyOf(entry),entry.country,entry.loop,entry.duration],['countryflag','flags',i+1,false,SHOW.last])
    assert.equal(entry.short.replace('of the ','of '),'Flag of '+order[i])
    assert.equal(entry.name.split(/[.!]\s/).length,2,entry.name)
    assert.ok(entry.name.includes(entry.short.slice(8).replace('the ','').replace('United Kingdom','Union Jack').replace('United States','American')),entry.name)
    assert.match(entry.keywords,/ day/,entry.short)
    assert.deepEqual(entry.colors,lightsOf(countries[i]))
    seen.add(JSON.stringify([mapOf(countries[i])[1],burning(countries[i]),starsOf(countries[i])])).add(entry.name).add(entry.keywords)
  })
  assert.equal(seen.size,192,'two countries share a flag or words')
})

test('the marks of a flag fall on its two blows',()=>{
  for(const {contacts,phases,duration,short} of catalog()){
    assert.deepEqual(contacts.map(c=>c.type),['impact','impact'])
    assert.ok(Math.abs(contacts[0].at*duration-SHOW.blow)<.002&&Math.abs(contacts[1].at*duration-SHOW.rip)<.002&&contacts[1].power===1,short)
    assert.ok(phases[0][0]===0&&phases.every((p,i)=>!i||p[0]>phases[i-1][0])&&phases.at(-1)[0]<1,short)
  }
  assert.ok(SHOW.rip-SHOW.stands>3.5,'it waves long enough to be known')
})

test('every colour of a flag gets its sparks, and black ones only smoulder',()=>{
  for(const code of countries){
    const tones=burning(code),spots=formationOf(code,1500),count=tones.map(()=>0)
    // Signs and white fields get more than their share, up to a quarter more.
    assert.ok(spots.length>1440&&spots.length<1880,code+' has '+spots.length)
    for(const [u,v,tone,room] of spots){
      assert.ok(u>=0&&u<=1&&v>=0&&v<=1&&room>0&&tone>=0&&tone<tones.length,code)
      count[tone]++
    }
    // The arms of Spain and Portugal have specks of colour too small for a spark.
    const cells=tones.map(()=>0)
    for(let y=0;y<48;y++)for(let x=0;x<72;x++)cells[toneAt(code,(x+.5)/72,(y+.5)/48)]++
    assert.ok(count.every((n,i)=>n>=5||cells[i]<14||code==='ko'&&i===3),code+' '+count+' of '+cells)
    // An edge stays exact: a spark burns in the colour of its own place.
    const right=spots.filter(([u,v,tone])=>toneAt(code,u,v)===tone).length/spots.length
    assert.ok(right>.97,code+' '+right)
    assert.equal(formationOf(code,1500),spots,'worked out once')
  }
  assert.deepEqual(countries.filter(code=>burning(code).some(isBlack)).sort(),['be','de','ee','eg','ko','za'])
  assert.deepEqual(countries.filter(smouldering),['de','be','ee','za','eg'],'the bars of Korea stay dark')
})

// Colours of places that everybody knows: across from the staff, upwards.
const known={
  pl:'.5 .75 white, .5 .25 red',us:'.7 .96 red, .7 .885 white, .5 .04 red, .067 .75 blue',de:'.5 .85 black, .5 .5 red, .5 .15 gold',
  en:'.5 .5 red, .5 .9 red, .2 .5 red, .33 .93 blue, .05 .33 blue, .95 .67 blue, .59 .8 white',ja:'.5 .5 red, .1 .5 white, .5 .72 red, .5 .9 white',ko:'.5 .65 red, .5 .35 blue, .05 .5 white, .5 .93 white',
  zh:'.167 .75 gold, .167 .85 gold, .5 .5 red, .03 .95 red',es:'.8 .9 red, .8 .5 gold, .8 .1 red, .17 .5 gold',pt:'.2 .5 green, .7 .5 red, .4 .72 gold',br:'.05 .9 green, .25 .5 gold, .5 .35 blue, .5 .8 gold',
  fr:'.15 .5 blue, .5 .5 white, .85 .5 red',tr:'.19 .5 white, .35 .5 red, .553 .5 white, .9 .5 red',th:'.5 .93 red, .5 .75 white, .5 .5 blue, .5 .25 white, .5 .07 red',uk:'.5 .8 blue, .5 .2 gold',
  it:'.15 .5 green, .5 .5 white, .85 .5 red',cs:'.1 .5 blue, .6 .8 white, .6 .2 red',hu:'.5 .85 red, .5 .5 white, .5 .15 green',ru:'.5 .85 white, .5 .5 blue, .5 .15 red',
  nl:'.5 .85 red, .5 .5 white, .5 .15 blue',be:'.17 .5 black, .5 .5 gold, .83 .5 red',se:'.1 .8 blue, .375 .2 gold, .8 .5 gold, .8 .2 blue',
  no:'.1 .85 red, .36 .8 blue, .8 .5 blue, .8 .1 red',dk:'.1 .8 red, .333 .85 white, .8 .5 white, .8 .2 red',fi:'.1 .85 white, .39 .85 blue, .8 .5 blue, .8 .15 white',
  ie:'.17 .5 green, .5 .5 white, .83 .5 gold',is:'.1 .85 blue, .333 .85 red, .8 .5 red, .8 .15 blue',ch:'.5 .5 white, .1 .5 red, .5 .72 white, .5 .93 red',
  at:'.5 .85 red, .5 .5 white, .5 .15 red',gr:'.05 .92 blue, .185 .9 white, .8 .94 blue, .8 .83 white, .5 .06 blue',hr:'.1 .85 red, .1 .5 white, .1 .15 blue',
  sk:'.8 .85 white, .8 .5 blue, .8 .15 red, .347 .36 blue',si:'.8 .85 white, .8 .5 blue, .8 .15 red, .264 .60 white',rs:'.8 .85 red, .8 .5 blue, .8 .15 white, .358 .815 gold',
  ba:'.1 .3 blue, .75 .7 gold, .97 .5 blue',me:'.1 .5 red, .5 .985 gold, .62 .60 gold, .5 .36 gold',mk:'.5 .5 gold, .97 .5 gold, .74 .76 gold, .25 .6 red',
  al:'.05 .5 red, .95 .5 red, .5 .03 red',xk:'.1 .3 blue, .5 .45 gold, .9 .7 blue',bg:'.5 .85 white, .5 .5 green, .5 .15 red',
  ro:'.17 .5 blue, .5 .5 gold, .83 .5 red',md:'.17 .5 blue, .5 .92 gold, .83 .5 red',lt:'.5 .85 gold, .5 .5 green, .5 .15 red',
  lv:'.5 .85 red, .5 .5 white, .5 .15 red',ee:'.5 .85 blue, .5 .5 black, .5 .15 white',by:'.6 .7 red, .6 .15 green',
  lu:'.5 .85 red, .5 .5 white, .5 .15 blue',mt:'.3 .3 white, .75 .5 red',cy:'.1 .5 white, .5 .57 gold, .9 .5 white',
  ge:'.5 .5 red, .5 .9 red, .2 .97 white, .217 .8 red, .78 .2 red',am:'.5 .85 red, .5 .5 blue, .5 .15 gold',az:'.1 .85 blue, .1 .5 red, .1 .15 green, .583 .5 white',
  ca:'.1 .5 red, .5 .55 red, .3 .9 white, .9 .5 red',in:'.5 .85 gold, .1 .5 white, .5 .5 blue, .5 .15 green',au:'.25 .75 red, .25 .25 white, .5 .1 blue, .95 .9 blue',
  ph:'.7 .8 blue, .7 .2 red, .2 .5 gold, .05 .7 white',mx:'.1 .5 green, .5 .93 white, .9 .5 red, .5 .5 red',ar:'.5 .9 blue, .1 .5 white, .5 .5 gold, .5 .1 blue',
  id:'.5 .75 red, .5 .25 white',pk:'.1 .5 white, .35 .9 green, .725 .633 white, .9 .2 green',bd:'.45 .5 red, .1 .1 green, .9 .5 green, .45 .75 red',vn:'.5 .5 gold, .5 .75 gold, .1 .5 red, .9 .9 red',
  za:'.7 .9 red, .7 .5 green, .7 .1 blue, .05 .5 black, .05 .9 green',eg:'.5 .85 red, .1 .5 white, .5 .5 gold, .5 .15 black',ng:'.15 .5 green, .5 .5 white, .85 .5 green'
}
const nameOf=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return isBlack(hex)?'black':Math.min(r,g,b)>200?'white':b>r&&b>g?'blue':g>r?'green':g>130?'gold':'red'}

test('every flag shows its colours where they belong, near and far',()=>{
  assert.deepEqual(Object.keys(known).sort(),[...countries].sort())
  for(const [code,places] of Object.entries(known))for(const many of levels){
    const spots=formationOf(code,many)
    for(const place of places.split(', ')){
      const [x,y,name]=place.split(' '),[far,[,,tone]]=nearest(spots,[+x,+y])
      assert.ok(far<.05&&nameOf(burning(code)[tone])===name,`${code} at ${place} with ${many}: ${nameOf(burning(code)[tone])}, ${far.toFixed(3)} away`)
    }
  }
})

test('the signs of Korea and the great stars can be read at every level',()=>{
  assert.equal(breaks().length,6,'three broken bars, two, one and none')
  for(const many of levels){
    const spots=formationOf('ko',many),white=spots.filter(s=>nameOf(burning('ko')[s[2]])==='white')
    assert.ok(!spots.some(s=>isBlack(burning('ko')[s[2]])),'no spark burns in a black bar')
    for(const place of breaks())assert.ok(nearest(white,place)[0]<.02,'a broken bar looks whole with '+many)
    // The three bars that lie nearest to the staff at the top are whole.
    const out=[-1/Math.hypot(1,1/1.5),1/1.5/Math.hypot(1,1/1.5)]
    for(const step of [-1,0,1]){const far=.468+step*.076;assert.ok(nearest(spots,[.5+out[0]*far/1.5,.5+out[1]*far])[0]>.017,'a whole bar is lit with '+many)}
    // A spark stands in every point of a star.
    for(const [code,x,y,r,first] of [['zh',1/6,.75,.15,Math.PI/2],['tr',.553,.5,.125,Math.PI]] as const)for(let k=0;k<5;k++){
      const a=first+k*Math.PI*.4,[far,[,,tone]]=nearest(formationOf(code,many),[x+Math.cos(a)*r*.95/1.5,y+Math.sin(a)*r*.95])
      assert.ok(far<.012&&tone===1,code+' misses a point with '+many)
    }
  }
})

test('the wheel and the suns keep their rays at every level',()=>{
  // How often it turns from dark to light on the way round a circle.
  const rays=(code,x,y,r,many)=>{
    const own=formationOf(code,many).filter(s=>Math.abs(Math.hypot((s[0]-x)*1.5,s[1]-y)-r)<.030&&toneAt(code,s[0],s[1])===s[2]).map(s=>Math.atan2(s[1]-y,(s[0]-x)*1.5)).sort((a,b)=>a-b)
    return own.filter((a,i)=>(i?a-own[i-1]:a+Math.PI*2-own.at(-1))>.09).length
  }
  for(const many of levels){
    const spokes=rays('in',.5,.5,.10,many),sun=rays('ar',.5,.5,.13,many)
    assert.ok(spokes===(many>1000?24:12),'the wheel of India has '+spokes+' spokes with '+many)
    assert.ok(sun===(many>1500?32:16),'the Sun of May has '+sun+' rays with '+many)
  }
})

test('the special sparks have their right number and their official places',()=>{
  const inside=([u,v],[x,y,r])=>Math.hypot((u-x)*1.5,v-y)<r*.9,us=starsOf('us'),br=starsOf('br'),zh=starsOf('zh')
  assert.equal(us.length,50)
  // Nine rows of six and five in turn, all inside the union.
  const rows=Object.values(Object.groupBy(us,s=>s[1].toFixed(4))).map(r=>r.length)
  assert.deepEqual([rows.length,rows.filter(n=>n===6).length,rows.filter(n=>n===5).length],[9,5,4])
  assert.ok(us.every(([u,v])=>u>0&&u<.4&&v>6/13&&v<1))
  assert.equal(br.length,27)
  assert.ok(br.every(([u,v])=>Math.hypot((u-.5)*20,(v-.5)*14)<3.5),'the stars of Brazil lie in the globe')
  assert.equal(br.filter(([u,v])=>{const x=u*20-8,y=v*14;return Math.hypot(x,y)>8.5}).length,1,'one star stands over the band')
  assert.equal(zh.length,4)
  // Each small star of China points to the middle of the great one.
  for(const [u,v,,turn] of zh){
    const way=Math.atan2((.75-v)*2,(1/6-u)*3)-Math.PI/2,off=((way+turn)/(Math.PI*2/5))%1
    assert.ok(Math.min(Math.abs(off),1-Math.abs(off))<.03,'a star of China looks away: '+off)
  }
  // No other spark burns inside a star.
  // The stars of Bosnia stand in line along the gold, the six of Kosovo in an arc.
  assert.deepEqual(['ba','xk','si'].map(c=>starsOf(c).length),[7,6,3])
  // The Southern Cross: four stars with seven points and one with five.
  assert.deepEqual(starsOf('au').map(s=>s[4]??5).sort(),[5,7,7,7,7])
  assert.ok(starsOf('au').every(([u])=>u>.5),'it stands in the half away from the staff')
  assert.equal(starsOf('ph').length,3)
  for(const code of ['us','br','zh','ba','xk','au','ph'])for(const s of starsOf(code))assert.ok(![2700,620].some(many=>formationOf(code,many).some(p=>inside(p,s))),code)
  for(const [i,code] of countries.entries()){
    const take=built(stateOf(ids[i],{lod:1}))
    assert.equal(kindsIn(sparksOf(take))[1]??0,starsOf(code).length,code)
    take.free()
  }
})

test('an effect can show another country, and it burns in the colours of that one',()=>{
  const entry=byId.get(4966),known=new Set([...Object.values(editorTerms),...Object.values(common)]),rows=controlsOf(entry).clip.filter(r=>r.type==='select')
  assert.deepEqual(Object.values(rows[0].options),order)
  assert.equal(rows[0].label,'Country')
  for(const text of [rows[0].label,...Object.values(rows[0].options)])assert.ok(known.has(text),text+' has no words')
  assert.deepEqual(lightsIn(lightsOf('pl'),9),lightsOf('br'))
  const mine=['#ff00ff','#00ffff','#ffff00']
  assert.equal(lightsIn(mine,9),mine,'colours of one\'s own stay')
  const print=patch=>{const take=built(stateOf(4966,{lod:2,...patch})),s=inputs(take)+[...sparksOf(take).attributes.seat.array].map(x=>x.toFixed(3));take.free();return s}
  assert.equal(new Set(countries.map((_,i)=>print({country:i+1}))).size,64)
})

test('golden heads lead the sparks, and the largest sparks draw the tails',()=>{
  const forms={};for(const seed of seeds)forms[plan(seed).forming]??=seed
  for(const [forming,seed] of Object.entries(forms)){
    const take=built(stateOf(4966,{seed,lod:0})),heads=kindsIn(sparksOf(take))[6],tails=take.meshes.find(m=>m.name==='Trails of the flag').geometry,{seat,trait}=sparksOf(take).attributes
    const leading=new Set();for(let i=0;i<sparksOf(take).instanceCount;i++)if(seat.array[i*4+2]>=96&&trait.array[i*4+3]===1)leading.add(seat.array[i*4])
    // Two comets that sew, and one that draws the staff.
    assert.deepEqual([...leading].sort(),+forming===2?[0,1,2]:[2])
    assert.ok(heads>leading.size*20&&kindsIn(tails)[6]===leading.size*9)
    take.free()
  }
  // Far away America still has enough sparks between its stars.
  const far=built(stateOf(4967,{lod:2})),kinds=kindsIn(sparksOf(far));far.free()
  assert.ok(kinds[0]>=900&&kinds[1]===50,JSON.stringify(kinds))
})

test('few draws, and far fewer corners far away',()=>{
  for(const id of [4966,4967,4971,4975]){
    const levels=[0,1,2].map(lod=>{
      const take=built(stateOf(id,{lod})),{meshes,tick}=take
      for(let t=0;t<=SHOW.last;t+=.4)tick(t,.3,-.1)
      assert.ok(meshes.length<=12,meshes.map(m=>m.name).join())
      assert.equal(meshes.filter(m=>/of the flag/.test(m.name)).length,2,'flag, seam, staff and loose sparks are two draws')
      for(const m of meshes)for(const [name,{array}] of Object.entries<import('three').BufferAttribute>(m.geometry.attributes))assert.ok(array.every(Number.isFinite),m.name+' '+name)
      for(const {name,material} of meshes)for(const text of [material.vertexShader,material.fragmentShader])
        assert.doesNotMatch((text??'').replace(/\/\/.*/g,''),/NaN|Infinity|undefined/,name)
      const size={copies:total(meshes,m=>copies(m.geometry)),corners:total(meshes,m=>m.geometry.attributes.position.count*copies(m.geometry))}
      take.free()
      return size
    })
    assert.ok(levels[1].corners<levels[0].corners*.75&&levels[2].corners<levels[0].corners*.45,levels.map(l=>l.corners).join(' '))
    assert.ok(levels[0].corners<200000,levels[0].corners)
  }
})

test('the seed changes the ways of a flag, not only its noise',()=>{
  const plans=seeds.map(plan),entry=byId.get(4966)
  assert.equal(new Set(plans.map(p=>JSON.stringify(p))).size,seeds.length)
  assert.equal(new Set(plans.map(p=>p.forming+' '+p.ending)).size,21,'every way to form meets every way to end')
  for(const [key,claim] of Object.entries<number|true|number[]>(controlsOf(entry).seedPlan(entry))){
    const values=plans.map(p=>p[key])
    assert.ok(values.every(v=>v!==undefined),key+' is missing from the plan')
    if(claim===true)assert.ok(new Set(values.map(v=>JSON.stringify(v))).size>1,key)
    else if(Array.isArray(claim))assert.ok(Math.min(...values)===claim[0]&&Math.max(...values)===claim[1],key)
    else assert.deepEqual([...new Set(values)].sort((a,b)=>a-b),Array.from({length:claim},(_,i)=>i),key)
  }
  for(const {gusts:[power,early,late]} of plans)assert.ok(power>0&&early>SHOW.stands&&late>early&&late<SHOW.rip-.5,'its gusts blow while it waves')
})

test('any second can be asked for in any order, both blows light the stage, and nothing is left behind',()=>{
  const take=built(stateOf(4974,{lod:2})),{root,tick,meshes}=take,moments=[0,.6,SHOW.blow+.05,2,4,SHOW.rip-.05,SHOW.rip+.06,7,SHOW.last]
  const seen=moments.map(t=>{tick(t);return [inputs(take),root.userData.light?.intensity??0]})
  for(const i of [...moments.keys()].reverse()){tick(moments[i]);assert.equal(inputs(take),seen[i][0],'at '+moments[i])}
  assert.ok(seen[2][1]>seen[1][1]&&seen[6][1]>seen[5][1]&&seen[8][1]<.2,seen.map(s=>s[1].toFixed(2)).join(' '))
  const held=new Set()
  for(const {geometry,material} of meshes)for(const thing of [geometry,material])
    if(!thing.userData?.shared&&!held.has(thing)){held.add(thing);thing.addEventListener('dispose',()=>held.delete(thing))}
  assert.ok(held.size>meshes.length)
  take.free()
  assert.equal(held.size,0)
})

test('the camera begins near the sparks, draws back, and stays above the ground',()=>{
  const s=stateOf(4966),at=t=>cameraOf(s).frame(s,t/SHOW.last),far=t=>{const {eye}=at(t);return Math.hypot(eye[0],eye[2])}
  for(let t=0;t<=SHOW.last;t+=.1){const {eye,aim,lens}=at(t);assert.ok([...eye,...aim,lens].every(Number.isFinite)&&eye[1]>=1,t.toFixed(1))}
  assert.ok(far(0)<far(SHOW.stands)*.5&&far(SHOW.rip+1)>=far(SHOW.stands)*.95)
  const calm=cameraOf(s).overview({...s,viewMode:'normal'})
  assert.ok(calm.eye[2]>12)
})

test('a flag breaks when it is told, and all that follows moves with it',()=>{
  assert.equal(showOf({}),SHOW)
  assert.deepEqual([showOf({free:3.4}).rip,showOf({free:3.4}).last],[3.4,6])
  assert.ok(showOf({free:.5}).rip>=SHOW.stands+.5,'it stands before it breaks')
  const early=built(stateOf(4966,{free:3.4,lod:2})),usual=built(stateOf(4966,{lod:2})),light=(take,t)=>{take.tick(t,0,0);return take.root.userData.light?.intensity??0}
  assert.ok(light(early,3.46)>40&&light(usual,3.46)<20,'the second blow lights the place')
  assert.ok(light(usual,SHOW.rip+.06)>40)
})
