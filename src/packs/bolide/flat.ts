import {family,flights,headAt,unit} from './motion.js'
import {debrisPattern,discharge,streamlines,contour,crust,fractures} from './flatPaths.js'

// Standalone 2D fallback. Use shared world coordinates, impact timing and
// deterministic debris phases to support seeking even without a GL context.
const {sin,cos,abs,sqrt,min,max,exp,PI,floor}=Math,tau=PI*2
function smooth(x){x=unit(x);return x*x*(3-2*x)}
const fraction=x=>x-floor(x)
const ringed=new Set([3,5,6])
const horizon=[[.85,'#3076ff',.088],[.32,'#3979ff',.26],[.115,'#50bcff',.6],[.032,'#f8feff',.94]]

function brush(ctx){
  const paint={ctx,opacity:ctx.globalAlpha,tint,oval,aura,line,segment,ellipse}
  function tint(color,strength){
    ctx.fillStyle=color
    ctx.globalAlpha=unit(paint.opacity*strength)
  }
  function oval(centerX,centerY,radiusX,radiusY,{color,strength,tilt=0}){
    tint(color,strength)
    ctx.beginPath();ctx.ellipse(centerX,centerY,radiusX,radiusY,tilt,0,tau);ctx.fill()
  }
  function aura(centerX,centerY,radius,{color,strength,aspect=1}){
    if(radius<=0||strength<.003)return
    ctx.save();ctx.translate(centerX,centerY);ctx.scale(1,aspect)
    const g=ctx.createRadialGradient(0,0,0,0,0,radius)
    g.addColorStop(0,color);g.addColorStop(.46,color+'66');g.addColorStop(1,color+'00')
    tint(g,strength);ctx.fillRect(-radius,-radius,2*radius,2*radius)
    ctx.restore()
  }
  function line(color,width,strength){
    ctx.globalAlpha=unit(paint.opacity*strength)
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function segment(startX,startY,endX,endY,{color,width,strength}){
    ctx.beginPath();ctx.moveTo(startX,startY);ctx.lineTo(endX,endY)
    line(color,width,strength)
  }
  function ellipse(centerX,centerY,radiusX,radiusY,{color,width,strength,rotation=0}){
    ctx.beginPath();ctx.ellipse(centerX,centerY,radiusX,radiusY,rotation,0,tau)
    line(color,width,strength)
  }
  return paint
}

function orbitalSky(frame){
  const {ctx,initial,p,launch,cx,cy,t,tint,rand,oval,aura,ellipse}=frame
  frame.opacity=initial*(1-smooth((p-launch-.024)/.138))
  const base=cy-1.86+smooth((p-launch+.03)/.21)*5.5
  const radius=18.4,cx0=cx-3.1-sin(t*.31)*1.6,cy0=base-radius
  const g=ctx.createLinearGradient(0,base,0,base+6)
  g.addColorStop(0,'#1a3254');g.addColorStop(.3,'#0b132c');g.addColorStop(1,'#040715')
  tint(g,1);ctx.fillRect(cx-85,cy-65,170,130)
  for(let i=0;i<415;i++){
    const n=rand(i),x=cx+24*(rand(i+91)-.5)-t*.14,y=cy+11*(rand(i+172)-.35)
    const r=.004+.012*n*n
    oval(x,y,r,r,{color:'#c8dcff',strength:.31+.64*n})
    if(n>.93)aura(x,y,.111,{color:'#5fa2ff',strength:.67})
  }
  const sea=ctx.createRadialGradient(cx0,cy0,3,cx0,cy0,radius)
  sea.addColorStop(0,'#041022');sea.addColorStop(.84,'#123260');sea.addColorStop(.97,'#35669a');sea.addColorStop(1,'#b0e4ff')
  oval(cx0,cy0,radius,radius,{color:sea,strength:1})
  ctx.save()
  ctx.beginPath();ctx.arc(cx0,cy0,radius,0,tau);ctx.clip()
  for(let i=0;i<335;i++){
    const u=rand(i*2),v=rand(i*2+1),x=cx+(u-.5)*22-t*.17,y=cy-v*8-1.25
    const cloud=.5+.3*cos(x*2.7+y*6.)+.16*sin(1.84*y-3.2*x)
    if(cloud>.34)aura(x,y,.29+rand(i+87)*1.21,{color:'#cde9ff',strength:.48*cloud,aspect:.25})
  }
  ctx.restore()
  ctx.globalCompositeOperation='lighter'
  for(const [w,c,a] of horizon){
    ellipse(cx0,cy0,radius,radius,{color:c,width:w,strength:a})
  }
  const sun=cx0+.38*t
  aura(sun,base,2.1,{color:'#ec822c',strength:.48})
  aura(sun,base,.78,{color:'#ffc177',strength:.9})
  aura(sun,base,2.9,{color:'#ffd9a1',strength:.86,aspect:.036})
  oval(sun,base,.21,.21,{color:'#fffdfa',strength:1})
  ctx.globalCompositeOperation='source-over';frame.opacity=initial
}

function stone(frame,body,index){
  const {s,p,cache,school,launch,initial,ctx,aura,ink,hot,detail,quota,rand,t,segment,gold,white}=frame
  const [x,y,z]=headAt(s,p,body,cache.head),[x0,y0]=headAt(s,max(0,p-.016),body,cache.tail)
  const spark=school===4&&index?smooth((p-launch-.125)/.05):1
  frame.opacity=initial*spark
  if(frame.opacity<.003)return
  ctx.save()
  ctx.translate(x+.034*z,y-.036*z);ctx.scale(body.radius,body.radius)
  ctx.rotate(Math.atan2(x-x0,max(.016,y0-y)))
  ctx.globalCompositeOperation='lighter'
  aura(0,0,2.25,{color:ink,strength:.38+.53*hot})
  streamlines(frame,index?13:detail?64:28)
  for(let i=0;i<(index?48:274)*quota;i++){
    const q=rand(i+241),b=rand(i+417),f=fraction(t*(.46+b)+q)
    const u=(i%2?1:-1)*(.78+(1.71*q+.41)*f)+sin(i*11.41)*.38
    const v=-.19+f*(.57+hot*9.3)+.094*i%1
    segment(u,v,u,v+.028+.45*b*b*hot,{color:b>.5?gold:white,width:.007+.017*q,strength:(.078+hot)*(1-f)})
  }
  surface(frame,index)
  ornament(frame,index)
  ctx.restore();frame.opacity=initial
}

function surface(frame,index){
  const {ctx,t,school,ink,white,tint,line,gold,hot,aura}=frame
  ctx.globalCompositeOperation='source-over'
  const spin=.72*t+.81*index
  if(school===7)ctx.scale(.56,1.66)
  if(school===1)ctx.scale(.93,1.29)
  const base=ctx.createRadialGradient(.21,.32,.01,0,0,1.18)
  base.addColorStop(0,'#170e19');base.addColorStop(.65,'#352126');base.addColorStop(.86,ink);base.addColorStop(1,white)
  contour(ctx,spin,school);tint(school===3?'#040319':base,1);ctx.fill()
  line(gold,.058,.97);line(white,.024,.91)
  if(school!==3){
    ctx.save();ctx.clip();ctx.rotate(spin*.36)
    crust(frame)
    ctx.restore()
    ctx.globalCompositeOperation='lighter'
    aura(0,-.8,1.44,{color:gold,strength:.46+.45*hot,aspect:.69})
    aura(-.1,-.95,.76,{color:white,strength:.43+.45*hot,aspect:.29})
  }
}

function ornament(frame,index){
  const {ctx,t,school,ellipse,gold,white,rand,tint,line}=frame
  if(ringed.has(school)){
    ctx.globalCompositeOperation='lighter'
    for(let j=0;j<3;j++){
      const a=.31+.23*sin(t*.71+j)+(school===3?.01*j:.42*j)
      ellipse(0,0,1.43+j*.24,.34+.21*j,{color:gold,width:.06,strength:.47,rotation:a})
      ellipse(0,0,1.43+j*.24,.34+.21*j,{color:white,width:.014,strength:.96,rotation:a})
    }
  }
  if(school===1){
    for(let j=0;j<9;j++){
      const x=cos(2.4*j+t)*1.12,h=1.5+rand(j)*1.31
      ctx.beginPath();ctx.moveTo(x-.12,-.14);ctx.lineTo(x*.91,h);ctx.lineTo(x+.13,.09)
      tint(gold,.46);ctx.fill()
      line(white,.015,.83)
    }
  }
  if(school===6&&!index){
    for(let j=0;j<3;j++){
      const a=j*2.39+floor(t*4.21)
      discharge(frame,cos(a)*.84,sin(a)*.84,2.38*cos(a+.31),2.38*sin(a+.31),.65)
    }
  }
}

function impact(frame,body,index){
  const {t,s,ctx,oval,aura,ink,ellipse,gold,white,line,school,rand,tint}=frame
  const age=t-body.hit*s.duration,flash=exp(-age*6.8),ion=exp(-age*1.63)
  ctx.save()
  ctx.translate(body.x,-.14*body.z)
  ctx.scale(body.radius,body.radius)
  const reach=1.86*sqrt(age)+age*3.86
  const decay=1.-smooth((age-.45)/1.13),hole=min(reach,1.86)
  oval(0,0,hole,hole*.19,{color:'#1c1221',strength:.84})
  ctx.globalCompositeOperation='lighter'
  aura(0,0,3.8,{color:ink,strength:.61+.39*ion,aspect:.24})
  ellipse(0,0,hole,hole*.19,{color:gold,width:.067,strength:.24+.71*ion})
  const r=reach
  ellipse(0,.15,r,r*.18,{color:gold,width:.135,strength:.44*decay})
  ellipse(0,.15,r,r*.18,{color:white,width:.041,strength:.88*decay})
  ellipse(0,.18,r*.82,r*.14,{color:white,width:.024,strength:.69*decay})
  fractures(frame,age,reach)
  if(school===1||school===7){
    const k=smooth(age*4),alpha=1.-smooth((age-1.)*.84)
    for(let i=0;i<27;i++){
      const length=(2.6+rand(i)*2.1)*k
      const a=i*2.3999,x=cos(a)
      const h=length*(1.-abs(x)*.63)
      ctx.beginPath();ctx.moveTo(x-.16,.07);ctx.lineTo(x*2.95*k,h);ctx.lineTo(x+.16,.07);ctx.closePath()
      tint(gold,.44*alpha);ctx.fill()
      line(white,.021,.84*alpha)
    }
  }
  ctx.globalCompositeOperation='source-over'
  if(school===3||school===5){
    ctx.globalCompositeOperation='lighter'
    const wave=smooth(age*2.81),rise=1.67*smooth(age*2.11),strength=1.-smooth((age-1.)*.95)
    for(let j=0;j<6;j++){
      const radius=(1.87+.22*j)*wave*(school===5?1.+age*.42:1.)
      const y=school===3?rise:.17*j
      const angle=school===3?.24+.08*sin(j*.44+t):.02
      ellipse(0,y,radius,.16*radius,{color:gold,width:.045,strength,rotation:angle})
    }
    ctx.globalCompositeOperation='source-over'
  }
  if(school===7){
    ctx.globalCompositeOperation='lighter'
    const al=1-smooth(age-.31),growth=smooth(age*3.)
    for(let j=0;j<13;j++){
      const h=(4.11+5.4*rand(j))*growth,angle=3.41*j+t*4.
      ctx.beginPath();ctx.moveTo(sin(angle)*.19,.04)
      for(let l=1;l<=20;l++){
        const f=l/20
        ctx.lineTo(sin(angle+f)*(1.13*f+.19),h*l/20)
      }
      line(ink,.14,.67*al)
      line(gold,.063,.74*al)
      line(white,.021,.78*al)
    }
    ctx.globalCompositeOperation='source-over'
  }
  smoke(frame,index,age)
  sparks(frame,index,age)
  aura(0,.6,6.1,{color:ink,strength:.75*ion})
  aura(0,.47,4.,{color:gold,strength:.89*exp(-age*3.6)})
  aura(0,.69,3.2,{color:white,strength:min(1,2.6*flash)})
  aura(0,.76,7.8,{color:white,strength:flash,aspect:.032})
  ctx.restore()
}

function smoke(frame,index,age){
  const {ctx,detail,rand,school,wx,wz,aura,gold,ink}=frame
  const particles=index?24:detail?118:65
  for(let i=0;i<particles;i++){
    const b=rand(i+152),c=rand(i+322),q=rand(i+282),a=2.3999*i
    const f=max(0,age-.21*c)
    if(!f)continue
    const skirt=b<.32
    let rr=(1.-exp(-f*3.))*(.21+b*2.47)+.14*f
    let rise=f*(3.92-.67*f)*(.48+.69*c)
    if(b>.32&&b<.48){rr*=.34;rise*=.15+1.8*(b-.32)}
    if(skirt){rr=(1.61*sqrt(f)+3.36*f)*(.8+.24*c);rise=.11+f*.42}
    if(school===3){rr=4.*(1.-unit(f*.67));rise*=.52}
    const angle=a+(school===3?f*3.1:0)
    const x=rr*cos(angle)+wx*f*f*.068,y=rise-rr*sin(angle)*.14+wz*f*f*.009
    const size=(.26+1.52*sqrt(f))*(.52+.59*q)*(skirt?.69:1)
    const life=smooth(f*10)*(1.-smooth((f-(skirt?.66:1.36))/(skirt?1.31:1.91)))
    aura(x,y,size,{color:q>.51?'#626273':'#27222e',strength:life*.81})
    ctx.globalCompositeOperation='lighter'
    aura(x,y,size,{color:gold,strength:life*exp(-f*(1.9+1.83*b))})
    aura(x,y,size*.84,{color:ink,strength:life*exp(-f*1.25)})
    ctx.globalCompositeOperation='source-over'
  }
}

function sparks(frame,index,age){
  const {ctx,quota,rand,wx,school,segment,ink,gold,white}=frame
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<(index?72:620)*quota;i++){
    const b=rand(i+12),c=rand(i+132),f=max(0,age-.17*c)
    const V=3.+10.36*c*c,D=(1.84+7.86*b)*cos(i*2.4)
    let x=D*f+wx*f*f*.031,y=f*(V-7.61*f)
    if(y<=.02)continue
    if(school===7){y*=1.24;x*=.64}
    const life=smooth(y*4)*(1-smooth((f-1.14)*1.3))
    const trail=.04+.1*b
    segment(x,y,x-trail*D,y-trail*(V-15.22*f),{color:i%3?ink:gold,width:.014+.016*b,strength:.37*life})
    segment(x,y,x-.19*trail*D,y-.19*trail*(V-15.22*f),{color:i%3?gold:white,width:.012+.019*b,strength:.82*life})
  }
}

export function drawBolide(ctx,s,t,wx=0,wz=0,alpha=false){
  const [ink,gold,white]=s.colors
  const p=t/s.duration,{launch}=s.cine,school=family(s)
  const cache=debrisPattern(s.seed),paint=brush(ctx),detail=s.lod<2
  const bodies=flights(s),[cx,cy]=headAt(s,p,null,cache.head)
  const frame=Object.assign(paint,{s,t,p,wx,wz,school,cache,ink,gold,white,launch,cx,cy,detail,
    initial:paint.opacity,computed:0,rand:cache.rand,
    hot:smooth((p-launch+.04)/.22),quota:(s.density??1)*(detail?1:.52)})
  ctx.save()
  if(!alpha&&s.mood!=='none'&&p<launch+.162)orbitalSky(frame)
  for(let i=bodies.length-1;i>=0;i--){
    const body=bodies[i]
    if(school===6&&i){
      const [x,y]=headAt(s,p,body,cache.head)
      discharge(frame,cx,max(.31,cy),x,max(.26,y),1.-smooth((p-body.hit)/.085))
    }
    if(p>=body.hit)impact(frame,body,i)
    else stone(frame,body,i)
  }
  ctx.restore()
}
