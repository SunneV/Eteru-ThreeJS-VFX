import type {ScreenPoint} from '../core/frameTypes.js'
import {Raycaster,Vector2} from 'three'
import {contacts} from './contacts.js'
import {survey} from './survey.js'
import {rockSight} from './rockSight.js'
import {hullEntry} from './shipRay.js'
import {createScope} from './scope.js'
import {paintThreat} from './targeting.js'
import {sectorAngle,clamp,canReinforce} from './tactics.js'
import {sectorLabels} from './shieldLabels.js'
import {pickSector,planeLevel,ringRadius,sectorSpan} from './sectorRings.js'
import {createGuidance} from './guidance.js'
import {message} from './instruments.js'

const {sin,cos}=Math
const font='600 12px "Segoe UI",sans-serif'

// The grid and all course marks share a single horizontal reference.
// Picking uses the projected shield lines, never a fixed screen ring.
export function createOverlay(canvas,lens){
  const ctx=canvas.getContext('2d')
  const a={},b={},warning:ScreenPoint={},scope=createScope(),markers=contacts(ctx,lens)
  const guide=createGuidance(ctx,lens),stone=rockSight(ctx,lens),chart=survey(ctx,lens)
  const segments=Array.from({length:6},()=>Array.from({length:19},()=>({})))
  const labels=sectorLabels(ctx,lens,segments)
  const ray=new Raycaster(),cursor=new Vector2(),surfaces=[]
  let viewWidth,viewHeight
  let radar=false,owner=null,hover=-1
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
  // Permanent telemetry belongs on the console. Only an imminent
  // attack warrants a warning in the flight view.
  function incoming(battle,width,state){
    const threat=battle.units.find(unit=>unit.hp&&unit.lock)
    if(threat){
      const {layout,side,top}=lens.safe,span=width-side
      const x=Math.round(side+span*.5),y=top+(battle.plan?80:39)
      ctx.font=font
      ctx.textAlign='center'
      const text=message('guns.'+threat.lock.gun.key)+'   '+Math.max(.1,(threat.lock.at-battle.time)/state.rate).toFixed(1)+' s'
      const w=Math.min(span-24,Math.ceil(ctx.measureText(text).width)),half=w*.5+6
      if(!layout||layout.place(warning,x,y,half,9)){
        const cx=layout?warning.x:x,cy=layout?warning.y:y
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
    viewWidth=width
    viewHeight=height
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
    labels.draw(battle,width,height,hover,armor)
    if(!lens.overview)incoming(battle,width,state)
    const bounds=chart(battle,width,height,rx,ry,radar?size:0)
    markers.draw(battle,width,bounds)
    if(radar)scope.draw(ctx,battle,slot,rx,ry,size)
    stone.draw(battle,slot,width,height,state.rate)
    ctx.restore()
  }
  // Contact brackets have extra touch padding. Only the ship itself
  // can hide a stone, and a stone in front must still be selectable.
  function visibleStone(battle,x,y,armor,enemy?){
    if(!lens.camera||!battle.rocks?.length)return null
    cursor.set(2*x/viewWidth-1,1-2*y/viewHeight)
    ray.setFromCamera(cursor,lens.camera)
    const limit=enemy?hullEntry(enemy,ray.ray.origin,ray.ray.direction):Infinity
    const hit=stone.pick(battle,x,y,limit)
    if(!hit||!armor?.isMesh)return hit
    // Test the player's detailed hull only when a rock was actually hit.
    // This leaves the gaps between nacelles and wings open.
    ray.far=limit
    ray.intersectObject(armor,false,surfaces)
    const distance=surfaces[0]?.distance
    surfaces.length=0
    return distance===undefined?hit:stone.pick(battle,x,y,distance)
  }
  function pick(battle,x,y,tolerance=7,armor?){
    hover=-1
    stone.clear()
    if(owner!==battle||lens.cinema||battle.done)return null
    const ship=battle.units[0],badge=labels.pick(x,y)
    const chart=radar&&scope.pick(battle,x,y)
    if(chart)return chart
    const hit=badge<0||!lens.safe.layout?markers.pick(battle,x,y):null
    if(hit?.label)return hit
    const sector=badge>=0?badge:pickSector(segments,x,y,tolerance)
    const active=sector>=0&&canReinforce(ship,sector)
    if(hit||!active){
      const shot=visibleStone(battle,x,y,armor,hit&&battle.units[hit.value])
      if(shot||hit)return shot??hit
      if(sector<0){
        if(tolerance<=7||!lens.safe.layout)return null
        return stone.assist(battle,x,y,(u,v)=>{
          if(labels.pick(u,v)>=0||markers.pick(battle,u,v)||radar&&scope.pick(battle,u,v))return null
          return visibleStone(battle,u,v,armor)
        })
      }
    }
    if(badge<0&&armor&&lens.occluded(armor,x,y,planeLevel(ship)))return null
    hover=sector
    return active?{action:'reinforce',value:sector}:{action:null}
  }
  return {render,pick,get hover(){return hover},unhover(){hover=-1;stone.clear()}}
}
