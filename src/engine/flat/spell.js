import {paintMotif} from './motifs.js'
import {spellCues} from './spellCues.js'
import {pyreHold} from '../events/flames.js'

// Each canvas owns reusable high precision path samples. A capture canvas
// never overwrites a mounted preview's buffers.
const paths=new WeakMap()
// Segment counts are fixed by the stroke presets. Adjacent strokes share a
// taper but still sample their own position, phase and authored width.
const tapers=new Map()
function strokeTaper(segments){
  if(!tapers.has(segments)){
    const weights=Float64Array.from({length:segments+1},(_,i)=>segments<=2?1-i/segments*.58:
      .04+.96*Math.sqrt(Math.max(0,Math.sin(Math.PI*i/segments))))
    tapers.set(segments,weights)
  }
  return tapers.get(segments)
}
function pathSamples(ctx,segments){
  let samples=paths.get(ctx)
  if(!samples||samples.X.length<=segments){
    const count=Math.max(41,segments+1)
    samples={
      X:new Float64Array(count),Y:new Float64Array(count),
      U:new Float64Array(count),V:new Float64Array(count)
    }
    paths.set(ctx,samples)
  }
  return samples
}

// Lightweight Canvas previews. Named cues are projected onto a small set of
// painted gestures. The shader version remains the reference for export.
export function drawSpell(ctx,s,t,wx=0,wz=0){
  const {sin,cos,PI,max,min,abs,sqrt,floor}=Math,tau=2*PI
  const cap=x=>min(1,max(0,x)),fract=x=>x-floor(x)
  const k=s.kind,v=s.variant??s.id??0
  const pause=k==='pyre'&&pyreHold(v)
  if(pause){
    const x=t/s.duration,[stop,hold]=pause
    t=s.duration*(x<stop?x:x<stop+hold?stop:stop+(x-stop-hold)*(1-stop)/(1-stop-hold))
  }
  const p=fract(t/(s.duration||3))
  if(!s.loop&&(t<=0||t>=s.duration))return
  const [ink,mid,tip]=s.colors,cel=s.style==='toon',film=s.style==='cinematic'
  const wind=(wx+.19*wz)*.12,chaos=s.turbulence??1
  const base=ctx.globalAlpha*(s.loop?1:cap(p*20)*cap((1-p)*7))
  const detail=s.quality==='eco'||s.lod>=2?0:1
  const rand=i=>fract(sin(72.63*i+.151*v+(s.seed||0))*5143.341)
  const time=p*tau,mirror=v%2?1:-1
  let alpha=1,phase=0,spin=0
  function fill(c,a=1){ctx.fillStyle=c;ctx.globalAlpha=cap(base*alpha*a);ctx.fill()}
  function stroke(c,w,a=1){
    ctx.strokeStyle=c;ctx.globalAlpha=cap(base*alpha*a);ctx.lineWidth=w;ctx.stroke()
  }
  function shine(w,a=1,c=mid){
    if(film&&detail)stroke(c,w*2.75,.136*a)
    stroke(c,w,a*.84);stroke(tip,max(.012,w*(cel?.47:.24)),a)
  }
  function ring(x,y,radius,{ratio=1,width=.04,opacity=1,tilt=0}){
    if(radius<=.001)return
    ctx.beginPath();ctx.ellipse(x,y,abs(radius),abs(radius*ratio),tilt,0,tau);shine(width,opacity*.78)
    if(!detail||radius<.6)return
    // Broken caustics emphasize the near half of the rim.
    const start=spin*.56+ratio*2.1+radius
    const tiltCos=cos(tilt),tiltSin=sin(tilt)
    ctx.beginPath()
    for(let i=0;i<5;i++){
      const b=start+i*tau/5,R=radius+width*(i%2?-1.31:1.04)
      ctx.moveTo(x+R*(cos(b)*tiltCos-sin(b)*ratio*tiltSin),y+R*(cos(b)*tiltSin+sin(b)*ratio*tiltCos))
      ctx.ellipse(x,y,R,R*ratio,tilt,b,b+.24+.47*rand(i))
    }
    stroke(tip,max(.009,width*.27),.76*opacity)
  }
  function glow(x,y,r,a=1){
    if(r<=.002)return
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,tip);g.addColorStop(.15,mid+'df');g.addColorStop(.42,mid+'69');g.addColorStop(1,mid+'00')
    ctx.beginPath();ctx.arc(x,y,r,0,tau);fill(g,a)
  }
  // The projected stroke uses an analytic taper and a subpixel spine.
  // Cache samples once for both sides, the hot core and the secondary filament.
  function path(fn,w,a=1,n=detail?38:20,c=mid){
    if(w<.001||a<.01)return
    const {X,Y,U,V}=pathSamples(ctx,n)
    for(let i=0;i<=n;i++){const point=fn(i/n);X[i]=point[0];Y[i]=point[1]}
    if(w<.047||!detail||cel){
      ctx.beginPath()
      for(let i=0;i<=n;i++)ctx.lineTo(X[i],Y[i])
      shine(w,a,c);return
    }
    const taper=strokeTaper(n)
    for(let i=0;i<=n;i++){
      const prev=max(i-1,0),next=min(i+1,n),dx=X[next]-X[prev],dy=Y[next]-Y[prev]
      const weight=w*taper[i]*(.79+.14*sin(i*.57+spin))/sqrt(dx*dx+dy*dy+.0000001)
      U[i]=dy*weight;V[i]=-dx*weight
    }
    const body=(width,color,o)=>{
      ctx.beginPath()
      for(let i=0;i<=n;i++)ctx.lineTo(X[i]+U[i]*width,Y[i]+V[i]*width)
      for(let i=n;i>=0;i--)ctx.lineTo(X[i]-U[i]*width,Y[i]-V[i]*width)
      ctx.closePath();fill(color,o*a)
    }
    if(film)body(1.58,c,.16)
    body(.73,c,.74);body(.223,tip,.92)
    ctx.beginPath()
    for(let i=0;i<=n;i++){
      const k=.96+.34*sin(i*.49+t*5)
      ctx.lineTo(X[i]-U[i]*k,Y[i]-V[i]*k)
    }
    stroke(tip,.012,.51*a)
  }
  function gem(x,y,length,width,angle,color=mid){
    const dx=length*cos(angle),dy=length*sin(angle),u=width*sin(angle),z=width*cos(angle)
    ctx.beginPath();ctx.moveTo(x-u,y+z);ctx.lineTo(x+dx,y+dy)
    ctx.lineTo(x+u,y-z);ctx.lineTo(x-dx*.29,y-dy*.29);ctx.closePath()
    if(detail&&length>.54&&!cel){
      const g=ctx.createLinearGradient(x-dx*.29,y-dy*.29,x+dx,y+dy)
      g.addColorStop(0,ink);g.addColorStop(.47,color);g.addColorStop(.84,mid);g.addColorStop(1,tip)
      fill(g,.96);stroke(tip,.012,.76)
      ctx.beginPath();ctx.moveTo(x+u,y-z);ctx.lineTo(x+.24*dx,y+.24*dy);ctx.lineTo(x-dx*.29,y-dy*.29);fill(ink,.52)
    }else fill(color)
    ctx.beginPath();ctx.moveTo(x-u,y+z);ctx.lineTo(x+dx,y+dy);ctx.lineTo(x+.12*dx,y+.12*dy);fill(tip,.61)
  }
  function seal(x,y,r,n=5,tilt=1){
    ring(x,y,r,{ratio:tilt,width:.074});ring(x,y,r*.89,{ratio:tilt,width:.024})
    ctx.beginPath()
    for(let i=0;i<n;i++){
      const a=i*tau/n+spin,b=a+tau*(n>4?2:1)/n
      ctx.moveTo(x+.86*r*cos(a),y+.86*r*sin(a)*tilt)
      ctx.lineTo(x+.86*r*cos(b),y+.86*r*sin(b)*tilt)
      for(let j=0;j<4;j++){
        const d=a+j*tau/n*.25
        ctx.moveTo(x+r*cos(d),y+tilt*r*sin(d));ctx.lineTo(x+r*cos(d)*(j?1.06:1.2),y+tilt*r*sin(d)*(j?1.06:1.2))
      }
    }
    shine(.025,.68)
    if(!detail||r<.35)return
    ctx.save();ctx.translate(x,y);ctx.scale(r,r*tilt)
    ctx.rotate(-spin*1.35)
    ctx.beginPath()
    for(let i=0;i<n*6;i++){
      const b=i*tau/(n*6),C=cos(b),S=sin(b)
      const mark=(d,l)=>ctx.lineTo(C*d-l*S,S*d+l*C)
      ctx.moveTo(.913*C,.913*S)
      mark(.964,.013);mark(.939,-.021)
      if(i%4===0)mark(.973,-.015)
    }
    stroke(tip,.008,.94)
    ctx.beginPath()
    for(let i=0;i<=88;i++){
      const b=tau*i/88,R=.415+.116*cos(n*b)
      ctx.lineTo(R*cos(b),R*sin(b))
    }
    stroke(mid,.023,.82);stroke(tip,.006,.91)
    ctx.restore()
  }
  function flare(x,y,r){
    glow(x,y,r*.84,.93)
    const n=min(58,max(8,Math.round((detail?34:17)*(s.density??1))))
    ctx.beginPath()
    for(let i=0;i<n;i++){
      const a=rand(i)*tau,d=r*(.26+.78*rand(i+27)),u=phase*phase
      const X=x+d*cos(a)+wind*u,Y=y+d*(y<1?abs(sin(a)):sin(a))-u*.91
      ctx.moveTo(X,Y);ctx.lineTo(X-.15*d*cos(a),Y-.15*d*sin(a)+u*.11)
    }
    shine(.036,.84)
  }
  const brush={ctx,s,t,p,ink,mid,tip,wind,chaos,detail,cel,film,v,k,rand,cap,fract,fill,stroke,shine,path,glow,gem,flare,ring,seal}
  // Programs without explicit cues use a short sequence of motifs that
  // represents the school's characteristic movement and elemental material.
  function cue(name,start,end,index){
    const age=s.loop?fract(p-start):p-start
    const sustained=s.loop&&end-start>=.999
    if(!sustained&&(age<=0||age>=end-start))return
    phase=age/(end-start)
    alpha=sustained?1:cap(phase*8)*cap((1-phase)*3)
    const scale=sustained?1+.047*sin(time*2):1-(1-cap(phase*2.42))**3
    spin=mirror*(time+.21*v)+index*.84
    paintMotif(brush,name.toLowerCase(),{
      step:index,progress:phase,scale,origin:2.35+.23*sin(spin),
      radius:1.94*scale,petals:4+(v+index)%5,direction:mirror*(index%2?-1:1),spin
    })
  }
  ctx.save()
  try{
    ctx.lineCap=ctx.lineJoin='round'
    spellCues(s,v,cue)
    // Ambient motes continue between cues and react to crosswind.
    alpha=1
    ctx.beginPath()
    for(let i=0;i<(detail?36:14);i++){
      const u=fract(p*2+rand(i)),x=(rand(i+5)-.5)*4.84+wind*u*u+.34*sin(time+i),y=.21+u*4.62
      ctx.moveTo(x,y);ctx.lineTo(x+.026*wind,y+.13*sin(PI*u))
    }
    shine(cel?.052:.025,.63)
  }finally{ctx.restore()}
}
