import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Mesh,Vector3} from 'three'
import {classes} from '../src/combat/space/classes.js'
import {campaign} from '../src/starfield/campaign.js'
import {battleFor,command} from '../src/starfield/battle.js'
import {director} from '../src/starfield/camera.js'
import {createOverlay} from '../src/starfield/overlay.js'
import {collisionCourse,rockSight} from '../src/starfield/rockSight.js'
import {planeLevel,ringRadius} from '../src/starfield/sectorRings.js'
import {hullEntry} from '../src/starfield/shipRay.js'
import {labelLayout} from '../src/starfield/touchFrame.js'

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' ≠ '+expected)

test('a ray hits the facing shield or exposed hull on the rotated axes of a carrier',()=>{
  const carrier={key:'eclipse',heading:Math.PI/2,x:0,y:0,z:0,shields:true,sectors:[5,5,5,5,5,5]}
  const [length,height,beam]=classes.eclipse.radii
  const origin=new Vector3(0,0,20),ray=new Vector3(0,0,-1)
  close(hullEntry(carrier,origin,ray),20-length)
  carrier.sectors[0]=0
  close(hullEntry(carrier,origin,ray),20-length*.81)
  close(hullEntry(carrier,origin.set(-20,0,0),ray.set(1,0,0)),20-beam)
  carrier.shields=false
  close(hullEntry(carrier,origin.set(0,20,0),ray.set(0,-1,0)),20-height*.81)
  assert.equal(hullEntry(carrier,origin,ray.negate()),Infinity)
  assert.equal(hullEntry(carrier,origin,ray.set(1,0,0)),Infinity)
  assert.equal(hullEntry(carrier,origin.set(0,0,0),ray),0)
})

function bridge(t,shields=true){
  const battle=battleFor(campaign({auto:false}),0),[hero,enemy]=battle.units
  hero.shields=shields
  hero.x=-6
  enemy.x=6
  const lens=director(),{camera}=lens
  const width=844,height=390
  lens.resize(width,height,{x:158,y:0,width:686,height,side:158,layout:labelLayout(158,0,width,height),meters:360})
  camera.position.set(0,42,0)
  camera.up.set(1,0,0)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const armor=new Mesh<BoxGeometry,import('three').MeshBasicMaterial>(new BoxGeometry(2,1.5,2))
  armor.position.copy(hero)
  armor.updateMatrixWorld()
  t.after(()=>{armor.geometry.dispose();armor.material.dispose()})
  const text=[]
  const ctx=new Proxy({measureText:s=>({width:s.length*7}),fillText:(s,x,y)=>text.push({s,x,y})},
    {get:(target,key)=>target[key]??(()=>{})})
  const overlay=createOverlay({getContext:()=>ctx},lens)
  const rock={id:0,hp:1,radius:.28,x:2,y:0,z:4,vx:0,vz:0}
  battle.rocks=[rock]
  overlay.render(battle,0,width,height,1,false,{elapsed:1,rate:1},armor)
  function project(p){return lens.project(p.x,p.y,p.z,{})}
  function pick(p,pad=14){return overlay.pick(battle,p.x,p.y,pad,armor)}
  function along(p,t){
    const q=camera.position.clone().lerp(p,t)
    Object.assign(rock,{x:q.x,y:q.y,z:q.z})
    return project(p)
  }
  return {battle,hero,enemy,rock,project,pick,along,text,lens}
}

test('a foreground asteroid can be shot inside an enemy bracket while the name still selects the ship',t=>{
  const {enemy,along,pick,text}=bridge(t)
  const front=along(enemy,.9)
  assert.equal(pick(front).action,'excavate')
  assert.equal(pick(front,7).action,'excavate')
  assert.equal(pick(along(enemy,1.2)).action,'target')
  const label=text.find(row=>row.s.includes(classes[enemy.key].name))
  assert.ok(label)
  assert.equal(pick({x:label.x+8,y:label.y}).action,'target')
})

test('the player armor mesh hides rocks behind it without blocking the forward surface',t=>{
  const {hero,along,pick}=bridge(t,false)
  assert.notEqual(pick(along(hero,1.1))?.action,'excavate')
  assert.equal(pick(along(hero,.9))?.action,'excavate')
})

test('an available shield control takes precedence while a saturated ring allows a shot',t=>{
  const {hero,along,pick}=bridge(t)
  const arc=along({x:hero.x+ringRadius(hero),z:0,y:planeLevel(hero)},.9)
  assert.equal(pick(arc).action,'reinforce')
  hero.sectors[0]=hero.spec.shield*1.5
  assert.equal(pick(arc).action,'excavate')
})

test('only a close touch on a shootable chip gets assistance, never a mouse click or a course in space',t=>{
  const {battle,hero,pick,project,rock}=bridge(t)
  const p=project(rock),near={x:p.x+6,y:p.y}
  assert.equal(pick(near,7),null)
  assert.equal(pick({x:p.x+9,y:p.y}),null)
  const hit=pick(near)
  assert.equal(hit.action,'excavate')
  assert.ok(command(battle,'excavate',{...hit.value,slot:0}))
  const {directEnd}=battle.events.find(event=>event.type==='shot')
  assert.ok([directEnd.x,directEnd.y,directEnd.z].every(Number.isFinite))
  assert.equal(pick(near),null)
  assert.equal(pick(p).action,'excavate')
  hero.wait[hero.spec.loadout[0].id]=0
  hero.gate=0
  hero.heading=Math.PI
  assert.equal(pick(near),null)
})

test('a course beside a distant or obstructed chip does not spend a shot',t=>{
  const {battle,hero,rock,project,pick}=bridge(t)
  const p=project(rock),near={x:p.x+6,y:p.y}
  assert.equal(pick(near).action,'excavate')
  const {x}=hero
  const gun=hero.spec.loadout[0]
  hero.x=rock.x-gun.range-2
  assert.equal(pick(near),null)
  hero.x=x
  hero.energy=gun.energy-1
  assert.equal(pick(near),null)
  hero.energy=hero.spec.capacity
  battle.rocks.push({...rock,id:1,x:-1,z:2.5,radius:1.75})
  assert.equal(pick(near),null)
  assert.equal(battle.events.length,0)
})

test('aiming at an imminent collision preserves the countdown, signal color and touch contrast',t=>{
  const {battle,hero,lens,rock,project}=bridge(t)
  Object.assign(rock,{x:0,z:0})
  hero.velocity=3.5
  const {x,y}=project(rock)
  const labels=[],arcs=[]
  const ctx=new Proxy({
    measureText:text=>({width:text.length*7}),
    fillText(text){labels.push(text)},
    stroke(this:CanvasRenderingContext2D){arcs.push([this.strokeStyle,this.lineWidth])}
  },{get:(target,key)=>target[key]??(()=>{})})
  const sight=rockSight(ctx,lens)
  const clock=(collisionCourse(battle).t/.5).toFixed(1)+' s'
  function draw(){
    lens.safe.layout.begin()
    sight.draw(battle,0,844,390,.5)
  }
  draw()
  assert.equal(labels.at(-1),'! '+clock)
  assert.equal(sight.pick(battle,x,y).action,'excavate')
  draw()
  assert.ok(labels.at(-1).startsWith('! '+clock+' · '))
  assert.deepEqual(arcs.slice(-2),[['#061322e6',4],['#ff8b6a',2]])
  hero.wait[hero.spec.loadout[0].id]=3
  draw()
  assert.ok(labels.at(-1).startsWith('! '+clock+' · '))
  assert.notEqual(labels.at(-1),labels.at(-2))
})
