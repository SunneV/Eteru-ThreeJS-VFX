import {cutNormal} from './fracture.js'
import {pulsePattern} from './pulse.js'

const smooth=(x,a,b)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Clip in the undeformed coordinates of the pane. Keep both halves on
// the same line, even with a hand-picked contact near the edge.
export function splitPane({ctx,s,kind,x0,y0,phase},side){
  if(kind==='implode'){
    const pull=smooth(phase,.354,.655)
    const scale=Math.max(.001,1-pull**1.43)
    ctx.translate(x0,y0)
    ctx.rotate(Math.sign(pulsePattern(s)[0])*pull*2.08)
    ctx.scale(scale,scale)
    ctx.translate(-x0,-y0)
  }
  if(!side)return
  const [nx,ny]=cutNormal(s)
  const split=smooth(phase,.373,.565),fall=smooth(phase,.49,.81)
  const d=side*(.88*split+.66*fall),r=15
  ctx.translate(x0+nx*d,y0+ny*d-fall*fall*2.7)
  ctx.rotate(side*(split*.14+fall*.33))
  ctx.translate(-x0,-y0)
  const ax=x0-ny*r,ay=y0+nx*r,bx=x0+ny*r,by=y0-nx*r
  ctx.beginPath()
  ctx.moveTo(ax,ay)
  ctx.lineTo(bx,by)
  ctx.lineTo(bx+side*nx*r,by+side*ny*r)
  ctx.lineTo(ax+side*nx*r,ay+side*ny*r)
  ctx.closePath()
  ctx.clip()
}

export function incision({ctx,s,x0,y0,hit,mid,tip,stroke}){
  if(hit<=0)return
  const [nx,ny]=cutNormal(s),length=Math.min(12,hit/.033)
  const hot=Math.exp(-1.49*hit)
  ctx.beginPath()
  ctx.moveTo(x0-ny*length,y0+nx*length)
  ctx.lineTo(x0+ny*length,y0-nx*length)
  stroke(mid,.51*hot,.31)
  stroke(tip,1.63*hot,.094)
}
