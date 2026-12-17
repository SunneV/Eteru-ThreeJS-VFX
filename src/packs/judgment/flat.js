import {flight,centerAt,frontAt,smooth,unit} from './motion.js'

// Analytic projection for Canvas. The UI supplies the vertical dolly and
// lens framing, so disc, front, core and crack positions stay in metres.
export function drawJudgment(ctx,s,t,wx=0,wz=0){
  const c=s.cine,H=c.height,p=t/s.duration,f=flight(s,p),[ink,amber,white]=s.colors
  const {sin,cos,PI,exp,abs,max,min}=Math,tau=2*PI
  const [hx,hy,hz]=centerAt(s,f),front=frontAt(s,p),dt=(p-c.hit)*s.duration,echo=(p-c.echo)*s.duration
  const S=(a,b)=>smooth(a,b,p),lid=S(0,.1)*(1-S(c.hit+.012,c.hit+.155)),on=S(.044,.17)
  const charge=S(c.launch*.43,c.launch-.022)*(1-S(c.launch,c.hit))
  const flow=lid*S(.072,c.launch*.57)*(1-S(c.hit-.08,c.hit+.083))
  const echoHit=c.form===4&&echo>=0?exp(-echo*3.7):0
  const flash=dt<0?0:exp(-dt*3.1)
  const thrust=S(c.launch-.014,c.launch+.016)*(1-S(c.hit+.028,c.hit+.106))+echoHit
  const spin=t*(c.school===7?-.51:.19)+.59*S(c.launch*.65,c.launch+.022)
  const fade=ctx.globalAlpha*(1-S(.84,.997))*(s.style==='natural'?.78:1)
  const wide=s.style==='toon'?1.68:s.style==='stylized'?1.22:1
  const low=s.lod>1,order=c.order
  const random=i=>{const a=sin(i*17.73+((s.seed??s.id)%311)*.43)*8234.82;return a-Math.floor(a)}
  ctx.save()
  ctx.lineWidth=.016;ctx.lineJoin='round';ctx.lineCap='round'
  ctx.globalCompositeOperation='lighter'
  const draw=(color,a,w)=>{
    ctx.globalAlpha=unit(a*fade);ctx.strokeStyle=color;ctx.lineWidth=w*wide;ctx.stroke()
  }
  const dot=(x,y,r,color,a)=>{
    if(r<=0||a<=0)return
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.globalAlpha=unit(a*fade);ctx.fillStyle=color;ctx.fill()
  }
  const glow=(x,y,r,color,a)=>{
    if(a<.002||r<.001)return
    const paint=ctx.createRadialGradient(x,y,0,x,y,r)
    paint.addColorStop(0,color);paint.addColorStop(.21,color+'90')
    paint.addColorStop(.52,color+'36');paint.addColorStop(1,color+'00')
    dot(x,y,r,paint,a)
  }
  const ring=(x,y,r,aspect,color,a,w,angle=0)=>{
    if(r<=0||a<=.001)return
    ctx.beginPath();ctx.ellipse(x,y,r,r*aspect,angle,0,tau)
    draw(color,a,w)
  }
  const line=(x,y,X,Y)=>{ctx.moveTo(x,y);ctx.lineTo(X,Y)}
  const burst=(x,y,r,power,flare=white)=>{
    glow(x,y,r*1.32,ink,power*.44)
    glow(x,y,r,amber,power*.66)
    glow(x,y,r*.48,flare,power*.89)
    if(c.school===3){
      ctx.globalCompositeOperation='source-over'
      dot(x,y,r*.15,'#070419',power)
      ctx.globalCompositeOperation='lighter'
      ring(x,y,r*.15,1,white,power,.022)
    }else dot(x,y,r*.084,white,power)
    ctx.beginPath()
    for(let i=0;i<18;i++){
      const a=i*tau/18+spin,q=(.22+random(i)*.56)*r
      line(x,y,x+q*cos(a),y+q*sin(a))
    }
    draw(amber,power*.18,.013*r)
    ctx.beginPath();line(x-r,y,x+r,y);line(x,y-r*.61,x,y+r*.61)
    draw(white,power*.61,r*.006);draw(amber,power*.11,r*.031)
    ring(x,y,r*.36,.51,white,power*.73,.018,spin*.46)
  }
  if(lid>.002){
    ctx.save();ctx.translate(0,H)
    ctx.scale(1,.77-.53*S(c.launch-.035,c.launch+.043))
    const R=.39+.61*S(0,.113)
    ctx.scale(R,R)
    glow(0,0,5.75,ink,lid*.55)
    for(const rad of [1.25,1.43,2.97,3.83,4.03,4.53,4.64]){
      ring(0,0,rad,1,amber,lid*.94,.022)
      ring(0,0,rad,1,ink,lid*.37,.12)
    }
    ctx.save();ctx.rotate(spin)
    for(let i=0;i<order;i++){
      ctx.rotate(tau/order)
      const opacity=lid*smooth(.0,.075,p-.044*(i/order))
      ctx.beginPath()
      for(const side of [-1,1]){
        ctx.moveTo(4.44,0);ctx.lineTo(4.82,side*.123);ctx.lineTo(5.43,0)
        ctx.moveTo(3.83,0)
        if(c.school===0||c.school===6){
          ctx.lineTo(1.15,side*.85);ctx.lineTo(3.47,side*.063)
          if(c.school===6)ctx.rect(1.6,-.32,1.59,.64)
        }else if(c.school===1||c.school===2){
          line(1.1,0,3.81,0)
          for(let j=0;j<3;j++)line(1.3+.67*j,0,2.15+.67*j,side*.76)
        }else{
          ctx.bezierCurveTo(3.47,1.23*side,1.71,side*(.66+.23*(c.school%4)),1.28,0)
          ctx.quadraticCurveTo(2.42,-.19*side,3.19,.67*side)
        }
      }
      draw(amber,opacity,.024);draw(ink,opacity*.19,.093)
      ring(3.43,0,.146,1,ink,opacity,.054)
      dot(3.43,0,.071,white,opacity)
    }
    ctx.restore()
    ctx.save();ctx.rotate(-.65*spin);ctx.beginPath()
    for(let i=0;i<80;i++){
      ctx.rotate(tau/80)
      const side=random(i)<.52?1:-1
      line(4.18,0,4.4,0);line(4.39,0,4.3,.076*side);line(4.29,.076*side,4.23,-.075*side)
      if(random(i+42)>.5)line(4.18,0,4.26,.072*side)
    }
    draw(white,lid*on,.034)
    ctx.beginPath()
    for(let i=0;i<216;i++){ctx.rotate(tau/216);line(4.69,0,i%5?4.78:4.86,0)}
    draw(ink,lid*.68,.037)
    ctx.restore()
    for(let i=0;i<order*(low?1:2);i++){
      const q=random(i),a=tau*i/(order*(low?1:2))+spin
      let x=0,y=0
      const trace=v=>{
        const phi=a-v*(3.46+q*1.5)-v*v*1.66
        const r=(1-v)*4.53+.03
        x=r*cos(phi);y=r*sin(phi)
      }
      const n=low?24:60
      ctx.beginPath()
      for(let j=0;j<=n;j++){trace(j/n);ctx.lineTo(x,y)}
      draw(i%3?amber:ink,flow*.52,.025)
      draw(i%3?amber:ink,flow*.095,.105)
      const u=(t*(.75+q*.17)+q*8)%1
      trace(u);glow(x,y,.27,amber,flow)
      ctx.beginPath()
      for(let j=0;j<=10;j++){trace(max(0,u-j*.015));ctx.lineTo(x,y)}
      draw(white,flow*.72,.034)
    }
    const motes=Math.max(22,Math.round((low?105:340)*(s.density??1)))
    for(let i=0;i<motes;i++){
      const q=random(i),b=random(i+47)
      const u=(q+t*(.23+.46*b))%1,a=tau*random(i+32)+spin-u*u*4.9
      const r=(1-u)*(3.48+2.01*b)
      dot(r*cos(a),r*sin(a),.008+.025*b*b,i%3?white:ink,flow*sin(u*PI))
    }
    ctx.restore()
    burst(0,H,1.12+charge*2.15,lid*unit(.16+.87*charge+thrust))
  }
  if(f>0&&thrust>.001){
    const count=c.form===1?2:c.form===2?3:c.form===3?6:9
    for(let i=-1;i<count;i++){
      const n=low?35:85
      ctx.beginPath()
      for(let j=0;j<=n;j++){
        const d=f*j/n,[x,y,z]=centerAt(s,d)
        let phi=tau*i/count+15*d-4*t,spread=.32+.38*sin(PI*d)
        if(c.form===1){phi=PI*i+d*PI*1.72;spread=1.81*sin(PI*d)+.03}
        if(c.form===2){phi=tau*i/3+d*21-3.2*t;spread=1.42*sin(PI*d)+.08}
        if(c.form===3){phi=tau*i/6+t*.53;spread=2.1-.43*sin(PI*d)}
        if(c.form===4){phi+=3*sin(d*13);spread=.76*sin(PI*d)+.44*sin(d*38.1-t*6.66)}
        if(i<0)spread=0
        ctx.lineTo(x+spread*cos(phi),y-z*.094-spread*.13*sin(phi))
      }
      if(i<0){
        draw(ink,thrust*.16,1.3);draw(amber,thrust*.34,.68)
        draw(amber,thrust*.97,.31);draw(white,thrust,.17)
      }else{
        draw(i%2?ink:amber,thrust*.47,.11)
        draw(white,thrust*.52,.025)
      }
    }
    burst(hx,hy-hz*.094,1.97,thrust*(1-smooth(.0,.12,dt)))
  }
  if(dt>=0){
    const strength=1-smooth(.37,1.39,dt)
    ring(0,.19,front,.18,white,strength,.054)
    ring(0,.19,front,.18,ink,strength*.52,.31)
    ring(0,.19,.94*front,.18,amber,strength*.71,.086)
    if(c.form===4&&echo>0)ring(0,.19,11*echo,.18,white,echoHit,.145)
    ctx.beginPath()
    for(let j=0;j<29;j++){
      const a=tau*random(j+23),d=min(front,2+random(j)*4)
      ctx.moveTo(0,.1)
      for(let k=1;k<=14;k++){
        const theta=a+.29*(random(k+j*27)-.5)
        ctx.lineTo(d*k/14*cos(theta),.1+.19*d*k/14*sin(theta))
      }
    }
    draw(amber,.84,.019);draw(ink,.26,.079)
    const n=max(32,Math.round((low?193:615)*(s.density??1)))
    for(let i=0;i<n;i++){
      const a=tau*random(i),q=random(i+71),b=random(i+94),d=dt-.19*b
      if(d<0)continue
      const r=(.12+d/(1+.62*d))*(1.9+7.86*q)
      const x=r*cos(a)+wx*.078*d*d,y=.14+d*(1.52+7.89*b-5.8*d)-.11*(r*sin(a)+wz*.08*d*d)
      if(y<0)continue
      if(i%6===0){
        ctx.beginPath();ctx.ellipse(x,y,.043,.19,b*6+d*3,0,tau);draw(ink,.64,.029)
      }else{
        ctx.beginPath();line(x,y,x+.21*q*cos(a),y+.034*(1.52+7.8*b-11.6*d));draw(i%2?amber:white,.73,.027)
      }
      if(i<31)glow(x,y,.51+d,amber,strength*.073)
    }
    if(c.school&&dt<2.1){
      for(let i=0;i<15;i++){
        const a=tau*i/15,b=random(i+17),q=random(i+233),d=dt-.174*b
        if(d<=0)continue
        const rise=smooth(.03,.46+q*.17,d),vis=rise*(1-smooth(.8+b*.49,2.1,d))
        const x=cos(a),y=sin(a)*.18,h=(1.87+q*4.68)*rise
        ctx.beginPath()
        if(c.school===1){
          const foot=(1.26+2.71*b)*x
          ctx.moveTo(foot-.37,2*y);ctx.lineTo(foot+x*h*.46,h);ctx.lineTo(foot+.37,2*y)
        }else if(c.school===2){
          for(let j=0;j<=16;j++){
            const u=j/16
            ctx.lineTo(x*(1.93+4.3*b)*(1-.68*u)+random(i+j+Math.floor(t*16))-.5,u*(2.5+5.22*q))
          }
        }else if(c.school===3){
          if(!i){dot(0,2.52*rise,2.77*rise,'#070419',vis);continue}
          ring(0,2.52*rise,(2.81+q*.99)*rise,.22,amber,vis*.54,.047,.55*sin(a*7+t*.6))
          continue
        }else if(c.school===4){
          ctx.moveTo(x*.42,0)
          ctx.quadraticCurveTo(x*2.7,h*1.16,x*rise*5.12,h*.43)
          ctx.quadraticCurveTo(x*2.7,h*.72,x*.42,0)
        }else if(c.school===5){
          ctx.moveTo(x*3.63-.43,y*3);ctx.lineTo(x*3.63-.43,h*.77)
          ctx.lineTo(x*3.63,h);ctx.lineTo(x*3.63+.43,h*.77);ctx.lineTo(x*3.63+.43,y*3)
        }else if(c.school===6){
          ctx.moveTo(x*1.22,0);ctx.quadraticCurveTo(x*3.3,h*1.3,x*(2.57+3.62*q),h*.39)
        }else{
          ctx.moveTo(x*4.61-.76,2*y);ctx.quadraticCurveTo(x*3.2,h*.75,x*4.09,h*.49)
          ctx.lineTo(x*4.61+.76,2*y)
        }
        draw(ink,vis*.4,.26);draw(amber,vis*.82,.089);draw(white,vis*.67,.016)
      }
    }
    if(dt<.98){
      for(let i=0;i<18;i++){
        const a=random(i)*tau,q=random(36+i)
        ctx.beginPath()
        for(let j=0;j<=24;j++){
          const u=j/24
          const h=min(1,(dt*1.88+.12))*u
          const x=h*(2.08+5.33*q)*cos(a+.15*h*sin(7*h+a))
          const y=(1-.84*q)*6.3*sin(PI*h)*(c.school===5?1.46:.93)+.2
          ctx.lineTo(x,y)
        }
        draw(amber,strength*.26,.086)
        draw(white,strength*.63,.022)
      }
    }
    burst(0,.35+smooth(0,.49,dt),3.36+3.33*smooth(0,.35,dt),unit(flash*1.3+echoHit+.34*strength))
    glow(0,.39,4.31,ink,.44*exp(-dt*.83))
  }
  ctx.restore()
}
