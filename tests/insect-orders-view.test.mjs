import test from 'node:test'
import assert from 'node:assert/strict'
import {pages,collection} from '../scripts/insect-review/catalogue.js'
import {detailView} from '../scripts/insect-review/detail.js'
import {closeUp} from '../scripts/insect-review/macro.js'
import {lineup} from '../scripts/insect-review/navigation.js'
import {records} from '../src/packs/insects/list.js'
import pack from '../src/packs/insects/pack.js'
import runtime,{forms} from '../src/packs/insects/runtime.js'

const catalog=pack.catalog()
const rows=lineup(collection,records,catalog,pages)
test('study search accepts accents, common names, scientific names, actions and IDs',()=>{
  const results=query=>rows.filter(r=>r.matches(query)).map(r=>r.id)
  assert.deepEqual(results(''),rows.map(r=>r.id))
  assert.deepEqual(results('  lisciec KROK '),[5210])
  assert.deepEqual(results('LIŚCIEC'),[5210])
  assert.deepEqual(results('ssawka'),[5213])
  assert.deepEqual(results('#5223'),[5223])
  assert.deepEqual(results('ornatus'),[])
  assert.deepEqual(results('Hymenopus CHWYT'),[5208])
  assert.deepEqual(results('pszczoła miodna'),[5189])
  assert.deepEqual(results('5192'),[])
  assert.deepEqual(results('tipula'),[])
})

test('each behaviour close-up follows a continuous reversible arc on the shared cinema rail',()=>{
  const focus=records.filter(r=>pages[r.form].focus)
  assert.equal(focus.length,16)
  const rail=runtime.kinds[0].camera
  for(const record of focus)for(const seed of [0,record.id,4294967295]){
    const {form,duration}=record,preset=catalog.find(c=>c.id===record.id)
    const settings={...preset,viewMode:'cinema',seed}
    const cinema=t=>rail.frame(settings,t/duration)
    const plan=forms[form].plan(seed)
    const make=loads=>detailView(record,plan,loads,cinema,closeUp(form,plan))
    const {at,frame}=make([1]),paired=make([.4,1.6])
    assert.equal(at,pages[form].focus.at)
    const first=frame(at)
    const radius=({eye,aim})=>Math.hypot(...eye.map((v,i)=>v-aim[i]))
    assert.ok(radius(first)<radius(cinema(at)),form)
    const before=frame(at-1.08)
    const normal=cinema(at-1.08)
    closeUp(form,plan)(at-1.08,normal)
    assert.ok(Math.abs(radius(before)-radius(normal))<1e-8,form)
    for(let i=0;i<120;i++){
      const t=duration*i/120
      const a=frame(t),b=frame(t+.0001)
      assert.ok(radius(a)>.42&&a.fitLens>=record.fit,form)
      assert.deepEqual(paired.frame(t),a,form)
      for(const key of ['eye','aim'])for(let j=0;j<3;j++)
        assert.ok(Math.abs(a[key][j]-b[key][j])<.009,form+' at '+t)
    }
    assert.deepEqual(frame(at),first)
  }
})
