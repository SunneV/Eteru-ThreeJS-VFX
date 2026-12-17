import {integrityAt,surfacePoint,surfaceRadius} from '../../effects/ballistics/plan.js'
import {fieldTypes} from '../../effects/ballistics/catalog.js'

const {sin,cos,PI,sqrt,abs,min,max}=Math,tau=2*PI,R=surfaceRadius
const charts=new Map()
// The fixed face uses the same local coordinates as shotPlan. Cache the
// projection only, never hit state, so scrubbing also restores the shield.
function chart(type){
  if(charts.has(type))return charts.get(type)
  const square=type==='frost'||type==='glass',cells=[]
  const pitch=type==='lattice'?1/4.2:1/3.19
  const side=pitch/sqrt(3)
  for(let i=-13;i<=13;i++)for(let j=-11;j<=11;j++){
    const u=pitch*(j+(i&1)*.5),v=side*1.5*i
    if((square?max(abs(u),abs(v)):Math.hypot(u,v))>R+side)continue
    const points=[]
    for(let k=0;k<6;k++){
      const a=PI/6+k*PI/3
      points.push(surfacePoint(u+side*cos(a),v+side*sin(a),type))
    }
    cells.push({u,v,points})
  }
  charts.set(type,cells)
  return cells
}

export function drawImpactField(ctx,s,t,paths){
  const type=s.target,id=fieldTypes.indexOf(type)
  if(id<=0)return
  const tint=['','#5dd4ff','#9a8aff','#ffd177','#95efed','#ca87ff'][id]
  const [dark,wound,hot]=s.colors
  const strength=ctx.globalAlpha*(s.style==='natural'?.83:1)
  const square=id===2||id===4,eco=s.lod>1||s.quality==='eco'
  const reach=s.woundRadius??.68,active=paths.filter(p=>!p.passes&&p.hit<=t)
  const project=(x,y)=>surfacePoint(x,y,type)
  function stroke(col,w,opacity){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.globalAlpha=strength*min(1,opacity);ctx.stroke()
  }
  function fill(col,opacity){
    ctx.fillStyle=col;ctx.globalAlpha=strength*min(1,opacity);ctx.fill()
  }
  function boundary(r){
    ctx.beginPath()
    if(square){
      for(let j=0;j<4;j++)for(let i=0;i<=6;i++){
        const a=(j+i/6)*PI/2,c=(j+.5)*PI/2
        const [x,y]=project(Math.sign(cos(c))*(r-.26)+.26*cos(a),Math.sign(sin(c))*(r-.26)+.26*sin(a))
        ctx.lineTo(x,y)
      }
    }else{
      for(let i=0;i<80;i++){
        const [x,y]=project(r*cos(i*tau/80),r*sin(i*tau/80))
        ctx.lineTo(x,y)
      }
    }
    ctx.closePath()
  }
  const polygon=points=>{
    ctx.moveTo(points[0][0],points[0][1])
    for(let j=1;j<6;j++)ctx.lineTo(points[j][0],points[j][1])
    ctx.closePath()
  }
  const cells=chart(type),holes=[],scars=[]
  if(active.length)for(const cell of cells){
    const {u,v}=cell
    if(!active.some(p=>(u-p.uv[0])**2+(v-p.uv[1])**2<4.4*reach**2))continue
    const health=integrityAt(s,t,u,v)
    if(health<=0)holes.push(cell)
    else if(health<.96)scars.push({cell,health})
  }
  // The actual impact may sit between cells. Make the nearest damaged tile
  // open as soon as the exact hit point is depleted.
  for(const p of active){
    if(integrityAt(s,t,...p.uv)>0)continue
    let best=null,dist=Infinity
    for(const c of cells){
      const d=(c.u-p.uv[0])**2+(c.v-p.uv[1])**2
      if(d<dist){best=c;dist=d}
    }
    if(best&&!holes.includes(best))holes.push(best)
  }
  ctx.save()
  try{
    boundary(R);ctx.clip()
    if(holes.length){
      boundary(R)
      for(const c of holes)polygon(c.points)
      ctx.clip('evenodd')
    }
    boundary(R);fill('#06243d',.29);fill(tint,id===4?.22:.106)
    if(id===1||id===4){
      ctx.beginPath()
      for(const c of cells)polygon(c.points)
      stroke(tint,.015,id===1?.44:.26)
    }
    if(id===2||id===4||id===5){
      ctx.beginPath()
      for(const side of id===5?[-1,1]:[1]){
        for(let i=-10;i<=10;i++){
          for(let j=0;j<=16;j++){
            const h=-R+j*R/8,[x,y]=project(.49*i+.5*h*side,h)
            if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)
          }
        }
      }
      stroke(tint,id===5?.022:.033,id===5?.62:.17)
    }
    if(id===3){
      for(const r of [.55,1.74,2.1]){boundary(r);stroke(tint,.023,.8)}
      ctx.beginPath()
      for(let j=0;j<=120;j++){
        const a=tau*j/120,r=1.23+.39*cos(6*a)
        const [x,y]=project(r*cos(a),r*sin(a));ctx.lineTo(x,y)
      }
      stroke(hot,.027,.91)
      for(let j=0;j<28;j++){
        ctx.beginPath()
        for(let i=0;i<4;i++){
          const a=tau*j/28+.049*cos(PI*i*.5),r=1.92+.113*sin(PI*i*.5)
          const [x,y]=project(r*cos(a),r*sin(a));ctx.lineTo(x,y)
        }
        ctx.closePath();stroke(tint,.021,.88)
      }
    }
    for(const {cell,health} of scars){
      ctx.beginPath();polygon(cell.points)
      fill(dark,.39*(1-health));stroke(wound,.023,.86*(1-health))
    }
    for(const p of active){
      const age=t-p.hit,[u,v]=p.uv
      const loss=1-integrityAt(s,t,u,v)
      ctx.beginPath()
      for(let i=0;i<(eco?4:8);i++){
        const a=i*tau/8+p.i*3.93
        const L=(.48+.92*loss)*reach*(.8+.21*cos(i*19))
        for(let j=0;j<=5;j++){
          const b=a+.14*sin(23*j+i),r=L*j/5
          const [x,y]=project(u+cos(b)*r,v+sin(b)*r)
          if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)
        }
      }
      stroke(wound,.035,loss*.67);stroke(hot,.012,loss*.87)
      if(age<.68){
        ctx.beginPath()
        for(let i=0;i<=36;i++){
          const a=tau*i/36,r=age*5.22,[x,y]=project(u+r*cos(a),v+r*sin(a))
          ctx.lineTo(x,y)
        }
        const pulse=Math.exp(-age*5.62)
        stroke(tint,.14,pulse*.68);stroke(hot,.037,pulse)
      }
    }
    if(holes.length){
      ctx.beginPath();for(const cell of holes)polygon(cell.points)
      stroke(wound,.091,.75);stroke(hot,.032,.95)
    }
    boundary(R-.041);stroke(tint,.122,.31);stroke('#e7ffff',.028,.93)
    boundary(R-.14);stroke(tint,.026,.81)
  }finally{ctx.restore()}
}
