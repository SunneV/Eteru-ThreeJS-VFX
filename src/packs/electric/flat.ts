import {variantId} from './catalog.js'
import {lcg} from '../../core/rng.js'
import {circuit} from './circuit.js'
const {cos,sin,PI,min,max,floor}=Math,tau=2*PI
const clip=t=>Math.max(0,Math.min(1,t))
const mix=(x,y,p)=>x+(y-x)*p
const circuits=new Map()
const knownVariants=new Set(Object.values(variantId))
function wiring(variant){
  if(circuits.has(variant))return circuits.get(variant)
  const prepared=circuit(variant)
  if(knownVariants.has(variant))circuits.set(variant,prepared)
  return prepared
}

// This simplified projection is used only if WebGL2 is not available.
// Use the same contacts and conductor timings as the GPU scene.
export function drawElectric(ctx,r,t,wx=0,wz=0){
  const k=r.variant,{paths,poles,hits}=wiring(k)
  const p=r.loop?(t/r.duration)%1:clip(t/r.duration),[dark,tint,hot]=r.colors
  const level=r.lod|0,detail=[1,.72,.51,.28][level]
  const z=k===variantId.lichtenberg||k===variantId.pulse?.49:.19
  const y0=k===variantId.lichtenberg||k===variantId.pulse?1.57:0
  const rnd=lcg((r.seed??r.id)+floor(p*r.duration*10))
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
    if(points.length)ctx.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    stroke(dark,.21,.16,brightness,w)
    stroke(tint,.091,.41,brightness,w)
    stroke(hot,.023,.95,brightness,w)
  }
  function stroke(color,width,luma,brightness,scale){
    ctx.globalAlpha=clip(brightness*luma*power);ctx.lineWidth=width*scale*(r.width??1)
    ctx.strokeStyle=color;ctx.stroke()
  }
  if(k===variantId.ladder)for(const d of [-1,1])paint([d*.47,.05,d*2.22,5.25],.46,1.31)
  if(k===variantId.tesla)paint([-.21,.04,-.21,3.44,.21,3.44,.21,.04],.71,1.64)
  const steps=Math.ceil(78*detail),branches=Math.round((r.branches??7)*detail/paths.length)
  const points=new Float64Array(2*(steps+1)),twig=new Float64Array(22)
  for(const {a,b,from,to,off,m,i,n,w} of paths){
    if(p<from||p>=off)continue
    const f=to===from?1:clip((p-from)/(to-from))
    const alpha=off===1?1:1-clip((p-to)/(off-to))**3
    const angle=tau*(p+i/n)
    const radius=m===4?2.38:m===6?4.15*(1.-Math.exp(-5.8*(p-.36)))*(1.-i*.12):0
    for(let j=0;j<=steps;j++){
      const u=f*j/steps,h=4.*u*(1-u)
      let x=mix(a[0],b[0],u),y=mix(a[1],b[1],u),d=mix(a[2],b[2],u)
      if(m===1)x+=1.17*h*cos(angle+tau*u*1.52)
      if(m===2){x=1.8*cos(angle+u*tau);y=2.65+1.61*sin(tau*u+i*1.6)}
      if(m===3){x=1.21*cos(angle+u*2.83);y=.14+u*4.68}
      if(m===4||m===6){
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
      points[j*2]=x;points[j*2+1]=y+y0-z*(d+.034*wz*h)
    }
    for(let j=0;j<branches;j++){
      const start=2*floor((.15+rnd()*.69)*steps),x=points[start],y=points[start+1]
      const a=tau*rnd(),l=.27+1.19*rnd(),dx=cos(a),dy=sin(a)
      for(let ix=0;ix<=10;ix++){
        const q=ix*.1
        twig[ix*2]=x+q*l*dx+q*(rnd()-.5)*.24
        twig[ix*2+1]=y+q*l*dy+q*(rnd()-.5)*.21
      }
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
