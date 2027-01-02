import {localLoss,clamp,surfacePoint} from '../../core/ballistics.js'
import {fieldChart} from './flatFieldChart.js'

const {sin,cos,min}=Math,tau=2*Math.PI
const contacts=new WeakMap()
const pulse=Array.from({length:37},(_,i)=>[cos(tau*i/36),sin(tau*i/36)])
const lengths=Array.from({length:8},(_,i)=>.8+.21*cos(i*19))

// A path has a single contact point in shield coordinates. Keep the nearest
// tile, nearby candidates and crack directions with it, never its health.
function contactOf(path,chart,reach){
  const cached=contacts.get(path),{i,uv:[u,v]}=path
  if(cached&&cached.chart===chart&&cached.reach===reach&&cached.u===u&&cached.v===v&&cached.i===i)return cached
  const nearby=[],limit=4.4*reach**2
  let nearest,dist=Infinity
  for(let n=0;n<chart.cells.length;n++){
    const cell=chart.cells[n],d=(cell.u-u)**2+(cell.v-v)**2
    if(d<dist){dist=d;nearest=cell}
    if(d<limit)nearby.push(n)
  }
  const rays=Array.from({length:8},(_,index)=>{
    const a=index*tau/8+i*3.93
    return Array.from({length:6},(_,j)=>{
      const b=a+.14*sin(23*j+index)
      return [cos(b),sin(b)]
    })
  })
  const contact={i,u,v,chart,reach,nearby,nearest,rays}
  contacts.set(path,contact)
  return contact
}

// Keep cell order for winding and clipping. A depleted contact between
// cells additionally opens its closest tile after the regular holes.
export function damageAt(chart,state,time,paths){
  const reach=state.woundRadius??.68
  const active=[],holes=new Set<{points:number[][]}>(),scars=[]
  const covered=new Uint8Array(chart.cells.length)
  for(const path of paths){
    if(path.passes||path.hit>time)continue
    const contact=contactOf(path,chart,reach)
    const health=clamp(1-localLoss(paths,state,time,contact.u,contact.v),0,1)
    active.push({contact,age:time-path.hit,loss:1-health,broken:health<=0})
    for(const n of contact.nearby)covered[n]=1
  }
  if(active.length)for(let i=0;i<covered.length;i++){
    if(!covered[i])continue
    const cell=chart.cells[i]
    const health=clamp(1-localLoss(paths,state,time,cell.u,cell.v),0,1)
    if(health<=0)holes.add(cell)
    else if(health<.96)scars.push({cell,health})
  }
  for(const {contact,broken} of active)if(broken&&contact.nearest)holes.add(contact.nearest)
  return {active,holes,scars,reach}
}

function path(ctx,points,start=0){
  for(let i=start;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1])
}
function polygon(ctx,points){
  ctx.moveTo(points[0][0],points[0][1])
  path(ctx,points,1)
  ctx.closePath()
}
function boundary(ctx,points){
  ctx.beginPath()
  path(ctx,points)
  ctx.closePath()
}

function face({ctx,chart,hot,fill,stroke},holes){
  const {id,tint,cells,lines,seal}=chart
  boundary(ctx,chart.boundary);ctx.clip()
  if(holes.size){
    boundary(ctx,chart.boundary)
    for(const cell of holes)polygon(ctx,cell.points)
    ctx.clip('evenodd')
  }
  boundary(ctx,chart.boundary);fill('#06243d',.29);fill(tint,id===4?.22:.106)
  if(id===1||id===4){
    ctx.beginPath()
    for(const cell of cells)polygon(ctx,cell.points)
    stroke(tint,.015,id===1?.44:.26)
  }
  if(lines){
    ctx.beginPath()
    for(const line of lines){
      ctx.moveTo(line[0][0],line[0][1])
      path(ctx,line,1)
    }
    stroke(tint,id===5?.022:.033,id===5?.62:.17)
  }
  if(seal){
    for(const ring of seal.rings){boundary(ctx,ring);stroke(tint,.023,.8)}
    ctx.beginPath();path(ctx,seal.flower);stroke(hot,.027,.91)
    for(const glyph of seal.glyphs){boundary(ctx,glyph);stroke(tint,.021,.88)}
  }
}

function cracks({ctx,chart,point,stroke,eco,wound,hot},{contact,age,loss},reach){
  const {u,v,rays}=contact
  ctx.beginPath()
  for(let i=0;i<(eco?4:8);i++){
    const size=(.48+.92*loss)*reach*lengths[i]
    for(let j=0;j<=5;j++){
      const radius=size*j/5,[dx,dy]=rays[i][j]
      surfacePoint(u+dx*radius,v+dy*radius,chart.type,point)
      if(!j)ctx.moveTo(point[0],point[1]);else ctx.lineTo(point[0],point[1])
    }
  }
  stroke(wound,.035,loss*.67);stroke(hot,.012,loss*.87)
  if(age<.68){
    ctx.beginPath()
    const radius=age*5.22,strength=Math.exp(-age*5.62)
    for(const [dx,dy] of pulse){
      surfacePoint(u+radius*dx,v+radius*dy,chart.type,point)
      ctx.lineTo(point[0],point[1])
    }
    stroke(chart.tint,.14,strength*.68);stroke(hot,.037,strength)
  }
}

export function drawImpactField(ctx,s,t,paths){
  const chart=fieldChart(s.target)
  if(!chart)return
  const [dark,wound,hot]=s.colors
  const strength=ctx.globalAlpha*(s.style==='natural'?.83:1)
  function stroke(col,w,opacity){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.globalAlpha=strength*min(1,opacity);ctx.stroke()
  }
  function fill(col,opacity){
    ctx.fillStyle=col;ctx.globalAlpha=strength*min(1,opacity);ctx.fill()
  }
  const frame={ctx,chart,stroke,fill,wound,hot,point:[],eco:s.lod>1||s.quality==='eco'}
  const {active,holes,scars,reach}=damageAt(chart,s,t,paths)
  ctx.save()
  try{
    face(frame,holes)
    for(const {cell,health} of scars){
      ctx.beginPath();polygon(ctx,cell.points)
      fill(dark,.39*(1-health));stroke(wound,.023,.86*(1-health))
    }
    for(const entry of active)cracks(frame,entry,reach)
    if(holes.size){
      ctx.beginPath();for(const cell of holes)polygon(ctx,cell.points)
      stroke(wound,.091,.75);stroke(hot,.032,.95)
    }
    boundary(ctx,chart.rim);stroke(chart.tint,.122,.31);stroke('#e7ffff',.028,.93)
    boundary(ctx,chart.inner);stroke(chart.tint,.026,.81)
  }finally{ctx.restore()}
}
