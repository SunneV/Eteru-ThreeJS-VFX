import {frame,paths,hash,clamp} from './score.js'

const {sin,cos,PI,abs,max,min,exp,sqrt}=Math,tau=2*PI
export function drawFracture(ctx,s,time,wx=0,wz=0){
  const film=frame(s,time)
  const {clock:t,life,grow,age,charge,wave,hit,burst,f,a,gates}=film
  if(life<=0)return
  const base=ctx.globalAlpha*life,detail=s.lod<2
  const [ink,gem,warm]=s.colors
  const stars=detail?178:79
  const offset=.017*(s.seed??s.id)
  const samples=new Float64Array((detail?279:117)+277)
  for(let i=0;i<samples.length;i++)samples[i]=hash(i+offset)
  const rand=i=>Number.isInteger(i)&&i>=0&&i<samples.length?samples[i]:hash(i+offset)
  const polar=(r,a)=>ctx.lineTo(r*cos(a),r*sin(a))
  ctx.save()
  function fill(color,opacity){
    ctx.globalAlpha=clamp(base*opacity);ctx.fillStyle=color;ctx.fill()
  }
  function line(color,opacity,width){
    ctx.globalAlpha=clamp(base*opacity);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
  }
  function ring(x,y,radius,vertical=radius,angle=0){
    ctx.beginPath();ctx.ellipse(x,y,radius,vertical,angle,0,tau)
  }
  function glow(x,y,radius,color,opacity){
    if(opacity<.005||radius<.001)return
    const grad=ctx.createRadialGradient(x,y,0,x,y,radius)
    grad.addColorStop(0,color);grad.addColorStop(.38,color+'6a');grad.addColorStop(1,color+'00')
    ring(x,y,radius);fill(grad,opacity)
  }
  // Every gate clips and outlines the same local silhouette.
  const outline=[]
  function prepareOutline(){
    const polar=(r,a)=>outline.push(r*cos(a),r*sin(a))
    if(f===0||f===4){
      for(const sign of [-1,1])for(let i=0;i<78;i++){
        const x=sign*(i/38.5-1),y=sign*.914*(1-x*x)
        outline.push(x,y+(f===0?.049*sin(19*x-t):.005)*(1-abs(x))+.027*rand(i))
      }
    }else if(f===6){
      const n=[6,3,4,9,7][a]
      for(let i=0;i<n;i++)polar(1,tau*i/n)
    }else{
      for(let i=0;i<120;i++){
        const phi=tau*i/120
        polar(.979+(f===7?.19*sin((6+2*a)*phi):f===5||f===3?.056*cos(t*3+phi*7):0),phi)
      }
    }
  }
  prepareOutline()
  function portal(){
    ctx.beginPath()
    for(let i=0;i<outline.length;i+=2)ctx.lineTo(outline[i],outline[i+1])
    ctx.closePath()
  }
  for(const g of gates){
    ctx.save()
    ctx.translate(g.x,g.y-.14*g.z)
    ctx.scale(cos(g.yaw),1);ctx.rotate(g.angle);ctx.scale(g.rx,g.ry)
    ctx.globalCompositeOperation='lighter'
    glow(0,0,1.48,gem,.62)
    ctx.globalCompositeOperation='source-over'
    portal();fill('#030519',1)
    ctx.save()
    ctx.clip()
    ctx.globalCompositeOperation='lighter'
    for(let i=0;i<(detail?16:7);i++){
      const x=.86*(2*rand(i+8)-1)
      glow(x,x*.56+.19*cos(t*.62+i*7),rand(i+13)*.361+.36,i%2?gem:ink,.17)
    }
    ctx.beginPath()
    for(let i=0;i<stars/gates.length+29;i++){
      const x=2*rand(i+35)-1,y=2*rand(i+52.1)-1
      const w=.009*rand(i+59)+.001
      ctx.rect(x+.02*sin(t+i),y,w,w)
    }
    fill('#e0f6ff',.85)
    if(f===0||f===1){
      const x=f===0?-.12:0,y=f===0?-.19:0,r=f===0?.29:.64
      ctx.save()
      ctx.translate(x,y)
      if(f===0)ctx.scale(.57,1)
      glow(0,0,r*1.41,gem,.93)
      ring(0,0,r);line(warm,.86,.031)
      ctx.globalCompositeOperation='source-over'
      const planet=ctx.createRadialGradient(.1,-.08,r*.55,0,0,r)
      planet.addColorStop(0,'#000110');planet.addColorStop(1,ink)
      fill(planet,1)
      ctx.beginPath();ctx.arc(0,0,r,.63*PI,PI*1.14)
      line(warm,.83,.013);line(gem,.38,.052)
      ctx.restore()
    }else if(f===2){
      ctx.beginPath()
      for(let j=0;j<60;j++){
        const b=tau*j/60
        ctx.moveTo(.92*cos(b),.92*sin(b));polar(j%5?.84:.68,b)
      }
      line(warm,.97,.014)
      for(const r of [.11,.43,.78,.96]){ring(0,0,r);line(warm,.84,.013)}
      ctx.beginPath()
      for(let j=0;j<=180;j++){
        const b=tau*j/180
        polar(.48+.19*cos(b*12+t),b)
      }
      line(gem,.96,.027)
    }else if(f===4){
      ctx.scale(.55,1)
      glow(0,0,.92,gem,.83)
      ctx.beginPath()
      for(let i=0;i<87;i++){
        const b=tau*i/87+.047*t
        ctx.moveTo(.78*cos(b),.78*sin(b));polar(.21+rand(i)*.27,b)
      }
      line(warm,.68,.018)
      ring(0,0,.81);line(gem,.73,.027)
      ring(0,0,.18-.06*hit,.39)
      ctx.globalCompositeOperation='source-over';fill('#000111',1)
      line(warm,.9,.025);glow(-.18,.27,.11,warm,.87)
    }else if(f===6){
      for(let i=0;i<19;i++){
        const angle=i*tau/19
        ctx.beginPath()
        for(let j=0;j<=20;j++)polar(j/20,angle+.04*rand(j+i))
        line(i%2?gem:warm,.23+.63*charge,.014)
      }
    }else{
      for(let i=0;i<5;i++){
        ctx.beginPath()
        for(let j=0;j<=40;j++)polar(.05+j/38,1.257*i+j*.142+t)
        line(i%2?gem:warm,.76,.019)
      }
      glow(0,0,.48,warm,.79)
    }
    ctx.restore()
    ctx.globalCompositeOperation='lighter'
    portal();line(gem,.51,.092);line(warm,.92,.013)
    ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  const out=[0,0,0]
  paths(film,(width,opacity,tone,fn)=>{
    if(opacity<.003)return
    ctx.beginPath()
    const n=detail?48:32
    for(let i=0;i<=n;i++){
      fn(i/n,out)
      ctx.lineTo(out[0]+.061*out[2],out[1]-.17*out[2])
    }
    line(gem,opacity*.4,width*.87)
    line(tone>.47?warm:gem,opacity,width*.31)
    if(width>.094)line('#fffbef',opacity*.72,width*.12)
  })
  // Freeze both sparks and glass in the clock's stopped interval.
  const drift=[wx*film.windGain,wz*film.windGain]
  for(let i=0;i<(detail?279:117);i++){
    const a=rand(i)*tau,b=rand(i+79),q=rand(i+277),k=max(0,age-.034*b)
    const radius=age<0?(.78+2.81*q)*(1.36-charge*.68):(.9+5.18*b)*(1-exp(-2.87*k))*(f===2?3.77:1)
    const spin=a+(age<0?t+q*3:0)
    const dx=cos(spin),dy=sin(spin)
    const x=dx*radius+drift[0]*.072*k*k,y=2.7+.74*dy*radius-(2.7+drift[1]*.031)*k*k
    if(y<.08)continue
    const intensity=(age<0?.46*grow:1-clamp(k/1.26))*q
    ctx.beginPath()
    ctx.moveTo(x,y);ctx.lineTo(x+.2*q*dx,y+.2*q*dy)
    if(i%6===0&&age>=0){
      ctx.lineTo(x+.091*q*dy,y-.142*q*dx);ctx.closePath()
      fill(gem,intensity*.46)
    }
    line(i%3?warm:gem,intensity,.009+.019*b)
  }
  const flare=hit+.64*burst+(age<0?charge*.4:0)
  glow(0,2.7,2.76,gem,.75*flare);glow(0,2.7,1.26,warm,flare)
  glow(0,2.7,.55,'#ffffff',flare)
  ctx.restore()
}
