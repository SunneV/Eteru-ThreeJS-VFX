import {trackedContact} from './approach.js'
import {bearing,clamp,distance,TAU,wrap} from './tactics.js'

const {sin,cos,hypot}=Math
const bow=-TAU/4
const cyan='#91edff',gold='#ffd485',enemy='#ff927a',black='#030c16'

function wedge(path,angle,half,near,far){
  const start=angle-half,end=angle+half
  path.moveTo(far*cos(start),far*sin(start))
  path.arc(0,0,far,start,end)
  if(near>0)path.arc(0,0,near,end,start,true)
  else path.lineTo(0,0)
  path.closePath()
}

function firingArc(Path,gun,scale){
  const path=new Path()
  if(!gun)return path
  const near=scale*gun.min,far=scale*gun.range
  for(const m of gun.mounts)wedge(path,bow+m.center,m.half,near,far)
  return path
}

function marker(Path,size,...points){
  const path=new Path()
  for(let i=0;i<points.length;i+=2){
    if(i===0)path.moveTo(size*points[i],size*points[i+1])
    else path.lineTo(size*points[i],size*points[i+1])
  }
  path.closePath()
  return path
}

// Retain the outer limit as weapons change. The same 20 km intervals
// therefore measure both a short forward shot and a full broadside.
function dial(Path,radius,units){
  let reach=40
  for(const gun of units[0].spec.loadout)reach=Math.max(reach,20*Math.ceil(gun.range/20))
  const dot=clamp(.056*radius,3.2,5.7),rim=radius-1
  const span=Math.min(.866*radius,rim-1.68*dot-2),scale=span/reach
  const glass=new Path(),grid=new Path(),ticks=new Path(),lock=new Path()
  glass.arc(0,0,rim,0,TAU)
  for(let km=20;km<=reach;km+=20){
    grid.moveTo(km*scale,0)
    grid.arc(0,0,km*scale,0,TAU)
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24,x=sin(a),y=-cos(a)
    const inner=rim-(i%6===0?.092:.038)*radius
    ticks.moveTo(x*inner,y*inner)
    ticks.lineTo(x*rim,y*rim)
    if(i%6===0){
      grid.moveTo(0,0)
      grid.lineTo(x*span,y*span)
    }
  }
  for(const start of [.14,Math.PI+.14]){
    lock.moveTo(1.68*dot*cos(start),1.68*dot*sin(start))
    lock.arc(0,0,1.68*dot,start,start+Math.PI-.28)
  }
  return {radius,span,scale,glass,grid,ticks,lock,dot,
    label:reach+' km',font:'600 '+clamp(radius*.113,9,12)+'px "Segoe UI",sans-serif',
    pilot:marker(Path,dot,0,-1.7,1.17,1.26,0,.68,-1.17,1.26),
    echo:marker(Path,dot,0,-1,1,0,0,1,-1,0),
    edge:marker(Path,dot,0,-1.3,1,.97,0,.56,-1,.97),
    course:marker(Path,dot,0,-.8,1.1,.55,-1.1,.55)}
}

function stroke(ctx,path,color,width){
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke(path)
}
function fill(ctx,path,color){
  ctx.fillStyle=color
  ctx.fill(path)
}

function face(ctx,d,course){
  fill(ctx,d.glass,'rgba(2,10,19,.91)')
  stroke(ctx,d.glass,'#729cb7',1)
  ctx.clip(d.glass)
  stroke(ctx,d.grid,'rgba(142,205,235,.215)',1)
  stroke(ctx,d.ticks,'#729cb7',1)
  fill(ctx,d.arc,'rgba(72,194,249,.18)')
  stroke(ctx,d.arc,'rgba(113,225,255,.82)',1.15)
  if(course!==null){
    ctx.save()
    try{
      ctx.rotate(course)
      ctx.translate(0,-d.span)
      fill(ctx,d.course,cyan)
    }finally{ctx.restore()}
  }
}

function plot(ctx,d,mark,selected){
  const path=mark.far?d.edge:d.echo
  ctx.save()
  try{
    ctx.translate(mark.x,mark.y)
    if(mark.far)ctx.rotate(mark.angle)
    if(selected){
      stroke(ctx,d.lock,black,3.25)
      stroke(ctx,d.lock,gold,1.65)
    }
    stroke(ctx,path,black,2.4)
    fill(ctx,path,selected?gold:enemy)
  }finally{ctx.restore()}
}

// Prefer the aft label. A passing contact may temporarily need its place.
const captions=[[0,.806],[-.44,.58],[.44,.58],[0,-.806]]
function scaleText(ctx,d,marks,count){
  ctx.font=d.font
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle='#bad0df'
  for(const [x,y] of captions){
    let clear=true
    for(let i=0;i<count;i++){
      const m=marks[i]
      if(Math.abs(x*d.span-m.x)<d.dot*2+16&&Math.abs(y*d.span-m.y)<2*d.dot+6){clear=false;break}
    }
    if(!clear)continue
    ctx.fillText(d.label,x*d.span,y*d.span)
    break
  }
}

// Paths belong to this instrument. save/restore alone would not protect
// a path that the rest of the overlay is in the middle of drawing.
export function createScope(Path:import('./diagram.js').DrawPath=globalThis.Path2D){
  const marks=[]
  let current=null,d,cx=0,cy=0,count=0
  function project(battle){
    const ship=battle.units[0]
    count=0
    // Resolve real positions first. Only the arrows for distant targets
    // stack inwards if clamping them to the edge gives the same bearing.
    for(const unit of battle.units){
      if(!unit.id||unit.hp<=0)continue
      const mark=marks[count++]??={}
      mark.angle=bearing(ship,unit)
      mark.id=unit.id
      mark.reach=distance(ship,unit)*d.scale
      mark.far=mark.reach>d.span
      mark.x=sin(mark.angle)*mark.reach
      mark.y=-cos(mark.angle)*mark.reach
    }
    for(let i=0;i<count;i++){
      const mark=marks[i]
      if(!mark.far)continue
      const gap=d.dot*2.88
      for(let reach=d.span;reach>gap;reach-=gap){
        mark.x=sin(mark.angle)*reach
        mark.y=-cos(mark.angle)*reach
        let occupied=false
        for(let j=0;j<count;j++){
          const other=marks[j]
          if(i===j||j>i&&other.far)continue
          if(hypot(other.x-mark.x,other.y-mark.y)<gap-.01){occupied=true;break}
        }
        if(!occupied)break
      }
    }
  }
  function draw(ctx,battle,slot,x,y,radius){
    const same=battle===current
    current=null
    if(!battle||battle.done||!(radius>10)||!battle.units[0].hp)return
    if(!same||d.radius!==radius)d=dial(Path,radius,battle.units)
    const ship=battle.units[0],gun=ship.spec.loadout[slot]
    if(!d.arc||d.gun!==gun){
      d.gun=gun
      d.arc=firingArc(Path,gun,d.scale)
    }
    cx=x;cy=y
    project(battle)
    const target=trackedContact(battle)
    let selected
    ctx.save()
    try{
      ctx.translate(x,y)
      ctx.globalAlpha=1
      ctx.globalCompositeOperation='source-over'
      ctx.setLineDash([])
      ctx.lineJoin='round'
      ctx.lineCap='round'
      ctx.shadowColor='transparent'
      ctx.filter='none'
      face(ctx,d,battle.course==null?null:battle.course-ship.heading)
      scaleText(ctx,d,marks,count)
      for(let i=0;i<count;i++){
        const mark=marks[i]
        if(mark.id===target?.id)selected=mark
        else plot(ctx,d,mark,false)
      }
      if(selected)plot(ctx,d,selected,true)
      stroke(ctx,d.pilot,black,2.6)
      fill(ctx,d.pilot,cyan)
      current=battle
    }finally{ctx.restore()}
  }
  function pick(battle,x,y){
    if(!battle||current!==battle||battle.done)return null
    const px=x-cx,py=y-cy
    if(!(hypot(px,py)<=d.radius))return null
    let nearest=Math.max(9,2.4*d.dot),hit
    for(let i=0;i<count;i++){
      const mark=marks[i]
      if(!battle.units[mark.id]?.hp)continue
      const gap=hypot(mark.x-px,mark.y-py)
      if(gap<nearest){hit=mark.id;nearest=gap}
    }
    if(hit)return {action:'target',value:hit}
    const turn=px||py?Math.atan2(px,-py):0
    return {action:'course',value:wrap(battle.units[0].heading+turn)}
  }
  return {draw,pick}
}
