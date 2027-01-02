import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/runtime.js'
import {get,search} from '../src/api/index.js'
import {defaultState,stateOf} from '../src/api/state.js'
import {byId,categoryKeyOf,durationFor,keyOfId} from '../src/catalog/collection.js'
import {actionProfile} from '../src/catalog/actions.js'
import {filters,queryCards,sourceFor} from '../src/catalog/groups.js'
import {controlsOf} from '../src/core/registry.js'
import {toDoc,toRecord,validate} from '../src/core/document/index.js'
import {createVFX} from '../src/engine/engine.js'
import {contacts} from '../src/engine/events/index.js'
import {languages} from '../src/i18n/languages.js'
import {names,setLanguage} from '../src/i18n/lang.js'
import {catalogTerm,cueText} from '../src/i18n/catalogText.js'
import {libraryGroups} from '../src/ui/libraryGroups.js'
import {catalogLocation} from '../src/ui/libraryNavigation.js'
import {specific} from '../src/ui/inspector.js'
import {initialState,parseState} from '../src/ui/editorSettings.js'
import {breachDelay,spaceFields,spaceWeapons} from '../src/packs/space/catalog.js'
import {fieldHit,fieldExtent,fieldModes,fieldMarks,shotMarks,patternOf,travelTime} from '../src/packs/space/timing.js'
import {variationLink} from '../src/ui/variation.js'
import {maxWakes} from '../src/packs/space/wake.js'
import {createSpaceField,createSpaceWeapon,createSpaceTargets} from '../src/packs/space/fleet.js'

const records=[...spaceFields,...spaceWeapons]
const ids=rows=>rows.map(r=>r.id)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const find=(group,name)=>group.getObjectByName(name)
const uniforms=(group,name)=>find(group,name).material.uniforms

test('Space Game has 34 individually addressable V1 effects in two shelves',()=>{
  const {groupNamed,sectionOf}=libraryGroups()
  const space=groupNamed('Space Game')
  assert.deepEqual(ids(sourceFor('space')),[...Array.from({length:28},(_,i)=>5017+i),...Array.from({length:6},(_,i)=>5059+i)])
  assert.deepEqual(space.children.map(section=>section.count),[18,16])
  for(const rows of [spaceFields,spaceWeapons]){
    const category=rows[0].cat
    for(const filter of ['?library=vfx&group='+category,'?library=vfx&cat='+category]){
      assert.deepEqual(ids(queryCards(catalogLocation(filter).browse)),ids(rows))
    }
    for(const {id,kind,variant} of rows){
      const entry=byId.get(id)
      assert.equal(categoryKeyOf(entry),category)
      assert.equal(sectionOf(entry).parent,space)
      assert.equal(queryCards(filters(),'#'+id)[0],entry)
      assert.ok(keyOfId(id).startsWith('space:'))
      const doc=toDoc(entry)
      assert.equal(doc.format,'eteru-vfx/1')
      assert.equal(doc.render.kind,kind)
      assert.equal((doc.render.params as {variant:number}).variant,variant)
      assert.deepEqual(validate(doc).errors,[])
      assert.deepEqual(toRecord(doc),entry)
      assert.equal(stateOf(toRecord(doc)).duration,entry.duration)
      assert.equal(parseState(defaultState(id)).variant,variant)
    }
  }
})

test('Space Game documents and API filters share searchable, effect-specific tags',async()=>{
  const examples=[
    'honeycomb hexagonal','frontal crescent','orbital lattice','iris shutters',
    'egg plates','egg magnetic','filaments net','egg diamond','frozen cracks',
    'vortex horizon','egg ribbons','rotating crown',
    'rain drops','folding scales','meridian poles','oil rainbow','flowers petals','runes writing',
    'laser beam','phaser beam','forked lightning','split beam','gravity beam',
    'trident spiral','green plasma ball','plasma torpedo','comets spread',
    'finned missile','swarm missiles rockets','singularity implosion',
    'railgun dart','crescent twin tips','ionized rings','photon salvo'
  ]
  assert.equal(examples.length,records.length)
  for(const [index,{id,kind}] of records.entries()){
    const doc=await get(id)
    assert.deepEqual(validate(doc).errors,[])
    const tags=doc.taxonomy.tags
    assert.deepEqual([...new Set(tags)],tags)
    assert.ok(tags.every(tag=>/^[a-z]+$/.test(tag)))
    const query=examples[index]
    assert.deepEqual(ids(search(query,{group:'space'}).items),[id],query)
    for(const term of query.split(' ')){
      assert.ok(tags.includes(term),id+' document '+term)
      assert.ok(ids(search('',{kind,tag:term.toUpperCase()}).items).includes(id),id+' tag '+term)
    }
  }
  for(const tag of ['missile','missiles','rocket','rockets']){
    assert.deepEqual(ids(search('',{group:'space',tag}).items),[5038,5039])
  }
  assert.deepEqual(ids(search('twin tips',{tag:'crescent'}).items),[5042])
})

test('localized titles, descriptions, categories and selectors retain published IDs',async()=>{
  try{
    for(const {code} of languages){
      await setLanguage(code)
      for(const row of records){
        const [title,description]=names(row)
        assert.ok(title&&description)
        if(code!=='en'){
          assert.notEqual(title,row.short,code+' title '+row.id)
          assert.notEqual(description,row.name,code+' description '+row.id)
          assert.notEqual(catalogTerm('Space Game'),'Space Game')
        }
        assert.deepEqual(names({...row,short:'My field',name:'My description'}),['My field','My description'])
      }
      for(const rows of [spaceFields,spaceWeapons]){
        const state=defaultState(rows.at(-1).id)
        const select=controlsOf(state).clip[0]
        const options=select.options(state,{names})
        assert.deepEqual(Object.keys(options).map(Number),ids(rows))
        assert.equal(select.value(state),state.id)
        assert.equal(options[state.id],names(state)[0])
        const panel=specific(state,{range:key=>'['+key+']',optionsList:map=>Object.values(map).join(' ')})
        assert.ok(panel.includes('id="studyClipID"'))
        assert.ok(panel.includes(names(state)[0]))
        if(rows===spaceFields){
          assert.match(panel,/id="shieldMode"/)
          for(const key of ['veil','force','shockRadius','spall','impactX','impactY'])assert.ok(panel.includes('['+key+']'))
        }else assert.ok(panel.includes('[flight]'))
      }
    }
    await setLanguage('pl')
    const marks=Object.keys(fieldModes).flatMap(shieldMode=>fieldMarks({shieldMode}))
    for(const [,title] of [...marks,...shotMarks(spaceWeapons[0])])assert.notEqual(cueText(title),title)
    assert.ok(queryCards(filters(),'Jonowy plaster').some(row=>row.id===5017))
  }finally{await setLanguage('en')}
})

test('clock, deep links, field response and salvos agree with the simulation',()=>{
  for(const mode of Object.keys(fieldModes)){
    const state=initialState(null,new URLSearchParams({mode}),5017,false)
    assert.equal(state.shieldMode,mode)
    assert.equal(state.repeat,!['break','raise'].includes(mode))
    assert.equal(parseState(state).shieldMode,mode)
    const hits=contacts(state)
    assert.equal(hits.length,mode==='break'?2:['absorb','impact'].includes(mode)?1:0)
    if(hits.length)near(hits[0].at,fieldHit)
    if(hits.length===2)near((hits[1].at-hits[0].at)*state.duration,breachDelay)
    assert.deepEqual(contacts({...state,force:0}),[])
  }
  assert.equal(fieldExtent(0,-1),0)
  assert.equal(fieldExtent(.8,-.4),1)
  near(fieldExtent(1.7,.575),.5)
  assert.equal(fieldExtent(2.5,1.15),0)
  for(const row of spaceWeapons){
    for(const flight of [.16,row.flight,2]){
      const state=parseState({...defaultState(row.id),flight})
      assert.equal(state.duration,durationFor(state))
      const [n,interval]=patternOf(state.variant)
      const hits=contacts(state)
      assert.equal(hits.length,n)
      hits.forEach(({at},i)=>near(at*state.duration,travelTime(state)+interval*i))
    }
  }
})

function signature(fx){
  const values=[]
  fx.group.traverseVisible(node=>{
    if(!node.isMesh)return
    const u=node.material.uniforms
    if(!node.geometry.attributes.lane&&!u.site)return
    const lane=node.geometry.attributes.lane
    values.push([node.name,u.age.value,u.seconds.value,u.site?.value.toArray(),u.spread?.value,
      u.phaseShift?.value,lane?.count,lane?.getY(0),lane?.getZ(0),u.variant?.value])
  })
  return values
}

test('every field and weapon animates, seeks, changes with the seed and survives LOD eviction',()=>{
  for(const row of records){
    const create=seed=>createVFX({...defaultState(row.id),seed,lod:0})
    const t='flight' in row&&row.flight?(.6+.8*row.flight):2.32
    const fx=create(81)
    fx.update(t)
    const first=signature(fx)
    assert.ok(first.length,row.short)
    fx.update(t+.17)
    assert.notDeepEqual(signature(fx),first,row.short)
    fx.update(t)
    assert.deepEqual(signature(fx),first,row.short)
    for(const lod of [2,3,1,0])fx.setLOD(lod)
    assert.deepEqual(signature(fx),first,row.short)
    fx.dispose()
    assert.equal(fx.estimateBytes(),0)
    for(const seed of [81,82]){
      const other=create(seed)
      other.update(t)
      if(seed===81)assert.deepEqual(signature(other),first,row.short)
      else assert.notDeepEqual(signature(other),first,row.short)
      other.dispose()
    }
  }
})

test('fleet effects follow moving anchors, recolour immediately and dispose only their own meshes',()=>{
  const group=new T.Group(),other=new T.Group()
  group.add(other)
  const center=new T.Vector3(4,2,0),radii=new T.Vector3(3,2,2)
  const point=new T.Vector3(1,2,0),normal=new T.Vector3(-1,0,0),from=new T.Vector3(-6,2,0),to=center.clone()
  const options={seed:0,mode:'break',point,normal}
  const field=createSpaceField(group,{...options,id:5026,center,radii})
  const weapon=createSpaceWeapon(group,{...options,id:5038,from,to})
  field.update(1.2,-.08)
  weapon.update(1.2,-.08,.88)
  assert.equal(find(group,'Contact star').visible,false)
  const skin=uniforms(group,'Reactive armour'),trail=uniforms(group,'Ionised wake')
  assert.equal(skin.centre.value,center)
  assert.equal(trail.launch.value,from)
  assert.equal(trail.contact.value,point)
  assert.equal(trail.destination.value,to)
  assert.equal(trail.travel.value,.88)
  from.set(4,11,0)
  point.set(4,4,0)
  normal.set(0,1,0)
  field.update(1.3,.02)
  weapon.update(1.3,.02,.88)
  assert.equal(find(group,'Contact star').visible,true)
  assert.ok(skin.site.value.equals(normal))
  near(skin.tangent.value.dot(normal),0)
  near(trail.side.value.dot(normal),0)
  const palette=['#142437','#3399ff','#ebffff']
  for(const effect of [field,weapon])effect.recolor(palette)
  for(const u of [skin,trail])assert.equal(u.hue.value.getHexString(),'3399ff')
  field.dispose()
  assert.equal(group.children.length,2)
  assert.equal(find(group,'Contact star').visible,false)
  weapon.update(1.6,.02+breachDelay)
  const star=uniforms(group,'Contact star')
  assert.ok(star.epicentre.value.equals(to))
  near(star.since.value,.02)
  weapon.dispose()
  assert.deepEqual(group.children,[other])
  assert.throws(()=>createSpaceWeapon(group,{...options,id:5017,from,to}),RangeError)
  assert.throws(()=>createSpaceField(group,{...options,id:5029,center,radii}),RangeError)
})

test('dispersed and focused salvos hit the moving ellipsoid and share every hot spot with the gun',()=>{
  const center=new T.Vector3(5,1,1),radii=new T.Vector3(3.2,1.8,2.4)
  const point=new T.Vector3(1.8,1,1),normal=new T.Vector3(-1,0,0),from=new T.Vector3(-9,1,1)
  for(const id of [5037,5039,5044]){
    const options={id,point,normal,from,center,radii,seed:123}
    const targets=createSpaceTargets(options)
    const points=targets.points.slice()
    const original=points.map(p=>p.clone())
    const tight=createSpaceTargets({...options,spread:0})
    assert.ok(tight.points.every(p=>p.equals(point)))
    assert.equal(new Set(points.map(p=>p.toArray().join())).size,targets.count)
    const group=new T.Group()
    const weapon=createSpaceWeapon(group,{...options,targets})
    const field=createSpaceField(group,{...options,id:5017,targets,mode:'raise',impact:true})
    center.y+=.31
    point.y+=.31
    targets.update()
    weapon.update(2,.12)
    field.update(2,.12)
    const hull=uniforms(group,'Reactive armour')
    const gun=uniforms(group,'Ionised wake')
    const contact=uniforms(group,'Contact star')
    for(let i=0;i<points.length;i++){
      const p=points[i],local=p.clone().sub(center).divide(radii)
      near(local.length(),1)
      near(targets.normals[i].dot(local.divide(radii).normalize()),1)
      near(p.y-original[i].y,.31)
      assert.equal(targets.points[i],p)
      assert.equal(gun.salvoSites.value[i],p)
      assert.equal(hull.strikeSites.value[i],p)
      assert.equal(contact.shockSites.value[i],p)
    }
    const lag=(targets.count-1)*targets.delay
    field.update(3,.76+lag)
    near(hull.extent.value,1)
    field.update(3.5,1.34+lag,.45)
    near(hull.extent.value,1)
    field.update(4,1.91+lag)
    near(hull.extent.value,0)
    field.dispose()
    weapon.dispose()
    for(const spread of [0,.34,1]){
      const state=parseState({...defaultState(id),spread})
      const link=new URL(variationLink(state,'http://localhost/'))
      assert.equal(initialState(null,link.searchParams,id,false).spread,spread)
    }
  }
})

test('shaped rounds and piercing reference beams use their own geometry',()=>{
  const play=(id,change={})=>createVFX({...defaultState(id),...change})
  for(const id of [5034,5037,5041,5044]){
    const effect=play(id)
    assert.ok(find(effect.group,'Faceted lance'))
    effect.dispose()
  }
  const blade=play(5042)
  assert.ok(find(blade.group,'Wingtip filaments'))
  const razor=uniforms(blade.group,'Wingtip filaments')
  assert.equal(razor.travel.value,1.86)
  near(razor.launch.value.distanceTo(razor.contact.value),16)
  assert.deepEqual(actionProfile(defaultState(5042)).origin,razor.launch.value.toArray())
  assert.ok(find(blade.group,'Crescent cutting edge'))
  assert.equal(find(blade.group,'Ionised wake'),undefined)
  assert.equal(find(blade.group,'Exhaust sparks'),undefined)
  blade.dispose()
  const pulse=play(5043)
  pulse.update(travelTime(defaultState(5043))+.19)
  assert.equal(find(pulse.group,'Pulsar corona').visible,true)
  assert.equal(find(pulse.group,'Pulsar rebound').visible,true)
  pulse.dispose()
  const field=play(5017,{shieldMode:'break'})
  const laser=uniforms(field.group,'Ionised wake')
  assert.equal(laser.shape.value,0)
  assert.equal(laser.pierce.value,1)
  assert.ok(laser.destination.value.distanceTo(laser.contact.value)>2*uniforms(field.group,'Reactive armour').radii.value.x)
  field.dispose()
})

test('the helix flows past impact and the null core rebounds after it disappears',()=>{
  const helix=createVFX(defaultState(5034))
  const contact=travelTime(defaultState(5034))
  helix.update(contact+.07)
  assert.ok(find(helix.group,'Faceted lance').visible)
  helix.update(contact+1.1)
  assert.equal(find(helix.group,'Faceted lance').visible,false)
  assert.ok(find(helix.group,'Ionised wake').visible)
  helix.update(contact+1.37)
  assert.equal(find(helix.group,'Ionised wake').visible,false)
  helix.dispose()
  const star=createVFX(defaultState(5040))
  const time=travelTime(defaultState(5040))
  star.update(time+.31)
  assert.ok(find(star.group,'Dark core').visible)
  assert.ok(find(star.group,'Accretion streams').visible)
  assert.equal(find(star.group,'Collapse wave').visible,false)
  star.update(time+.62)
  assert.equal(find(star.group,'Dark core').visible,false)
  assert.ok(find(star.group,'Collapse wave').visible)
  assert.equal(uniforms(star.group,'Contact star').counterwave.value,1)
  star.update(time-.12)
  assert.equal(find(star.group,'Collapse wave').visible,false)
  assert.equal(find(star.group,'Accretion streams').visible,false)
  star.dispose()
})

test('warheads scatter from their own surface normals and detonate in arrival order',()=>{
  const from=new T.Vector3(-8,1,1),point=new T.Vector3(1,1,1)
  const center=new T.Vector3(4,1,1),radii=new T.Vector3(3,2,2)
  const normal=new T.Vector3(-1,0,0)
  for(const id of [5038,5039]){
    const group=new T.Group()
    const options={id,seed:901,from,point,center,radii,normal}
    const targets=createSpaceTargets(options)
    const weapon=createSpaceWeapon(group,{...options,targets})
    const field=createSpaceField(group,{...options,id:5021,targets})
    const plume=find(group,'Warhead fire and smoke')
    const shards=find(group,'Ricocheting armour')
    const u=plume.material.uniforms
    assert.equal(uniforms(group,'Reactive armour').explosive.value,1)
    assert.ok(plume.geometry.instanceCount>=4*targets.count)
    assert.equal(u.count.value,targets.count)
    assert.ok(u.calibre.value<(id===5039?.6:.9))
    assert.ok(u.shockSize.value>u.calibre.value*2)
    assert.equal(u.delay.value,targets.delay)
    weapon.update(2,-.01)
    assert.equal(plume.visible,false)
    assert.equal(shards.visible,false)
    point.set(4,3,1)
    normal.set(0,1,0)
    targets.update()
    weapon.update(2.2,.19)
    assert.ok(plume.visible&&shards.visible)
    assert.ok(u.outward.value.equals(normal))
    for(let i=0;i<targets.count;i++){
      assert.equal(u.shockNormals.value[i],targets.normals[i])
      assert.equal(u.shockSites.value[i],targets.points[i])
    }
    const lag=(targets.count-1)*targets.delay
    weapon.update(3.2+lag,1.19+lag)
    assert.equal(plume.visible,false)
    assert.equal(shards.visible,true)
    weapon.update(3.4+lag,1.39+lag)
    assert.equal(shards.visible,false)
    weapon.dispose()
    field.dispose()
    point.set(1,1,1)
    normal.set(-1,0,0)
  }
})

test('a veiled field sleeps until a contact, adds up its wakes and keeps the modes that show it',()=>{
  const center=new T.Vector3(),radii=new T.Vector3(3,2,2)
  const point=new T.Vector3(-3,0,0),normal=new T.Vector3(-1,0,0)
  const make=(id,options)=>{
    const group=new T.Group(),field=createSpaceField(group,{seed:5,id,center,radii,point,normal,mode:'impact',...options})
    return {field,group,u:(group.children[0].children[0] as RenderNode).material.uniforms}
  }
  for(const {id} of spaceFields){
    const {field,group,u}=make(id,{veil:1})
    const moving=group.children[0].children.filter(m=>/currents|scales|arcs|Petals|Stems/.test(m.name))
    field.update(1,-.5)
    assert.equal(u.bare.value,0)
    assert.ok(u.wakes.value.every(w=>w.w<0)&&moving.every(m=>!m.visible),'asleep '+id)
    field.update(1.6,.1)
    near(u.wakes.value[0].w,.1)
    near(u.wakes.value[0].x,-1)
    assert.ok(moving.every(m=>m.visible),'awake '+id)
    field.update(9,7.5)
    assert.ok(moving.every(m=>!m.visible),'asleep again '+id)
    field.dispose()
  }
  const rounds=Array.from({length:8},(_,i)=>({point:new T.Vector3(0,2,0),age:i*.1,weight:1}))
  const {field,u}=make(5017,{veil:1})
  field.update(2,0,0,1,rounds)
  assert.equal(u.wakes.value.length,maxWakes)
  assert.ok(u.wakes.value.every((w,i)=>w.w>=0&&w.y===1&&u.wakeForce.value[i]>0))
  field.dispose()
  const heavy=make(5017,{veil:1,weaponId:5043}),light=make(5017,{veil:1,weaponId:5029})
  for(const {field} of [heavy,light])field.update(3,1.2)
  assert.ok(heavy.u.wakeForce.value[0]>light.u.wakeForce.value[0]&&heavy.u.wakes.value[0].w<light.u.wakes.value[0].w)
  for(const [mode,at] of [['powered',2],['still',2],['raise',.4]] as const){
    const {field,u}=make(5017,{veil:1,mode})
    field.update(at,at-4)
    assert.ok(u.rouse.value>.6,mode)
    field.dispose()
  }
  const open=make(5017,{veil:0})
  assert.equal(open.u.bare.value,1)
  const broken=make(5017,{veil:1,mode:'break'})
  assert.ok(broken.u.stand.value>.1&&open.u.stand.value===0)
})
