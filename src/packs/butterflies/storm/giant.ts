import {outlines} from '../insect/outlines.js'
import {rimOf,steps} from '../insect/margin.js'
import {GIANT,SHAPES,SPREAD,STORM} from './score.js'

// The giant they build together: where everybody sits on its wings, and how
// those wings move. It has a hinge, a weight and a delay of its own.
const RATE=120,{atan2,hypot,sqrt,PI,sin,cos,ceil,floor,max,min}=Math

// Points of a lobe from its hinge to its rim, one per `gap` of its area.
function seats(rim,k,gap,jitter,taken?){
  const found=[],at=n=>[rim[4*n+2*k],rim[4*n+2*k+1]]
  for(let row=-40;row<=40;row++)for(let col=0;col<44;col++){
    const x=(col+.5*(row&1)+.3)*gap+jitter()*gap*.2,y=row*gap*.866+jitter()*gap*.2,a=atan2(y,x)
    // The rim runs clockwise, so its angle only ever falls.
    let lo=0,hi=steps
    if(a>atan2(...at(0).reverse() as [number,number])||a<atan2(...at(steps).reverse() as [number,number]))continue
    while(hi-lo>1){const mid=(lo+hi)>>1,[px,py]=at(mid);if(atan2(py,px)>a)lo=mid;else hi=mid}
    const [px,py]=at(hi),s=hypot(x,y)/max(1e-6,hypot(px,py))
    if(s>1||s<.07||taken?.(x,y))continue
    found.push({x,y,s,v:hi/steps,k})
  }
  return found
}

export function giantSeats(count,own,roll){
  const outline=outlines[SHAPES[own.shape]],rim=rimOf(outline,{count:8,layout:own.layout,size:1,path:1}),along=max(12,Math.round(count*.055)),feelers=max(6,Math.round(count*.03))
  const wings=max(8,count-along-feelers),jitter=()=>roll.next()-.5
  // As many as there are butterflies, whatever the outline: the gap gives way.
  const lay=gap=>{
    const still=()=>0,front=seats(rim,0,gap,still),inFront=(x,y)=>y>.02&&front.some(p=>(p.x-x)**2+(p.y-y)**2<gap*gap*.42)
    return [...front,...seats(rim,1,gap,still,inFront)]
  }
  let lo=.05,hi=1.6
  for(let i=0;i<15;i++){const mid=(lo+hi)/2;if(lay(mid).length*2>wings)lo=mid;else hi=mid}
  const right=lay(lo),places=[]
  for(let i=0;i<wings;i++){
    const p=right[(i>>1)%right.length],side=i&1?1:-1
    places.push({...p,x:p.x+jitter()*lo*.22,y:p.y+jitter()*lo*.22,side,lag:.05*p.k+.15*p.s*p.s+.07*p.v*p.s,part:'wing'})
  }
  for(let i=0;i<along;i++){
    const u=(i+.5)/along,y=.62-2.05*u,wide=.17*sqrt(max(.05,sin(PI*min(1,.12+u*.95))))
    places.push({x:wide*((i%3)-1),y,s:.05,v:u,k:0,side:1,lag:0,part:'body',lift:.13*Number(i%3===1)})
  }
  for(let i=0;i<feelers;i++){
    const u=((i>>1)+.5)/ceil(feelers/2),side=i&1?1:-1
    places.push({x:.07+.95*u*(1-.25*u),y:.62+1.25*u,s:u,v:0,k:0,side,lag:.06*u,part:'feeler',lift:.18*u})
  }
  return {places,gap:lo*SPREAD}
}

// The angle of its wings, 0 is spread flat, more is towards the eye. A spring
// follows the keys, so there is weight in it and never a corner.
export function giantStroke(){
  const {take,stands,raises,beats,again,leaves}=STORM
  const keys=[[0,.34],[stands-.5,.34],[raises-.1,.42],[beats-.34,1.08],[beats+.05,-.56],[again-.27,.70],[again+.02,-.36],[again+.4,.16],[leaves+.5,.42],[take,.5]]
  const n=ceil(take*RATE)+2,angle=new Float32Array(n),rise=new Float32Array(n)
  let a=.34,w=0,y=0,u=0
  for(let i=0;i<n;i++){
    const t=i/RATE
    let j=1
    while(j<keys.length-1&&keys[j][0]<=t)j++
    const [t0,a0]=keys[j-1],[t1,a1]=keys[j],x=min(1,max(0,(t-t0)/(t1-t0))),goal=a0+(a1-a0)*x*x*x*(10-15*x+6*x*x)
    for(let k=0;k<2;k++){
      w+=((goal-a)*26*26-2*.78*26*w)/(2*RATE);a+=w/(2*RATE)
      // Pressed down air carries the whole of it up, then it sinks again.
      u+=(max(0,-w)*2.6-1.5*y*3-1.9*u)/(2*RATE);y+=u/(2*RATE)
    }
    angle[i]=a;rise[i]=y
  }
  const read=(line,t)=>{const x=min(n-1.001,max(0,t*RATE)),i=floor(x);return line[i]+(line[i+1]-line[i])*(x-i)}
  return {angle:t=>read(angle,t),rise:t=>read(rise,t)}
}

// Where a seat is at a moment, which way the head points and where the back
// looks. Written into `out`: 9 numbers.
export function seatAt(p,stroke,t,out){
  const a=p.part==='wing'?stroke.angle(t-p.lag):.0,c=cos(a),s=sin(a),x=p.x*SPREAD,y=p.y*SPREAD,lift=(p.lift??0)*SPREAD
  const hinge=.10*SPREAD*Number(p.part==='wing'),px=hinge+x*c-lift*s,pz=x*s+lift*c+(p.k?-.12:0)
  out[0]=GIANT[0]+p.side*px;out[1]=GIANT[1]+y+stroke.rise(t);out[2]=GIANT[2]+pz
  // Along the vein, like scales that all point to the rim.
  const long=max(1e-6,hypot(p.x,p.y)),hx=p.part==='body'?0:p.x/long,hy=p.part==='body'?1:p.y/long
  out[3]=p.side*hx*c;out[4]=hy;out[5]=hx*s
  out[6]=-p.side*s;out[7]=0;out[8]=c
  return out
}
