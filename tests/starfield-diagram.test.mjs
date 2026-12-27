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
import {sectorAt,TAU} from '../src/starfield/tactics.js'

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
    const sheet={width,getContext(type){
      assert.equal(type,'2d')
      return {
        createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
        putImageData(image){sheet.image=image.data}
      }
    }}
    sheets.push(sheet)
    return sheet
  }
  const ctx={
    save(){},restore(){},translate(){},setLineDash(){},
    stroke(path){strokes.push({path,color:this.strokeStyle,width:this.lineWidth})},
    fill(path){fills.push({path,color:this.fillStyle})},
    fillText(label,x,y,w){texts.push({label,x,y,w})},
    drawImage(sheet,x,y,width,height){this.projected={sheet,x,y,width,height}}
  }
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
    near((a.start+a.end)/2,index*Math.PI)
  }
  const needle=ui.fills.find(item=>item.path.points.length===3)
  near(needle.path.points[0].y,0)
  assert.ok(needle.path.points[0].x>0)
  const dots=ui.fills.filter(item=>!item.path.points.length)
  assert.equal(dots.length,ship.unit.spec.arms.length+1)
  assert.equal(dots.at(-1).color,dots.at(-2).color)
  assert.notEqual(dots[0].color,dots.at(-1).color)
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
    const state=()=>[ctx.globalAlpha,ctx.fillStyle,ctx.font,ctx.lineWidth,ctx.getLineDash(),ctx.getTransform().toString()]
    const before=state()
    chart.draw(ctx,actor,actor.unit.spec.loadout[0],-.45,120,120,110)
    const after=state(),path=ctx.isPointInPath(10,10)
    const center=ctx.getImageData(240,240,1,1).data[3]
    const unchanged=positions.every((p,i)=>p===copy[i])
    fleet.dispose()
    return {path,before,after,center,unchanged}
  })()`)
  assert.deepEqual(result.after,result.before)
  assert.equal(result.path,true)
  assert.equal(result.unchanged,true)
  assert.ok(result.center>220)
})
