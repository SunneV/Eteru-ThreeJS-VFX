import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {battleFor,command,tick} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {createScope} from '../src/starfield/scope.js'
import {TAU,wrap,firingLine} from '../src/starfield/tactics.js'

const battle=(ship='meridian')=>battleFor(campaign({ship,ships:[ship],cleared:7,auto:false}),7)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' != '+y)

class Path{
  arcs=[]
  points=[]
  moveTo(x,y){this.points.push([x,y])}
  lineTo(x,y){this.points.push([x,y])}
  arc(x,y,r,start,end,reverse=false){this.arcs.push({x,y,r,start,end,reverse})}
  closePath(){}
}

function canvas(){
  const stack=[],fills=[],labels=[]
  const ctx={
    x:0,y:0,turn:0,
    save(){stack.push({...this})},
    restore(){
      const state=stack.pop()
      for(const key of Object.keys(this))if(!(key in state))delete this[key]
      Object.assign(this,state)
    },
    stroke(){},clip(){},setLineDash(){},
    translate(x,y){this.x+=x;this.y+=y},
    rotate(angle){this.turn+=angle},
    fill(path){fills.push({path,x:this.x,y:this.y,angle:this.turn})},
    fillText(text){labels.push(text)}
  }
  return {ctx,fills,labels,stack}
}

function isolate(b,id,angle,km){
  const [pilot]=b.units
  const unit=b.units[id]
  unit.x=pilot.x+km*Math.cos(pilot.heading+angle)
  unit.z=pilot.z+km*Math.sin(pilot.heading+angle)
}

test('the bow stays up under arbitrary helm angles and a click orders an absolute world course',()=>{
  const scope=createScope(Path),b=battle(),{ctx}=canvas()
  for(const u of b.units.slice(1))u.hp=0
  assert.equal(scope.pick(b,200,75),null)
  for(const heading of [0,1.9,-1.7,Math.PI,-Math.PI]){
    b.units[0].heading=heading
    scope.draw(ctx,b,0,200,75,60)
    for(const [x,y,a] of [[200,15,0],[260,75,TAU/4],[140,75,-TAU/4],[200,135,Math.PI],[200,75,0]]){
      const pick=scope.pick(b,x,y)
      assert.equal(pick.action,'course')
      assert.equal(command(b,pick.action,pick.value),true)
      near(wrap(b.course-heading-a),0)
    }
    assert.equal(scope.pick(b,261,75),null)
    assert.equal(scope.pick(b,249,124),null)
  }
})

test('all forward, wing, aft and broadside sectors follow the gun limits, including the minimum range hole',()=>{
  for(const name of ['meridian','caldera','eclipse','aerie','manta']){
    const b=battle(name),scope=createScope(Path),guns=b.units[0].spec.loadout
    const outerRing={meridian:100,caldera:60,eclipse:80,aerie:80,manta:80}
    const radius=100,scale=86.6/outerRing[name]
    for(const [i,gun] of guns.entries()){
      const {ctx,fills}=canvas()
      scope.draw(ctx,b,i,0,0,radius)
      const arcs=fills[1].path.arcs
      const outer=arcs.filter(a=>!a.reverse),inner=arcs.filter(a=>a.reverse)
      assert.equal(outer.length,gun.mounts.length)
      assert.equal(inner.length,gun.min?outer.length:0)
      for(const arc of outer)near(arc.r,gun.range*scale)
      for(const arc of inner)near(arc.r,gun.min*scale)
      for(let deg=-180;deg<=180;deg++){
        const angle=deg*TAU/360
        const seen=outer.some(({start,end})=>Math.abs(wrap(angle-TAU/4-(start+end)/2))<=(end-start)/2+1e-8)
        assert.equal(seen,firingLine(gun,angle),gun.key+' '+deg)
      }
    }
  }
})

test('each projected contact selects its unit after turning, rescaling, and stacking three distant arrows',()=>{
  const b=battle('shrike'),scope=createScope(Path)
  b.units[0].heading=2.61
  b.course=null
  for(const radius of [50,120]){
    for(const [id,angle] of [[1,-1.3],[2,.75],[3,2.4]])isolate(b,id,angle,25)
    const {ctx,fills,labels}=canvas()
    scope.draw(ctx,b,0,160,119,radius)
    const contact=fills.slice(2,-1)
    assert.equal(contact.length,3)
    assert.equal(labels[0],'80 km')
    const hit=contact.map(({x,y})=>scope.pick(b,x,y).value)
    assert.deepEqual(hit,[2,3,1])
    near(Math.atan2(contact[0].x-160,119-contact[0].y),.75)
    for(const id of [1,2,3])isolate(b,id,-.6,90+id*10)
    fills.length=0
    scope.draw(ctx,b,1,160,119,radius)
    const arrows=fills.slice(2,-1)
    assert.equal(arrows.length,3)
    for(const [i,{x,y,angle}] of arrows.entries()){
      near(angle,-.6)
      const pick=scope.pick(b,x,y)
      assert.equal(pick.action,'target')
      assert.equal(pick.value,hit[i])
      assert.equal(command(b,pick.action,pick.value),true)
      assert.ok(Math.hypot(x-160,y-119)<radius)
    }
  }
})

test('an expired contact, a completed encounter or another battle cannot leave a target behind',()=>{
  const b=battle(),scope=createScope(Path),{ctx,fills}=canvas()
  isolate(b,1,Math.PI/2,36)
  scope.draw(ctx,b,2,120,120,100)
  const {x,y}=fills.at(-2)
  assert.deepEqual(scope.pick(b,x,y),{action:'target',value:1})
  b.units[1].hp=0
  assert.equal(scope.pick(b,x,y).action,'course')
  assert.equal(scope.pick(battle(),x,y),null)
  b.done='won'
  assert.equal(scope.pick(b,x,y),null)
  scope.draw(ctx,null,0,0,0,60)
  b.done=null
  assert.equal(scope.pick(b,x,y),null)
})

test('simulation and drawing stay independent across repeated frames and a failed nested draw',()=>{
  const b=battle(),scope=createScope(Path),{ctx,fills,stack}=canvas()
  for(let i=0;i<75;i++){
    tick(b,.05)
    const before=structuredClone(b)
    fills.length=0
    scope.draw(ctx,b,i%5,100,100,95)
    assert.deepEqual(b,before)
    assert.equal(stack.length,0)
    assert.equal(ctx.turn,0)
  }
  ctx.fill=()=>{if(stack.length===2)throw Error('interrupted')}
  assert.throws(()=>scope.draw(ctx,b,0,0,0,100),/interrupted/)
  assert.equal(stack.length,0)
  assert.equal(scope.pick(b,0,0),null)
})

test('browser: a scaled Canvas keeps the active path, brush, clipping and transform intact',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:60000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-scope')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?starfield=1')
  const result=await page.evaluate(`(async()=>{
    const {createScope}=await import('/src/starfield/scope.js')
    const {battleFor}=await import('/src/starfield/battle.js')
    const {campaign}=await import('/src/starfield/campaign.js')
    const scope=createScope(),b=battleFor(campaign(),0)
    // Keep the contact beyond the outer ring to exercise its edge arrow.
    b.units[1].x=b.units[0].x+100
    const el=document.createElement('canvas'),ctx=el.getContext('2d')
    el.width=el.height=480
    ctx.scale(2,2);ctx.globalAlpha=.47;ctx.fillStyle='#ff3311';ctx.lineWidth=7
    ctx.font='18px serif';ctx.setLineDash([2,4]);ctx.beginPath();ctx.rect(2,2,5,5)
    const state=()=>[ctx.globalAlpha,ctx.fillStyle,ctx.font,ctx.lineWidth,ctx.getLineDash(),ctx.getTransform().toString()]
    const before=state()
    scope.draw(ctx,b,0,120,120,94)
    const after=state(),path=ctx.isPointInPath(10,10)
    ctx.fill()
    const sample=(x,y)=>ctx.getImageData(x,y,1,1).data[3]
    return {path,before,after,inside:sample(240,240),outside:sample(10,10),target:scope.pick(b,120,39)}
  })()`)
  assert.deepEqual(result.after,result.before)
  assert.equal(result.path,true)
  assert.ok(result.outside>50&&result.inside>220)
  assert.deepEqual(result.target,{action:'target',value:1})
})
