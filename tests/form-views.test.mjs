import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {hasView,viewAt,viewedForms} from '../src/engine/formViews.js'

const forms=new Set(readdirSync(new URL('../src/effects/forms/',import.meta.url)).map(f=>f.replace(/\.js$/,'')))

test('every camera of a form belongs to a form and moves without a jump',()=>{
  for(const form of viewedForms){
    assert.ok(forms.has(form),form)
    let last
    for(let i=0;i<=400;i++){
      const {eye,aim,half}=viewAt({form},i/400),now=[...eye,...aim,half]
      assert.ok(now.every(Number.isFinite),`${form} at ${i/400}`)
      if(last)assert.ok(Math.max(...now.map((v,j)=>Math.abs(v-last[j])))<.6,`${form} jumps at ${i/400}`)
      last=now
    }
  }
})

test('the camera of a form gives way to the plain view and to other effects',()=>{
  assert.equal(hasView({form:'phoenix'}),true)
  assert.equal(hasView({form:'phoenix',viewMode:'normal'}),false)
  assert.equal(hasView({form:'phoenix',main:false}),false)
  assert.equal(hasView({form:'toString'}),false)
  assert.equal(hasView({}),false)
})
