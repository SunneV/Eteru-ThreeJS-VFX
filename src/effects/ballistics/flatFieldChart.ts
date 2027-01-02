import {surfacePoint,surfaceRadius} from './plan.js'
import {fieldTypes} from './catalog.js'

const {sin,cos,PI,sqrt,abs,max}=Math,tau=2*PI,R=surfaceRadius
const colors=['','#5dd4ff','#9a8aff','#ffd177','#95efed','#ca87ff']
const charts=new Map()

function cellsOf(type,square){
  const pitch=type==='lattice'?1/4.2:1/3.19
  const side=pitch/sqrt(3),cells=[]
  const offsets=Array.from({length:6},(_,k)=>{
    const a=PI/6+k*PI/3
    return [side*cos(a),side*sin(a)]
  })
  for(let i=-13;i<=13;i++)for(let j=-11;j<=11;j++){
    const u=pitch*(j+(i&1)*.5),v=side*1.5*i
    if((square?max(abs(u),abs(v)):Math.hypot(u,v))>R+side)continue
    const points=offsets.map(([x,y])=>surfacePoint(u+x,v+y,type))
    cells.push({u,v,points})
  }
  return cells
}

function boundary(type,square,radius){
  if(!square)return Array.from({length:80},(_,i)=>
    surfacePoint(radius*cos(i*tau/80),radius*sin(i*tau/80),type))
  const points=[]
  for(let j=0;j<4;j++){
    const c=(j+.5)*PI/2
    const x=Math.sign(cos(c))*(radius-.26),y=Math.sign(sin(c))*(radius-.26)
    for(let i=0;i<=6;i++){
      const a=(j+i/6)*PI/2
      points.push(surfacePoint(x+.26*cos(a),y+.26*sin(a),type))
    }
  }
  return points
}

function lattice(type,sides){
  const lines=[]
  for(const side of sides)for(let i=-10;i<=10;i++){
    lines.push(Array.from({length:17},(_,j)=>{
      const h=-R+j*R/8
      return surfacePoint(.49*i+.5*h*side,h,type)
    }))
  }
  return lines
}

function seal(type){
  const rings=[.55,1.74,2.1].map(radius=>boundary(type,false,radius))
  const flower=Array.from({length:121},(_,j)=>{
    const a=tau*j/120,r=1.23+.39*cos(6*a)
    return surfacePoint(r*cos(a),r*sin(a),type)
  })
  const glyphs=Array.from({length:28},(_,j)=>Array.from({length:4},(_,i)=>{
    const a=tau*j/28+.049*cos(PI*i*.5),r=1.92+.113*sin(PI*i*.5)
    return surfacePoint(r*cos(a),r*sin(a),type)
  }))
  return {rings,flower,glyphs}
}

// Project each fixed shield once. No timing, wounds or shot data are shared
// by these five charts, so seeking and healing remain independent.
export function fieldChart(type){
  if(charts.has(type))return charts.get(type)
  const id=fieldTypes.indexOf(type)
  if(id<=0)return
  const square=id===2||id===4
  const baseChart={type,id,tint:colors[id],cells:cellsOf(type,square),
    boundary:boundary(type,square,R),rim:boundary(type,square,R-.041),inner:boundary(type,square,R-.14)}
  const chart:typeof baseChart & {lines?:number[][],seal?:unknown}=baseChart
  if(id===2||id===4||id===5)chart.lines=lattice(type,id===5?[-1,1]:[1])
  if(id===3)chart.seal=seal(type)
  charts.set(type,chart)
  return chart
}
