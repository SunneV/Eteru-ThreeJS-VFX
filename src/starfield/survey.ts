import type {ScreenPoint} from '../core/frameTypes.js'
import {planeLevel} from './sectorRings.js'
import {labelLayout} from './touchFrame.js'
import {clamp} from './tactics.js'

// Keep the ruler on the same km scale as the grid at the captain's
// position. Do not infer scale from zoom: camera height varies by hull.
export function rulerDistance(pixelsPerKm,limit){
  const max=limit/pixelsPerKm
  const decade=10**Math.floor(Math.log10(max))
  return decade*(max>=5*decade?5:max>=2*decade?2:1)
}

export function survey(ctx,lens){
  const a:ScreenPoint={},b:ScreenPoint={},slot:ScreenPoint={}
  let desktop,right,left,upper,lower

  function chartBounds(width,side,top,bottom){
    if(!desktop||right!==width||left!==side||upper!==top||lower!==bottom){
      desktop=labelLayout(side+8,top+6,width-8,bottom-6)
      right=width;left=side;upper=top;lower=bottom
    }
    desktop.begin()
    return desktop
  }

  function ruler(hero,width,height,edge,layout?){
    const y=planeLevel(hero),yaw=lens.yaw
    lens.project(hero.x,y,hero.z,a)
    lens.project(hero.x+Math.cos(yaw),y,hero.z-Math.sin(yaw),b)
    const unit=Math.hypot(a.x-b.x,a.y-b.y)
    if(!a.visible||!b.visible||!Number.isFinite(unit)||unit<.01)return
    const compact=width<780||height<480
    const km=rulerDistance(unit,compact?94:153)
    const pixels=Math.round(unit*km),half=Math.max(pixels*.5,24)
    let x=edge-half-24,row=height-25
    if(layout){
      if(lens.safe.layout&&compact)x=lens.safe.side+half+20
      if(!layout.place(slot,x,row,half+7,15,false,32))return
      x=slot.x;row=slot.y
    }
    x=Math.round(x);row=Math.round(row)
    const start=Math.round(x-pixels*.5)
    ctx.save()
    ctx.font='600 11px "Segoe UI",sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle='#061522a6'
    ctx.fillRect(x-half-6,row-14,half*2+12,27)
    ctx.fillStyle='#c1e1ef'
    ctx.fillText(km+' km',x,row-2)
    ctx.fillRect(start,row+8,pixels,1)
    for(let i=0;i<=4;i++){
      const len=i%2?3:i===2?5:7
      ctx.fillRect(start+Math.round(pixels*i*.25),row+9-len,1,len)
    }
    ctx.restore()
  }

  return function chart(battle,width,height,radarX,radarY,size){
    const {side,top,bottom,layout}=lens.safe
    if(!lens.overview){
      if(!layout&&lens.zoom<.81&&width>720&&height>425)ruler(battle.units[0],width,height,width)
      return layout
    }
    const bounds=layout??chartBounds(width,side,top,bottom)
    if(!layout&&size)bounds.add(radarX,radarY,size,size)
    // Keep every ship centre available for selection, including tightly
    // packed wings whose names span more than their projected hulls.
    for(const unit of battle.units){
      if(!unit.hp)continue
      const {x,y,z,radius}=unit
      lens.project(x,y,z,a)
      if(!a.visible||a.x<side||a.x>width||a.y<top||a.y>bottom)continue
      lens.project(x+radius,y,z,b)
      const core=clamp(Math.abs(a.x-b.x)*.76,10,Math.min(58,height*.056))
      bounds.add(a.x,a.y,core,core)
    }
    ruler(battle.units[0],width,height,size?radarX-size:width,bounds)
    return bounds
  }
}
