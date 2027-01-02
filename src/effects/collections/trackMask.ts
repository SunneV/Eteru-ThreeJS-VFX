import {drawTrackForm} from './trackForms.js'

// The relief shader samples the clear BA border, including outside a print.
// Leave the two end rows clear explicitly. Inside them retain the original
// linear stencil, including the seam between successive scanlines.
export function encodeTrackMask(dist,press,N){
  const bytes=new Uint8Array(N*N*4),edge=[],core=[]
  for(let i=0;i<N*N;i++){
    const col=i%N,row=Math.floor(i/N),d=dist[i]
    bytes[4*i]=Math.round(255*Math.min(1,Math.max(0,.5+d*5.8)))
    bytes[4*i+1]=Math.round(255*press[i])
    if(row>0&&row<N-1){
      const dx=dist[i+1]-dist[i-1],dy=dist[i+N]-dist[i-N]
      const len=Math.hypot(dx,dy)+.0001
      bytes[4*i+2]=Math.round(255*(.5+.5*dx/len))
      bytes[4*i+3]=Math.round(255*(.5+.5*dy/len))
    }
    if(d<=0)continue
    const x=(col+.5)/N-.5,y=(row+.5)/N-.5
    if(d<.005)edge.push([x,y])
    if(d>.003)core.push([x,y])
  }
  return {bytes,edge,core}
}

const {min,max,sin,cos,hypot}=Math
export const maskSize=192
const defaultStyle:{tip?:number,pressure?:number,cut?:boolean,count?:number,taper?:number}={}

// Compose a signed distance field for the whole print. Bounds and pressure
// are resolved once per primitive, outside the per-pixel loop.
export function trackMask(form){
  const N=maskSize
  const dist=new Float32Array(N*N).fill(-2),press=new Float32Array(N*N)
  function mark({x0,y0,x1,y1},distance,{pressure=1,cut=false}){
    const ext=.085
    const xL=max(0,Math.floor((x0+.5-ext)*N)),xR=min(N,Math.ceil((x1+.5+ext)*N))
    const yL=max(0,Math.floor((y0+.5-ext)*N)),yR=min(N,Math.ceil((y1+.5+ext)*N))
    for(let j=yL;j<yR;j++) for(let i=xL;i<xR;i++){
      const idx=j*N+i
      const d=distance((i+.5)/N-.5,(j+.5)/N-.5)
      if(cut)dist[idx]=min(dist[idx],-d)
      else if(d>dist[idx]){dist[idx]=d;press[idx]=pressure}
    }
  }
  function oval(cx,cy,rx,ry,angle=0,style=defaultStyle){
    const s=sin(angle),c=cos(angle),radius=max(rx,ry)
    mark({x0:cx-radius,y0:cy-radius,x1:cx+radius,y1:cy+radius},(x,y)=>{
      x-=cx;y-=cy
      return (1-hypot((x*c+y*s)/rx,(y*c-x*s)/ry))*min(rx,ry)
    },style)
  }
  function bar(x0,y0,x1,y1,width,style=defaultStyle){
    const tip=style.tip??width
    const dx=x1-x0,dy=y1-y0,scale=1/(dx*dx+dy*dy+.0000001),radius=max(width,tip)
    const bounds={x0:min(x0,x1)-radius,y0:min(y0,y1)-radius,x1:max(x0,x1)+radius,y1:max(y0,y1)+radius}
    mark(bounds,(x,y)=>{
      const t=min(1,max(0,((x-x0)*dx+(y-y0)*dy)*scale))
      return width+(tip-width)*t-hypot(x-x0-t*dx,y-y0-t*dy)
    },style)
  }
  const groove=(x0,y0,x1,y1,width=.009)=>bar(x0,y0,x1,y1,width,{cut:true})
  const claw=(x,y,side=0,len=.09,width=.019)=>{
    bar(x,y,x+side*.37,y+len*.6,width,{tip:width*.64})
    bar(x+side*.37,y+len*.6,x+side,y+len,width*.64,{tip:.002})
  }
  function chain(x0,y0,x1,y1,width,{count=3,taper=.74}=defaultStyle){
    const dx=x1-x0,dy=y1-y0,length=hypot(dx,dy)
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+.92)/count
      const radius=width*(1-(1-taper)*a)
      const inset=radius/length
      bar(x0+dx*(a+inset),y0+dy*(a+inset),x0+dx*(b-inset),y0+dy*(b-inset),radius,{tip:radius*.85})
    }
  }
  drawTrackForm(form,{oval,bar,groove,claw,chain})
  return encodeTrackMask(dist,press,N)
}
