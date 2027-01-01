import test from 'node:test'
import assert from 'node:assert/strict'
import {versionsOf} from '../src/catalog/versions.js'
import {records,bloom,dew} from '../src/packs/meadow/list.js'
import {forms} from '../src/packs/meadow/runtime.js'
import {beadSeats} from '../src/shared/meadow/blade/dew.js'
import {suite} from './lib/choreography.mjs'

suite({kind:'meadow',term:'meadowflora',count:2,records,forms,textureOwners:[]})

test('both plants are independent first editions',()=>{
  records.forEach(({id})=>assert.deepEqual(versionsOf(id),[1]))
})

const seeds=[0,7,11,45,5192,5193,4294967295]
test('dew sits inside the blade and adjacent beads stay separate before release',()=>{
  for(const seed of [...seeds,...Array.from({length:64},(_,i)=>781*i)]){
    for(const count of dew.seed.count){
      const droplets=beadSeats(seed,count,dew.hit+.207)
      assert.equal(droplets.length,count)
      for(const [i,dot] of droplets.entries()){
        assert.ok(dot.u>.06&&dot.u<.94&&Math.abs(dot.v)<1)
        for(let j=0;j<i;j++){
          const other=droplets[j]
          if(dot.v*other.v>0){
            assert.ok(5.17*Math.abs(dot.u-other.u)>1.08*(dot.radius+other.radius))
          }
        }
      }
    }
  }
})

test('the gust bows the stem before release and pollen leaves on the return stroke',()=>{
  const {plan,oscillation}=forms.cornflower
  for(const seed of seeds){
    const p=plan(seed),a=oscillation(p,.4),b=oscillation(p,1.6)
    const at=bloom.hit-.062
    assert.ok((a(at,{}).lean-b(at,{}).lean)*p.direction>.1)
    assert.ok(b(at,{}).stem<a(at,{}).stem-.12)
    assert.ok(b(at+.16,{}).stem>b(at,{}).stem+.12)
  }
})

test('the midrib sinks before the tip, then lifts the dew off the margins',()=>{
  const {plan,bounce}=forms.dewleaf
  for(const seed of seeds){
    const p=plan(seed),a=bounce(p,.4),b=bounce(p,1.6)
    const at=dew.hit
    assert.equal(a(0,{}).reach,0)
    assert.equal(b(dew.duration,{}).reach,0)
    assert.ok(b(at+.113,{}).stem<a(at+.113,{}).stem-.31)
    assert.ok(b(at+.228,{}).curl<b(at+.113,{}).curl-.08)
    for(const run of [a,b]){
      const after=run(at+.254,{}),before=run(at+.201,{})
      assert.ok(after.stem>before.stem)
      assert.ok(after.reach===1&&before.reach===1)
    }
  }
})
