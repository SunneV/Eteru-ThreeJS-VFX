import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import * as T from 'three'
import {launch,serve} from '../scripts/cdp.mjs'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {battleFor} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {systems,yard} from '../src/starfield/catalog.js'
import {createDiagram} from '../src/starfield/diagram.js'
import {sockets} from '../src/starfield/sockets.js'
import {cycle,sectorAt,TAU,wrap} from '../src/starfield/tactics.js'

interface DiagramCanvas {
  projected?:{sheet:{image:Uint8ClampedArray,width:number},x:number,y:number,width:number,height:number}
  canvas?:{width:number,height:number,clientWidth?:number,clientHeight?:number}
  font?:string
  fillRect?:(...args:number[])=>void
}


const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y)

class Path{
  arcs=[]
  points=[]
  moveTo(x,y){this.points.push({x,y})}
  lineTo(x,y){this.points.push({x,y})}
  arc(x,y,r,start,end){this.arcs.push({x,y,r,start,end})}
  closePath(){}
}

function canvas(){
  const sheets=[],fills=[],texts=[],strokes=[]
  function makeSurface(width){
    const baseSheet={width,getContext(type){
      assert.equal(type,'2d')
      return {
        createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
        putImageData(image){sheet.image=image.data}
      }
    }}
    const sheet:typeof baseSheet & {image?:Uint8ClampedArray}=baseSheet
    sheets.push(sheet)
    return sheet
  }
  const baseCtx={
    save(){},restore(){},translate(){},scale(){},setLineDash(){},
    stroke(this:CanvasRenderingContext2D,path){strokes.push({path,color:this.strokeStyle,width:this.lineWidth})},
    fill(this:CanvasRenderingContext2D,path){fills.push({path,color:this.fillStyle})},
    fillText(label,x,y,w){texts.push({label,x,y,w})},
    drawImage(this:DiagramCanvas,sheet,x,y,width,height){this.projected={sheet,x,y,width,height}}
  }
  const ctx:typeof baseCtx & DiagramCanvas=baseCtx
  return {ctx,sheets,fills,texts,strokes,...createDiagram({Path,makeSurface})}
}

function actor(unit){
  return {...buildShip(new T.Group(),unit.key,false),unit}
}
const player=key=>actor(battleFor(campaign({ship:key,ships:[key]}),0).units[0])

test('each real fleet yields a nonempty hull with transparent margins and one cached thumbnail',()=>{
  const units=new Map(yard.map(({key})=>[key,battleFor(campaign({ship:key,ships:[key]}),0).units[0]]))
  const save=campaign({cleared:systems.length})
  for(const [index] of systems.entries()){
    for(const unit of battleFor(save,index).units.slice(1))units.set(unit.key,unit)
  }
  const {draw,ctx,sheets}=canvas()
  for(const [key,unit] of units){
    const ship=actor(unit)
    try{
      draw(ctx,ship,null,null,70,70,70)
      const {sheet}=ctx.projected
      const {image,width}=sheet
      let inside=0
      for(let i=3;i<image.length;i+=4)if(image[i])inside++
      assert.ok(inside>width*width*.018,key)
      assert.ok(inside<width*width*.79,key)
      for(let i=0;i<width;i++){
        assert.equal(image[4*i+3],0)
        assert.equal(image[4*width*i+3],0)
      }
      for(const gun of unit.spec.loadout){
        draw(ctx,ship,gun,1.3,112,112,110)
        assert.equal(ctx.projected.sheet,sheet)
      }
    }finally{disposeTree(ship.group)}
  }
  assert.equal(sheets.length,units.size)
})

test('the actual top projection keeps the open bays, plus starboard and port mounts on their own sides',t=>{
  const ship=player('manta')
  t.after(()=>disposeTree(ship.group))
  const {draw,ctx,fills}=canvas()
  draw(ctx,ship,null,null,0,0,100)
  const {sheet,width}=ctx.projected
  const p=ship.armor.geometry.attributes.position
  let longest=0
  for(let i=0;i<p.count;i++)longest=Math.max(longest,Math.hypot(p.getX(i),p.getZ(i)))
  const factor=(sheet.width/2-4)/longest
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const visible=(u,v)=>sheet.image[4*(v*sheet.width+u)+3]===255
  let open=0,solid=0
  for(let x=14;x<sheet.width-12;x+=17)for(let y=14;y<sheet.width-12;y+=13){
    ray.ray.origin.set((sheet.width/2-y)/factor,6,(x-sheet.width/2)/factor)
    const hit=ray.intersectObject(ship.armor,false).length>0
    assert.equal(visible(x,y),hit,'projection at '+x+','+y)
    if(hit)solid++
    else if(Math.hypot(x-sheet.width/2,y-sheet.width/2)<sheet.width*.18)open++
  }
  assert.ok(open>0&&solid>15)
  const ports=sockets(ship.unit.key,ship.unit.spec.arms)
  const size=width*factor/sheet.width
  for(const [i,{pivot}] of ports.entries()){
    const mark=fills[i].path.arcs[0]
    near(mark.x,pivot.z*size)
    near(mark.y,-pivot.x*size)
  }
})

test('six clockwise meters track even empty and reinforced sectors, including a dual broadside and relative bearing',t=>{
  const ship=player('vesper'),ui=canvas()
  t.after(()=>disposeTree(ship.group))
  const gun=ship.unit.spec.loadout.find(g=>g.key==='broadside')
  const fractions=[1,.72,.44,.12,0,1.32]
  ship.unit.sectors=fractions.map(x=>x*ship.unit.spec.shield)
  ui.draw(ui.ctx,ship,gun,TAU/4,0,0,70)
  assert.equal(ui.texts.length,6)
  for(const [i,{label,x,y,w}] of ui.texts.entries()){
    assert.equal(label,Math.round(fractions[i]*100)+'%')
    assert.equal(sectorAt(Math.atan2(x,-y)),i)
    assert.ok(Math.abs(x)+w/2<=70)
  }
  const arcs=ui.fills.filter(item=>item.path.points.length===1)
  assert.equal(arcs.length,2)
  for(const [index,item] of arcs.entries()){
    const a=item.path.arcs[0]
    near(a.end-a.start,gun.arc*TAU/360)
    near(wrap((a.start+a.end)/2-index*Math.PI),0)
  }
  const needle=ui.fills.find(item=>item.path.points.length===3)
  near(needle.path.points[0].y,0)
  assert.ok(needle.path.points[0].x>0)
  const dots=ui.fills.filter(item=>!item.path.points.length)
  assert.equal(dots.length,ship.unit.spec.arms.length+1)
  assert.ok(dots.at(-2).path.arcs[0].x>0)
  assert.ok(dots.at(-2).path.arcs[0].r>dots.at(-1).path.arcs[0].r)
  assert.equal(new Set([dots.at(-1).color,dots.at(-2).color,dots[0].color]).size,3)
})

test('CSS size controls the phone captions without shrinking the hull or replacing the cached image',t=>{
  const ship=player('manta')
  t.after(()=>disposeTree(ship.group))
  const {draw,ctx,texts,sheets}=canvas()
  ctx.canvas={width:460,height:460,clientWidth:264,clientHeight:264}
  const paint=()=>draw(ctx,ship,null,null,115,115,94)
  paint()
  const size=ctx.projected.width
  const desktop=ctx.font
  ctx.canvas.clientWidth=ctx.canvas.clientHeight=106
  paint()
  assert.notEqual(ctx.font,desktop)
  assert.equal(ctx.projected.width,size)
  assert.equal(sheets.length,1)
  for(const [i,{x,y,w}] of texts.slice(6).entries()){
    assert.equal(sectorAt(Math.atan2(x,-y)),i)
    assert.ok(w>texts[i].w*1.5)
    assert.ok(Math.abs(x)+w/2<=115)
    assert.ok(Math.hypot(Math.max(0,Math.abs(x)-w/2),Math.abs(y)-10)>94*.78)
  }
  ctx.canvas.clientWidth=ctx.canvas.clientHeight=264
  paint()
  assert.equal(ctx.font,desktop)
  assert.deepEqual(texts.slice(12),texts.slice(0,6))
})

test('all physical numbers and their degree labels select a slot, including spares, twins and the generator',()=>{
  for(const {key} of yard){
    const ship=player(key)
    try{
      const ui=canvas()
      const {slots,generator}=ship.unit.spec
      assert.equal(ui.pick(ship,115,115),-1)
      ui.draw(ui.ctx,ship,slots[0],null,115,115,94,'yard')
      const seats=slots.flatMap(s=>s.mounts)
      const point=({x,y,label})=>({x:x/94,y:y/94,label})
      const labels=ui.texts.slice(0,seats.length).map(point),numbers=ui.texts.slice(seats.length).map(point)
      assert.equal(numbers.length,seats.length)
      const hit=({x,y})=>ui.pick(ship,115+x*94,115+y*94)
      const p=ship.armor.geometry.attributes.position
      let longest=0
      for(let i=0;i<p.count;i++)longest=Math.max(longest,Math.hypot(p.getX(i),p.getZ(i)))
      const {sheet,width}=ui.ctx.projected
      const scale=width*(.5-4/sheet.width)/(94*longest)
      assert.equal(hit({x:generator.z*scale,y:-generator.x*scale}),-2)
      assert.equal(ui.pick(ship,0,0),-1)
      for(const [index,m] of seats.entries()){
        const badge=numbers[index],angle=labels[index]
        assert.equal(angle.label,m.arc+'°')
        assert.equal(badge.label,String(m.slot+1))
        assert.equal(hit(badge),m.slot,key)
        assert.equal(hit(angle),m.slot,key)
        assert.equal(hit({x:Math.sign(angle.x)*.825,y:angle.y}),m.slot,key)
        near(badge.x,m.pivot.z*scale)
        near(badge.y,-m.pivot.x*scale)
      }
      ui.draw(ui.ctx,ship,slots[0],null,115,115,94,'battle')
      assert.equal(hit(numbers[0]),-1)
    }finally{disposeTree(ship.group)}
  }
})

test('live deck anchors follow every equipped rack, with one recharge clock per weapon and no empty seats',()=>{
  for(const {key} of yard){
    const ship=player(key)
    try{
      const ui=canvas(),bars=[]
      ui.ctx.fillRect=(x,y,w,h)=>bars.push({x,y,w,h})
      const {unit}=ship,{loadout}=unit.spec
      assert.ok(loadout.length)
      for(const [index,gun] of loadout.entries()){
        unit.wait[gun.id]=cycle(unit,gun)*index/loadout.length
      }
      const draw=()=>ui.draw(ui.ctx,ship,loadout[0],null,115,115,94,'deck',2)
      const pick=({x,y})=>ui.pick(ship,115+x,115+y)
      draw()
      const slots=loadout.flatMap(gun=>gun.mounts.map(()=>gun.slot))
      const sectors=ui.texts.slice(0,6)
      assert.ok(sectors.every(t=>t.label==='100%'))
      const labels=ui.texts.slice(6)
      const names=labels.slice(slots.length)
      assert.equal(names.length,slots.length,key)
      assert.equal(bars.length,2*slots.length)
      const lanes=[]
      for(const [i,slot] of slots.entries()){
        const [plate,fill]=bars.slice(i*2,i*2+2)
        const marker={x:plate.x+plate.w*.5,y:plate.y+plate.h*.5}
        const bank=loadout.findIndex(g=>g.slot===slot)
        assert.equal(pick(names[i]),slot,key)
        assert.equal(pick(labels[i]),slot,key)
        assert.equal(pick(marker),slot,key)
        near(fill.w/plate.w,1-bank/loadout.length)
        for(const other of lanes)assert.ok(Math.hypot(marker.x-other.x,marker.y-other.y)>25,key)
        lanes.push(marker)
      }
      ui.draw(ui.ctx,ship,loadout[0],0,115,115,94,'battle')
      assert.equal(pick(names[0]),-1)
      draw()
      assert.equal(pick(names[0]),slots[0])
      assert.equal(ui.sheets.length,1)
    }finally{disposeTree(ship.group)}
  }
})

test('contact and scanned plans preserve deck scale and six shield readings, only a scan exposes hardpoints',t=>{
  const ship=player('meridian'),ui=canvas()
  t.after(()=>disposeTree(ship.group))
  const {unit}=ship
  const gun=unit.spec.loadout[0]
  unit.sectors=[1,.72,.54,0,1.5,.1].map(charge=>unit.spec.shield*charge)
  const bars=[]
  ui.ctx.fillRect=(...args)=>bars.push(args)
  const draw=mode=>ui.draw(ui.ctx,ship,gun,-TAU/4,115,115,94,mode)
  const readings=['100%','72%','54%','0%','150%','10%']
  draw('contact')
  const width=ui.ctx.projected.width
  assert.deepEqual(ui.texts.map(t=>t.label),readings)
  assert.equal(bars.length,0)
  assert.equal(ui.fills.length,1)
  for(const mode of ['scanned','deck']){
    ui.texts.length=0
    bars.length=0
    draw(mode)
    assert.equal(ui.ctx.projected.width,width)
    assert.deepEqual(ui.texts.slice(0,6).map(t=>t.label),readings)
    assert.ok(bars.length>0)
    const {x,y}=ui.texts[6]
    assert.equal(ui.pick(ship,115+x,115+y),gun.slot)
    draw('contact')
    assert.equal(ui.pick(ship,115+x,115+y),-1)
  }
  assert.equal(ui.sheets.length,1)
})

test('the galaxy thumbnail presents a heading without disclosing equipment or values',t=>{
  const ship=player('meridian')
  t.after(()=>disposeTree(ship.group))
  const ui=canvas()
  const gun=ship.unit.spec.loadout[0]
  ui.draw(ui.ctx,ship,gun,-TAU/4,115,115,94,'blind')
  assert.equal(ui.texts.length,0)
  assert.equal(ui.fills.length,1)
  const tip=ui.fills[0].path.points[0]
  assert.ok(tip.x< -94)
  near(tip.y,0)
  assert.equal(ui.strokes.filter(s=>s.path.arcs.length).length,12)
  assert.ok(ui.ctx.projected.sheet.image.some(n=>n>0))
  assert.equal(ui.pick(ship,115,115),-1)
})

test('browser: scaled drawing preserves stroke state, transformation, current path and actor geometry',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:60000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-diagram')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?starfield=1')
  const result=await page.evaluate(`(async()=>{
    const T=await import('three')
    const {createDiagram}=await import('/src/starfield/diagram.js')
    const {battleFor}=await import('/src/starfield/battle.js')
    const {campaign}=await import('/src/starfield/campaign.js')
    const {formation}=await import('/src/starfield/formation.js')
    const chart=createDiagram(),battle=battleFor(campaign(),0)
    const fleet=formation(new T.Scene(),battle.units,0,battle)
    const actor=fleet.actors[0],positions=actor.armor.geometry.attributes.position.array
    const copy=positions.slice(),el=document.createElement('canvas'),ctx=el.getContext('2d')
    el.width=el.height=480
    ctx.scale(2,2);ctx.globalAlpha=.49;ctx.fillStyle='red';ctx.lineWidth=7
    ctx.font='18px serif';ctx.setLineDash([3,5]);ctx.beginPath();ctx.rect(2,2,5,5)
    ctx.letterSpacing='1.5px'
    const state=()=>[ctx.globalAlpha,ctx.fillStyle,ctx.font,ctx.lineWidth,ctx.getLineDash(),ctx.getTransform().toString(),ctx.letterSpacing]
    const before=state()
    chart.draw(ctx,actor,actor.unit.spec.loadout[0],-.45,120,120,110)
    const labels=[],paint=ctx.fillText
    ctx.fillText=function(text,x,y,w){
      labels.push([this.measureText(text).width,w,this.letterSpacing])
      paint.call(this,text,x,y,w)
    }
    chart.draw(ctx,actor,actor.unit.spec.slots[0],null,120,120,94,'yard')
    ctx.fillText=paint
    chart.draw(ctx,actor,null,1.3,120,120,94,'blind')
    const after=state(),path=ctx.isPointInPath(10,10)
    const center=ctx.getImageData(240,240,1,1).data[3]
    const unchanged=positions.every((p,i)=>p===copy[i])
    fleet.dispose()
    return {path,before,after,center,unchanged,labels}
  })()`)
  assert.deepEqual(result.after,result.before)
  assert.equal(result.path,true)
  assert.ok(result.labels.length>0)
  for(const [width,limit,tracking] of result.labels){
    assert.ok(width>4&&width<=limit)
    assert.equal(tracking,'0px')
  }
  assert.equal(result.unchanged,true)
  assert.ok(result.center>220)
})
