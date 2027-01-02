import type {ScreenPoint} from '../core/frameTypes.js'
import {clamp,degrees,TAU,wrap} from './tactics.js'
import {planeLevel} from './sectorRings.js'

const {cos,sin,abs}=Math
const heading=a=>String((Math.round(a/degrees)%360+360)%360).padStart(3,'0')+'°'

// A course is an angle, not a homing point. Keep the animated pointer
// parallel to the ordered track as the ship advances through the turn.
export function createGuidance(ctx,lens){
  const u:ScreenPoint={},v:ScreenPoint={},tip:ScreenPoint={},tag:ScreenPoint={}
  function at(ship,angle,radius,point){
    return lens.project(ship.x+cos(angle)*radius,planeLevel(ship),ship.z+sin(angle)*radius,point)
  }
  function chevron(ship,angle,radius,size,color){
    at(ship,angle,radius,tip)
    if(!tip.visible)return
    at(ship,angle,radius-size,u)
    if(!u.visible)return
    const a=Math.atan2(tip.y-u.y,tip.x-u.x)
    const s=clamp(Math.hypot(u.x-tip.x,u.y-tip.y),6,13)
    ctx.beginPath()
    ctx.moveTo(tip.x-s*cos(a-.61),tip.y-s*sin(a-.61))
    ctx.lineTo(tip.x,tip.y)
    ctx.lineTo(tip.x-s*cos(a+.61),tip.y-s*sin(a+.61))
    ctx.strokeStyle=color
    ctx.stroke()
  }
  function direction(ship,angle,radius,reach,color,phase,ordered){
    at(ship,angle,radius,u)
    at(ship,angle,reach,v)
    if(!u.visible)return
    if(!v.visible){
      at(ship,angle,radius*1.12,v)
      if(!v.visible)return
      v.x=u.x+(v.x-u.x)*90
      v.y=u.y+(v.y-u.y)*90
    }
    ctx.lineWidth=ordered?1.65:1
    ctx.strokeStyle=color
    ctx.lineDashOffset=-phase*20
    ctx.setLineDash(ordered?[7,7]:[3,6])
    ctx.beginPath()
    ctx.moveTo(u.x,u.y)
    ctx.lineTo(v.x,v.y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.lineDashOffset=0
    if(ordered){
      ctx.lineWidth=2.2
      for(let i=0;i<3;i++){
        const f=(phase*.43+i/3)%1
        ctx.globalAlpha=Math.sin(f*Math.PI)
        chevron(ship,angle,radius+(reach-radius)*f,.24*radius,color)
      }
      ctx.globalAlpha=1
    }
  }
  function track(ship,heading,angle,radius){
    const steps=48
    ctx.beginPath()
    for(let i=0;i<=steps;i++){
      const p=at(ship,heading+angle*i/steps,radius,u)
      if(!p.visible)break
      if(i)ctx.lineTo(p.x,p.y)
      else ctx.moveTo(p.x,p.y)
    }
    ctx.stroke()
  }
  return function guide(battle,state,radius,width,height){
    const ship=battle.units[0],time=state.elapsed,course=battle.course
    const goal=state.waypoint,cursor=state.cursor
    const delta=course===null?0:wrap(course-ship.heading)
    const ordered=goal&&course===goal.heading
    const remains=ordered?abs(delta):0
    const moving=remains>.006||ordered&&time-goal.at<2.1
    ctx.save()
    ctx.lineCap='round'
    ctx.lineWidth=1.85
    chevron(ship,ship.heading,radius*1.15,.22*radius,'#ebfaff')
    if(cursor&&time-cursor.at<1.6&&!lens.cinema){
      const reach=Math.max(cursor.range,radius*1.24)
      direction(ship,cursor.heading,radius,reach,'#b3e4fbb0',0,false)
      at(ship,cursor.heading,reach,u)
      if(u.visible&&u.y<height-32){
        ctx.strokeStyle='#c9efffa1'
        ctx.beginPath()
        ctx.arc(u.x,u.y,7,0,TAU)
        ctx.stroke()
        ctx.fillStyle='#cef2ff'
        ctx.font='600 12px "Segoe UI",sans-serif'
        ctx.textAlign='center'
        ctx.fillText(heading(cursor.heading),u.x,u.y-13)
      }
    }
    if(moving){
      const gap=Math.hypot(goal.x-ship.x,goal.z-ship.z)
      const reach=Math.max(gap,radius*1.87)
      const tint='#ffcf79'
      direction(ship,course,radius,reach,tint,time,true)
      ctx.strokeStyle=tint
      ctx.lineWidth=3.1
      track(ship,ship.heading,delta,radius*1.13)
      const pos=at(ship,course,radius*1.13,tip)
      if(pos.visible){
        ctx.fillStyle=tint
        ctx.beginPath()
        ctx.arc(pos.x,pos.y,4,0,TAU)
        ctx.fill()
      }
      at(ship,ship.heading,radius*1.38,u)
      let x=clamp(u.x,lens.safe.side+75,width-77)
      let y=clamp(u.y-18,38,height-80)
      if(lens.safe.layout){
        // Keep the command card off the bridge and clear of the turn arc.
        if(width-lens.safe.side>475)x+=delta<0?158:-158
        else y-=94
        if(lens.safe.layout.place(tag,x,y-4,68,14)){
          x=tag.x;y=tag.y+4
        }
      }
      const total=abs(wrap(course-goal.start))
      const half=58*clamp(remains/Math.max(.001,total),0,1)
      ctx.shadowColor='#020712'
      ctx.shadowBlur=5
      ctx.fillStyle='#05111fc4'
      ctx.fillRect(x-68,y-18,136,28)
      ctx.fillStyle='#efcf94'
      ctx.font='600 13px "Segoe UI",sans-serif'
      ctx.textAlign='center'
      ctx.fillText(heading(course)+'   '+(delta<0?'↶ ':'↷ ')+Math.round(remains/degrees)+'°',x,y-2)
      ctx.fillStyle='#ffde9a45'
      ctx.fillRect(x-58,y+4,116,2)
      ctx.fillStyle=tint
      ctx.fillRect(x-half,y+4,2*half,2)
    }
    ctx.restore()
  }
}
