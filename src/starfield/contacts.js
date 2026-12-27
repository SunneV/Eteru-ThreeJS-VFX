import {classes} from '../combat/space/classes.js'
import {bearing,clamp,degrees,distance,facing} from './tactics.js'
import {scanBlocked} from './commands.js'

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

function rangeTag(ctx,x,y,label,color){
  ctx.font='600 12px "Segoe UI",sans-serif'
  ctx.textAlign='center'
  ctx.fillStyle='rgba(2,10,19,.78)'
  const width=ctx.measureText(label).width+18
  ctx.fillRect(x-width/2,y-14,width,21)
  ctx.fillStyle=color
  ctx.fillText(label,x,y)
}

export function contacts(ctx,lens){
  const mid={},rim={},top={},bottom={},marks=[]
  let count=0,width,current
  function mark(battle,enemy){
    const player=battle.units[0],primary=enemy.id===battle.target
    const {x,y,z}=enemy,dy=enemy.rise
    lens.project(x,y,z,mid)
    const color=primary?'#ffd18e':'#ff967e'
    const range=distance(enemy,player)
    const title=classes[enemy.key].name+'   '+range.toFixed(1)+' km'
    const min=Math.min(width*.39,lens.safe.side+16),max=width-24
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
      rangeTag(ctx,u-60*direction,v+4,Math.round(Math.abs(angle)/degrees)+'°  '+range.toFixed(1)+' km',color)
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
    const p=marks[count]??={}
    p.x=mid.x;p.y=mid.y;p.radius=Math.max(26,r);p.id=enemy.id
    const safe=Math.min(width*.52,lens.safe.side+66)
    p.tx=clamp(mid.x,safe,width-75)
    p.ty=clamp(mid.y-r-10,ceiling,floor)
    for(let i=0;i<count;i++){
      const prior=marks[i]
      if(Math.abs(p.tx-prior.tx)<145&&Math.abs(p.ty-prior.ty)<26)p.ty=clamp(prior.ty+29,ceiling,floor)
    }
    count++
    if(primary)brackets(ctx,mid.x,mid.y,r,selected?'#72ffde':color)
    const vitality=Math.ceil(enemy.hp/enemy.spec.hp*100)
    rangeTag(ctx,p.tx,p.ty,selected?title+'   '+vitality+'%':title,selected?'#94ffdc':color)
    if(primary){
      const side=facing(enemy,player)
      const portion=enemy.shields?clamp(enemy.sectors[side]/enemy.spec.shield,0,1):0
      ctx.fillStyle='#102331'
      ctx.fillRect(p.tx-36,p.ty+6,72,3)
      ctx.fillStyle=!selected&&scanBlocked(player,enemy)?'#f2b183':'#78f1da'
      ctx.fillRect(p.tx-36,p.ty+6,72*(selected?enemy.hp/enemy.spec.hp:portion),2)
    }
    const sweep=battle.sweep
    if(sweep?.id!==enemy.id||battle.time-sweep.time>1.3)return
    const t=(battle.time-sweep.time)/1.3
    ctx.save()
    ctx.globalAlpha=Math.sin(t*Math.PI)*.82
    ctx.strokeStyle='#7dffdf'
    ctx.lineWidth=1.4
    ctx.beginPath()
    for(let n=0;n<3;n++)ctx.rect(mid.x-r,mid.y-r+2*r*t-n*4,r*2,1)
    ctx.stroke()
    ctx.restore()
  }
  function draw(battle,w){
    width=w;count=0;current=battle
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,lens.safe.top,width,lens.safe.bottom-lens.safe.top)
    ctx.clip()
    mark(battle,battle.units[battle.target])
    for(const enemy of battle.units)if(enemy.id&&enemy.hp&&enemy.id!==battle.target)mark(battle,enemy)
    ctx.restore()
  }
  function pick(battle,x,y){
    if(current!==battle)return null
    let best=Infinity,hit=null
    for(let i=0;i<count;i++){
      const m=marks[i]
      if(!battle.units[m.id].hp)continue
      const gap=Math.hypot(x-m.x,y-m.y)
      const tag=Math.abs(x-m.tx)<64&&Math.abs(y-m.ty+4)<11
      if((gap<m.radius||tag)&&gap<best){best=gap;hit={action:'target',value:m.id}}
    }
    return hit
  }
  return {draw,pick}
}
