import {TAU,arc,copy,ease,point,radial,shift,up,Y,Z} from './mesh.js'
import {burst,shard} from './motion.js'

function sweep(u,t){
  const a=.35+(1-u)*2.65+t*.6
  return point(2.42*Math.cos(a),.84+1.23*u+.42*Math.sin(u*TAU-2*t),1.87*Math.sin(a)-.98)
}

// Packets leave the moving front at different times. The trailing soot
// decelerates and rises even after the leading fire has crossed the frame.
function fireWake(f,t){
  const {mist,light,wind,random}=f
  for(let i=0;i<Math.round(42+31*f.detail);i++){
    const u=random(i+172),start=u*.27+random(i+314)*.29
    const age=(t-start)/.47
    if(age<=0||age>=1)continue
    const p=sweep(u,start)
    const q=random(i+497)
    p.y+=age*(1.17+q*.87)
    p.z+=(random(i+178)-.5)*(.84+.6*age)
    p.x-=age*.77+.31*Math.sin(age*5.2+i)
    p.addScaledVector(wind,age*age*.31)
    const w=arc(age)**.56*(1-ease(.78,1,t))
    mist.flare(p,(.43+q*.52)*w,.014+.28*(1-age)**3,.88*w,1+q)
    if(age>.63)continue
    p.y-=.14
    p.z+=.25
    const k=arc(age/.63)
    mist.flare(p,(.31+q*.47)*k,.51,1.27*k,3.2+q)
    light.flare(p,.41*k,.34,.63*k)
  }
}

export function fire(f,t){
  const {body,light,wind,random,turb}=f
  const front=ease(0,.32,t),retreat=ease(.35,.8,t),heat=1-ease(.42,.8,t)
  if(heat>.001){
    const path=u=>sweep(front*(retreat+(1-retreat)*u),t)
    body.tube(48,4,Y,u=>{
      const v=Math.sqrt(arc(u))*heat*front
      return {p:path(u),w:.106*v,h:(.102+.067*Math.sin(u*49-41*t))*v,tone:.48+.31*u,gain:.89}
    })
    for(let i=0;i<5;i++)light.ribbon(64,u=>{
      const a=i*2.4+u*(8+i)-11*t
      const p=up(shift(path(u),Z,.21*Math.cos(a)),.03+.16*Math.sin(a))
      return {p,w:Math.sqrt(arc(u))*(i?.074:.23)*front,tone:i?.78:.44,gain:heat*(i?.86:.5)}
    })
    light.flare(path(.96),.51*front,.88,heat*1.34,2)
    for(let i=0,n=12+f.count(18);i<n;i++){
      const u=(i+.5)/n,root=path(u),phase=(random(i)+t*4.4)%1
      const life=arc(phase)*(.18+.82*Math.sqrt(arc(u)))*heat*front
      const tip=point(-.19-.53*random(i+48),.43+random(i+94)*1.21,.68*Math.sin(i*2.4)).addScaledVector(wind,.22)
      const tongue=s=>{
        const p=shift(root,tip,s*life)
        p.x+=life*(.21*s+.031)*Math.sin(s*(5+random(i+74)*4)-1.6*phase+i*1.72)*turb
        p.z+=life*.19*Math.sin(6*s-t*12+i)
        return p
      }
      body.tube(12,4,Z,s=>({p:tongue(s),w:.117*life*(1-s),h:.055*life*(1-s),tone:.74-.51*s,gain:1.12-.62*s}),6)
      light.ribbon(12,s=>({p:shift(tongue(s),Z,.056),w:.25*(1-s)*life,tone:.48,gain:life}))
    }
  }
  fireWake(f,t)
  for(let i=0;i<f.count(134);i++){
    const u=random(i),age=(t-u*.29-random(i+337)*.26)/.49
    if(age<=0||age>=1)continue
    const start=sweep(u,t-age*.49)
    const velocity=point(1.7*random(i+420)-.72,1.5+3.3*random(i+113),2.3*random(i+206)-1.1)
    const path=s=>{
      const p=shift(start,velocity,s).addScaledVector(wind,.32*s*s)
      p.y=Math.max(.025,p.y-5.2*s*s)
      return p
    }
    const p=path(age),tone=.88-.47*age
    light.streak(path(Math.max(0,age-.055)),p,.036,tone,(1-age)*2.71)
    light.flare(p,.061,tone,2.3*(1-age))
  }
  const burn=ease(0,.45,t)*(1-ease(.6,1,t))
  for(let j=0;j<7;j++)light.ribbon(14,u=>{
    const p=sweep(front*(j+.8*u)/7,.14)
    p.y=.047
    p.z+=.043*Math.sin(5.1*u+j)+.08*(random(j)-.5)
    return {p,w:(.12+.22*random(j))*arc(u),tone:.25,gain:burn*(.27+.54*random(j+37))}
  })
}

function crystal(f,base,axis,width,seed){
  const {body,light,random}=f
  const dir=copy(axis).normalize()
  const side=copy(dir).cross(Z).normalize(),front=copy(dir).cross(side)
  const spin=random(seed)*TAU
  const peak=shift(base,axis).addScaledVector(side,width*(random(seed+93)-.5))
  const section=i=>{
    const s=i%6
    const a=spin+TAU*s/6
    const ray=copy(side).multiplyScalar(Math.cos(a)*width).addScaledVector(front,.72*width*Math.sin(a))
    const foot=shift(base,ray,.84+.42*random(seed+25+s))
    foot.y=Math.max(.018,base.y*.91)
    const neck=shift(base,axis,.56+.29*random(seed+s))
    return [foot,shift(neck,ray,.52+.48*random(seed+51+s))]
  }
  let [a,b]=section(0)
  for(let i=0;i<6;i++){
    const [c,d]=section(i+1)
    const tone=.14+.36*random(seed+278+i)
    body.facet(a,b,c,tone,.92,9)
    body.facet(c,b,d,tone+.06,.84,9)
    body.facet(b,d,peak,tone+.24,1.01,9)
    body.facet(base,a,c,.07,.63,9)
    if(i%2===0)light.streak(b,peak,width*.081,.83,1.42)
    a=c;b=d
  }
  return peak
}

function faultLine(u){
  return point(-2.2+4.4*u,.042,.8-1.55*u+.24*Math.sin(u*21))
}

export function ice(f,t){
  const {light,random}=f
  const front=ease(0,.34,t),glow=1-ease(.58,.93,t)
  light.ribbon(30,u=>({p:faultLine(u*front),w:.14*arc(u),tone:.89,gain:glow*1.44}))
  for(let i=0;i<12;i++){
    const u=(i+.5)/12,age=t-u*.29,split=ease(.47,.73,age)
    const growth=ease(.02,.16,age)*(1-split)
    if(growth<=.001)continue
    const foot=faultLine(u)
    foot.z+=.57*(random(i+108)-.5)
    const h=(.69+arc(u)*1.38+1.45*random(i+50))*growth
    const tilt=(u-.5)*.78+.39*(random(i)-.5)
    const width=(.23+random(i+132)*.29)*growth
    const axis=point(tilt+split,1,.54*random(i+66)-.29).multiplyScalar(h)
    const base=up(foot,arc(split)*.71)
    const peak=crystal(f,base,axis,width,i*37)
    const glint=random(i+27)
    const flash=Math.max(0,Math.sin(age*21+i*2.7))**3
    light.flare(peak,(.035+.16*flash)*growth,1,.32+1.23*glint,glint>.58?2:1)
    for(const side of [-1,1]){
      const key=i+37*side+129
      const root=shift(foot,Z,width*side*random(key))
      const branch=point(.83*(random(key+42)-.5)*growth,0,0)
        .addScaledVector(axis,.19+.27*random(key+4)).addScaledVector(Z,width*side*2.45)
      if(f.detail>.6||side>0)crystal(f,root,branch,width*(.49+.32*random(key)),key*3)
      const vapor=up(shift(root,Z,side*(.56+.38*random(key))),growth*(.21+.23*Math.sin(age*16+i)))
      f.mist.flare(vapor,(.65+.37*random(key))*growth,.79,.63*growth,1+random(key))
      light.streak(foot,vapor,.05,.54,growth*.91)
    }
  }
  for(let i=0;i<f.count(59);i++){
    const v=(t*1.32+random(i+39))%1,g=glow*front*arc(v)
    const p=shift(faultLine(random(i+28)),radial(i+v*1.1,.35+1.13*random(i+410),v*2.38))
    light.flare(p,.089*g,.87,1.57*g,i%7?1:2)
  }
  burst(f,point(0,.08,0),(t-.51)/.49,2.65,2.62,.92)
  // The shattered splinters carry their parent's direction for a short arc.
  for(let i=0;i<f.count(29);i++){
    const age=(t-.52-random(i+42)*.19)/.29
    if(age<=0||age>=1)continue
    const p=shift(faultLine(random(i+133)),radial(i*2.4),age*1.12)
    p.y+=arc(age)*(1.13+1.54*random(i+70))
    const angle=i+age*7
    shard(f,p,radial(angle,.26*Math.cos(angle),.21*Math.sin(angle)),.049*arc(age),.59,1.3)
  }
}
