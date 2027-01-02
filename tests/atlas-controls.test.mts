import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {defaultState,rangeFor,restoreNumbers} from '../src/api/state.js'
import {kindParams} from '../src/core/document/schema.js'
import {validate} from '../src/api/index.js'
import {effects} from '../src/catalog/collection.js'
import {presetToCreativeDoc} from '../src/catalog/creativeConvert.js'
import {project} from '../src/export/files.js'
import {specific} from '../src/ui/inspector.js'
import {createCreativeStudio} from '../src/ui/creativeStudio.js'

const neutral={atlasGravity:0,atlasMorph:1,atlasForce:0,atlasX:0,atlasY:1.5,atlasZ:0}
const edits={atlasGravity:-.65,atlasMorph:1.22,atlasForce:1.35,atlasX:-2.1,atlasY:3.3,atlasZ:1.2}
const keys=Object.keys(neutral)
const pick=state=>Object.fromEntries(keys.map(key=>[key,state[key]]))
const atlas=effects.filter(e=>e.kind==='atlas')

test('all Volume Atlas controls are local, bounded and preserved in both project formats',()=>{
  const schema=kindParams('atlas').properties as Record<string,import('../src/core/parameterTypes.js').ParameterSpec>
  assert.ok(atlas.length)
  for(const record of atlas){
    const state=defaultState(record.id)
    restoreNumbers(state,{})
    assert.deepEqual(pick(state),neutral)
    for(const key of keys){
      const [,min,max]=rangeFor(state,key)
      assert.deepEqual([schema[key].minimum,schema[key].maximum,schema[key].default],[min,max,state[key]])
    }
    const saved=JSON.parse(project({...state,...edits}))
    restoreNumbers(state,saved.settings)
    assert.deepEqual(pick(state),edits)
    const doc=JSON.parse(JSON.stringify(presetToCreativeDoc(state)))
    assert.equal(validate(doc).ok,true,record.short)
    assert.deepEqual(pick(doc.layers[0].effect.render.params),edits)
  }
  const state=defaultState(atlas[0].id)
  restoreNumbers(state,{atlasGravity:-5,atlasMorph:3,atlasForce:5,atlasX:-8,atlasY:-1,atlasZ:9})
  assert.deepEqual(pick(state),{atlasGravity:-2,atlasMorph:2,atlasForce:2,atlasX:-4,atlasY:0,atlasZ:4})
  const unrelated=defaultState(4767)
  restoreNumbers(unrelated,edits)
  for(const key of keys){
    assert.equal(key in unrelated,false)
    assert.equal(rangeFor(unrelated,key),undefined)
    assert.equal(key in kindParams(unrelated.kind).properties,false)
  }
})

test('the Tune panel and Creative Motion tab edit the same six fields',async()=>{
  const state=defaultState(atlas[0].id)
  const rows=[]
  specific(state,{optionsList:()=>'',range:key=>{rows.push(key);return ''}})
  assert.deepEqual(rows,keys)
  const {window,document}=parseHTML('<html><body><main><canvas id="view"></canvas></main></body></html>')
  Object.assign(globalThis,{window,document,innerWidth:1280,innerHeight:900})
  let raw=presetToCreativeDoc(state),preview
  for(const key of keys)delete raw.layers[0].effect.render.params[key]
  const studio=createCreativeStudio({
    stageEl:document.querySelector('main'),getStage:()=>null,getTime:()=>0,
    getState:()=>state,getDoc:()=>({raw}),getDuration:()=>raw.duration,
    onCommitDoc:next=>{raw=next as typeof raw},onPreviewDoc:next=>{preview=next}
  })
  try{
    studio.setActive(true)
    document.querySelector<HTMLElement>('[data-cr="tab:motion"]').click()
    for(const key of keys){
      const input=document.querySelector<HTMLInputElement>('[data-cr-field="blkParam:'+key+'"]')
      assert.equal(Number(input.value),neutral[key])
      input.value=String(edits[key])
      input.dispatchEvent(new window.Event('input',{bubbles:true}))
      assert.equal(preview.layers[0].effect.render.params[key],edits[key])
      input.dispatchEvent(new window.Event('change',{bubbles:true}))
      await Promise.resolve()
    }
    assert.deepEqual(pick(raw.layers[0].effect.render.params),edits)
    assert.equal(validate(raw).ok,true)
  }finally{studio.dispose()}
})
