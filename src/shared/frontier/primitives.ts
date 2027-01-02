import {pushStripQuad} from '../../core/geometry/ribbon.js'
import {scoreBatch,set3,set4} from '../scoreGeometry.js'

const {PI,cos,sin,max,round}=Math,tau=2*PI
const angularSamples=[1,1,.78,.62],smoothSamples=[1.64,1.22,.78,.47]
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
const layout={position:3,coord:3,launch:4,event:4}

function contour(sides){
  return Array.from({length:sides},(_,j)=>{
    const angle=tau*j/sides+PI*.25
    return [cos(angle),sin(angle)]
  })
}
const outlines={3:contour(3),4:contour(4),5:contour(5),6:contour(6)}

// Local coordinates encode a tapered hexagonal monolith, tumbling rock,
// triangular flame, or levitating cube. Origin = pivot, velocity = axis.
function fragments(chips,random){
  return function solid(time,p,velocity,width,type=0,life=54){
    const salt=random(),sides=type===4?4:type===3?3:type===1?6:5
    const base=chips.reserve(2*sides+(type===4?0:1))
    const {position,coord,launch,event}=chips.data
    const y=max(.032,p[1]),outline=outlines[sides]
    function emit(vertex,u,h,v){
      set3(position,vertex,p[0],y,p[2])
      set3(coord,vertex,u,h,v)
      set4(launch,vertex,velocity[0],velocity[1],velocity[2],salt)
      set4(event,vertex,time,life,width,type)
    }
    for(let j=0;j<sides;j++){
      const point=outline[j],k=base+2*j,next=base+((j+1)%sides)*2
      for(let edge=0;edge<2;edge++){
        const radial=type===4?1:(edge?(type===1?.44:.51):.93)*(.72+random()*.42)
        const height=type===4?edge:edge?.74+random()*.2:random()*.09
        emit(k+edge,point[0]*radial,height,point[1]*radial)
      }
      chips.index.push(k,next,k+1,next,k+1,next+1)
      if(j>0&&j<sides-1)chips.index.push(base,k,next,base+1,k+1,next+1)
    }
    if(type!==4){
      const top=base+sides*2
      emit(top,.08,1.14,-.11)
      for(let j=0;j<sides;j++)chips.index.push(top,base+2*j+1,base+2*((j+1)%sides)+1)
    }
  }
}

function billboards(flecks,random){
  return function puff(time,origin,velocity,size,role=0,life=34){
    const base=flecks.reserve(4),salt=random(),rotation=random()
    const {position,coord,launch,event}=flecks.data
    const y=max(.032,origin[1])
    for(let j=0;j<4;j++){
      const point=corners[j],vertex=base+j
      set3(position,vertex,origin[0],y,origin[2])
      set3(coord,vertex,point[0],point[1],salt)
      set4(launch,vertex,velocity[0],velocity[1],velocity[2],rotation)
      set4(event,vertex,time,life,size,role)
    }
    flecks.index.push(base,base+1,base+2,base,base+2,base+3)
  }
}

// Time and duration use hundredths of the animation length. Trails remember
// their launch phase at each point along the original curve.
function ribbons(lines,{forged,water,lod,random,strokes}){
  return function path(t,dt,w,fn,{kind=0,persist=23,div=42}={}){
    if(forged&&w>.065&&kind<5&&kind!==2)strokes.push({t,dt,w,fn,kind})
    if(water&&(kind===0||kind===4)){
      kind=5;w*=2.6;persist=34
    }
    // Preserve discrete lightning and fissure knots at high LOD.
    const samples=div<=16?angularSamples:smoothSamples
    const n=max(3,round(div*samples[lod])),salt=random()
    let p=fn(0),prev=p
    for(let j=0;j<=n;j++){
      const u=j/n,q=j<n?fn((j+1)/n):p
      // A score callback can draw other paths. Append after sampling so
      // their indices and vertices retain the authored insertion order.
      const k=lines.reserve(2),dx=q[0]-prev[0],dy=q[1]-prev[1],dz=q[2]-prev[2]
      const {position,coord,launch,event}=lines.data
      for(let side=0;side<2;side++){
        const vertex=k+side
        set3(position,vertex,p[0],max(.032,p[1]),p[2])
        set3(coord,vertex,u,side?1:-1,salt)
        set4(launch,vertex,dx,dy,dz,kind)
        set4(event,vertex,t,dt,w,persist)
      }
      if(j<n)pushStripQuad(lines.index,k)
      prev=p;p=q
    }
  }
}

export function frontierPrimitives(context){
  const lines=scoreBatch(layout),flecks=scoreBatch(layout),chips=scoreBatch(layout)
  return {
    lines,flecks,chips,
    path:ribbons(lines,context),
    puff:billboards(flecks,context.random),
    solid:fragments(chips,context.random)
  }
}
