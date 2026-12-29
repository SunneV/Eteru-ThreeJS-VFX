import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import {createDirector} from '../src/engine/director.js'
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

test('a narrow screen widens the lens and leaves the camera in front of the mountains',()=>{
  const seen=(form,aspect,seconds)=>{
    const camera=new PerspectiveCamera(37,aspect,.1,200),target=new Vector3(0,1.5,0)
    camera.position.set(0,3.34,13.16);camera.lookAt(target)
    let shot
    createDirector(camera)({form,duration:18.6,viewMode:'cinema',shot:'auto',style:'film'},seconds,target,()=>{
      shot={place:camera.position.clone(),width:Math.tan(camera.fov*Math.PI/360)*aspect}
    })
    return shot
  }
  for(const form of viewedForms)for(const seconds of [5.4,8.8,10.6,14.2]){
    const wide=seen(form,16/9,seconds),square=seen(form,.6,seconds)
    for(const aspect of [9/16,9/19.5]){
      const tall=seen(form,aspect,seconds)
      assert.ok(tall.place.distanceTo(wide.place)<.01,`${form} moves back at ${seconds} s`)
      assert.ok(Math.abs(tall.width-square.width)<1e-6,`${form} is cut at ${seconds} s`)
    }
  }
})
