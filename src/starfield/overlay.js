import {contacts} from './contacts.js'
import {createScope} from './scope.js'
import {paintThreat} from './targeting.js'
import {sectorAngle,TAU,degrees,clamp} from './tactics.js'

const {sin,cos}=Math
const aligned=(ctx,x,y)=>ctx.lineTo(x,y)

// The tactical readout is projected onto the plane of motion. A click
// goes through the inverse projection, including in the low camera view.
export function createOverlay(canvas,lens){
  const ctx=canvas.getContext('2d')
  const a={},b={},point={},scope=createScope(),markers=contacts(ctx,lens)
  let radar=false
  function at(unit,angle,distance){
    return lens.project(unit.x+cos(angle)*distance,unit.y,unit.z+sin(angle)*distance,point)
  }
  function arc(unit,angle,radius,half,reverse=false){
    for(let i=0;i<=30;i++){
      const p=at(unit,angle+(reverse?-1:1)*half*(i/15-1),radius)
      if(!p.visible)continue
      aligned(ctx,p.x,p.y)
    }
  }
  function sector(ship,gun){
    const half=gun.arc*degrees*.5
    const twin=gun.key==='broadside'
    for(let i=0;i<(twin?2:1);i++){
      const mid=ship.heading+(twin?(i?1:-1)*Math.PI*.5:0)
      ctx.beginPath()
      arc(ship,mid,gun.range,half)
      arc(ship,mid,Math.max(ship.radius,gun.min),half,true)
      ctx.closePath()
      ctx.fillStyle='rgba(87,197,245,.055)'
      ctx.fill()
      ctx.setLineDash([6,7])
      ctx.strokeStyle='rgba(113,200,246,.41)'
      ctx.lineWidth=1
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
  function shields(unit,selected){
    const radius=unit.radius+1.12
    ctx.lineCap='round'
    for(let i=0;i<6;i++){
      const angle=unit.heading+i*sectorAngle
      const ratio=unit.sectors[i]/unit.spec.shield
      const flash=unit.flash[i]
      ctx.beginPath()
      arc(unit,angle,radius,.459)
      ctx.lineWidth=selected?2.45:1.75
      ctx.strokeStyle=unit.id?'#ff8a75':'#7ddcff'
      if(!unit.shields||!ratio)ctx.strokeStyle='#ff493f'
      if(ratio>1.01)ctx.strokeStyle='#fff0a1'
      ctx.globalAlpha=unit.shields?.18+clamp(ratio,0,1)*.52:.12
      ctx.stroke()
      if(flash>0){
        ctx.globalAlpha=flash
        ctx.strokeStyle=ratio>0?'#fffade':'#ff6238'
        ctx.lineWidth=2+flash*3
        ctx.stroke()
      }
    }
    ctx.lineCap='butt'
    ctx.globalAlpha=1
  }
  function guidance(unit){
    const start=at(unit,unit.heading,unit.radius+1.33),x=start.x,y=start.y
    const tip=at(unit,unit.heading,unit.radius+2.86)
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(tip.x,tip.y)
    ctx.lineWidth=2.5
    ctx.strokeStyle='#fff3ce'
    ctx.stroke()
  }
  function render(battle,slot,width,height,scale,hidden){
    ctx.setTransform(scale,0,0,scale,0,0)
    ctx.clearRect(0,0,width,height)
    radar=false
    if(!battle||hidden||battle.done)return
    const hero=battle.units[0]
    const gun=hero.spec.loadout[slot]
    if(lens.cinema)return
    if(lens.overview){
      if(gun)sector(hero,gun)
      for(const unit of battle.units)if(unit.hp)shields(unit,unit.id===battle.target)
      guidance(hero)
    }
    for(const unit of battle.units)paintThreat(ctx,lens,unit,battle.time,a,b)
    markers.draw(battle,width)
    const h=lens.safe.bottom-lens.safe.top
    const margin=width<750?10:width<1250?18:32
    const radius=clamp(Math.min(h*.195,width*.076),48,112)
    radar=h>205
    if(radar)scope.draw(ctx,battle,slot,margin+radius,lens.safe.bottom-radius-16,radius)
  }
  function pick(battle,x,y){
    if(lens.cinema||battle.done)return null
    return (radar?scope.pick(battle,x,y):null)??markers.pick(battle,x,y)
  }
  return {render,pick}
}
