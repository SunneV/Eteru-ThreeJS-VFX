import * as T from 'three'
import {polygonOf} from '../pieces.js'

// Bodies that a barrier repeats many times. Every vertex knows where on its
// piece it lies: trim = along, across, distance to the edge; side marks the
// parts that are not the front.
function build(points,normals,trims,index?){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('trim',new T.Float32BufferAttribute(trims,4))
  if(index)g.setIndex(index)
  return g
}

// A leaf of anything: it grows from its foot along +y, curls forward and is
// hollow across. wide(u) gives half its width.
export function leaf({wide,curl=.25,cup=.3,long:rows=9,cols=4}){
  const points=[],trims=[],index=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const u=i/rows,v=j/cols*2-1,w=wide(u),x=v*w
    points.push(x,u,curl*Math.sin(u*2.4)*.5-curl*u*u*.35+cup*(x*x)/(w+.12))
    trims.push(u,v,Math.min((1-Math.abs(v))*w,1-u),0)
    if(i<rows&&j<cols){
      const a=i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1
      index.push(a,b,d,a,d,c)
    }
  }
  const g=build(points,new Float32Array(points.length),trims,index)
  g.computeVertexNormals()
  return g
}

// A cut plate with a slanting rim: outline in the plane, thickness behind it.
export function slab(poly,{deep=.16,bevel=.08,crest=0}={}){
  const {area}=polygonOf(poly),ring=area<0?poly.slice().reverse():poly,n=ring.length
  const inner=ring.map((p,i)=>{
    // Move every corner in along the bisector of its two edges.
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n]
    const u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1
    const m=[-u[1]/lu,u[0]/lu],k=[-v[1]/lv,v[0]/lv],s=1+m[0]*k[0]+m[1]*k[1]
    return [p[0]+(m[0]+k[0])/Math.max(.35,s)*bevel,p[1]+(m[1]+k[1])/Math.max(.35,s)*bevel]
  })
  const points=[],normals=[],trims=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3()
  const gap=p=>{
    let best=9
    for(let i=0;i<n;i++){
      const q=ring[i],r=ring[(i+1)%n],vx=r[0]-q[0],vy=r[1]-q[1]
      best=Math.min(best,Math.abs((p[0]-q[0])*vy-(p[1]-q[1])*vx)/(Math.hypot(vx,vy)||1))
    }
    return best
  }
  const face=(corners,side)=>{
    a.fromArray(corners[0]);b.fromArray(corners[1]);c.fromArray(corners[2])
    m.crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize()
    for(const p of corners){points.push(...p);normals.push(m.x,m.y,m.z);trims.push(p[0],p[1],side>1?0:gap(p),side)}
  }
  const half=deep/2,mid=polygonOf(ring)
  for(let i=0;i<n;i++){
    const p=ring[i],q=ring[(i+1)%n],u=inner[i],v=inner[(i+1)%n]
    face([[...u,half],[...v,half],[mid.x,mid.y,half+crest]],0)
    face([[...p,half-bevel*.7],[...q,half-bevel*.7],[...v,half]],1)
    face([[...p,half-bevel*.7],[...v,half],[...u,half]],1)
    face([[...p,-half],[...q,-half],[...q,half-bevel*.7]],2)
    face([[...p,-half],[...q,half-bevel*.7],[...p,half-bevel*.7]],2)
  }
  return build(points,normals,trims)
}

// Everything that is a rod: horn, bone, rib, pike. path(u) is its middle line.
export function rod({path,thick,sides=6,rings=9,hard=false}){
  const points=[],normals=[],trims=[],index=[],p=new T.Vector3(),q=new T.Vector3(),way=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3()
  const front=new T.Vector3(0,0,1)
  for(let i=0;i<=rings;i++){
    const u=i/rings
    p.fromArray(path(u));q.fromArray(path(Math.min(1,u+.01)));way.fromArray(path(Math.max(0,u-.01)))
    way.subVectors(q,way).normalize()
    x.crossVectors(way,front).normalize();y.crossVectors(x,way)
    for(let j=0;j<=sides;j++){
      const a=j/sides*Math.PI*2,r=thick(u)
      const nx=x.x*Math.cos(a)+y.x*Math.sin(a),ny=x.y*Math.cos(a)+y.y*Math.sin(a),nz=x.z*Math.cos(a)+y.z*Math.sin(a)
      points.push(p.x+nx*r,p.y+ny*r,p.z+nz*r);normals.push(nx,ny,nz)
      trims.push(u,j/sides*2-1,.2,0)
      if(i<rings&&j<sides){
        const s=i*(sides+1)+j,t=s+sides+1
        index.push(s,s+1,t+1,s,t+1,t)
      }
    }
  }
  const g=build(points,normals,trims,index)
  if(!hard)return g
  // Cut faces instead of a round rod: crystal and forged iron.
  const flat=g.toNonIndexed()
  flat.computeVertexNormals()
  g.dispose()
  return flat
}

// A creeper: one bent stem and the spikes that stand off it in a spiral.
function briar(){
  const path=u=>[.10*Math.sin(u*7.3)+.05*Math.sin(u*17),u,.07*Math.sin(u*9.1+1)]
  const parts=[rod({path,thick:u=>.026*(1-.65*u)+.003,sides:5,rings:16})]
  for(let i=0;i<9;i++){
    const u=.07+i*.098,a=i*2.4,[x,y,z]=path(u),long=.15*(1-.5*u),dx=Math.cos(a),dz=Math.sin(a)
    parts.push(rod({path:v=>[x+dx*long*v,y+long*(.25*v+.35*v*v),z+dz*long*v],thick:v=>.021*(1-v)+.001,sides:4,rings:3}))
  }
  const points=[],normals=[],trims=[],index=[]
  for(const g of parts){
    const base=points.length/3
    points.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);trims.push(...g.attributes.trim.array)
    for(const i of g.index.array)index.push(i+base)
    g.dispose()
  }
  return build(points,normals,trims,index)
}

const circle=(n,r=.5,turn=0)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*Math.PI*2+turn)*r,Math.sin(i/n*Math.PI*2+turn)*r])
const bell=(a,b)=>u=>Math.sin(Math.PI*Math.pow(u,a))*b
export const shapes={
  petal:()=>leaf({wide:u=>.05+.34*Math.sin(Math.PI*Math.pow(u,1.25)*.93),curl:.62,cup:.75}),
  lotus:()=>leaf({wide:u=>.04+.30*Math.pow(Math.sin(Math.PI*Math.pow(u,.9)),.8)*(1-.35*u),curl:.75,cup:1.1}),
  leaf:()=>leaf({wide:u=>.012+bell(.72,.27)(u),curl:.35,cup:.25,long:8}),
  feather:()=>leaf({wide:u=>.02+.13*Math.pow(Math.sin(Math.PI*Math.min(1,.06+u*.97)),.55),curl:.34,cup:.5,long:10}),
  page:()=>leaf({wide:()=>.36,curl:.42,cup:.1,long:8,cols:2}),
  sail:()=>leaf({wide:u=>.10+.34*u,curl:.5,cup:.9,long:8,cols:6}),
  brick:()=>slab([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],{deep:.55,bevel:.07}),
  boulder:()=>slab([[-.52,-.2],[-.2,-.5],[.3,-.46],[.54,-.06],[.36,.42],[-.1,.52],[-.46,.28]],{deep:.6,bevel:.14,crest:.09}),
  plate:()=>slab([[-.5,-.42],[-.42,-.5],[.42,-.5],[.5,-.42],[.5,.42],[.42,.5],[-.42,.5],[-.5,.42]],{deep:.12,bevel:.05,crest:.04}),
  cell:()=>slab(circle(6,.5,Math.PI/6),{deep:.5,bevel:.07,crest:-.05}),
  coin:()=>slab(circle(14),{deep:.12,bevel:.05}),
  cube:()=>slab([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],{deep:1,bevel:.05}),
  scale:()=>slab([[-.46,.42],[-.5,.0],[-.36,-.36],[0,-.62],[.36,-.36],[.5,.0],[.46,.42],[0,.5]],{deep:.13,bevel:.08,crest:.09}),
  heater:()=>slab([[-.42,.5],[-.44,.1],[-.33,-.24],[0,-.58],[.33,-.24],[.44,.1],[.42,.5],[0,.42]],{deep:.12,bevel:.05,crest:.10}),
  mirror:()=>slab([[0,.62],[.34,.1],[.2,-.5],[-.22,-.52],[-.36,.06]],{deep:.07,bevel:.045}),
  blade:()=>slab([[-.10,0],[.14,.05],[.17,.72],[.02,1.06],[-.14,.62]],{deep:.05,bevel:.035}),
  ray:()=>slab([[-.09,0],[.09,0],[.13,.32],[0,1],[-.13,.32]],{deep:.08,bevel:.05,crest:.04}),
  thorn:()=>rod({path:u=>[.16*Math.sin(u*2.6),u,.30*u*u],thick:u=>.105*Math.pow(1-u,.85)+.004,sides:6,rings:8}),
  briar:()=>briar(),
  crystal:()=>rod({path:u=>[0,u,0],thick:u=>u<.72?.085+.045*u:.118*(1-(u-.72)/.28)+.001,sides:6,rings:5,hard:true}),
  bone:()=>rod({path:u=>[.05*Math.sin(u*3),u,0],thick:u=>.052+.055*Math.pow(Math.abs(u*2-1),6)+.012*Math.cos(u*6.28),sides:7,rings:12}),
  rib:()=>rod({path:u=>[.62*Math.sin(u*2.05),.16*Math.sin(u*3.1),.52*Math.sin(u*2.6)],thick:u=>.075*(1-.78*u)+.004,sides:7,rings:14}),
  pike:()=>rod({path:u=>[0,u,0],thick:u=>u<.80?.022:u<.83?.05:.05*(1-(u-.83)/.17)+.001,sides:4,rings:18,hard:true}),
  spore:()=>new T.OctahedronGeometry(.5,0)
}
// Bodies that come from three.js get the same description.
export function shapeOf(name){
  const g=shapes[name]()
  if(!g.attributes.trim){
    const p=g.attributes.position,trims=[]
    for(let i=0;i<p.count;i++)trims.push(p.getX(i),p.getY(i),.2,0)
    g.deleteAttribute('uv')
    g.setAttribute('trim',new T.Float32BufferAttribute(trims,4))
  }
  return g
}
