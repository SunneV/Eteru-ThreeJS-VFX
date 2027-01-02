import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {byId} from '../src/catalog/collection.js'
import {wingScore} from '../src/packs/prism/wings.js'
import {gestureFlights} from '../src/packs/gesture/flights.js'
import {givenAt,keptAt,wingGive,wingKept} from '../src/shared/wingGive.js'
import {scoreFlights} from '../src/shared/mythosFlights.js'
import {wingAt,wingFlight} from '../src/shared/wings/index.js'

// Angle of a feather at its tip: v 0 is the front edge, 1 the last one.
const lead=.78,trail=-.55,flightOf=seed=>wingFlight({seed,seconds:3.2,opens:.06,hits:[1.5],leaves:2.1,size:4.7,lead,trail,fold:-1.24,swing:.7,loose:.6,high:1.14})
const birdOf=id=>{const {list,uniforms}=scoreFlights(byId.get(id),byId.get(id).score),{name,plan}=list.find(f=>f.form==='wing');return {map:uniforms[name+'Map'].value,plan}}
const spread=(flight,side,t,at)=>{
  const angles=Array.from({length:9},(_,i)=>lead+(trail-lead)*i/8+at(flight,side,1-.3*i/8,i/8,t,.08*i/8)[0])
  return {wide:angles[0]-angles[8],crossed:angles.filter((a,i)=>i&&a>angles[i-1]).length}
}
const raw=(flight,side,s,v,t,late)=>wingAt(flight,side,s,v,t-late)

test('an open wing stays open at the blow, one that is folded is shut',()=>{
  let shut=0
  for(const [seed,flight] of [...[1,7].map(n=>[n,flightOf(n)] as const),...[3297,3210,4247].map(id=>[id,birdOf(id)] as const)]){
    const from=flight.plan.opens+1.1*flight.plan.unfolds
    for(let t=from;t<flight.plan.leaves;t+=.03)for(const side of [-1,1]){
      const {wide,crossed}=spread(flight,side,t,givenAt)
      assert.ok(wide>.74*(lead-trail),`seed ${seed}: ${wide.toFixed(2)} at ${t.toFixed(2)} s`)
      assert.equal(crossed,0,`seed ${seed}: feathers cross at ${t.toFixed(2)} s`)
      const loose=spread(flight,side,t,raw)
      if(loose.crossed||loose.wide<.74*(lead-trail))shut++
    }
    assert.ok(spread(flight,1,flight.plan.opens,givenAt).wide<.35*(lead-trail),'it unfolds from a closed wing')
  }
  assert.ok(shut>20,'without it the same wings shut')
})

test('a feather bends but does not roll in',()=>{
  for(const seed of [1,2,3303]){
    const flight=flightOf(seed)
    for(let t=1;t<2.6;t+=.02){
      const lag=givenAt(flight,1,1,0,t,0,{bend:.55})[0]-givenAt(flight,1,.35,0,t,0,{bend:.55})[0]
      assert.ok(Math.abs(lag)<.75,`${lag.toFixed(2)} at ${t.toFixed(2)} s`)
    }
  }
  // Loose feathers that the air whirls round do not break in the middle.
  const {list,uniforms}=gestureFlights(byId.get(3310)),{plan}=list[0],flight={map:uniforms.plumeMap.value,plan}
  for(let t=plan.opens;t<plan.seconds;t+=.04)for(const side of [-1,1])for(let s=.1;s<1.01;s+=.1){
    const [turn,sweep]=givenAt(flight,side,s,1,t,.08,{bend:.7,close:.2,part:.35}),step=turn-givenAt(flight,side,s-.1,1,t,.08,{bend:.7,close:.2,part:.35})[0]
    assert.ok(Math.abs(step)<.5&&Math.abs(sweep)<=1,`${step.toFixed(2)} at ${t.toFixed(2)} s`)
  }
  // A feather that lies flat gets shorter as a whole: its points stay in one line.
  const [x,y]=keptAt(2,.2,4.4,4),[X,Y]=keptAt(4,.4,4.4,4)
  assert.ok(Math.abs(y/x-Y/X)<1e-9&&Math.abs(X/x-2)<1e-3&&X<3.7)
  assert.deepEqual(keptAt(0,3,4.4,4),[0,3])
})

test('the code for the card keeps to words that GLSL leaves free',()=>{
  const words=new Set(`${wingGive('wing',{part:.3})}${wingKept}`.match(/[a-zA-Z_]\w*/g))
  for(const word of ['short','long','half','fixed','double','input','output','filter','common','active','partition','sample','smooth','flat'])assert.ok(!words.has(word),word)
})

test('wings make room for the gesture that comes after their blow',()=>{
  const moth=wingScore(byId.get(3703),12),bloom=(57-moth.since)*byId.get(3703).duration/100
  assert.ok(moth.breaks>moth.hit&&moth.breaks<bloom+.1&&moth.breaks<moth.leaves+.24)
  assert.ok(wingScore(byId.get(3708),44).breaks>5,'nothing comes after the blow')
  const wing=id=>scoreFlights(byId.get(id),byId.get(id).score).list.find(f=>f.form==='wing')
  assert.ok(wing(3644).burns[0]<.6)
  assert.ok(!wing(3297).burns)
  const [plume,tail]=gestureFlights(byId.get(3310)).list.map(f=>f.plan)
  assert.ok(.59+tail.opens>plume.strokes[0][0],'the tail opens when the first pair has struck')
})
