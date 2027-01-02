import type {ScreenPoint} from '../core/frameTypes.js'
import {Vector3} from 'three'
import {canReinforce,clamp,reinforceCost} from './tactics.js'
import {shieldColors} from './shieldStyle.js'

// Only a handful of points can form the top silhouette in the stern cone.
// Cache them per geometry so the bow readout follows bank and pitch without
// a screen-space scan of every triangle on each frame.
export function crest(geometry){
  const vertices=geometry.attributes.position.array
  const indices=new Set<number>()
  for(const slope of [0,.28,.65,1.4,6]){
    let best=-Infinity,index=0
    for(let i=0;i<vertices.length;i+=3){
      const score=vertices[i+1]+vertices[i]*slope
      if(score>best){best=score;index=i}
    }
    indices.add(index)
  }
  return Array.from(indices,i=>new Vector3().fromArray(vertices,i))
}

// Keep the sectors clickable. Only the current reinforcement cost
// appears at the cursor. Exact health belongs on the left console.
export function sectorLabels(ctx,lens,segments){
  const center:ScreenPoint={},top:ScreenPoint={},mark:ScreenPoint={}
  let shown=-1
  const point=new Vector3()
  let shape,rim
  function bowHeight(armor){
    if(shape!==armor.geometry){
      shape=armor.geometry
      rim=crest(shape)
    }
    let y=center.y
    for(const vertex of rim){
      point.copy(vertex).applyMatrix4(armor.matrixWorld)
      lens.project(point.x,point.y,point.z,top)
      if(top.visible)y=Math.min(y,top.y)
    }
    return y
  }
  function draw(battle,width,height,hover,armor){
    shown=-1
    const ship=battle.units[0],layout=lens.safe.layout
    lens.project(ship.x,ship.y,ship.z,center)
    if(layout&&!lens.overview){
      // Keep projected contacts from stealing a finger tap on the
      // rear arc, even when the hull is taller than its ring.
      layout.add(center.x,center.y,22,12)
      for(const arc of segments){
        const p=arc[(arc.length-1)/2]
        if(p.visible)layout.add(p.x,p.y,9,7)
      }
    }
    if(hover<0||!canReinforce(ship,hover))return
    const arc=segments[hover],anchor=arc[(arc.length-1)/2]
    if(!anchor.visible)return
    const w=29,h=11
    const dx=anchor.x-center.x,dy=anchor.y-center.y
    const away=Math.abs(dx)>Math.abs(dy)*.95
    const above=!away&&dy<0&&!lens.overview&&armor
    const tip=above?Math.min(anchor.y-6,bowHeight(armor)):anchor.y
    const x=clamp(anchor.x+(away?Math.sign(dx)*(w+8):0),lens.safe.side+w+5,width-w-5)
    const y=clamp(tip+(away?0:Math.sign(dy)*(h+8)),lens.safe.top+h+6,height-h-5)
    if(layout){
      if(!layout.place(mark,x,y,w,h,true))return
    }else{
      mark.x=Math.round(x)
      mark.y=Math.round(y)
    }
    shown=hover
    const {hue,pearl}=shieldColors(ship)
    ctx.save()
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='600 13px "Segoe UI",sans-serif'
    ctx.fillStyle='#081828f5'
    ctx.strokeStyle=hue
    ctx.lineWidth=1.5
    ctx.beginPath()
    ctx.roundRect(mark.x-w,mark.y-h,w*2,h*2,4)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle=pearl
    ctx.fillText('+ ϟ'+reinforceCost,mark.x,mark.y+.5)
    ctx.restore()
  }
  function pick(x,y){
    return shown>=0&&Math.abs(mark.x-x)<31&&Math.abs(mark.y-y)<=12?shown:-1
  }
  return {draw,pick}
}
