import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {parseHTML} from 'linkedom'
import '../src/runtime.js'
import {actionPlan,edit,get,resolve,schema,settings} from '../src/api/index.js'
import {createActionPreview} from '../src/actors/preview.js'
import {effects} from '../src/catalog/collection.js'
import {byKey} from '../src/catalog/identity.js'
import {stateFor} from '../src/core/document/state.js'
import {payloadTypes,volleyBody} from '../src/effects/ballistics/catalog.js'
import {volleyContacts} from '../src/effects/ballistics/contacts.js'
import {flightCurve,shotPlan} from '../src/effects/ballistics/plan.js'
import {createVFX} from '../src/engine/engine.js'
import {shotControls} from '../src/ui/volley.js'

test('all volley skins preserve the authored aim, timings, rig and shield damage',()=>{
  const rows=effects.filter(e=>e.kind==='volley')
  assert.ok(rows.length>=312)
  for(const record of rows){
    const ref=stateFor(record)
    const paths=shotPlan(ref),events=volleyContacts(ref),actor=actionPlan(ref)
    const curve=flightCurve(ref)
    for(const payload of payloadTypes){
      const state={...ref,payload}
      const label=record.short+' '+payload
      assert.deepEqual(shotPlan(state),paths,label)
      assert.deepEqual(volleyContacts(state),events,label)
      assert.deepEqual(flightCurve(state),curve,label)
      assert.deepEqual(actionPlan(state),actor,label)
    }
  }
})

test('a visual override survives JSON, scene bindings and old documents without a payload',async()=>{
  const row=byKey('volley:golden-arsenal-x10')
  const doc=await get(row.id)
  delete doc.render.params.payload
  assert.deepEqual(volleyBody(doc.render.params),volleyBody(row))
  assert.deepEqual(schema('volley').properties.payload.enum,payloadTypes)
  for(const payload of payloadTypes){
    const changed=await edit(doc,{render:{params:{payload}}})
    assert.ok(changed.validation.ok)
    const {state}=await settings(JSON.parse(JSON.stringify(changed.doc)))
    assert.equal(state.payload,payload)
    assert.equal(state.variant,row.variant)
    assert.equal(state.arrow,row.arrow)
    const scene=await resolve({format:'eteru-vfx/1',level:'scene',name:'Swap',
      actors:[{as:'volley',use:'fx:'+row.id,with:{payload}}]})
    assert.equal(scene.actors[0].effect.render.params.payload,payload)
  }
  assert.equal((await edit(doc,{render:{params:{payload:'unknown'}}})).validation.ok,false)
})

test('body meshes are distinct and never change GPU launch, bend and destination data',()=>{
  for(const key of ['volley:golden-arsenal-x10','combinations:forest-archers']){
    const original=stateFor(byKey(key))
    const bodies=new Set()
    let data,base
    for(const payload of [...payloadTypes,undefined]){
      const fx=createVFX({...original,lod:0,style:'cinematic',payload})
      try{
        fx.update(original.duration*.47,[0,0])
        const group=fx.group.children[0].children[0]
        const origins=shotPlan(original).map((_,i)=>new T.Vector3(-3,i*.1,1))
        group.userData.setVolleyOrigins(origins)
        const body:RenderNode=group.children.find((m:RenderNode)=>m.renderOrder===5&&m.geometry?.attributes.actorOrigin)
        const attrs=body.geometry.attributes
        const flight=['actorOrigin','originData','bendA','bendB','endData'].map(name=>attrs[name]?.array)
        if(!data)data=flight
        assert.deepEqual(flight,data,key+' '+payload)
        const vertices=attrs.position.array
        assert.ok(vertices.every(Number.isFinite))
        if(payload==='native')base=vertices
        if(payload===undefined)assert.deepEqual(vertices,base,key)
        else if(payload!=='native')bodies.add(vertices.join())
      }finally{fx.dispose()}
    }
    assert.equal(bodies.size,payloadTypes.length-1)
  }
})

test('Tune exposes seven named toggle buttons with exactly one selected',()=>{
  const state=stateFor(byKey('combinations:forest-archers'))
  for(const payload of payloadTypes){
    const panel=shotControls({...state,payload},{
      btn:(k,html,title,cls,attrs)=>'<button data-act="'+k+'" title="'+title+'" '+(attrs??'')+'>'+html+'</button>',
      range:()=>'',encounter:undefined,span:3
    })
    const {document}=parseHTML('<html><body>'+panel+'</body></html>')
    const buttons=[...document.querySelectorAll<HTMLElement>('[data-act^="payload:"]')]
    assert.deepEqual(buttons.map((b:HTMLElement)=>b.dataset.act),payloadTypes.map(k=>'payload:'+k))
    assert.ok(buttons.every((b:HTMLElement)=>b.title&&b.querySelector('svg path')))
    assert.deepEqual(buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map((b:HTMLElement)=>b.dataset.act),['payload:'+payload])
    assert.equal(document.querySelector('select#payload'),null)
  }
})

test('the first released arrow has a visible shaft at the socket and solo rendering resets it',()=>{
  const s={...stateFor(byKey('classic:arrow-in-flight')),style:'cinematic',lod:0}
  const fx=createVFX(s),plan=actionPlan(s),preview=createActionPreview(plan,s)
  try{
    const primary=fx.group.children[0].children[0]
    const carrier=fx.group.getObjectByName('Flight anchor')
    fx.update(0,[0,0])
    const original=carrier.scale.x
    const arrow:RenderNode=carrier.children[0]
    preview.update(preview.releaseAt,fx,new T.PointLight())
    assert.ok(carrier.scale.x>.3)
    const tip=arrow.geometry.boundingBox.max.x
    assert.ok(Math.abs(arrow.position.x+tip)<1e-6)
    primary.userData.setArrowRelease(false)
    assert.equal(carrier.scale.x,original)
    assert.equal(Math.abs(arrow.position.x),0)
    fx.update(s.duration*.48,[0,0])
    const size=carrier.scale.x
    primary.userData.setArrowRelease(true)
    assert.equal(carrier.scale.x,size)
    fx.update(0,[0,0])
    primary.userData.setArrowRelease(true)
    assert.ok(carrier.scale.x>.3)
    fx.update(0,[0,0])
    assert.equal(carrier.scale.x,original)
    assert.equal(arrow.position.x,0)
  }finally{preview.dispose();fx.dispose()}
})
