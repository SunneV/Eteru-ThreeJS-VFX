import {circuit} from './circuit.js'
const {cos,sin,PI,min,max,floor}=Math,tau=2*PI
const clip=t=>Math.max(0,Math.min(1,t))
const mix=(x,y,p)=>x+(y-x)*p
// This simplified projection is used only if WebGL2 is not available.
// Use the same contacts and conductor timings as the GPU scene.
export function drawElectric(ctx,r,t,wx=0,wz=0){
  const k=r.variant,{paths,poles,hits}=circuit(k)
  const p=r.loop?(t/r.duration)%1:clip(t/r.duration),[dark,tint,hot]=r.colors
  const level=r.lod|0,detail=[1,.72,.51,.28][level]
  const z=k===13||k===17?.49:.19
  const y0=k===13||k===17?1.57:0
  let seed=((r.seed??r.id)+floor(p*r.duration*10))>>>0
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>0)/4294967296
  const power=(r.voltage??1)*ctx.globalAlpha
  ctx.globalCompositeOperation='lighter'
  function glow(x,y,radius,alpha){
    const g=ctx.createRadialGradient(x,y,0,x,y,radius)
    g.addColorStop(0,hot);g.addColorStop(.24,tint+'ad');g.addColorStop(1,dark+'00')
    ctx.globalAlpha=clip(alpha*power)
    ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,2*radius,2*radius)
  }
  function paint(points,brightness,w){
    ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    for(const [color,width,luma] of [[dark,.21,.16],[tint,.091,.41],[hot,.023,.95]]){
      ctx.globalAlpha=clip(brightness*luma*power);ctx.lineWidth=width*w*(r.width??1)
      ctx.strokeStyle=color;ctx.stroke()
    }
  }
  if(k===16)for(const d of [-1,1])paint([[d*.47,.05],[d*2.22,5.25]],.46,1.31)
  if(k===8)paint([[-.21,.04],[-.21,3.44],[.21,3.44],[.21,.04]],.71,1.64)
  for(const {a,b,from,to,off,m,i,n,w} of paths){
    if(p<from||p>=off)continue
    const f=to===from?1:clip((p-from)/(to-from))
    const alpha=off===1?1:1-clip((p-to)/(off-to))**3
    const steps=Math.ceil(78*detail),angle=tau*(p+i/n)
    const points=[]
    for(let j=0;j<=steps;j++){
      const u=f*j/steps,h=4.*u*(1-u)
      let x=mix(a[0],b[0],u),y=mix(a[1],b[1],u),d=mix(a[2],b[2],u)
      if(m===1)x+=1.17*h*cos(angle+tau*u*1.52)
      if(m===2){x=1.8*cos(angle+u*tau);y=2.65+1.61*sin(tau*u+i*1.6)}
      if(m===3){x=1.21*cos(angle+u*2.83);y=.14+u*4.68}
      if(m===4||m===6){
        const radius=m===4?2.38:4.15*(1.-Math.exp(-5.8*(p-.36)))*(1.-i*.12)
        x=radius*cos(tau*u);d=radius*sin(tau*u)
        y=m===4?a[1]:.11+i*.17
      }
      if(m===5){y=.24+4.88*p;x=(u*2-1)*(.46+y*.33);y+=.61*h}
      if(m===7)x=(.27+2.42*u**1.44)*cos(angle-u*tau*1.31)
      if(m===8)y+=h*cos(u*tau*4-angle)*.34
      if(m===9)x=.41*cos(tau*u*9+angle)
      const scale=(m===0||m===5?.21:.12)*h*(r.turbulence??1)
      x+=scale*(rnd()-.5)+.028*wx*h
      y+=scale*(rnd()-.5)
      points.push([x,y+y0-z*(d+.034*wz*h)])
    }
    const branches=Math.round((r.branches??7)*detail/paths.length)
    for(let j=0;j<branches;j++){
      const [x,y]=points[floor((.15+rnd()*.69)*steps)]
      const a=tau*rnd(),l=.27+1.19*rnd()
      const twig=Array.from({length:11},(_,ix)=>{
        const q=ix*.1
        return [x+q*l*cos(a)+q*(rnd()-.5)*.24,y+q*l*sin(a)+q*(rnd()-.5)*.21]
      })
      paint(twig,alpha*.67,.51)
    }
    paint(points,alpha,w)
  }
  for(const {p:o,size,on,off} of poles)if(p>=on&&p<=off)glow(o[0],y0+o[1]-z*o[2],size*1.83,.77)
  for(const {point:[x,y,d],at,power:w} of hits){
    const a=(p-at)*r.duration
    if(a>=0&&a<.87)glow(x,y0+y-z*d,w*(.41+4*a),1.-a/.87)
  }
}
