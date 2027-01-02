const {sin,cos,hypot,max,min,pow,PI}=Math,tau=2*PI
const defaultStroke:{role?:number,decay?:number,curl?:number,count?:number}={}

export function bladeSpace(r,accent,real){
  const mirror=accent===1||accent===4||accent===7||accent===9?-1:1
  const aspect=[1,.94,1.065,1.02,.92,1,.98,.89,1.05,1.1][accent]*(real?.91:1)
  const stretch=[1,1.07,.95,.91,1.03,1.08,.96,1.03,.96,1.01][accent]
  function shape([x,y,z],out=[0,0,0]){
    out[0]=x*mirror*aspect
    out[1]=max(.035,y*stretch)
    out[2]=z+(accent===1?x*.12:accent===5?-.14*x:0)
    return out
  }
  // Actor paths are expressed in the emitter's local frame. Undo the
  // authored mirror and stretch only for those centers. Keep variant detail.
  const unshape=([x,y,z])=>{
    const px=x/(mirror*aspect)
    return [px,y/stretch,z-(accent===1?px*.12:accent===5?-.14*px:0)]
  }
  const nearest=at=>r.bladePaths?.reduce((best,p)=>Math.abs(p.at-at)<Math.abs(best.at-at)?p:best)
  return {mirror,shape,unshape,nearest}
}

export function bladeLines(context){
  const {rnd,random,shape,accent,arcFlash,film,ink,real,paint,lodFactor,turb}=context
  const lines={p:[],dir:[],uv:[],span:[],info:[],i:[]}
  const depth=[.21,.49,.42,.94,.33,.23,.44,.73,.81,.56][accent]
  const profile=[.94,.68,1.52,1.84,.93,.87,.61,1.11,1.74,1.26][accent]
  // Each pair of vertices shares its center and tangent. The sampled
  // points are consumed immediately and never escape into the buffers.
  const p=[0,0,0],a=[0,0,0],b=[0,0,0]
  function trace(at,drawTime,width,fn,{role=0,decay=0,curl=0,count=42}=defaultStroke){
    const ph=rnd(),span=decay||((arcFlash?.312:.218)*(real?.66:ink?1.02:1.15))
    const brush=role===0||role===4
    const factor=brush?(ink?1:1.55):role===5?1:.95
    const steps=max(4,Math.round(count*factor*lodFactor))
    const w=width*(role===3?1:real?.68:film?1:paint?1.22:1.31)
    let prev=null
    for(let i=0;i<=steps;i++){
      const f=i/steps,taper=max(.0,sin(PI*f))
      const q=fn(f),z=sin(21*f+ph*17)*.011*taper*turb
      shape(q,p)
      if(role===1||role===5){
        const scale=(role===5?.13:.041)*turb
        const jig=(role===5?random(-1,1):sin(f*13.+ph*26))*scale
        const y=curl*(.69+.45*sin(5.2*f+ph*8)),r=(accent===7?4.:1.)
        p[0]+=taper*(jig+.09*curl*cos(f*6.*r+ph))
        p[1]+=taper*(jig+y*cos(f*4.*r+ph*6.))
        p[2]+=taper*y*sin(f*4.*r+ph*6.)
      }
      if(brush){
        const teeth=sin(f*73+ph*31)+.44*sin(f*153+ph*6)
        const curve=sin(f*tau+ph*9)
        p[2]+=z+taper*(depth*curve+.15*teeth*turb)
        if(accent===4||accent===6||accent===1&&arcFlash)p[1]+=.12*teeth*taper*turb
        if(accent===3||accent===8)p[1]+=.37*taper*curve
      }
      shape(fn(max(.0,f-.003)),a)
      shape(fn(min(1.,f+.003)),b)
      const x=b[0]-a[0],y=b[1]-a[1],zz=b[2]-a[2]
      const L=max(.00001,hypot(x,y,zz))
      const edge=1+.13*sin(f*41+ph*19)+.066*cos(f*87+ph)
      const scale=role===3?(1.-.91*f):pow(taper,ink?.73:paint?.86:.62)*profile*edge
      const k0=lines.p.length/3
      for(let side=-1;side<=1;side+=2){
        lines.p.push(p[0],p[1],p[2])
        lines.dir.push(x/L,y/L,zz/L)
        lines.uv.push(f,side)
        lines.span.push(at,drawTime,span,w*scale)
        lines.info.push(ph,role,1,curl)
      }
      if(prev!==null)lines.i.push(prev,prev+1,k0,prev+1,k0+1,k0)
      prev=k0
    }
  }
  return {trace,lines}
}

function quad(a,b,c){
  return u=>{
    const start=(1-u)**2,middle=2*u*(1-u),end=u*u
    return [
      a[0]*start+middle*b[0]+end*c[0],
      a[1]*start+middle*b[1]+end*c[1],
      a[2]*start+middle*b[2]+end*c[2]
    ]
  }
}

export function bladeCuts(context,particles,trace){
  const {rnd,random,shape,unshape,nearest,accent,arcFlash,spirit,film,ink,real,paint,density}=context

  function cut(start,dur,width,fn,hero=false){
    const w=width*(arcFlash?1.12:1)*(hero?1.16:1)
    let speed=(ink?.78:paint?1.09:real?.9:1.)*dur
    const binding=nearest(start+dur*.65)
    if(binding){
      start=binding.start
      speed=binding.end-start
      const authored=fn
      const mid=authored(.5)
      fn=f=>{
        const local=unshape(binding.sample(f,.78))
        const original=authored(f)
        const weight=.078*sin(PI*f)
        for(let i=0;i<3;i++)local[i]+=weight*(original[i]-mid[i])
        return local
      }
    }
    trace(start,speed,w,fn,{role:hero?4:0,decay:hero?.378:0,count:hero?64:44})
    const count=real?2:ink?2:paint?4:Math.min(7,3+Math.round(density*1.72))
    for(let i=0;i<count;i++){
      const l=(i%2===0?1:-1)*random(.58,1.48)*w
      const u=accent===6&&i%2?5:1
      trace(start+random(-.02,.043),speed*random(.85,1.22),w*random(.026,.12),fn,{role:u,decay:random(.083,.24),curl:l,count:29})
    }
    if(accent===5||accent===8||accent===7||spirit&&hero){
      const d=accent===8?.064:.031
      trace(start+d,speed*(accent===8?1.23:.86),w*(accent===8?.47:.21),f=>{
        let p=fn(f),h=(accent===7?sin(tau*f*3):1)*w*1.34
        return [p[0]-.12,p[1]+h,p[2]-.26]
      },{role:1,decay:.24,curl:accent===7?.46:.12,count:36})
    }
    if(accent===6||accent===1&&arcFlash){
      for(let i=0;i<2;i++)trace(start+i*.035,speed,.029,fn,{role:5,decay:.175,curl:(i?1:-1)*.31,count:46})
    }
    const n=Math.ceil((ink?7:film?38:real?14:22)*density*(hero?1.48:1))
    for(let i=0;i<n;i++){
      const f=rnd(),o=shape(fn(f))
      const vertex=shape(fn(min(1,f+.007))),dx=vertex[0]-o[0],dy=vertex[1]-o[1],dz=vertex[2]-o[2]
      const v=random(.4,2.77)/max(.0001,hypot(dx,dy,dz))
      const launch=start+speed*f+random(.0,.05)
      const lift=accent===2?random(1.22,3.6):random(-.26,1.37)
      particles.spark(o,[v*dx+random(-.81,.81),dy*v+lift,dz*v+random(-.73,.73)],launch,random(.12,.33),random(.009,.023)*(ink?1.94:1),.76)
      if(i%4===0&&!ink)particles.dust(o,[v*dx*.4,lift*.48,v*dz*.4],launch,random(.16,.33),random(.17,.4),accent===2?.82:.41)
    }
  }

  return strokeTools(cut,trace,rnd,random)
}

function strokeTools(cut,trace,rnd,random){
  function slash(at,duration,{extent,rise,depth,width=.23,curve=.49}){
    cut(at,duration,width,f=>[extent*(2*f-1),2.21+rise*(2*f-1)+curve*sin(PI*f),depth+1.15*sin(PI*f)])
  }
  function round(at,duration,{angle,finish,height,rise,radius,width}){
    cut(at,duration,width,f=>{
      const a=angle+(finish-angle)*f
      return [radius*sin(a),height+rise*f+.31*cos(a),radius*.62*cos(a)]
    })
  }
  const swing=(at=.12,power=1)=>cut(at,.22,.38*power,
    quad([-1.83,4.46,-.84],[2.28,4.19,.76],[0,.09,.08]),true)
  const lunge=(t,y,v=1,d=1)=>cut(t,.134,.18*v,quad([-2.8*d,y,-1.31],[.05,y+.18,.0],[2.51*d,y+.09,1.08]))
  function shower(at,p=[0,2.14,0],n=12){
    for(let i=0;i<n;i++){
      const a=tau*(rnd()+i)/n,r=1.46+1.75*rnd(),dx=cos(a)*r,dy=sin(a)*r,h=random(-1.25,1.25)
      trace(at+.041*rnd(),random(.075,.143),random(.013,.062),u=>[p[0]+dx*u,p[1]+dy*u,p[2]+h*u],{role:2,decay:.212,count:9})
    }
  }
  const leap=(at,d,height,phase)=>cut(at,d,.226,f=>{
    const a=f*tau*1.83+phase,R=1.09+sin(f*PI)*.91
    return [R*cos(a),.25+height*f,R*.79*sin(a)]
  })
  const crescent=(at,radius,polarity,x,thick,tilt=0)=>cut(at,.15,thick,f=>{
    const angle=(f-.5)*PI*1.23
    return [x+polarity*radius*(cos(angle)-.41)+tilt*sin(angle),2.44+radius*sin(angle),.45-.77*cos(angle)]
  },true)
  return {cut,quad,round,swing,slash,lunge,crescent,leap,shower}
}
