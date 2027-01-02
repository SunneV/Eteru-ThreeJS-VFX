import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as tick} from 'node:timers/promises'
import '../src/kinds.js'
import {byId} from '../src/catalog/collection.js'
import {registerLoader} from '../src/core/registry.js'
import {createEditorSelection} from '../src/ui/editorPresets.js'

test('a unique query fetches its runtime once and Enter reuses the pending request',async t=>{
  const id=1537,{kind}=byId.get(id)
  let release,requests=0
  const pending=new Promise(resolve=>{release=resolve})
  registerLoader(kind,[kind],()=>{requests++;return pending})
  const selected=[],stage={preparePreview:()=>assert.fail('stale preview')}
  const selection=createEditorSelection({
    read:()=>({state:{id:1},stage}),
    apply:value=>selected.push(value),
    toast:message=>assert.match(message,/Loading/)
  })
  t.after(()=>selection.dispose())
  selection.anticipate(id)
  assert.equal(requests,0)
  selection.anticipate(id,false,'search')
  assert.equal(requests,1)
  selection.selectEffect(id)
  assert.equal(requests,1)
  assert.deepEqual(selected,[])
  release()
  await tick()
  assert.deepEqual(selected,[id])
})
