import test from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {records as animals} from '../src/packs/insects/list.js'
import {forms} from '../src/packs/insects/runtime.js'
import {wingView} from '../scripts/insect-review/wing-view.js'
import {wingMotion} from '../scripts/insect-review/wing-motion.js'
import {pages} from '../scripts/insect-review/catalogue.js'

const records=animals.filter(({form})=>!pages[form].focus)

test('each wing shot starts at rest just before visible articulation and seeks reversibly',()=>{
  assert.equal(records.length,17)
  const keys=['left','slot','leading','drive','spread','fold']
  for(const record of records){
    const {form,id,duration}=record,plan=forms[form].plan(id)
    const {open,cue,follow}=wingMotion(form,plan)
    const {at,frame}=wingView(record,plan,[1])
    assert.ok(at>cue.land&&at<open&&open<=cue.lift,form)
    const sample=follow(1),before={},after={}
    sample(at,before)
    sample(open+.38,after)
    assert.ok(keys.some(key=>Math.abs(before[key]-after[key])>.4),form)
    const first=structuredClone(frame(at))
    for(const t of [cue.lift+.53,duration,0,open,cue.land]){
      const {eye,aim,lens,fitLens}=frame(t)
      assert.ok([...eye,...aim,lens,fitLens].every(Number.isFinite),form)
      assert.ok(lens>0&&lens<90&&fitLens>=1,form)
    }
    assert.deepEqual(frame(at),first,form)
  }
})

test('in flight and on landing the lens keeps the dorsal hinge line central under either load',()=>{
  const angle=new Euler(),normal=new Vector3(),target=new Vector3()
  const pivot=new Vector3(),back=new Vector3()
  for(const record of records)for(const seed of [record.id,11]){
    const {form,duration}=record,plan=forms[form].plan(seed)
    const {x,y,follow}=wingMotion(form,plan)
    for(const levels of [[1],[.4,1.6]]){
      const samples=levels.map(follow),{frame}=wingView(record,plan,levels)
      const state:Partial<Record<'bank'|'yaw'|'pitch'|'scale'|'x'|'y'|'z',number>>={}
      // Ignore the wide establishing and exit shots. Check the instantaneous
      // physical hinge against the smoothed camera in screen space.
      for(let i=24;i<(duration-1.6)*24;i++){
        const t=i/24,{eye,aim,lens}=frame(t)
        target.fromArray(aim)
        back.fromArray(eye).sub(target)
        const distance=back.length()
        back.normalize()
        for(const sample of samples){
          sample(t,state)
          angle.set(state.bank,-state.yaw,state.pitch,'YZX')
          normal.set(0,1,0).applyEuler(angle)
          normal.x*=plan.direction
          assert.ok(back.dot(normal)>.24,form+' dorsal angle at '+t)
          pivot.set(x,y,0).applyEuler(angle).multiplyScalar(state.scale)
          pivot.x=plan.direction*(pivot.x+state.x)
          pivot.y+=state.y
          pivot.z+=state.z
          pivot.sub(target)
          const dz=pivot.dot(back)
          const halfHeight=(distance-dz)*Math.tan(lens*Math.PI/360)
          assert.ok(pivot.addScaledVector(back,-dz).length()<halfHeight*.22,form+' at '+t)
        }
      }
    }
  }
})
