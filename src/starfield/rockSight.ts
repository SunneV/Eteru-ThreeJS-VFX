import type {ScreenPoint} from '../core/frameTypes.js'
import {Vector3} from 'three'
import {classes} from '../combat/space/classes.js'
import {clamp} from './tactics.js'
import {pickStone,stoneReadout} from './rockAim.js'
import {message,rockOrder} from './instruments.js'

// Predict a straight course against a moving, expanded contact. The
// alert is intentionally conservative about cut faces and tiny chips.
export function collisionCourse(battle){
  const u=battle.units[0]
  if(!u.hp)return null
  const c=Math.cos(u.heading),s=Math.sin(u.heading)
  const [length,height,width]=classes[u.key].radii
  const vx=u.velocity*c+(u.slideX??0),vz=u.velocity*s+(u.slideZ??0)
  let first=4.5,warning=null
  for(const rock of battle.rocks??[]){
    if(rock.hp<=0)continue
    const px=rock.x-u.x,pz=rock.z-u.z
    const rx=length+rock.radius,rz=width+rock.radius,ry=height+rock.radius
    const x=(px*c+pz*s)/rx,y=((rock.y??0)-(u.y??0))/ry,z=(pz*c-px*s)/rz
    const v=(rock.vx??0)-vx,w=(rock.vz??0)-vz
    const dx=(v*c+w*s)/rx,dy=-(u.climb??0)/ry,dz=(w*c-v*s)/rz
    const b=x*dx+y*dy+z*dz
    if(b>=0)continue
    const a=dx*dx+dy*dy+dz*dz
    const h=b*b-a*(x*x+y*y+z*z-1)
    if(a<1e-8||h<0)continue
    const t=Math.max(0,(-b-Math.sqrt(h))/a)
    if(t>=first)continue
    first=t
    warning={rock,t}
  }
  return warning
}

export function rockSight(ctx,lens){
  const far=new Vector3(),point:ScreenPoint={},label:ScreenPoint={}
  let aim=null,width=0,height=0,activeSlot=0
  function clear(){aim=null}
  function pick(battle,x,y,limit=Infinity){
    clear()
    if(!width||!height||!lens.camera||!battle.rocks?.length)return null
    far.set(x/width*2-1,1-y/height*2,.9996).unproject(lens.camera)
    const eye=lens.camera.position
    if(limit<=0)return null
    if(Number.isFinite(limit))far.sub(eye).clampLength(0,limit).add(eye)
    const selection=pickStone(battle,eye,far)
    if(!selection)return null
    aim={battle,selection,x,y}
    return {action:'excavate',value:selection}
  }
  // An exact hit may explain an unavailable weapon. A near miss must
  // remain a course order unless the selected gun can hit a visible chip.
  function assist(battle,x,y,probe){
    let chip,best=8*8
    for(const rock of battle.rocks??[]){
      if(!rock.hp||rock.radius>=1.3)continue
      lens.project(rock.x,rock.y??0,rock.z,point)
      if(!point.visible||point.x<lens.safe.side||point.x>width||point.y<0||point.y>height)continue
      const gap=(point.x-x)**2+(point.y-y)**2
      if(gap>=best)continue
      best=gap
      chip={id:rock.id,x:point.x,y:point.y}
    }
    if(!chip)return null
    const hit=probe(chip.x,chip.y)
    if(hit?.value.rock===chip.id){
      const info=stoneReadout(battle,activeSlot,hit.value)
      if(info&&!info.issue&&info.firstRock===chip.id)return hit
    }
    clear()
    return null
  }
  function caption(x,y,r,tint,text){
    const w=Math.min((width-lens.safe.side-12)*.5,126,ctx.measureText(text).width*.5+9)
    if(w<=12)return false
    label.x=clamp(x,lens.safe.side+w+5,width-w-5)
    label.y=clamp(y-r-16,16,height-32)
    const layout=lens.safe.layout
    if(layout&&!layout.place(label,label.x,label.y,w,10,true,54))return false
    ctx.fillStyle='#061322ec'
    ctx.beginPath()
    ctx.roundRect(label.x-w,label.y-10,2*w,20,4)
    ctx.fill()
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=tint
    ctx.fillText(text,label.x,label.y+1,2*w-10)
    return true
  }
  function mark(x,y,r,tint,text,short?){
    if(x<lens.safe.side||x>width||y<0||y>height)return
    ctx.save()
    ctx.setLineDash([])
    ctx.globalAlpha=1
    ctx.beginPath()
    for(let i=0;i<4;i++){
      const angle=Math.PI*i*.5
      ctx.moveTo(x+r*Math.cos(angle-.39),y+r*Math.sin(angle-.39))
      ctx.arc(x,y,r,angle-.39,angle+.39)
    }
    // Keep the four corners legible against a bright engine or impact.
    ctx.strokeStyle='#061322e6'
    ctx.lineWidth=4
    ctx.stroke()
    ctx.strokeStyle=tint
    ctx.lineWidth=lens.safe.layout?2:1.6
    ctx.stroke()
    ctx.font='600 12px "Segoe UI",sans-serif'
    if(!caption(x,y,r,tint,text)&&short)caption(x,y,r,tint,short)
    ctx.restore()
  }
  function warn(x,y,t,rate,order=''){
    const clock=(t/Math.max(.15,rate??1)).toFixed(1)+' s'
    const short='! '+clock
    const text=order?short+' · '+order:width>700&&height>450?'! '+message('rockDanger')+' · '+clock:short
    mark(x,y,12+Math.max(0,1.5-t)*4,t<1.6?'#ff8b6a':'#ffd18c',text,text===short?'':short)
  }
  function draw(battle,slot,w,h,rate){
    width=w;height=h;activeSlot=slot
    if(!battle?.rocks?.length||!lens.camera)return
    const pilot=battle.units[0]
    const stopped=pilot.blockedUntil>battle.time&&battle.rocks[pilot.blockedBy]
    const risk=stopped?.hp?{rock:stopped,t:0,held:true}:collisionCourse(battle)
    if(aim?.battle===battle){
      const rock=battle.rocks[aim.selection.rock]
      const info=rock?.hp&&stoneReadout(battle,slot,aim.selection)
      if(info){
        const {mark:p,range,issue,retained}=info
        lens.project(p.x,p.y,p.z,point)
        if(point.visible&&Math.hypot(point.x-aim.x,point.y-aim.y)<42){
          const order=rockOrder(info,rate)
          if(risk?.rock===rock)return warn(aim.x,aim.y,risk.t,rate,order)
          mark(aim.x,aim.y,13,issue?'#ffc078':retained?'#8ff5d9':'#ffce87',range.toFixed(1)+' km · '+order)
        }else clear()
      }else clear()
    }
    if(!risk)return
    const {rock,t}=risk
    lens.project(rock.x,rock.y,rock.z,point)
    if(!point.visible)return
    if(risk.held)return mark(point.x,point.y,16,'#ffa472',message('rockBlocked'),'!')
    warn(point.x,point.y,t,rate)
  }
  return {draw,clear,pick,assist}
}
