import type {ScreenPoint} from '../core/frameTypes.js'
import {trackedContact} from './approach.js'
import {classes} from '../combat/space/classes.js'
import {bearing,clamp,degrees,distance,facing} from './tactics.js'
import {chargeOf,shieldColors} from './shieldStyle.js'

function brackets(ctx,x,y,r,w){
  const edge=Math.min(17,r*.51)
  ctx.strokeStyle=w
  ctx.lineWidth=1.6
  ctx.beginPath()
  for(const dx of [-1,1])for(const dy of [-1,1]){
    ctx.moveTo(x+dx*(r-edge),y+dy*r)
    ctx.lineTo(x+dx*r,y+dy*r)
    ctx.lineTo(x+dx*r,y+dy*(r-edge))
  }
  ctx.stroke()
}

function scanSweep(ctx,x,y,r,t){
  ctx.save()
  ctx.globalAlpha=Math.sin(t*Math.PI)*.82
  ctx.strokeStyle='#7dffdf'
  ctx.lineWidth=1.4
  ctx.beginPath()
  for(let n=0;n<3;n++)ctx.rect(x-r,y-r+2*r*t-n*4,r*2,1)
  ctx.stroke()
  ctx.restore()
}

function leader(ctx,mark,color){
  if(!mark.guide)return
  const dx=clamp(mark.x,mark.tx-mark.half+6,mark.tx+mark.half-6)-mark.x
  const dy=mark.ty-4-mark.y
  const dist=Math.hypot(dx,dy)
  if(dist<mark.guide+21)return
  const t=mark.guide/dist
  ctx.strokeStyle=color+'a0'
  ctx.lineWidth=1
  ctx.beginPath()
  ctx.moveTo(mark.x+dx*t,mark.y+dy*t)
  ctx.lineTo(mark.x+dx,mark.y+dy)
  ctx.stroke()
}

function rangeTag(ctx,x,y,label,color,layout,p){
  ctx.font='600 12px "Segoe UI",sans-serif'
  ctx.textAlign='center'
  ctx.fillStyle='rgba(2,10,19,.78)'
  const width=ctx.measureText(label).width+18
  if(layout){
    if(!layout.place(p.tag,x,y-4,width/2,11,!!p.guide))return
    p.tx=x=p.tag.x;p.ty=y=p.tag.y+4
  }
  p.half=width/2
  leader(ctx,p,color)
  ctx.fillRect(x-width/2,y-14,width,21)
  ctx.fillStyle=color
  ctx.fillText(label,x,y)
}

function targetTag(ctx,mark,title,color,enemy,player,layout,available){
  const level=chargeOf(enemy,facing(enemy,player))
  const {hue}=shieldColors(enemy)
  ctx.font='600 13px "Segoe UI",sans-serif'
  let w=Math.min(Math.ceil(ctx.measureText(title).width)+19,available),inset=9
  if(layout){
    // On the smallest landscape screens, a fresh alert may leave only
    // one corner clear. Keep the name and shield close to the brackets.
    // The target panel still reports the distance and hull percentage.
    const row=mark.ty-4
    if(!layout.place(mark.tag,mark.tx,row,w/2,13,true,36)){
      title=classes[enemy.key].name
      ctx.font='600 12px "Segoe UI",sans-serif'
      inset=5
      w=Math.min(92,Math.ceil(ctx.measureText(title).width)+inset*2)
      if(!layout.place(mark.tag,mark.tx,row,w/2,13,true))return
    }
    mark.tx=mark.tag.x;mark.ty=mark.tag.y+4
  }
  const {tx:x,ty:y}=mark
  const left=Math.round(x-w/2)
  mark.half=w/2
  leader(ctx,mark,color)
  ctx.fillStyle='#030c18ed'
  ctx.beginPath()
  ctx.roundRect(left,y-17,w,25,4)
  ctx.fill()
  ctx.textAlign='left'
  ctx.fillStyle=color
  ctx.fillText(title,left+inset,y,w-2*inset)
  ctx.fillStyle=enemy.shields?hue+'4f':'#384757'
  ctx.fillRect(left,y+5,w,4)
  ctx.fillStyle=hue
  ctx.fillRect(left,y+5,w*Math.min(1,level),4)
}

export function contacts(ctx,lens){
  const mid:ScreenPoint={},rim:ScreenPoint={},top:ScreenPoint={},bottom:ScreenPoint={},marks=[],arrow={tag:{}}
  let count=0,width,current
  function mark(battle,enemy,layout){
    const player=battle.units[0],primary=enemy===trackedContact(battle)
    const {x,y,z}=enemy,dy=enemy.rise
    lens.project(x,y,z,mid)
    const color=primary?'#ffd18e':'#ff967e'
    const range=distance(enemy,player)
    const title=classes[enemy.key].name+'   '+range.toFixed(1)+' km'
    const {side}=lens.safe
    const min=layout?side+14:Math.min(width*.39,side+16),max=width-24
    const ceiling=lens.safe.top+18,floor=lens.safe.bottom-23
    if(!mid.visible||mid.x<min||mid.x>max||mid.y<ceiling||mid.y>floor){
      if(!primary)return
      const angle=bearing(player,enemy)
      const direction=Math.sign(angle)||1
      const left=direction<0
      const u=left?min+12:max-12
      const v=clamp(mid.visible?mid.y:(ceiling+floor)*.5,ceiling+18,floor-42)
      ctx.fillStyle=color
      ctx.beginPath()
      ctx.moveTo(u,v)
      ctx.lineTo(u-10*direction,v-8)
      ctx.lineTo(u-10*direction,v+8)
      ctx.fill()
      rangeTag(ctx,u-60*direction,v+4,Math.round(Math.abs(angle)/degrees)+'°  '+range.toFixed(1)+' km',color,layout,arrow)
      return
    }
    const selected=primary&&enemy.scanned>0
    const [length,,beam]=classes[enemy.key].radii
    const cross=Math.abs(Math.sin(bearing(enemy,player)))
    const size=Math.hypot(length*cross,beam*Math.cos(bearing(enemy,player)))
    const rightX=Math.cos(lens.yaw),rightZ=-Math.sin(lens.yaw)
    lens.project(x+size*rightX,y,z+size*rightZ,rim)
    lens.project(x,y+dy,z,top)
    lens.project(x,y-dy,z,bottom)
    const ext=Math.max(Math.abs(top.y-bottom.y)*.5,Math.abs(mid.x-rim.x))
    const r=clamp(ext*.97+5,16,(floor-ceiling)*.29)
    const p=marks[count]??={tag:{}}
    p.x=mid.x;p.y=mid.y;p.radius=Math.max(26,r);p.id=enemy.id
    const gap=primary?100:75
    p.half=0
    p.guide=lens.overview?Math.max(7,r*.65):0
    const safe=Math.min(width*.57,lens.safe.side+gap)
    p.tx=clamp(mid.x,safe,width-gap)
    p.ty=clamp(mid.y-r-10,ceiling,floor)
    for(let i=0;!layout&&i<count;i++){
      const prior=marks[i]
      if(Math.abs(p.tx-prior.tx)<145&&Math.abs(p.ty-prior.ty)<26)p.ty=clamp(prior.ty+29,ceiling,floor)
    }
    count++
    // The target label can move inside the brackets on short screens.
    const sweep=battle.sweep
    if(sweep?.id===enemy.id&&battle.time-sweep.time<=1.3)scanSweep(ctx,mid.x,mid.y,r,(battle.time-sweep.time)/1.3)
    if(primary)brackets(ctx,mid.x,mid.y,r,selected?'#72ffde':color)
    if(primary)targetTag(ctx,p,title,selected?'#94ffdc':color,enemy,player,layout,layout?width-side-10:Infinity)
    else rangeTag(ctx,p.tx,p.ty,title,color,layout,p)
  }
  function draw(battle,w,layout=lens.safe.layout){
    width=w;count=0;current=battle
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,lens.safe.top,width,lens.safe.bottom-lens.safe.top)
    ctx.clip()
    mark(battle,battle.units[battle.target],layout)
    for(const enemy of battle.units)if(enemy.id&&enemy.hp&&enemy.id!==battle.target)mark(battle,enemy,layout)
    ctx.restore()
  }
  function pick(battle,x,y){
    if(current!==battle)return null
    let best=Infinity,hit=null
    for(let i=0;i<count;i++){
      const m=marks[i]
      if(!battle.units[m.id].hp)continue
      const gap=Math.hypot(x-m.x,y-m.y)
      const tag=Math.abs(x-m.tx)<m.half&&Math.abs(y-m.ty+4)<14
      if(tag)return {action:'target',value:m.id,label:true}
      if(gap<m.radius&&gap<best){best=gap;hit={action:'target',value:m.id}}
    }
    return hit
  }
  return {draw,pick}
}
