import {contacts} from './contacts.js'
import {createScope} from './scope.js'
import {paintThreat} from './targeting.js'
import {sectorAngle,clamp,canReinforce} from './tactics.js'
import {sectorLabels,totalShield} from './shieldLabels.js'
import {pickSector,planeLevel,ringRadius,sectorSpan} from './sectorRings.js'
import {createGuidance} from './guidance.js'
import {meterHalfWidth} from './touchFrame.js'
import {message} from './instruments.js'

const {sin,cos}=Math
const gold='#ffd78c'
const font='600 12px "Segoe UI",sans-serif'

// The grid and all course marks share a single horizontal reference.
// Picking uses the projected shield lines, never a fixed screen ring.
export function createOverlay(canvas,lens){
  const ctx=canvas.getContext('2d')
  const a={},b={},warning={},scope=createScope(),markers=contacts(ctx,lens)
  const guide=createGuidance(ctx,lens)
  const segments=Array.from({length:6},()=>Array.from({length:19},()=>({})))
  const labels=sectorLabels(ctx,lens,segments)
  let radar=false,owner=null,hover=-1,helm,shipHeight=0,shipWidth=0
  function at(unit,angle,distance,out){
    return lens.project(unit.x+cos(angle)*distance,planeLevel(unit),unit.z+sin(angle)*distance,out)
  }
  function shields(ship){
    const radius=ringRadius(ship)
    for(let i=0;i<6;i++){
      const segment=segments[i],angle=ship.heading+i*sectorAngle
      for(let j=0;j<segment.length;j++){
        at(ship,angle+sectorSpan*(j/(segment.length-1)-.5),radius,segment[j])
      }
    }
    return radius
  }
  function meter(x,y,w,value,tint){
    ctx.fillStyle='#061521d9'
    ctx.fillRect(x-1,y-1,w+2,5)
    ctx.fillStyle=tint
    ctx.fillRect(x,y,w*clamp(value,0,1),3)
  }
  function readouts(battle,width,height,radius,state){
    const hero=battle.units[0]
    const {layout,meters,side}=lens.safe
    lens.project(hero.x,hero.y,hero.z,a)
    at(hero,Math.PI*.5-lens.yaw,radius,b)
    if(!layout&&!helm?.isConnected){
      helm=canvas.parentElement.querySelector('.sf-helm')
      shipWidth=shipHeight=0
    }
    const compact=width<690||height<585
    const span=width-side
    const pad=meterHalfWidth(width,height,layout?span:Infinity)
    const size=pad-53
    const x=Math.round(layout?clamp(a.x,side+pad,width-pad):a.x)
    const minY=layout?Math.min(meters,lens.safe.bottom*.74):height*.66
    const y=Math.round(clamp(Math.max(a.y+48,b.y+21),minY,meters??height-(compact?81:87)))
    if(layout)layout.add(x,y,pad,9)
    else if(helm){
      if(shipHeight!==y||shipWidth!==x){
        helm.style.setProperty('--ship-x',x+'px')
        helm.style.setProperty('--ship-y',y+15+'px')
        shipHeight=y;shipWidth=x
      }
    }
    const hp=hero.hp/hero.spec.hp,energy=hero.energy/hero.spec.capacity
    const health=hp<.3?'#ff8b76':'#80eacb'
    const run=Math.max(layout?5:16,size-24)
    if(layout&&b.y>y-13){
      ctx.fillStyle='#061521ed'
      ctx.beginPath()
      ctx.roundRect(x-pad,y-9,pad*2,20,5)
      ctx.fill()
    }
    meter(x-run-31,y,run,hp,health)
    meter(x+31,y,run,energy,gold)
    ctx.font=font
    ctx.textAlign='right'
    ctx.fillStyle=health
    ctx.shadowColor='#020815'
    ctx.shadowBlur=6
    ctx.fillText(Math.ceil(hp*100)+'%',x-size-13,y+5)
    ctx.fillStyle=gold
    ctx.textAlign='left'
    ctx.fillText('ϟ '+Math.floor(hero.energy),x+size+13,y+5)
    totalShield(ctx,hero,x,y+1)
    ctx.shadowBlur=0
    const threat=battle.units.find(unit=>unit.hp&&unit.lock)
    if(threat){
      ctx.textAlign='center'
      const text=message('guns.'+threat.lock.gun.key)+'   '+Math.max(.1,(threat.lock.at-battle.time)/state.rate).toFixed(1)+' s'
      const w=Math.min(span-24,Math.ceil(ctx.measureText(text).width)),half=w*.5+6
      if(!layout||layout.place(warning,x,y-66,half,9)){
        const cx=layout?warning.x:x,cy=layout?warning.y:y-66
        ctx.fillStyle='#07111fe8'
        ctx.beginPath()
        ctx.roundRect(cx-half,cy-9,half*2,18,4)
        ctx.fill()
        ctx.fillStyle='#ffb888'
        ctx.fillText(text,cx,cy+4,w)
      }
    }
  }
  function render(battle,slot,width,height,scale,hidden,state,armor){
    ctx.setTransform(scale,0,0,scale,0,0)
    ctx.clearRect(0,0,width,height)
    radar=false
    owner=null
    if(!battle||hidden||battle.done||lens.cinema)return
    owner=battle
    const hero=battle.units[0]
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,0,width,height)
    ctx.clip()
    const radius=shields(hero)
    lens.safe.layout?.begin()
    radar=lens.overview&&height>425&&width>720
    const size=clamp(Math.min(height*.15,width*.09),58,115)
    const rx=width-size-22,ry=(lens.safe.thumb??height)-size-22
    if(radar)lens.safe.layout?.add(rx,ry,size,size)
    guide(battle,state,radius,width,height)
    for(const unit of battle.units)paintThreat(ctx,lens,unit,battle.time,a,b)
    if(!lens.overview&&lens.safe.layout)readouts(battle,width,height,radius,state)
    labels.draw(battle,width,height,hover,armor)
    markers.draw(battle,width)
    if(!lens.overview&&!lens.safe.layout)readouts(battle,width,height,radius,state)
    if(radar)scope.draw(ctx,battle,slot,rx,ry,size)
    ctx.restore()
  }
  function pick(battle,x,y,tolerance=7,armor){
    hover=-1
    if(owner!==battle||lens.cinema||battle.done)return null
    const ship=battle.units[0],badge=labels.pick(x,y)
    const hit=(radar?scope.pick(battle,x,y):null)??(badge<0||!lens.safe.layout?markers.pick(battle,x,y):null)
    if(hit)return hit
    const sector=badge>=0?badge:pickSector(segments,x,y,tolerance)
    if(sector<0||badge<0&&armor&&lens.occluded(armor,x,y,planeLevel(ship)))return null
    hover=sector
    return canReinforce(ship,sector)?{action:'reinforce',value:sector}:{action:null}
  }
  return {render,pick,get hover(){return hover},unhover(){hover=-1}}
}
