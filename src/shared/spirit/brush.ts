import {lcg} from '../../core/rng.js'
import {pushStripQuad} from '../../core/geometry/ribbon.js'
import {scoreBatch,set3,set4} from '../scoreGeometry.js'
import {shed} from './flights.js'

const {PI,sin,cos,max,min,hypot,floor}=Math,tau=2*PI
const still=[0,0,0]

function particles(sparks,random){
  return function particle(pos,vel,at,life,width,{style,color=1}){
    const first=sparks.reserve(4),salt=random()
    const {position,flight,trail,parcel}=sparks.data
    for(let k=0;k<4;k++){
      const vertex=first+k
      set3(position,vertex,pos[0],pos[1],pos[2])
      set4(flight,vertex,vel[0],vel[1],vel[2],at)
      set4(trail,vertex,k%2*2-1,k>1?1:-1,life,width)
      set3(parcel,vertex,salt,style,color)
    }
    pushStripQuad(sparks.index,first)
  }
}

function appendPair(data,vertex,point,normal,paint){
  const {width,scale,phase,begin,life,salt,tone,drift,glint}=paint
  for(let offset=0;offset<2;offset++){
    const index=vertex+offset
    set3(data.position,index,point[0],point[1],point[2])
    set4(data.pathN,index,normal[0],normal[1],normal[2],width*(offset?1:-1)*scale)
    set4(data.record,index,phase,begin,life,salt)
    set3(data.tint,index,tone,drift,glint)
  }
}

// A stroke emits particles in sample order. In particular, some curves
// consume random values themselves, before salt and emission are drawn.
export function spiritBrush(r,{detail,domain,water,main,winged}){
  const random=lcg(r.seed??r.id)
  const jitter=()=>random()*2-1
  random() // Reserved initial angle in the original sequence.
  const scale=r.scaleTag==='small'?.81:r.scaleTag==='medium'?.924:1
  const emission=(r.density??1)*(r.quality==='eco'?.65:1)
  const lines=scoreBatch({position:3,pathN:4,record:4,tint:3,...winged&&{air:3}})
  const sparks=scoreBatch({position:3,flight:4,trail:4,parcel:3})
  const particle=particles(sparks,random)
  let start=0,span=1,cs=1,sn=0,pair
  const spin=([x,y,z=0])=>[(x*cs-y*sn)*scale,max(.04,2.46+(x*sn+y*cs)*scale),z*scale]

  function flash(pos,radius=1,delay=.36,type=1){
    const center=spin(pos),at=start+delay*span
    particle(center,still,at-.055*span,.55*span,radius,{style:type})
    if(type===1)particle(center,still,at-.055*span,.38*span,radius*1.76,{style:6})
  }

  function burst(pos,count=58,kind=0,delay=.33,extent=1.6){
    const center=spin(pos),at=start+delay*span
    const n=max(3,floor(count*emission))
    for(let i=0;i<n;i++){
      const a=random()*tau,k=(.27+.94*random())*extent
      const velocity=[k*cos(a),k*sin(a)*(kind===2?.52:1)+(kind===2?1.26:0),k*jitter()]
      const time=at+span*random()*.19,life=span*(.38+.53*random())
      const width=kind===3?.17+random()*.34:kind===2?.035+.071*random():.008+.017*random()
      particle(center,velocity,time,life,width,{style:kind,color:random()})
    }
  }

  function stroke(curve,width=.2,tone=0,lag=0,{segments=46,drift=0,glint=1,wing}:{segments?:number,drift?:number,glint?:number,wing?:number[]}={}){
    // Wide flowing contours get a finer mesh than straight filaments.
    const extra=width>.195&&segments>=22&&!domain?1.31:1
    const n=max(segments>=36?16:3,Math.ceil(detail*segments*extra))
    // The index origin is captured before a custom curve can emit strokes.
    const indexBase=lines.count
    const points=[]
    for(let i=0;i<=n;i++)points.push(spin(curve(i/n)))
    const salt=random(),begin=start+lag*span,life=max(.08,span*(1-lag*.55))
    const grain=emission*.008/extra*(.56+min(2,width*7))
    let accum=random()
    const base=lines.reserve((n+1)*2)
    const paint={width,scale,phase:0,begin,life,salt,tone,drift,glint:glint*(r.glintScale??1)}
    const normal=[0,0,0]
    for(let i=0;i<=n;i++){
      const a=points[max(0,i-1)],p=points[i],b=points[min(n,i+1)],f=i/n
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const inv=1/max(.0001,hypot(dx,dy,dz))
      normal[0]=dx*inv;normal[1]=dy*inv;normal[2]=dz*inv
      paint.phase=f
      appendPair(lines.data,base+2*i,p,normal,paint)
      if(wing&&pair)for(const side of [0,1])set3(lines.data.air,base+2*i+side,wing[0],wing[1],pair.key)
      if(i<n)pushStripQuad(lines.index,indexBase+2*i)
      accum+=grain*(.67+1/inv*12)*18
      if(accum>=1){
        accum-=1
        const reach=random()*.75+.18
        const v=[inv*dx*reach+jitter()*.44,inv*dy*reach+jitter()*.46+.17,inv*dz*reach+jitter()*.51]
        const kind=water&&r.element==='Water'&&i%2===0?4:domain&&i%5===0?2:0
        const born=begin+life*(.04+f*.42),long=life*(.26+random()*.43)
        const mote=wing&&pair?shed(pair,p,wing,f,long,v,born):{at:p,flight:v,born}
        particle(mote.at,mote.flight,mote.born,long,(.008+.019*random())*(kind===2?2.45:1),
          {style:kind,color:random()})
      }
    }
  }

  function line(a,b,width=.09,tone=1,lag=0,bend=0,wing?){
    stroke(t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+bend*sin(t*PI),a[2]+(b[2]-a[2])*t],
      width,tone,lag,{segments:12,wing})
  }

  function ellipse(rx,ry,z,width=.088,tone=1,{lag=0,x=0,y=0,tilt=0,phi=0}={}){
    stroke(t=>{
      const a=phi+t*tau
      return [x+rx*cos(a),y+ry*sin(a),z+tilt*sin(a)]
    },width,tone,lag,{segments:66,drift:.08})
  }

  function radial(count,draw){
    for(let i=0;i<count;i++)draw(tau*i/count,i)
  }

  function polygon(sides,radius,lag,width=.08,tone=1){
    const point=angle=>[radius*sin(angle),radius*cos(angle),.32*sin(2*angle)]
    radial(sides,(angle,i)=>line(point(angle),point(angle+tau/sides),width,tone,lag+i*.13/sides))
  }

  // `flown`: the flight of what the gesture draws, see flights.js.
  function select(onset,duration,rotation,flown){
    start=onset;span=duration;pair=flown
    const angle=rotation*PI/180
    cs=cos(angle);sn=sin(angle)
  }

  const tools={stroke,line,ellipse,radial,polygon,burst,flash,random,jitter,particle,spin,main,emission,
    get start(){return start},get span(){return span}}
  return {tools,lines,sparks,select,unrotate(){cs=1;sn=0}}
}
