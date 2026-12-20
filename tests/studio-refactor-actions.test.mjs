import test from 'node:test'
import assert from 'node:assert/strict'
import {actionMap,parseAction} from '../src/ui/editorActions.js'
import {catalogReference} from '../src/ui/editorDocument.js'

test('editor actions preserve nested keys, empty fields and graph suffixes',()=>{
  for(const action of ['toggle','id:4601','libFocus:bolide-school:0:4601','sceneSolo::effect:id','view:','symbol::']){
    const [name,key,...suffix]=action.split(':')
    assert.deepEqual(parseAction(action),{
      action,name,key,value:suffix.join(':'),tail:action.split(':').slice(1).join(':')
    })
  }
})

test('command aliases share one handler and collisions are rejected',()=>{
  const invoke=({name})=>name
  const actions=actionMap({'toggle restart':invoke},{play:invoke})
  assert.equal(actions.get('toggle')(parseAction('toggle')),'toggle')
  assert.equal(actions.get('restart')(parseAction('restart')),'restart')
  assert.equal(actions.get('play'),invoke)
  assert.equal(actions.get('toString'),undefined)
  assert.throws(()=>actionMap({'view play':invoke},{play:invoke}),/Duplicate editor action play/)
})

test('editor catalog lookup joins numeric and prefixed references without accepting draft IDs',()=>{
  const doc=catalogReference('fx:4601')
  assert.ok(doc)
  assert.deepEqual(catalogReference(4601),doc)
  assert.deepEqual(catalogReference('4601'),doc)
  assert.equal(catalogReference('draft:4601'),null)
  assert.equal(catalogReference('fx:missing'),null)
})
