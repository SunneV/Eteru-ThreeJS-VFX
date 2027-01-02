import {buildGeometry} from '../../../../core/geometry/attributes.js'
import {route} from '../../../../shared/meadow/motion.js'
import {model} from '../../model.js'

// Close each side of the leaf with the other at the margins. The oval
// cross-section gives the edge a highlight at grazing angles.
export function foil(rows,sides,point){
  const pos=[],index=[]
  for(let i=0;i<=rows;i++){
    for(let j=0;j<sides;j++){
      const a=2*Math.PI*j/sides
      pos.push(...point(i/rows,Math.cos(a),Math.sin(a)))
      if(i){
        const p=(i-1)*sides+j,k=(i-1)*sides+(j+1)%sides
        index.push(p,p+sides,k,k,p+sides,k+sides)
      }
    }
  }
  const g=buildGeometry({position:[pos,3]},index)
  g.computeVertexNormals()
  return g
}

const profile=route([
  [0,.061],[.076,.221],[.212,.417],[.464,.644],[.589,.693],[.684,.711],
  [.774,.633],[.832,.506],[.929,.267],[1,.028]
])
export function width(u){
  const value=[]
  profile(u,value)
  return value[0]
}
function crown(u,v,side){
  return .137+.049*Math.sin(4.62*u)-.114*v*v+.024*Math.sin(17.*u+side)*v+.049*u*u
}
function panel(u,v,side){
  const notch=1-.096*Math.exp(-((u-.761)**2)*1611)-.047*Math.exp(-((u-.559)**2)*2092)
  const w=width(u)*(.859+.071*Math.sin(3.13*u))*notch
  const drape=.018*Math.sin(u*48+side)*v
  const point=side*(.003+w*v*(1+drape))
  return [.272-2.311*u,crown(u,v,side),point]
}

function tegmen(m,d,s){
  const sheet=foil(d.pick(112,62,27),d.pick(42,24,12),(u,v,t)=>{
    const a=panel(u,(v+1)*.5,s)
    a[1]+=t*.016-.029*Math.exp(-u*41.)
    return a
  })
  m.add(2,sheet)
  const strut=(tag,path,thickness)=>{
    const knots=[]
    for(let j=0;j<=9;j++){
      const q=path(j/9)
      q[1]+=.013
      knots.push(q)
    }
    m.line(tag,knots,t=>thickness*(1-.74*t),d.pick(29,15,7),d.pick(8,5,4))
  }
  strut(2.1,t=>panel(t,.031+.053*Math.sin(t*3.14),s),.022)
  strut(2.12,t=>panel(t,.941,s),.009)
  for(let i=0;i<7;i++){
    const start=.041+i*.106,end=.194+i*.113
    const path=t=>panel(start+t*(end-start),.06+.917*Math.pow(t,1.31),s)
    strut(2.2,path,.013-i*.00061)
    if(d.level<2){
      const a=start+(end-start)*.57
      strut(2.24,t=>panel(a+t*.117,.493+.423*t*t,s),.006)
    }
  }
}

export function abdomen(d){
  const m=model(d)
  for(let i=0;i<9;i++){
    const u=(i+.5)/9,l=.158-.015*u,x=.246-2.306*u
    const w=delta=>width(u+delta)*(.997-.034*Math.sin(31.*u))
    const y=.023*Math.sin(u*5.)+.047*u*u-.016
    const r=.926+.121*Math.sin(u*4)
    m.hull(i*.1,[[x-l,y+.017,w(.055)*.923,.077*r,.094*r],
      [x-.083,y+.011,w(.039)*1.046,.102*r,.116*r],
      [x+.037,y,w(-.021),.112*r,.129*r],
      [x+l,y+.014,w(-.068)*.921,.091*r,.098*r]])
    for(const s of [-1,1]){
      const z=s*w(.032)
      m.line(1,[ [x+.081,y-.033,s*w(-.046)*.879],[x-.043,y+.001,z*.991],
        [x-.134,y+.033,z*1.013] ],t=>.027-.026*t,d.pick(8,5,3))
      m.oval(1.1,[x-.02,y-.042,z*.887],[.017,.012,.017],-.06,.04,d.pick(9,7,5))
    }
  }
  for(const s of [-1,1]){
    m.line(1.3,[[-1.929,.061,.116*s],[-2.033,.043,.073*s],[-2.134,.064,.06*s]],
      t=>.026-.022*t)
    tegmen(m,d,s)
  }
  return m.finish()
}

export const spread=`
uniform float uSpan;
void pose(inout vec3 p,inout vec3 n){
  float t=clamp((.271-p.x)/2.31,.0,1.06);
  float curve=uTools.x*(.379+.802*t);
  float twist=(uTools.w-.116*uEffort.x)*t;
  p.z*=uSpan;
  p.yz=spun(twist)*p.yz;
  n.yz=spun(twist)*n.yz;
  p.xy=spun(curve)*(p.xy-vec2(.271,0.))+vec2(.271,0.);
  n.xy=spun(curve+.724*uTools.x*t)*n.xy;
  carry(p,n);
}
`
