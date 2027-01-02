import type {ScreenPoint} from '../src/core/frameTypes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {BoxGeometry,Matrix4} from 'three'
import {battleFor,tick} from '../src/starfield/battle.js'
import {beginApproach} from '../src/starfield/approach.js'
import {campaign} from '../src/starfield/campaign.js'
import {director} from '../src/starfield/camera.js'
import {createOverlay} from '../src/starfield/overlay.js'
import {contacts} from '../src/starfield/contacts.js'
import {navigate} from '../src/starfield/flight.js'
import {ringRadius,planeLevel} from '../src/starfield/sectorRings.js'
import {touchFrame} from '../src/starfield/touchFrame.js'

function box(left,top,width,height){
  return {left,top,width,height,right:left+width,bottom:top+height}
}

function setup(portrait,chart=false){
  const view=portrait?box(0,0,390,844):box(0,0,844,390)
  const panel=box(0,0,portrait?124:158,view.height)
  const helm=chart?box(0,0,0,0):portrait?box(138,773,243,66):box(298,323,300,65)
  const hand=portrait?box(290,598,90,147):box(736,237,88,141)
  const tools=portrait?box(308,8,72,101):box(705,8,129,71)
  const frame=touchFrame(view,view,panel,helm,hand,tools)
  const lens=director()
  lens.resize(view.width,view.height,frame)
  if(chart)lens.chart()
  return {view,panel,helm,hand,tools,frame,lens}
}

function approach(){
  const save=campaign({ship:'meridian',ships:['meridian'],cleared:8,patrol:502,bays:5,defenses:3})
  const battle=beginApproach(battleFor(save,6,63))
  battle.acquired=battle.cruise=true
  for(let i=0;i<480;i++)tick(battle,1/60)
  const hero=battle.units[0]
  hero.sectors[0]=hero.spec.shield*1.5
  return battle
}

test('a flight alert clears the target label without shifting the camera frame',()=>{
  const {view,panel,helm,hand,tools,frame}=setup(false)
  const toast=box(404,14,140,35)
  const next=touchFrame(view,view,panel,helm,hand,tools,toast)
  const label:ScreenPoint={}
  assert.equal(next.width,frame.width)
  assert.equal(next.height,frame.height)
  assert.ok(next.layout.place(label,502,19,93,13,true))
  assert.equal(label.y,19)
  const title=box(label.x-93,label.y-13,186,26)
  assert.ok(!intersects(title,toast)&&!intersects(title,tools))
})

function assertSternClear(battle){
  const hero=battle.units[0]
  for(const zoom of [1,1.3,1.7,2.25]){
    const {lens,frame}=setup(false)
    lens.scale(zoom)
    lens.tactical(battle,0,0)
    const radius=ringRadius(hero)
    const rim=lens.project(hero.x+Math.sin(lens.yaw)*radius,planeLevel(hero),hero.z+Math.cos(lens.yaw)*radius,{})
    assert.ok(rim.visible&&rim.y<frame.meters-10,'rear arc at '+rim.y+' for '+zoom)
  }
}

test('the stern clears the mobile throttle while pinching in a belt and when crossing another ship',()=>{
  const battle=approach(),[hero,,wing]=battle.units
  assert.equal(hero.y,0)
  assertSternClear(battle)
  battle.rocks=[]
  wing.x=hero.x+hero.radius+wing.radius+4
  wing.z=hero.z
  wing.heading=Math.PI
  for(let i=0;i<120;i++)navigate(battle,1/60)
  assert.ok(hero.y>2&&wing.y<0)
  assert.ok(hero.y-wing.y>hero.rise+wing.rise)
  assertSternClear(battle)
})

const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
const noop=()=>{}

function render(t,battle,phone,zoom=1){
  const {lens,view}=phone
  lens.scale(zoom)
  lens.tactical(battle,0,0)
  const bars=[],badges=[],text=[]
  const ctx=new Proxy({
    measureText(label){return {width:label.length*7}},
    roundRect(...args){badges.push(box(...args as Parameters<typeof box>))},
    fillRect(...args){bars.push(box(...args as Parameters<typeof box>))},
    fillText(label,x,y){text.push({label,x,y})}
  },{get:(ctx,key)=>ctx[key]??noop})
  const overlay=createOverlay({getContext:()=>ctx},lens)
  const hero=battle.units[0]
  const armor={geometry:new BoxGeometry(10,4,8),matrixWorld:new Matrix4().makeTranslation(hero.x,hero.y,hero.z)}
  t.after(()=>armor.geometry.dispose())
  overlay.render(battle,0,view.width,view.height,1,false,{elapsed:8,rate:.5},armor)
  return {bars,badges,text,overlay}
}

function inspectRings(battle,lens,overlay){
  const hero=battle.units[0],r=ringRadius(hero)
  for(let i=0;i<6;i++){
    const angle=hero.heading+i*Math.PI/3
    const p=lens.project(hero.x+Math.cos(angle)*r,planeLevel(hero),hero.z+Math.sin(angle)*r,{})
    assert.ok(p.visible)
    overlay.pick(battle,p.x,p.y,14)
    assert.equal(overlay.hover,i,'arc '+i+' at '+p.x+', '+p.y)
  }
}

test('the six arcs stay interactive without repeating console health or energy on the hull',t=>{
  const battle=approach()
  for(const portrait of [false,true])for(const zoom of [1,1.75]){
    const phone=setup(portrait)
    const {bars,badges,text,overlay}=render(t,battle,phone,zoom)
    assert.ok(!text.some(t=>t.label.includes('%')||t.label.includes('ϟ')))
    for(const area of [...badges,...bars]){
      for(const control of [phone.panel,phone.hand,phone.helm,phone.tools]){
        assert.ok(!intersects(area,control),JSON.stringify({area,control}))
      }
    }
    inspectRings(battle,phone.lens,overlay)
  }
})

test('a charging railgun and six sector hit areas fit beside a small landscape stick',t=>{
  const battle=approach(),[pilot,foe]=battle.units
  for(const ship of battle.units)ship.lock=null
  foe.lock={gun:{key:'rail'},at:battle.time+2,seconds:2.55,x:pilot.x,y:pilot.y,z:pilot.z}
  const view=box(0,0,480,300),panel=box(0,0,130,300),helm=box(134,229,240,66)
  const hand=box(382,147,88,141),tools=box(308,8,162,72),toast=box(228,8,139,31)
  const frame=touchFrame(view,view,panel,helm,hand,tools,toast)
  assert.ok(frame.meters>hand.top&&frame.meters<helm.top-10)
  const lens=director()
  lens.resize(view.width,view.height,frame)
  const {badges,overlay,text}=render(t,battle,{lens,view})
  const labels=badges.filter(area=>area.height===18)
  assert.equal(labels.length,1)
  const [warning]=labels
  assert.ok(text.some(t=>t.label.endsWith('4.0 s')&&t.x>warning.left&&t.x<warning.right))
  for(const obstacle of [panel,helm,hand,tools,toast])assert.ok(!intersects(warning,obstacle))
  inspectRings(battle,lens,overlay)
})

test('portrait chart tags stay selectable without an extra overcharge label',t=>{
  const battle=approach()
  const {badges,bars,overlay,text}=render(t,battle,setup(true,true))
  const names=[...bars.filter(b=>b.height===21),...badges.filter(b=>b.height===25)]
  assert.equal(names.length,3)
  assert.ok(!text.some(t=>t.label.includes('%')))
  for(const area of names){
    const hit=overlay.pick(battle,area.left+area.width/2,area.top+area.height/2)
    assert.equal(hit?.action,'target')
  }
})

test('a 568px landscape bridge keeps the scanned target beside the alert and above all six sectors',()=>{
  const view=box(0,0,568,320),panel=box(0,0,130,320),helm=box(184,255,235,63)
  const hand=box(460,167,88,141),tools=box(405,8,155,71),toast=box(256,13,126,30)
  const frame=touchFrame(view,view,panel,helm,hand,tools,toast)
  assert.ok(frame.meters>=228&&frame.meters<=helm.top-14)
  const cx=frame.x+frame.width*.5
  assert.ok(cx+127<hand.left)
  const battle=battleFor(campaign({cleared:8}),7)
  const target=battle.units[battle.target]
  target.scanned=8
  battle.units.length=2
  const badges=[],labels=[]
  const ctx=new Proxy({
    measureText(text){return {width:text.length*7}},
    roundRect(...args){badges.push(box(...args as Parameters<typeof box>))},
    fillText(text){labels.push(text)}
  },{get:(ctx,key)=>ctx[key]??noop})
  const lens={safe:{...frame,top:0,bottom:frame.height},yaw:0,
    project(x,y,z,out){return Object.assign(out,{x:cx+x-target.x,y:46-4*y,visible:true})}}
  const tag=contacts(ctx,lens)
  frame.layout.begin()
  frame.layout.add(cx,frame.meters,127,9)
  const sectors=[]
  for(const [x,y] of [[0,79],[-82,104],[86,104],[-95,128],[95,128],[0,127]]){
    const p:ScreenPoint={}
    assert.ok(frame.layout.place(p,cx+x,y,20,9))
    sectors.push(box(p.x-20,p.y-9,40,18))
  }
  tag.draw(battle,view.width)
  assert.equal(badges.length,1)
  const [title]=badges
  assert.ok(title.top<45)
  assert.match(labels[0],/Cathedra/)
  assert.equal(labels.length,1)
  assert.ok(!labels[0].includes('%'))
  for(const other of [panel,tools,toast,hand,...sectors])assert.ok(!intersects(title,other))
  assert.equal(tag.pick(battle,title.left+title.width/2,title.top+12)?.value,target.id)
})
