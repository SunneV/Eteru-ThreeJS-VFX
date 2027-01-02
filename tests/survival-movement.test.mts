import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun} from '../src/survival/simulation.js'
import {advanceMovement,prepareDash,releaseDash} from '../src/survival/movement.js'
import {spawnEnemy} from '../src/survival/entities.js'
import {rebuild} from '../src/survival/progression.js'
import {DASH_LEVELS} from '../src/survival/data.js'

function route(level,wall,foe?,tx=5){
  const r=createRun({arena:false})
  r.dashLevel=level
  rebuild(r)
  if(foe!=null)spawnEnemy(r,'zombie',foe,0)
  if(wall)r.walls.push({x:wall,z:0,hx:.24,hz:1.75,height:2})
  Object.assign(r.input,{tx,tz:0,hasPointer:true})
  assert.ok(prepareDash(r))
  for(let n=0;n<12;n++)advanceMovement(r,1/60)
  return r
}

test('Dash stops at bodies, Blink skips bodies and Rift Gate crosses solid geometry',()=>{
  assert.deepEqual(DASH_LEVELS.map(p=>p.name),['Dash','Blink','Rift Gate'])
  for(const [level,kind] of [[1,'Enemy'],[2,'Wall'],[3,null]]){
    const r=route(level,3.8,1.8)
    const {bx,bz,blocked}=r.dashPreview
    assert.equal(blocked,kind)
    assert.equal(bz,0)
    if(level===1)assert.ok(bx>.5&&bx<1.46)
    if(level===2)assert.ok(bx>3&&bx<3.16)
    if(level===3)assert.equal(bx,5)
    assert.ok(releaseDash(r))
    for(let i=0;i<30;i++)advanceMovement(r,1/60)
    assert.equal(r.x,bx)
    assert.equal(r.z,bz)
  }
})

test('Rift Gate never exits inside a wall or outside the intended range',()=>{
  const r=route(3,5,1.5)
  assert.ok(r.dashPreview.bx>4&&r.dashPreview.bx<4.36)
  const long=route(3,6,2,23)
  assert.equal(long.dashPreview.bx,DASH_LEVELS[2].distance)
})

test('a blocked step never consumes a charge, and a retreat is possible from contact',()=>{
  const blocked=route(1,null,.2)
  assert.equal(releaseDash(blocked),false)
  assert.equal(blocked.dashCharges,1)
  assert.equal(blocked.dash,null)
  const away=route(1,null,-.21)
  assert.equal(away.dashPreview.bx,DASH_LEVELS[0].distance)
  assert.ok(releaseDash(away))
  const jammed=route(2,.65)
  assert.equal(releaseDash(jammed),false)
  assert.equal(jammed.dashCharges,1)
})
