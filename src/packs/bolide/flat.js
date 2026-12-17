import {family,flights,headAt,unit} from './motion.js'

// Standalone 2D fallback. Use shared world coordinates, impact timing and
// deterministic debris phases to support seeking even without a GL context.
const {sin,cos,abs,sqrt,min,max,exp,PI,floor}=Math,tau=PI*2
function smooth(x){x=unit(x);return x*x*(3-2*x)}
const fraction=x=>x-floor(x)
export function drawBolide(ctx,s,t,wx=0,wz=0,alpha=false){
  const [ink,gold,white]=s.colors
  const p=t/s.duration,{launch}=s.cine,school=family(s)
  const bodies=flights(s),[cx,cy]=headAt(s,p),hot=smooth((p-launch+.04)/.22)
  const initial=ctx.globalAlpha
  const detail=s.lod<2,quota=(s.density??1)*(detail?1:.52)
  const rand=i=>fraction(sin(i*173.14+s.seed*.097)*9845.216)
  let opacity=initial
  function tint(c,a){ctx.fillStyle=c;ctx.globalAlpha=unit(opacity*a)}
  function oval(x,y,r,h,c,a,tilt=0){
    tint(c,a);ctx.beginPath();ctx.ellipse(x,y,r,h,tilt,0,tau);ctx.fill()
  }
  function aura(x,y,r,c,a,aspect=1){
    if(r<=0||a<.003)return
    ctx.save();ctx.translate(x,y);ctx.scale(1,aspect)
    const g=ctx.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,c);g.addColorStop(.46,c+'66');g.addColorStop(1,c+'00')
    tint(g,a);ctx.fillRect(-r,-r,2*r,2*r)
    ctx.restore()
  }
  function line(color,width,strength){
    ctx.globalAlpha=unit(opacity*strength);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function segment(x,y,u,v,c,w,a){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);line(c,w,a)
  }
  function ellipse(x,y,rx,ry,c,w,a,rot=0){
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,tau);line(c,w,a)
  }
  function orbitalSky(){
    opacity=initial*(1-smooth((p-launch-.024)/.138))
    const base=cy-1.86+smooth((p-launch+.03)/.21)*5.5
    const radius=18.4,cx0=cx-3.1-sin(t*.31)*1.6,cy0=base-radius
    const g=ctx.createLinearGradient(0,base,0,base+6)
    g.addColorStop(0,'#1a3254');g.addColorStop(.3,'#0b132c');g.addColorStop(1,'#040715')
    tint(g,1);ctx.fillRect(cx-85,cy-65,170,130)
    for(let i=0;i<415;i++){
      const n=rand(i),x=cx+24*(rand(i+91)-.5)-t*.14,y=cy+11*(rand(i+172)-.35)
      const r=.004+.012*n*n
      oval(x,y,r,r,'#c8dcff',.31+.64*n)
      if(n>.93)aura(x,y,.111,'#5fa2ff',.67)
    }
    const sea=ctx.createRadialGradient(cx0,cy0,3,cx0,cy0,radius)
    sea.addColorStop(0,'#041022');sea.addColorStop(.84,'#123260');sea.addColorStop(.97,'#35669a');sea.addColorStop(1,'#b0e4ff')
    oval(cx0,cy0,radius,radius,sea,1)
    ctx.save()
    ctx.beginPath();ctx.arc(cx0,cy0,radius,0,tau);ctx.clip()
    for(let i=0;i<335;i++){
      const u=rand(i*2),v=rand(i*2+1),x=cx+(u-.5)*22-t*.17,y=cy-v*8-1.25
      const cloud=.5+.3*cos(x*2.7+y*6.)+.16*sin(1.84*y-3.2*x)
      if(cloud>.34)aura(x,y,.29+rand(i+87)*1.21,'#cde9ff',.48*cloud,.25)
    }
    ctx.restore()
    ctx.globalCompositeOperation='lighter'
    for(const [w,c,a] of [[.85,'#3076ff',.088],[.32,'#3979ff',.26],[.115,'#50bcff',.6],[.032,'#f8feff',.94]]){
      ellipse(cx0,cy0,radius,radius,c,w,a)
    }
    const sun=cx0+.38*t
    aura(sun,base,2.1,'#ec822c',.48)
    aura(sun,base,.78,'#ffc177',.9)
    aura(sun,base,2.9,'#ffd9a1',.86,.036)
    oval(sun,base,.21,.21,'#fffdfa',1)
    ctx.globalCompositeOperation='source-over';opacity=initial
  }
  function discharge(x0,y0,x1,y1,strength){
    const frame=floor(t*18)
    ctx.save();ctx.globalCompositeOperation='lighter'
    for(let i=0;i<2;i++){
      ctx.beginPath();ctx.moveTo(x0,y0)
      for(let j=1;j<=23;j++){
        const f=j/23,energy=sin(PI*f)
        const x=x0+(x1-x0)*f+energy*(rand(j+.3*i+frame)-.5)*.24
        const y=y0+(y1-y0)*f+energy*(.17*sin(f*16+frame)+.36*(rand(j+.7*i+frame)-.5)+.22*i)
        ctx.lineTo(x,y)
      }
      line(ink,.211,.27*strength)
      line(gold,.087,.41*strength)
      line(white,.021,.9*strength)
    }
    ctx.restore()
  }
  function stone(body,index){
    const [x,y,z]=headAt(s,p,body),[x0,y0]=headAt(s,max(0,p-.016),body)
    const spark=school===4&&index?smooth((p-launch-.125)/.05):1
    opacity=initial*spark
    if(opacity<.003)return
    ctx.save()
    ctx.translate(x+.034*z,y-.036*z);ctx.scale(body.radius,body.radius)
    ctx.rotate(Math.atan2(x-x0,max(.016,y0-y)))
    ctx.globalCompositeOperation='lighter'
    aura(0,0,2.25,ink,.38+.53*hot)
    const streaks=index?13:detail?64:28
    for(let i=0;i<streaks;i++){
      const n=rand(i+45),q=rand(i+324),a=2.4*i+1.6*t,side=cos(a)
      const L=(.62+hot*10.4)*(.47+.77*q)
      const intensity=(.061+.84*hot)*(.32+.68*n)
      ctx.beginPath()
      for(let j=0;j<=18;j++){
        const f=j/18
        const u=(.75+.46*n)*side*(1.+f*(n*1.52-.82))+.085*sin(a+8*f-7*t)*f+f*f*wx*.032
        const v=-.36+L*f
        ctx.lineTo(u,v)
      }
      line(ink,.132+.19*q,.15*intensity)
      line(gold,.017+.024*q,.44*intensity)
      if(n>.66)line(white,.008,.79*intensity)
    }
    for(let i=0;i<(index?48:274)*quota;i++){
      const q=rand(i+241),b=rand(i+417),f=fraction(t*(.46+b)+q)
      const u=(i%2?1:-1)*(.78+(1.71*q+.41)*f)+sin(i*11.41)*.38
      const v=-.19+f*(.57+hot*9.3)+.094*i%1
      segment(u,v,u,v+.028+.45*b*b*hot,b>.5?gold:white,.007+.017*q,(.078+hot)*(1-f))
    }
    ctx.globalCompositeOperation='source-over'
    const spin=.72*t+.81*index
    if(school===7)ctx.scale(.56,1.66)
    if(school===1)ctx.scale(.93,1.29)
    function outline(){
      ctx.beginPath()
      for(let i=0;i<88;i++){
        const a=tau*i/88,k=a+spin
        const radius=school===3?.978:1.+.037*sin(7*k)+.042*sin(11*k+.76)+.032*sin(21*k+.64*sin(14*a))
        ctx.lineTo(cos(a)*radius,sin(a)*radius)
      }
      ctx.closePath()
    }
    const base=ctx.createRadialGradient(.21,.32,.01,0,0,1.18)
    base.addColorStop(0,'#170e19');base.addColorStop(.65,'#352126');base.addColorStop(.86,ink);base.addColorStop(1,white)
    outline();tint(school===3?'#040319':base,1);ctx.fill()
    line(gold,.058,.97);line(white,.024,.91)
    if(school!==3){
      ctx.save();ctx.clip();ctx.rotate(spin*.36)
      for(let i=0;i<(detail?214:94);i++){
        const a=i*2.3999,rr=rand(i+29),r=.085+.16*rand(i+74)
        const x=rr*cos(a),y=rr*sin(a)
        oval(x,y,r,r*(.47+.48*rand(i+16)),i%2?'#8a7881':'#100c11',.16+.38*rand(i+26),a)
      }
      ctx.globalCompositeOperation='lighter'
      for(let i=0;i<(detail?21:13);i++){
        const x=rand(i+86)*1.64-.82,y=rand(i+117)*1.71-.86,theta=i*2.4,r=.24+.54*rand(i+72)
        ctx.beginPath();ctx.moveTo(x,y)
        for(let j=0;j<7;j++){
          const a=theta+.3*sin(7*i+j+t*.51)
          ctx.lineTo(x+r*j/6*cos(a),y+r*j/6*sin(a))
        }
        const intensity=(.52+.46*sin(i*3.1+t*2.9)+hot)*.74
        line(ink,.15,.38*intensity)
        line(gold,.05,.79*intensity)
        line(white,.011,intensity)
      }
      ctx.restore()
      ctx.globalCompositeOperation='lighter'
      aura(0,-.8,1.44,gold,.46+.45*hot,.69)
      aura(-.1,-.95,.76,white,.43+.45*hot,.29)
    }
    if([3,5,6].includes(school)){
      ctx.globalCompositeOperation='lighter'
      for(let j=0;j<3;j++){
        const a=.31+.23*sin(t*.71+j)+(school===3?.01*j:.42*j)
        ellipse(0,0,1.43+j*.24,.34+.21*j,gold,.06,.47,a)
        ellipse(0,0,1.43+j*.24,.34+.21*j,white,.014,.96,a)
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
        discharge(cos(a)*.84,sin(a)*.84,2.38*cos(a+.31),2.38*sin(a+.31),.65)
      }
    }
    ctx.restore();opacity=initial
  }
  function impact(body,index){
    const age=t-body.hit*s.duration,flash=exp(-age*6.8),ion=exp(-age*1.63)
    ctx.save()
    ctx.translate(body.x,-.14*body.z)
    ctx.scale(body.radius,body.radius)
    const reach=1.86*sqrt(age)+age*3.86
    const decay=1.-smooth((age-.45)/1.13),hole=min(reach,1.86)
    oval(0,0,hole,hole*.19,'#1c1221',.84)
    ctx.globalCompositeOperation='lighter'
    aura(0,0,3.8,ink,.61+.39*ion,.24)
    ellipse(0,0,hole,hole*.19,gold,.067,.24+.71*ion)
    const r=reach
    ellipse(0,.15,r,r*.18,gold,.135,.44*decay)
    ellipse(0,.15,r,r*.18,white,.041,.88*decay)
    ellipse(0,.18,r*.82,r*.14,white,.024,.69*decay)
    for(let i=0;i<43;i++){
      const a=i*2.3999
      const d=min(reach,(1.24+2.7*rand(i+19)))
      ctx.beginPath()
      for(let j=0;j<=6;j++){
        const q=a+rand(i*6+j)*.11
        ctx.lineTo(d*j/6*cos(q),.2*d*j/6*sin(q))
      }
      line(gold,.019,exp(-age*.91))
    }
    if(school===1||school===7){
      for(let i=0;i<27;i++){
        const k=smooth(age*4),length=(2.6+rand(i)*2.1)*k
        const a=i*2.3999,x=cos(a)
        const h=length*(1.-abs(x)*.63)
        ctx.beginPath();ctx.moveTo(x-.16,.07);ctx.lineTo(x*2.95*k,h);ctx.lineTo(x+.16,.07);ctx.closePath()
        tint(gold,.44*(1.-smooth((age-1.)*.84)));ctx.fill()
        line(white,.021,.84*(1.-smooth((age-1.)*.84)))
      }
    }
    ctx.globalCompositeOperation='source-over'
    if(school===3||school===5){
      ctx.globalCompositeOperation='lighter'
      for(let j=0;j<6;j++){
        const radius=(1.87+.22*j)*smooth(age*2.81)*(school===5?1.+age*.42:1.)
        const y=school===3?1.67*smooth(age*2.11):.17*j
        const angle=school===3?.24+.08*sin(j*.44+t):.02
        ellipse(0,y,radius,.16*radius,gold,.045,1.-smooth((age-1.)*.95),angle)
      }
      ctx.globalCompositeOperation='source-over'
    }
    if(school===7){
      ctx.globalCompositeOperation='lighter'
      for(let j=0;j<13;j++){
        const h=(4.11+5.4*rand(j))*smooth(age*3.)
        const k=x=>sin(3.41*j+t*4.+x)*(1.13*x+.19)
        ctx.beginPath();ctx.moveTo(k(0),.04)
        for(let l=1;l<=20;l++)ctx.lineTo(k(l/20),h*l/20)
        const al=1-smooth(age-.31)
        line(ink,.14,.67*al)
        line(gold,.063,.74*al)
        line(white,.021,.78*al)
      }
      ctx.globalCompositeOperation='source-over'
    }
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
      aura(x,y,size,q>.51?'#626273':'#27222e',life*.81)
      ctx.globalCompositeOperation='lighter'
      aura(x,y,size,gold,life*exp(-f*(1.9+1.83*b)))
      aura(x,y,size*.84,ink,life*exp(-f*1.25))
      ctx.globalCompositeOperation='source-over'
    }
    ctx.globalCompositeOperation='lighter'
    for(let i=0;i<(index?72:620)*quota;i++){
      const b=rand(i+12),c=rand(i+132),f=max(0,age-.17*c)
      const V=3.+10.36*c*c,D=(1.84+7.86*b)*cos(i*2.4)
      let x=D*f+wx*f*f*.031,y=f*(V-7.61*f)
      if(y<=.02)continue
      if(school===7){y*=1.24;x*=.64}
      const life=smooth(y*4)*(1-smooth((f-1.14)*1.3))
      const trail=.04+.1*b
      segment(x,y,x-trail*D,y-trail*(V-15.22*f),i%3?ink:gold,.014+.016*b,.37*life)
      segment(x,y,x-.19*trail*D,y-.19*trail*(V-15.22*f),i%3?gold:white,.012+.019*b,.82*life)
    }
    aura(0,.6,6.1,ink,.75*ion)
    aura(0,.47,4.,gold,.89*exp(-age*3.6))
    aura(0,.69,3.2,white,min(1,2.6*flash))
    aura(0,.76,7.8,white,flash,.032)
    ctx.restore()
  }
  ctx.save()
  if(!alpha&&s.mood!=='none'&&p<launch+.162)orbitalSky()
  for(let i=bodies.length-1;i>=0;i--){
    const b=bodies[i]
    if(school===6&&i){
      const [x,y]=headAt(s,p,b)
      discharge(cx,max(.31,cy),x,max(.26,y),1.-smooth((p-b.hit)/.085))
    }
    if(p>=b.hit)impact(b,i)
    else stone(b,i)
  }
  ctx.restore()
}
