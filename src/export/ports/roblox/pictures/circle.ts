import {blend,cell,held,lattice,mix,painted,plates,plus,smooth,strata,times} from './noise.js'

// The circle of the summoning and the crater, as the forms draw them on the
// ground. RIM is the radius of the circle in its picture, REACH the metres from
// the middle of the crater to the edge of its own.
export const RIM=1/1.34,REACH=6.2
function stroke(x,y,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,u=held(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))
  return Math.hypot(x-ax-dx*u,y-ay-dy*u)
}
// The same signs as `glyph` in formKit/glsl.js, of other dice.
function glyph(x,y,id){
  const a=cell(id,3,1),b=cell(id,7,2),c=cell(id,1,5),e=cell(id,9,8),p=.5*(a-.5),side=a>.5?1:-1
  let d=stroke(x,y,p,-.72,p+.3*(b-.5),.72)
  d=Math.min(d,stroke(x,y,p,.62-.5*b,p+side*.55,.72*(c-.35)))
  if(c>.35)d=Math.min(d,stroke(x,y,p+side*.55,.72*(c-.35),p+side*.12,-.6*e))
  if(e>.3){const ox=x-p+side*.3,oy=y+.3-.7*e;d=Math.min(d,Math.max(Math.abs(Math.hypot(ox,oy)-.26),side*ox-.2*b))}
  if(b>.62)d=Math.min(d,stroke(x,y,-.42,-.72+.3*c,.42,-.72+.2*a))
  return d
}
export function seal({size,signs,star:[points,skip],pattern,deep,body,glow}){
  const fine=2.4/size/RIM,ink=(d,w)=>smooth(w+fine,w-fine,Math.abs(d)),id=Math.floor(pattern)*31
  const corners=Array.from({length:points},(_,i)=>[i,i+skip].flatMap(k=>[Math.cos(k/points*2*Math.PI)*.74,Math.sin(k/points*2*Math.PI)*.74]))
  const coal=blend(deep,body,.55),pale=blend(body,glow,.7)
  return painted(size,size,(a,b)=>{
    const x=(a*2-1)/RIM,y=(1-b*2)/RIM,r=Math.hypot(x,y)
    if(r>1.33)return null
    const turn=Math.atan2(y,x)/6.2832,rim=Math.min(Math.abs(r-1),Math.abs(r-.74)),i=Math.floor(turn*signs+.5),w=i/signs*6.2832,ux=Math.cos(w),uy=Math.sin(w)
    const qx=(y*ux-x*uy)/.1,qy=(x*ux+y*uy-.87)/.1,d=Math.max(Math.abs(qx),Math.abs(qy))<1.6?glyph(qx,qy,id+(i+signs)%signs)*.1:.2
    let inner=9
    for(const c of corners)inner=Math.min(inner,stroke(x,y,...c as [number,number,number,number]))
    const u=turn*signs*2,dash=Math.abs(r-1.09)+.03*smooth(.35,.42,Math.abs(u-Math.floor(u)-.5))
    const line=Math.max(ink(rim,.010),ink(inner,.008),ink(dash,.012),ink(d,.015)),halo=Math.exp(-26*Math.min(rim,inner))*.5+Math.exp(-16*d)
    const live=.55+.9*strata(x*8.7,y*8.7,pattern),light=line*1.3+halo*.75*live,bed=.34*smooth(1.25,.4,r)*(.4+strata(x*4.4,y*4.4,pattern+5))
    const cover=held(line+halo*.62*live+bed)*smooth(1.32,1.1,r)
    if(cover<.004)return null
    // Light on coal: what is no line is dark ground that glows a little.
    return [...plus(times(blend(coal,pale,Math.min(1,line+.25*live*halo)),Math.min(1.25,light/Math.max(.35,cover))),coal,.05*live),cover]
  })
}
export function crater({size,pattern,deep,body,glow}){
  const warm=blend(blend(deep,body,.55),glow,.3),pale=blend(body,glow,.45)
  return painted(size,size,(a,b)=>{
    const x=(a*2-1)*REACH,y=(1-b*2)*REACH,r=Math.hypot(x,y)
    if(r>REACH)return null
    const n=strata(x*1.3,y*1.3,pattern),cx=x/r,cy=y/r,ray=lattice(cx*4,cy*4,pattern)+.4*lattice(cx*11,cy*11,r*.6)
    const [near,next]=plates(x*1.05+.3*n,y*1.05+.3*n,pattern+.3*n),gap=next-near
    const reach=smooth(6.3,3.3,r)*smooth(6,2.2,r+1.8*(ray-.7)),wide=.13*(1.3-r/6),crack=smooth(wide,0,gap)*reach,aura=Math.exp(-gap*7)*reach
    const soot=smooth(5.9,1.6,r+2.2*(ray-.7)),pool=Math.exp(-r*r/3.4)
    let col=blend([.012,.009,.008],[.034,.023,.018],n)
    col=plus(plus(col,warm,crack*2.1*Math.exp(-.1*r)+.28*aura),pale,pool*1.1*(.4+n))
    const cover=held(Math.max(soot*(.6+.4*n),crack,pool))*smooth(REACH,REACH*.9,r)
    return cover<.004?null:[...col,mix(0,.97,cover)]
  })
}
