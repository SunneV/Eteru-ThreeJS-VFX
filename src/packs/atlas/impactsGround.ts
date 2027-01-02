import {billows,embers} from './impactsHeat.js'
import {tau,turn,remap,sat,rise,life,ripple,cracks,debris,cloud,fork} from './impactsKit.js'
const {cos,sin,PI,max}=Math

function bell(f,t,{hit}){
  const u=remap(t,hit),r=.21+.44*sat(t/hit)+rise(2*u)
  f.fog(0,.84+.49*u,0,r,r,r,2,.97*(1-u),2)
  f.fog(0,.84+.49*u,0,r,r,r,1,.6*(1-u),3)
  if(!u)return
  ripple(f,u)
  cloud(f,u,.18,1,'#674743')
  billows(f,u,0,.16,0,1.56,41)
  embers(f,u,0,.09,0,2.11)
  for(let i=0;i<15;i++){
    const b=turn*i,d=.88*rise(u),h=.51+u*(.68+1.31*f.rand(i))
    f.fog(d*cos(b),h,d*sin(b),.66,.84,.66,'#553e3b',rise(u),1)
  }
  debris(f,u,111)
}

function urchin(f,t,{hit}){
  const u=remap(t,hit),r=.2+.49*sat(t/hit)-.48*u
  f.fog(0,.34,0,r,r,r,2,1)
  f.fog(0,.09,0,1.64,.21,1.64,1,.73,3)
  if(!u)return
  for(let i=0;i<16;i++){
    const b=turn*i,d=rise(u*2.7)*(1.13+1.46*f.rand(i)),y=.41+rise(2*u)*2.56*f.rand(i+32)
    const a=life(u)*sat(1.48-u-.74*f.rand(i+Math.floor(t*27)))
    fork(f,t,0,.29,0,d*cos(b),y,d*sin(b),i%2?1:2,.036,a,i)
    f.fog(d*cos(b),y,d*sin(b),.23,.23,.23,1,a)
  }
  ripple(f,u,2.27)
  debris(f,u,63,0,.17,0,.76,'crystal',2)
}

// Two arrivals per stone: the initial pressure front and the smaller
// rebound. The larger blocks sit closer to the fracture than the grit.
function liftedStone(f,u){
  const n=f.count(188)
  for(let i=0;i<n;i++){
    const b=i*turn,d=.29+1.66*f.rand(i+251)
    const v=(u-.073*d)/(.46+.32*f.rand(i+637))
    if(v<=0)continue
    const big=i%5===0,w=big?.12+.096*f.rand(i):.019+.061*f.rand(i)
    const speed=.87+.67*f.rand(i+141)
    const r=d+speed*rise(v*.54)
    const bounce=sat((v-1)*3.11)
    const lift=4*max(0,v*(1-v))+.58*bounce*(1-bounce)
    const y=.38*w+lift*(big?.73:1.04)*(1.12+1.81*f.rand(i+541))
    const x=r*cos(b),z=r*sin(b),roll=turn*i+rise(v*.75)*speed*10
    const gain=sat(16*v)*sat((1-u)*4)
    f.gem(x,y,z,w,w*.73,w*1.41,big?'#745042':i%3?0:1,gain,roll,b,roll*.5,'rock')
    if(v<1)f.line(x,y,z,x-.076*cos(b),y-.33*(1-2*v),z-.076*sin(b),
      big?.021:.008,i%3?1:2,life(v)*.77)
    if(i%11===0&&v<1)f.fog(x,y-.23,z,.19,.53,.19,1,life(v)*.51,1)
  }
}

function tremor(f,t,{hit}){
  const u=remap(t,hit),load=sat(t/hit)
  const front=.45+2.55*rise(u*1.42),strength=sat(11*u)*sat((1-u)*2.1)
  // Pull the first gravel inward, then unseat a jagged circular rim.
  const source=1.65-1.21*load+.92*rise(u*3)
  f.fog(0,.14,0,source,.35+.28*load,source,1,.65*(1-u),1)
  f.fog(0,.17,0,.62+u,1.56*life(2*u)+.2,.62+u,2,1.18*life(u*1.86))
  for(let i=0;i<32;i++){
    const b=tau*i/32,dx=cos(b),dz=sin(b)
    const pulse=sin(21*t+i),d=source*(.86+.25*f.rand(i))
    const h=.063+load*.1*(1+pulse)*(1-u)+life(u*1.4)*(.16+.39*f.rand(i+22))
    const w=.08+.21*load
    f.gem(d*dx,h*.36,d*dz,w,h,.17,i%3?'#765449':'#b08053',1-u*u,.47*load,-b,.43*pulse,'rock')
    f.fog(d*dx,.09,d*dz,.32,.14,.32,1,.41*(1-u),1)
  }
  if(!u)return
  ripple(f,u*1.57,3.32)
  ripple(f,(u-.098)*1.48,2.64,0,0,1)
  cracks(f,u,16,0,0,1.15)
  liftedStone(f,u)
  for(let i=0;i<36;i++){
    const b=tau*i/36,d=front*(.94+.08*f.rand(i))
    const roll=8*u+i*turn,dx=cos(b),dz=sin(b)
    const width=.39+.46*f.rand(i+63)
    const h=(.42+.83*f.rand(i+86))*sin(u*PI)
    // The advancing wall curls back over itself and leaves a low dust skirt.
    for(let k=0;k<4;k++){
      const a=roll+k*PI*.5,r=d-.21+.36*cos(a)
      const y=.16+h*(.6+.48*sin(a))
      const color=k===0?0:k===1?1:k===2?'#e4bc88':'#865841'
      f.fog(r*dx,y,r*dz,width,width*(.76+.46*u),width,color,.88*strength,1)
    }
    f.fog(d*dx,.13,d*dz,.74,.27,.74,2,.61*strength,1)
    const mean=d*(1.17+.12*f.rand(i+42))
    f.line(dx*d,.12,dz*d,dx*mean,.16+.49*f.rand(i+43),dz*mean,.013,2,strength*.76)
  }
}

function orchard(f,t,{hit}){
  const u=remap(t,hit),g=rise(t/hit),a=sat(1-u*5)
  f.fog(0,.2,0,1.75,.49,1.75,1,.85,1)
  for(let i=0;i<11;i++){
    const b=i*turn,d=.15+.092*i,X=d*cos(b),Z=d*sin(b)
    const h=(1.74+1.38*f.rand(i))*g,r=.25+.18*f.rand(i+50)
    f.gem(X,h*.47,Z,r,h*.61,r,i%3?1:2,a,.33*Z,b*.13,-.31*X)
    f.fog(X,h*.49,Z,r*1.72,h*.61,r*1.72,2,.65*a)
    if(t<hit)fork(f,t,X,.04,Z,X+.32*X,h*g,Z+.32*Z,3,.019,g,i)
  }
  if(!u)return
  cloud(f,u,.17,.81,2)
  ripple(f,u)
  const n=f.count(129)
  for(let i=0;i<n;i++){
    const b=i*turn,d=(.16+f.rand(i+17))*(1+u*1.24),r=.05+.096*f.rand(i)
    const h=max(.05,(.4+1.43*f.rand(i+49))*(1-u)+u*(7*f.rand(i+106)-6*u))
    f.gem(d*cos(b),h,d*sin(b),r,r*2.34,r,i%3?1:2,1-u*u,t*8,b,t*11)
  }
}

function fan(f,t,{hit}){
  const u=remap(t,hit)
  const growth=rise(t/hit)
  embers(f,u,0,.23,0,2.39)
  for(let i=0;i<5;i++){
    const b=(i-2)*.49,d=.52+rise(u)*2.11
    billows(f,u,d*sin(b),.21,d*cos(b)-1.42,.84,14)
  }
  for(let i=0;i<24;i++){
    const b=(i/23-.5)*2.23,d=.51+rise(u)*2.28
    const h=(.61+1.31*growth)*(.61+.45*f.rand(i))*(1-u*u)
    const x=d*sin(b),z=d*cos(b)-1.21
    f.fog(x,h*.47,z,.43,h,.52,i%3?1:2,.86,2,.58*u,0,-.47*b)
    f.fog(x,h*.18,z,.39,.39,.52,1,.74,1)
    if(i%4===0)debris(f,u,15,x,h*.69,z,.58,'crystal',2)
  }
}

// An overturning cross-section travels from the left shoulder to the right.
// Its lip runs ahead of the base and curls back down to the shoal.
const breakerFront=(s,t)=>-1.42+3.03*t-.89*s-.31*s*s+.093*sin(7*s-8*t)
const breakerHeight=(s,t,hit)=>{
  const phase=t-.072*s
  const shoulder=(1-.59*s*s)*(.96+.085*sin(s*9-9*t)+.049*cos(s*16+8*t))
  const build=rise(phase/.44)
  const spent=rise((phase-hit+.04)/.48)
  return .11+1.53*shoulder*build*(1-spent)
}
const lipAngle=(s,t,hit)=>{
  const a=sat((t-hit+.43-s*.072)/.45)
  return -.24+4.72*a*a*(3-2*a)
}

function surf(f,t,hit){
  // Spray departs from the actual lip position at birth, then falls
  // independently. The final splash originates at the advancing wash.
  const n=f.count(225)
  for(let i=0;i<n;i++){
    const s=f.rand(i+73)*2-1,burst=i%3===0
    const birth=(burst?hit+.085*f.rand(i):.14+.45*f.rand(i))+.072*s
    const v=(t-birth)/(.18+.21*f.rand(i+501))
    if(v<=0||v>=1)continue
    const r=breakerHeight(s,birth,hit),a=lipAngle(s,birth,hit)
    const z=breakerFront(s,birth)-r*cos(a)
    const y=.07+r*(1+sin(a))
    const dx=.9*(f.rand(i+566)-.5),dz=.31+f.rand(i+697)*1.13
    const lift=(burst?6:3.72)*(.32+.68*f.rand(i+281))
    const X=s*2.85+dx*v,Z=z+dz*v,Y=y*(1-v*v)+lift*v*(1-v)
    const w=.009+.025*f.rand(i+42)
    f.gem(X,Y,Z,w,w*1.6,w,i%4?2:3,life(v),v*5,s,t*4,'rock')
    if(i%2===0)f.line(X,Y,Z,X-dx*.044,Y-.044*(lift-2*v*(lift+y)),Z-dz*.044,.008,3,life(v)*.82)
  }
}

function breaker(f,t,{hit}){
  const n=28
  for(let i=0;i<n;i++){
    const s=i*2/(n-1)-1,x=s*2.85,z=breakerFront(s,t)
    const r=breakerHeight(s,t,hit),a=lipAngle(s,t,hit)
    const wash=rise((t-hit-.072*s+.04)/.41)
    const alpha=(1-.42*s*s)*sat((1-t)*4)
    // Align each density lobe with the tangent, blue at the trough
    // and increasingly translucent toward the underside of the overhang.
    for(let j=0;j<7;j++){
      const u=j/6,b=-1.36+(a+1.36)*u
      const Y=.08+r*(1+sin(b)),Z=z-r*cos(b)
      const depth=.16+r*(.46-.31*u)
      const along=.25+r*(a+1.36)*.156
      const color=j<2?0:j<4?1:j<6?'#18c7dc':2
      f.fog(x,Y,Z,.39,along,depth,color,alpha*(1.31-.46*u),0,b,0,0)
    }
    const p=z-r*cos(a),h=.08+r*(1+sin(a)),froth=.25+.11*sin(t*24+i*3)
    f.fog(x,h,p,.43,froth,.36+.17*wash,3,.94*alpha,1)
    f.fog(x,.11,z+.13+.62*wash,.41,.19+.53*wash*(1-wash),.66+wash*.38,
      i%3?2:1,alpha*(.24+.65*wash),1)
    // Fine curved streaks follow the water up the face and over the lip.
    for(let k=0;k<2;k++){
      const track=(f.rand(i*2+k)+t*1.91)%1
      let X,Y,Z
      for(let j=0;j<=13;j++){
        const u=j/13,b=-1.36+(a+1.36)*u
        const d=r*.91,pX=x+.058*sin(b*3+t*12+i)+k*.081
        const pY=.08+r+d*sin(b),pZ=z-d*cos(b)
        const weight=sat(1-4*Math.abs(track-u))*life(track)
        if(j)f.line(X,Y,Z,pX,pY,pZ,.008+.01*weight,k?2:'#56d7fa',alpha*(.06+.59*weight)*(1-wash))
        X=pX;Y=pY;Z=pZ
      }
    }
    for(let k=0;k<6;k++){
      const v=(f.rand(i*6+k)+t*2.44)%1
      const q=p+.39*v+.38*wash
      const Y=h+.19*sin(v*PI)-.18*v
      f.line(x,Y,q,x+.024+.105*f.rand(i*7+k),Y+.09*sin(i+v*11),q+.063*cos(t*18+k),.008,3,alpha*life(v)*.55)
    }
  }
  surf(f,t,hit)
}

function rift(f,t,{hit}){
  const u=remap(t,hit),g=rise(t/.68)
  let X=-2.54,Z=0
  for(let i=0;i<26;i++){
    const x=-2.4+i*.203,z=.27*sin(i*.79)+.48*(f.rand(i)-.5)
    const v=sat(13*g-i*.5),h=.17+v*(1-u)*(.64+.82*f.rand(i))
    if(!v)break
    f.line(X,.06,Z,x,.06,z,.063,2,v)
    f.fog(x,h*.31,z,.29,h,.33,1,.98*v,2)
    if(i%2===0)cracks(f,.47*v,4,x,z,.36)
    for(let k=-1;k<=1;k+=2){
      const size=.16+.18*f.rand(i+70)
      f.gem(x,.11+sin(PI*u)*h,z+k*.44,size,size*.84,size,'#392a31',v,2*h,i,k*u,'rock')
    }
    X=x;Z=z
  }
  embers(f,u,0,.03,0,1.82)
  debris(f,u,85,0,.23,0,.91,'crystal',1)
}

export const ground={bell,urchin,tremor,orchard,fan,breaker,rift}
