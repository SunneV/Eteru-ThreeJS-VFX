import * as T from 'three'
import {reliquary} from './reliquary.js'
import {royalPrism} from './royalPrism.js'
import {surfaces} from './surfaces.js'
import {forge} from './forge.js'
import {ornaments} from './ornaments.js'
import {recoil} from './response.js'
import {focusOf,vaultHits} from './score.js'
import {relics} from './relics.js'
import {mechanisms} from './mechanisms.js'
import {arsenal} from './arsenal.js'
import {omens} from './omens.js'
import {monuments} from './monuments.js'
export {vaultCatalog} from './catalog.js'

const scenes=[relics,mechanisms,arsenal,omens,monuments]
const {sin:S,cos:C,abs:A,PI:pi,min,max}=Math,tau=2*pi
export function vault(group,r){
  const hero=[2711,2732,2761,2778].includes(r.id)?reliquary(group,r):r.variant===32?royalPrism(group,r):null
  const k=r.variant??0
  const {uni,detail,steps,globe,corona,capacity,triCap,positions,offset,amount,indices,verts,types,upload}=surfaces(group,r)
  const random=i=>{const x=S(i*118.31+((r.seed??r.id)%104729)*.07887)*43758.5453;return x-Math.floor(x)}
  const seed=random(0)*tau
  const alternate=r.seed!=null&&r.seed!==r.id
  // Preserve the contact point in time. Variants change the angle of approach
  // and the speed on either side of the impact without changing the motif.
  const bias=alternate?(random(51)-.5)*.51:0
  group.rotation.y=alternate?(random(91)-.5)*.74:0
  uni.grain.value=seed
  let m=0,q=0,t=0,h=0,wx=0,wz=0
  const u=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const sub=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
  const polar=(p,R,a,z=0)=>sub(p,R*C(a),R*S(a),z)
  const hor=(p,R,a,y=0)=>sub(p,R*C(a),y,R*S(a))
  const lerp=(p,b,x)=>[p[0]+(b[0]-p[0])*x,p[1]+(b[1]-p[1])*x,p[2]+(b[2]-p[2])*x]
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i,i/n)}
  const sides=fn=>{fn(-1);fn(1)}
  const o=[0,2.52,0],floor=[0,.065,0]
  function stroke(n,w,f,fn,taper=0){
    if(A(f)<.002||w<=.00001)return
    if(m+n+2>=capacity)throw Error('Vault stroke budget exceeded: '+k)
    let a=fn(0),p=a
    for(let i=0;i<=n;i++){
      const b=i===n?p:fn((i+1)/n),j=m*6,l=m*8,s=i/n
      const scale=w*(1-taper+taper*4*s*(1-s))
      for(let d=0;d<2;d++){
        const sign=d?1:-1,z=j+d*3,x=l+d*4
        positions[z]=p[0];positions[z+1]=p[1];positions[z+2]=p[2]
        offset[z]=b[0]-a[0];offset[z+1]=b[1]-a[1];offset[z+2]=b[2]-a[2]
        amount[x]=sign;amount[x+1]=sign*scale;amount[x+2]=s;amount[x+3]=f
      }
      if(i<n){
        const id=m*6,c=m*2
        indices[id]=c;indices[id+1]=c+1;indices[id+2]=c+2;indices[id+3]=c+2;indices[id+4]=c+1;indices[id+5]=c+3
      }else indices.fill(2*m,m*6,m*6+6)
      m++;a=p;p=b
    }
  }
  const line=(a,b,w=.034,f=.83)=>stroke(1,w,f,v=>v?b:a)
  const arc=(p,R,start=0,len=tau,w=.035,f=.8,tilt=0,taper=0)=>stroke(max(6,Math.ceil(steps*A(len)/tau)),w,f,v=>{
    const a=start+v*len
    return sub(p,R*C(a),R*S(a)*C(tilt),R*S(a)*S(tilt))
  },taper)
  function flare(p,R,b=1){
    stroke(1,R,-b,v=>sub(p,0,(v*2-1)*R))
  }
  function gem(p,R,bright=1){
    flare(p,R*4,.94*bright)
    solid(sub(p,0,-R*1.34),sub(p,0,R*1.34),.013,.018,R,bright)
  }
  function tube(a,b,w0,w1,tone=.7,edges=5,twist=0){
    if(w0+w1<.0002)return
    if(q+edges*6>triCap)throw Error('Vault mesh budget exceeded: '+k)
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)
    if(d<.0001)return
    dx/=d;dy/=d;dz/=d
    const l=Math.hypot(dx,dy)
    const vx=l>.001?-dy/l:1,vy=l>.001?dx/l:0
    const bx=-dz*vy,by=dz*vx,bz=dx*vy-dy*vx
    let x,y,z
    const vert=(p,r,i,j0)=>{
      const j=q*3
      verts[j]=p[0]+r*i;verts[j+1]=p[1]+r*j0;verts[j+2]=p[2]+r*z
      types[2*q]=tone;types[2*q+1]=1;q++
    }
    const section=a=>{const c=C(a),s=S(a);x=vx*c+bx*s;y=vy*c+by*s;z=bz*s}
    for(let i=0;i<edges;i++){
      section(twist+i*tau/edges)
      vert(a,w0,x,y);vert(b,w1,x,y)
      section(twist+(i+1)*tau/edges)
      vert(b,w1,x,y);vert(b,w1,x,y);vert(a,w0,x,y)
      section(twist+i*tau/edges);vert(a,w0,x,y)
    }
  }
  function solid(a,b,wa,wb,width,tone=.7){
    const c=lerp(a,b,.44)
    tube(a,c,wa,width,tone,6,r.loop?t:t*.61);tube(c,b,width,wb,tone*.94,6,r.loop?t:t*.61)
  }
  function spike(a,b,w=.14,v=.76){tube(a,b,w,.001,v,5,t);line(a,b,w*.55,.36)}

  function tri(a,b,c,tone){
    if(q+3>triCap)throw Error('Vault mesh budget exceeded: '+k)
    for(const p of [a,b,c]){
      verts.set(p,q*3);types[q*2]=tone;types[q*2+1]=1;q++
    }
  }
  const kit={uni,corona,detail,steps,random,seed,k,sub,polar,hor,lerp,each,sides,o,floor,stroke,line,arc,flare,gem,tube,spike,solid,tri,globe,u}
  Object.assign(kit,forge(kit))
  Object.assign(kit,ornaments(kit))
  const {plate,hoop,leaf,rail,ribbon,crystal,bloom}=kit
  const ring=(p,R,a=0)=>{
    arc(p,R,0,tau,.11,.41,pi/2);arc(p,R*.88,a,5.1,.035,.9,pi/2)
    if(R>.2)hoop(p,.973*R,.026*R,0,tau,pi/2)
  }
  function sword(p,a,R=1){
    const sign=k%3,tw=.25*S(t*1.77+k),cs=C(a),sn=S(a)
    const loc=(x,y,z=0)=>{
      const dx=x*C(tw)-z*S(tw)
      return sub(p,R*(dx*cs-y*sn),R*(dx*sn+y*cs),R*(x*S(tw)+z*C(tw)))
    }
    const scale=sign===2?1.13:sign===1?.93:1
    // A recessed fuller, mirrored flats and ground edges. Each face has
    // independent vertices so the normal at a bevel stays perfectly sharp.
    const section=[[-1,0,.98],[-.76,.66,.63],[-.38,.86,.92],[-.27,.52,.09],[.27,.52,.78],[.38,.86,.36],[.76,.66,.99],[1,0]]
    const body=[[-.95,.148],[-.76,.242],[-.56,.216],[-.49,sign===1?.155:.196],[.97,.153],[1.44,.119],[1.78,0]]
    const write=(pos,polish)=>{
      verts.set(pos,q*3);types[q*2]=-polish;types[q*2+1]=1;q++
    }
    sides(side=>{
      let ring
      for(const [y,width] of body){
        const next=section.map(([x,z])=>loc(x*scale*width,y,z*width*.42*side))
        if(ring)for(let j=0;j<7&&q+6<=triCap;j++){
          const finish=section[j][2]
          write(ring[j],finish);write(next[j],finish);write(next[j+1],finish)
          write(next[j+1],finish);write(ring[j+1],finish);write(ring[j],finish)
        }
        ring=next
      }
      const A=loc(.59*side,-.66),B=loc(.42*side,-.87),D=loc(.29*side,-.92)
      tube(loc(0,-.96),D,.137*R,.102*R,.49,6)
      tube(D,B,.106*R,.071*R,.72,6)
      tube(B,A,.103*R,0,.79,5)
      tube(D,loc(.32*side,-.63),.081*R,.009*R,.82,4)
      tube(B,loc(.51*side,-1.07),.073*R,.001*R,.62,5)
      line(loc(.13*side,-.96,.14),loc(.39*side,-.89,.09),.018*R,.93)
      gem(loc(.41*side,-.86,.079),.044*R,.8)
      for(let j=0;j<4;j++){
        const d=body[j+2],e=body[j+3]
        line(loc(d[1]*scale*side,d[0]),loc(e[1]*scale*side,e[0]),.016*R,.55)
      }
      if(detail)for(let j=0;j<7;j++){
        const y=-1.57+j*.079
        line(loc(-.056,y,.049*side),loc(.056,y+.059,.05*side),R*.012,.57)
      }
    })
    tube(loc(0,-1.69),loc(0,-.96),.065*R,.086*R,-.15,8)
    for(const y of [-1.63,-1.56,-1.15,-1.08])tube(loc(0,y),loc(0,y+.031),.09*R,.09*R,.61,9)
    tube(loc(0,-1.89),loc(0,-1.73),.001*R,.13*R,.55,6)
    tube(loc(0,-1.73),loc(0,-1.62),.13*R,.053*R,.81,6)
    tube(loc(0,-1.16),loc(0,-.92),0,.211*R,.44,6)
    tube(loc(0,-.92),loc(0,-.53),.211*R,.002*R,.68,6)
    gem(loc(0,-1.74,.117),.054*R);gem(loc(0,-.91,.198),.108*R)
    const etched=(x,y)=>loc(x*scale,y,.047-y*.011)
    line(etched(0,.39),loc(0,1.58,.027),.021*R,.6)
    if(detail)for(let j=0;j<6;j++){
      const y=-.52+.148*j,s=j%2?1:-1
      line(etched(0,y),etched(.035*s,y+.047),.015*R,.9)
      line(etched(.035*s,y+.047),etched(0,y+.109),.014*R,.9)
      line(etched(-.033*s,y+.089),etched(.028*s,y+.037),.013*R,.9)
    }
    flare(loc(0,1.78),.32*R,.52+.34*S(t*5.))
  }
  function anchor(p,R){
    tube(sub(p,0,-.8*R),sub(p,0,.78*R),.12*R,.06*R,.68)
    plate(sub(p,0,.4*R),R*.42,.068*R)
    arc(sub(p,0,R),R*.18,0,tau,.056,1)
    sides(i=>{
      const a=sub(p,0,-.76*R),b=sub(p,.64*i*R,-.4*R)
      tube(a,b,.13*R,.06*R,.75)
      spike(sub(b,-.18*R*i,-.07*R),sub(b,.057*i*R,.24*R),.135*R)
    })
  }
  function tablet(p,R,a){
    plate(p,R,.54*R,a,.34)
    for(let i=0;i<5;i++){
      const c=sub(p,-.12*S(a)*(i-2),.12*C(a)*(i-2),.41*R)
      line(polar(c,-R*.78,a),polar(c,R*(.55+.18*S(i)),a),.023)
    }
  }

  const cycle=x=>x-Math.floor(x)
  const low=[0,.41,0],up=[0,4.84,0],left=[-2.32,2.5,0],right=[2.32,2.5,0]
  const pin=(p,R)=>{gem(p,R);line(sub(p,-R*2),sub(p,R*2),R*.14,1.08)}
  const star=(p,R,a)=>each(5,z=>leaf(p,polar(p,R,z+a),R*.164,.08*R,.36,.91))
  const pedestal=(R,y)=>{
    const p=[0,y,0];tube(p,sub(p,0,.19),R,R*.91,.38,16)
    tube(sub(p,0,.19),sub(p,0,.2),R*.91,0,.27,16);ring(sub(p,0,.21),R*.86,t)
  }
  const pivot=focusOf(k),hit=vaultHits[k]
  function pulse(p,R=1.5){
    if(hit)recoil(kit,p,(h-pivot)*r.duration,R,hit[1])
    else{
      uni.spark.value.set(...p)
      const glow=Math.exp(-((h-pivot)**2)*119)
      flare(p,R*(1+glow*.54),glow*1.12)
    }
  }
  const scene=scenes[Math.floor(k/20)]
  Object.assign(kit,{ring,sword,anchor,tablet,pin,star,pedestal,cycle,low,up,left,right,pulse,pivot})
  return (time,windX=0,windZ=0)=>{
    h=r.loop?cycle(time/r.duration):min(1,max(0,time/r.duration))
    t=r.loop?tau*h:time
    wx=windX;wz=windZ
    const life=r.loop?1:u(h,0,.127)*(1-u(h,.825,1))
    uni.life.value=life;uni.now.value=t;uni.phase.value=h;uni.force.value.set(wx,wz)
    uni.spark.value.set(0,2.47,0);uni.strength.value=0;uni.age.value=-1
    m=q=0
    const w=tau*h
    const approach=u(h,pivot*.42,pivot),release=u(h,pivot,min(.94,pivot+.283))
    Object.assign(kit,{t,h,w,v:S(w),z:C(w),wx,wz,
      a:u(h,.025,pivot*.58),b:approach+bias*approach*(1-approach),c:release-bias*release*(1-release),
      d:u(h,.73,.96),lag:h-pivot,kick:h<pivot?0:S((h-pivot)*36)*Math.exp(-12*(h-pivot))})
    if(hero)hero(t,wx,wz,kit)
    else scene(kit)
    upload(m,q)
  }
}
