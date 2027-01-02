import {pushStripQuad} from '../../core/geometry/ribbon.js'
import {scoreBatch,set3,set4} from '../scoreGeometry.js'

const {PI,cos,sin,pow,abs,max,min}=Math,tau=PI*2
const boltSteps=[64,48,32,16]

// Each stroke stores a local tangent for a screen-facing cross section.
// Keep the original samples in double precision until a vertex is written.
function appendRibbon(ribbon,points,steps,{width,skin,key,motion,salt,bias}){
  const first=ribbon.reserve(2*(steps+1))
  const {position,along,attrs,modes}=ribbon.data
  const p0=points[0],end=points[steps]
  const closed=steps>3&&abs(end[0]-p0[0])<1e-5&&abs(end[1]-p0[1])<1e-5&&abs(end[2]-p0[2])<1e-5
  for(let i=0;i<=steps;i++){
    const p=points[i],a=points[i===0&&closed?steps-1:max(0,i-1)],b=points[i===steps&&closed?1:min(i+1,steps)]
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const inv=1/max(.000001,Math.hypot(dx,dy,dz))
    const u=i/steps,w=width*(p[3]??1),base=first+2*i
    for(let side=0;side<2;side++){
      const vertex=base+side
      set3(position,vertex,p[0],p[1],p[2])
      set3(along,vertex,dx*inv,dy*inv,dz*inv)
      set4(attrs,vertex,u,side?1:-1,w,skin)
      set4(modes,vertex,key,motion,salt,bias)
    }
    if(i<steps)pushStripQuad(ribbon.index,base)
  }
}

export function celestialPaths({lod,quality,random}){
  const ribbon=scoreBatch({position:3,along:3,attrs:4,modes:4}),dust=[]
  let key=0

  // Material ids: filament, quill, glass, vapor, glint, etched metal.
  // Motion ids: idle, orbit, rotate, fall, rise, flap, dart, radiate, inhale,
  // from 14 on those that fly with weight, see flights.js.
  function path(count,width,skin,motion,fn,{bias=0,mode=0}={}){
    const steps=mode===1?count:max(3,Math.round(count*quality))
    const points=[]
    for(let i=0;i<=steps;i++)points.push(fn(i/steps))
    const salt=random()
    appendRibbon(ribbon,points,steps,{width,skin,key,motion,salt,bias})
    // Sample a fixed number of anchors per curve, independent of LOD.
    const samples=min(9,Math.ceil(count))
    for(let i=0;i<samples;i++){
      const j=Math.round((i+.5)*steps/samples),p=points[j]
      dust.push(p[0],p[1],p[2],key,motion,salt,bias,j/steps)
    }
  }

  function line(a,b,width=.047,skin=0,motion=0){
    path(2,width,skin,motion,t=>[
      a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t
    ],{mode:1})
  }

  function oval([x,y,z],[rx,ry,rz],width,{skin=0,motion=0,start=0,angle=tau,roll=0}={}){
    const turns=abs(angle),cr=cos(roll),sr=sin(roll)
    path(max(18,(80+min(44,max(rx,ry,rz)*17))*turns/tau),width,skin,motion,u=>{
      const a=start+angle*u,X=rx*cos(a),Y=ry*sin(a)
      return [x+X*cr-Y*sr,y+Y*cr+X*sr,z+rz*sin(a),turns<6.27?.1+.96*sin(PI*u):1]
    })
  }

  function poly(sides,radius,height,{rotation=0,width=.046,motion=2,z=0,flat=false,skip=1,x=0}={}){
    function corner(i){
      const angle=tau*i/sides+rotation
      return [x+cos(angle)*radius,height+(flat?0:sin(angle)*radius),z+(flat?sin(angle)*radius:0)]
    }
    for(let i=0;i<sides;i++)line(corner(i),corner(i+skip),width,0,motion)
  }

  function lance(a,b,width,skin,motion,{bow=0,depth=0,bias=0}={}){
    path(abs(bow)+abs(depth)>.3?37:26,width,skin,motion,t=>{
      const k=sin(t*PI)
      return [a[0]+(b[0]-a[0])*t+bow*k,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+depth*k,.014+pow(max(0,k),.63)*(1.43-.78*t)]
    },{bias})
  }

  function flare(x,y,z,radius,motion=0){
    path(2,radius,4,motion,u=>[x+radius*(u-.5)*2,y,z,1],{mode:1})
  }

  function bolt(a,b,width,motion=0,scale=.24){
    // Hierarchical displacement keeps the trunk and major kinks stable
    // when the renderer drops the last one or two subdivision levels.
    const pts=[a]
    pts[64]=b
    let amp=scale
    for(let half=32;half>=1;half/=2){
      for(let j=half;j<64;j+=half*2){
        const l=pts[j-half],h=pts[j+half]
        pts[j]=[.5*(l[0]+h[0])+(random()-.5)*amp,.5*(l[1]+h[1])+(random()-.5)*amp*.48,
          .5*(l[2]+h[2])+(random()-.5)*amp,.71+.54*random()]
      }
      amp*=.648
    }
    path(boltSteps[lod],width,0,motion,t=>pts[Math.round(t*64)],{mode:1})
  }

  const tools={line,lance,flare,poly,oval,path,bolt,random}
  return {tools,ribbon,dust,select(i){key=i}}
}

// Keep the positional extension API used by Grimoire and Umbra. Native
// cues work with named options, regardless of the pack supplying a score.
export function extensionTools({line,lance,flare,poly,oval,path,bolt,random}){
  return {
    line,
    lance:(a,b,width,skin,motion,bow=0,depth=0,bias=0)=>lance(a,b,width,skin,motion,{bow,depth,bias}),
    flare,
    poly:(sides,radius,height,rotation=0,width,motion,z,flat,skip,x)=>poly(sides,radius,height,{rotation,width,motion,z,flat,skip,x}),
    oval:(x,y,z,rx,ry,rz,width,skin=0,motion,start,angle,roll)=>oval([x,y,z],[rx,ry,rz],width,{skin,motion,start,angle,roll}),
    path:(count,width,skin,motion,fn,bias=0,mode=0)=>path(count,width,skin,motion,fn,{bias,mode}),
    bolt,random
  }
}
