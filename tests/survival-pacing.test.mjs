import test from 'node:test'
import assert from 'node:assert/strict'
import {COLUMNS,STEP,createCadence,createFramePacing} from '../src/survival/framePacing.js'
import {defaultSurvivalSave,saveSurvivalSave} from '../src/survival/storage.js'

const near=(a,b,slack)=>assert.ok(Math.abs(a-b)<=slack,`${a} is not ${b}`)
const run=(pacing,from,gap,frames)=>{
  let now=from
  for(let i=0;i<frames;i++)pacing.push(now+=gap)
  return now
}

test('rates follow the frames of the last second only',()=>{
  for(const rate of [24,60,144,165,240,360]){
    const pacing=createFramePacing()
    run(pacing,1,1000/rate,rate*2)
    const {fps,ms}=pacing.read({})
    near(fps,rate,.01)
    near(ms,1000/rate,.001)
    const now=run(pacing,2001,10,150)
    near(pacing.read({}).fps,100,.7)
    run(pacing,now,50,21)
    near(pacing.read({}).fps,20,.01)
  }
})

test('a pause is not a slow frame, while a freeze is one',()=>{
  const pacing=createFramePacing()
  const now=run(pacing,1,10,200)
  pacing.rest()
  pacing.push(now+90000)
  pacing.push(now+90010)
  near(pacing.read({}).fps,100,.01)
  pacing.push(now+92010)
  const {fps,ms}=pacing.read({})
  near(fps,.5,.001)
  near(ms,2000,.01)
})

test('the graph keeps every slow frame and stays true to time',()=>{
  const pacing=createFramePacing()
  let now=run(pacing,1,5,2000)
  const tall=()=>Array.from({length:COLUMNS},(_,n)=>pacing.column(n)).filter(gap=>gap>6)
  assert.equal(tall().length,0)
  pacing.push(now+=40)
  now=run(pacing,now,5,40)
  assert.deepEqual(tall(),[40])
  pacing.push(now+=STEP*5)
  now=run(pacing,now,5,32)
  assert.equal(tall().filter(gap=>gap===STEP*5).length,5)
  run(pacing,now,5,COLUMNS*STEP/5+STEP)
  assert.equal(tall().length,0)
})

// Frames drawn in a second of a display, after it has found its refresh.
function drawn(cadence,hz,odd=[]){
  let now=1000,frames=0
  for(let i=0;i<hz*3;i++){
    now+=odd.includes(i)?2:1000/hz
    if(cadence.due(now)&&i>=hz*2)frames++
  }
  return frames
}

test('a phone draws in even steps of its display and never below sixty',()=>{
  for(const [hz,frames] of [[60,60],[90,90],[120,60],[144,72],[165,83],[240,60]])
    near(drawn(createCadence(),hz),frames,1)
  // One odd timestamp does not pass for a faster display.
  near(drawn(createCadence(),90,[40,41]),90,1)
  // A late frame is shown at once, whatever the step.
  const cadence=createCadence()
  drawn(cadence,120)
  assert.ok(cadence.due(9000)&&!cadence.due(9008.3)&&cadence.due(9025))
})

test('the counter setting survives a save and rejects unknown values',()=>{
  const base=defaultSurvivalSave()
  assert.equal(base.fps,'on')
  for(const fps of ['off','on','advanced'])assert.equal(saveSurvivalSave({...base,fps}).fps,fps)
  for(const fps of [undefined,true,'full'])assert.equal(saveSurvivalSave({...base,fps}).fps,'on')
})
