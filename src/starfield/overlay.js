import {contacts} from './contacts.js'
import {createScope} from './scope.js'
import {paintThreat} from './targeting.js'
import {sectorAngle,clamp,canReinforce,reinforceCost} from './tactics.js'
import {pickSector,planeLevel,ringRadius,sectorSpan} from './sectorRings.js'
import {createGuidance} from './guidance.js'
import {message} from './instruments.js'

const {sin,cos}=Math
const cyan='#7de4ff',gold='#ffd78c'
const font='600 12px "Segoe UI",sans-serif'

// The grid and all course marks share a single horizontal reference.
// Picking uses the projected shield lines, never a fixed screen ring.
export function createOverlay(canvas,lens){
  const ctx=canvas.getContext('2d')
  const a={},b={},point={},scope=createScope(),markers=contacts(ctx,lens)
  const guide=createGuidance(ctx,lens)
  const segments=Array.from({length:6},()=>Array.from({length:19},()=>({})))
  let radar=false,owner=null,hover=-1,helm,shipHeight=0,shipWidth=0
  function at(unit,angle,distance,out){
    return lens.project(unit.x+cos(angle)*distance,planeLevel(unit),unit.z+sin(angle)*distance,out)
  }
  function shields(ship,height){
    const radius=ringRadius(ship)
    for(let i=0;i<6;i++){
      const segment=segments[i],angle=ship.heading+i*sectorAngle
      for(let j=0;j<segment.length;j++){
        at(ship,angle+sectorSpan*(j/(segment.length-1)-.5),radius,segment[j])
      }
      const ratio=ship.shields?ship.sectors[i]/ship.spec.shield:0
      const focused=i===hover,flash=ship.flash[i]
      if(!focused&&(!ship.shields||flash<=.05&&ratio>=.96&&ratio<=1.01))continue
      const p=at(ship,angle,radius*1.07,point)
      if(!p.visible)continue
      ctx.fillStyle=flash>.5?'#ffede8':!ratio?'#ff785f':ratio>1.01?gold:cyan
      ctx.font=font
      ctx.textAlign='center'
      const ready=focused&&canReinforce(ship,i)
      const text=Math.round(ratio*100)+'%'+(ready?'  + ϟ'+reinforceCost:'')
      ctx.shadowBlur=5
      ctx.shadowColor='#010712'
      ctx.fillText(text,p.x,Math.min(p.y-4,height-10))
      ctx.shadowBlur=0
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
    lens.project(hero.x,hero.y,hero.z,a)
    at(hero,Math.PI*.5-lens.yaw,radius,b)
    if(!helm?.isConnected){
      helm=canvas.parentElement.querySelector('.sf-helm')
      shipWidth=shipHeight=0
    }
    const compact=width<690||height<585
    const x=Math.round(a.x)
    const y=Math.round(clamp(Math.max(a.y+48,b.y+14),height*.66,height-(compact?85:106)))
    if(helm){
      if(shipHeight!==y||shipWidth!==x){
        helm.style.setProperty('--ship-x',x+'px')
        helm.style.setProperty('--ship-y',y+15+'px')
        shipHeight=y;shipWidth=x
      }
    }
    const hp=hero.hp/hero.spec.hp,energy=hero.energy/hero.spec.capacity
    const size=Math.round(Math.min(width*(compact?.13:.074),134))
    const health=hp<.3?'#ff8b76':'#80eacb'
    meter(x-size-7,y,size,hp,health)
    meter(x+7,y,size,energy,gold)
    ctx.font=font
    ctx.textAlign='right'
    ctx.fillStyle=health
    ctx.shadowColor='#020815'
    ctx.shadowBlur=6
    ctx.fillText(Math.ceil(hp*100)+'%',x-size-13,y+5)
    ctx.fillStyle=gold
    ctx.textAlign='left'
    ctx.fillText('ϟ '+Math.floor(hero.energy),x+size+13,y+5)
    const threat=battle.units.find(unit=>unit.hp&&unit.lock)
    if(threat){
      ctx.textAlign='center'
      ctx.fillStyle='#ffae87'
      ctx.fillText(message('guns.'+threat.lock.gun.key)+'   '+Math.max(.1,(threat.lock.at-battle.time)/state.rate).toFixed(1)+' s',x,y-13)
    }
    ctx.shadowBlur=0
  }
  function render(battle,slot,width,height,scale,hidden,state){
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
    const radius=shields(hero,height)
    guide(battle,state,radius,width,height)
    for(const unit of battle.units)paintThreat(ctx,lens,unit,battle.time,a,b)
    markers.draw(battle,width)
    if(!lens.overview)readouts(battle,width,height,radius,state)
    radar=lens.overview&&height>425&&width>720
    if(radar){
      const size=clamp(Math.min(height*.15,width*.09),58,115)
      scope.draw(ctx,battle,slot,width-size-22,height-size-22,size)
    }
    ctx.restore()
  }
  function pick(battle,x,y,tolerance=7,armor){
    hover=-1
    if(owner!==battle||lens.cinema||battle.done)return null
    const hit=(radar?scope.pick(battle,x,y):null)??markers.pick(battle,x,y)
    if(hit)return hit
    const ship=battle.units[0],sector=pickSector(segments,x,y,tolerance)
    if(sector<0||armor&&lens.occluded(armor,x,y,planeLevel(ship)))return null
    hover=sector
    return canReinforce(ship,sector)?{action:'reinforce',value:sector}:null
  }
  return {render,pick,get hover(){return hover},unhover(){hover=-1}}
}
