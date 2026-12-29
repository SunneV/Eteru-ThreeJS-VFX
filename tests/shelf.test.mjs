import test from 'node:test'
import assert from 'node:assert/strict'
import {shelf} from '../src/core/shelf.js'

test('what is lent is worked out once and cleared when the last one gives it back',()=>{
  let made=0;const cleared=[],s=shelf(2,v=>cleared.push(v)),make=()=>++made
  assert.equal(s.borrow('a',make),1)
  assert.equal(s.borrow('a',make),1)
  s.giveBack('a');assert.deepEqual(cleared,[])
  s.giveBack('a');s.giveBack('a');assert.deepEqual(cleared,[1])
  assert.equal(s.borrow('a',make),1,'the result itself stays for the next one')
})
test('only results nobody uses make room',()=>{
  let made=0;const s=shelf(1),make=()=>++made
  s.borrow('a',make);s.borrow('b',make)
  assert.equal(s.borrow('a',make),1)
  s.giveBack('b');s.borrow('c',make)
  assert.equal(s.borrow('b',make),4)
})
