const {PI,sin,cos,min,max,floor}=Math
export const turn=2*PI
const qualitySteps=[1,.79,.53,.34]
export const fract=x=>x-floor(x)
export const mix=(a,b,u)=>a+(b-a)*u
export function ramp(x,a,b){
  const u=max(0,min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
export const pulse=(time,start,rise,hold,end)=>ramp(time,start,rise)*(1-ramp(time,hold,end))

export function studyBrush(ctx,s,t,wx,wz){
  const p=t/s.duration,k=s.variant,phase=p*turn
  const [ink,mid,hot]=s.colors
  const detail=min(s.quality==='eco'?.53:1,qualitySteps[s.lod]??1)
  const particles=detail*min(2,s.density)
  const base=ctx.globalAlpha
  const rand=i=>fract(sin(i*42.39+(s.seed??s.id)*17.53)*10405.91)
  const fade=a=>{ctx.globalAlpha=base*min(1,max(0,a))}
  const add=()=>{ctx.globalCompositeOperation='lighter'}
  const over=()=>{ctx.globalCompositeOperation='source-over'}
  function glow(x,y,width,height,color,opacity){
    if(width<.001||height<.001||opacity<=0)return
    ctx.save();ctx.translate(x,y);ctx.scale(width,height)
    const g=ctx.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(.4,color+'77');g.addColorStop(1,color+'00')
    fade(opacity);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  function line(color,width,a){
    fade(a);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  }
  function fill(color,a){
    fade(a);ctx.fillStyle=color;ctx.fill()
  }
  function ring(x,y,rx,ry,{angle,color,width,opacity,start=0,end=turn}){
    if(rx<=0||ry<=0||opacity<=0)return
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,start,end);line(color,width,opacity)
  }
  function ray(x,y,dx,dy,{color,width,opacity}){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);line(color,width,opacity)
  }
  function flare(x,y,r,a){
    glow(x,y,r,r,mid,.71*a);glow(x,y,r*.32,r*.32,hot,a)
    glow(x,y,r*1.6,r*.037,hot,a);glow(x,y,r*.027,r*.72,hot,a*.76)
  }
  function shard(x,y,length,width,{angle,color,opacity}){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle)
    ctx.beginPath();ctx.moveTo(-length*.76,-width);ctx.lineTo(length,-.49*width);ctx.lineTo(.64*length,width)
    ctx.lineTo(-length,width*.52);ctx.closePath();fill(color,opacity);line(hot,.012,.76*opacity)
    ctx.beginPath();ctx.moveTo(-length*.76,-width);ctx.lineTo(length,-.49*width);ctx.lineTo(.64*length,width)
    fill(hot,.16*opacity);ctx.restore()
  }
  function cinders(x,y,r,h,opacity,count){
    for(let i=0;i<particles*count;i++){
      const u=fract(rand(i)+p*(3+i%4)),j=rand(i+43),d=2*rand(i+12)-1
      const xx=x+d*r*(1+u*.36)+wx*.21*u*u+.13*sin(i+phase*3)
      const yy=y+h*u*(.39+.72*j)+.19*r*cos(i)-wz*.023*u
      const a=opacity*sin(PI*u)*(.61+.38*cos(i+phase*6))
      if(i%8===0)glow(xx,yy,.13,.13,mid,a)
      ray(xx,yy,.027*d,.013+.077*j,{color:i%4?mid:hot,width:.014+.025*j,opacity:a})
    }
  }
  return {
    ctx,s,t,wx,p,k,phase,detail,particles,ink,mid,hot,rand,add,over,
    glow,line,fill,ring,ray,flare,shard,cinders
  }
}
