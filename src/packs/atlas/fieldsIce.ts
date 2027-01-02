import {tau,sat,ease,seal,sparks} from './fieldsMotifs.js'
const {cos,sin,PI,max,min,abs}=Math

export function vault(f,t){
  const rows=f.variant?5+Math.floor(6*f.rand(17)):7
  const h=.19+1.84*ease(t*3.1)
  seal(f,t,2.1)
  f.fog(0,.01,0,1.9,h,1.9,1,.54,3)
  for(let j=0;j<rows;j++){
    const a=1.48*j/rows,y=.08+h*sin(a),r=1.88*cos(a)
    const n=28-Math.floor(j*21/rows)
    for(let i=0;i<n;i++){
      const b=tau*i/n+t*(j%2?1:-1)*.52
      const w=r*2.7/n,c=cos(b),s=sin(b)
      const glow=.5+.4*cos(i*13+t*12-j*.6)
      f.gem(r*c,y,r*s,.018,.089,w,1,glow,0,-b,a,'box')
      if(i%3===0)f.line(r*c-w*s,y,r*s+w*c,r*c+w*s,y,r*s-w*c,.012,2,glow)
    }
  }
}

export function mantle(f,t){
  const r=1.62*(.9+.1*ease(t*8)),y=1.64
  f.fog(0,y,0,r,r,r,1,.69,3)
  for(let i=-1;i<=1;i++){
    const angle=i*.7
    f.ring(0,y+r*sin(angle),0,r*cos(angle),.013,1,.84)
    const b=t*6+4*i
    f.fog(r*cos(angle)*cos(b),y+r*sin(angle),r*cos(angle)*sin(b),.23,.23,.23,2,.86)
  }
  f.ring(0,y,0,r,.01,2,.5,1.4,t*4)
  let x=0,h=y,z=r
  for(let i=1;i<=160;i++){
    const a=tau*i/160,s=sin(a*14),pulse=max(0,cos(a*3-14*t))**7
    const u=.29*pulse*s,radius=r*cos(u)
    const X=radius*sin(a),Y=y+r*sin(u),Z=radius*cos(a)
    f.line(x,h,z,X,Y,Z,.015,2,.92)
    x=X;h=Y;z=Z
  }
  sparks(f,t,1.38,2.81,31)
}

// Across each row, plate normals turn independently along the shield.
export function plates(f,t,scale,breakup,fold,curve=1){
  const n=3
  for(let j=-1;j<=1;j++){
    const side=j!==0
    for(let i=-n;i<=(side?n-1:n);i++){
      const slot=(j+1)*9+i+n,a=(i+(side ? .5 : 0))*.419*curve
      const u=ease((t-.015*abs(i)-.023*(j+1))*6)
      const k=u*(fold?1-ease((t-.76-abs(i)*.02)*6):1)
      if(!k)continue
      const w=.448*scale*k
      const r=1.94*scale/curve+breakup*f.rand(slot)
      const x=r*sin(a),y=1.54+j*.76*scale+(1-k)*.94+breakup*(1-3.1*breakup)
      const z=scale*(1.94-1.94*cos(a))/curve-breakup*f.rand(slot+39)
      const rot=a+(1-k)*1.7+breakup*6
      const alpha=k*(1-breakup)
      const glint=.5+.5*cos(t*13-a*3+j*.9)
      f.gem(x,y,z,w,w*1.06,w*.37,1,alpha,0,-rot,0,'crystal')
      f.gem(x-.135*scale*sin(rot),y,z+.135*scale*cos(rot),w*.69,w*.73,w*.11,2,alpha*(.22+.24*glint),0,-rot,0,'crystal')
      f.fog(x,y,z,w*1.28,w*1.28,w,1,alpha*.43)
      for(let edge=0;edge<6;edge++){
        const b=edge*PI/3+PI/2,s=w*cos(b),v=w*sin(b)
        const X=x+cos(rot)*s-.07*sin(rot),Z=z+sin(rot)*s+.07*cos(rot)
        f.fog(X,y+v,Z,.076,.084,.076,2,.61*glint*alpha)
      }
    }
  }
}

export function rampart(f,t){
  f.fog(0,1.54,.48,1.88,1.36,.62,1,.33,1)
  plates(f,t,1.09,0,true)
  f.ring(0,.18,2.11,2.11,.014,2,.84,0,0,0,-PI+.16,PI-.32)
}

export function parry(f,t){
  const q=sat((t-.46)*2.5),p=ease(t/.46),h=1.51
  // Tighten the arc without opening gaps between adjacent plates.
  const rim=f.variant?(f.variant.width+f.variant.height)*.5:1
  const curve=f.variant?.depth??1
  plates(f,t,.65*rim,0,true,.55+.45*curve)
  f.fog(0,h,.28,1.15,.84,.59,1,.27+.57*(1-q))
  if(t<.46){
    f.line(-2.44+2.42*p,h+.45*(1-p),2.6-2.36*p,-1.66+1.66*p,h,1.91-1.71*p,.05,2)
    return
  }
  const pairs=f.variant?5+Math.floor(f.rand(57)*5):7
  for(let i=0;i<2*pairs;i++){
    const a=i*PI/pairs+.1+(f.variant?.spin??0),w=i%pairs===0?2.22*rim:.58+.42*f.rand(i)
    let x=0,y=h
    for(let j=1;j<=7;j++){
      const k=j/7,X=k*w*cos(a),Y=h+k*w*sin(a)
      f.line(x,y,.42,X,Y,.42,.046*(1-.89*k),2,(1-q)**4*(1-.54*k))
      x=X;y=Y
    }
  }
  f.fog(0,h,.36,.79,.79,.79,2,.81*(1-q)**3)
  const n=f.count(69)
  for(let i=0;i<n;i++){
    const travel=q*(.36+1.47*f.rand(i)),a=i*2.4
    const x=travel*cos(a),y=travel*sin(a)-q*q,z=travel*f.rand(i+78)
    f.line(x,h+y,z+.34,x*1.12,h+1.12*y,z*1.12+.34,.017,2,1-q)
  }
}

function splinters(f,p,x,y,z,n){
  for(let i=0;i<n;i++){
    const r=p*(.47+f.rand(i+39)*1.24),a=i*2.4+x
    const h=max(.04,y*(1-p)+sin(PI*p)*f.rand(i+14)*1.52)
    const w=.024+.046*f.rand(i)
    f.gem(x+r*cos(a),h,z+r*sin(a),w,w*3.25,w,i%2+1,1-p,a+9*p,i,5*p)
  }
}

export function buckler(f,t){
  const rim=f.variant?.width??1,teeth=f.variant?18+Math.floor(13*f.rand(42)):24
  const p=sat((t-.66)/.34),r=(.61+.88*ease(t*4))*rim
  f.fog(0,1.51,0,r,r,r,1,.81*(1-p),3)
  f.fog(0,.21,0,1.87,.37+.6*p,1.35,2,.48,1)
  plates(f,t,.86*rim,p,false)
  for(let i=0;i<teeth;i++){
    const a=tau*i/teeth+(f.variant?.spin??0),d=r+.11
    f.gem(d*cos(a),1.53+d*sin(a)-p*p*3,p*cos(i*4),.15,.26+.36*f.rand(i),.18,2,1-p,p*7,0,a-1.57)
  }
  if(p>0)splinters(f,p,0,1.53,.1,81)
}

function spire(f,x,z,a,h,w,u,p){
  const size=(1-p)*ease(u)
  f.fog(x,.15,z,.76,.53,.7,2,.41,1)
  if(size>0){
    const y=h*size
    f.gem(x,.71*y,z,w*size,y,w*.76*size,1,.98,.14*sin(a),0,-.27*cos(a))
    f.gem(x,.71*y,z+.09,w*.54*size,y*.91,w*.49*size,2,.64,.14*sin(a),0,-.27*cos(a))
    f.fog(x,.47*y,z,w*1.38,y*.86,w*1.38,1,.51)
  }
  if(p>0&&p<1)splinters(f,p,x,.88*h,z,13)
}

export function glacier(f,t){
  for(let i=0;i<18;i++){
    const a=i*2.4,d=1.71*(i/18)**.6,p=sat((t-.61-.04*d)*3.4)
    spire(f,d*cos(a),d*sin(a),a,(2.21-.89*d)*(.67+.34*f.rand(i)),.31+.17*f.rand(i+5),4.6*t-d*.44,p)
  }
}

export function march(f,t){
  for(let i=0;i<17;i++){
    const u=i/16,x=(u-.5)*4.63,z=.48*sin(6*u)+.33*sin(i*8),b=t-u*.52
    spire(f,x,z,.41,1.82-.89*u,.31,b*8,sat((b-.32)*5.7))
  }
}

export function door(f,t){
  const u=ease(t*4)*(1-ease((t-.77)*4.3)),r=.17+1.24*u,y=1.65
  f.fog(0,y,-.55,r,r,1.32,0,.92,1)
  f.fog(0,y,-.18,r*.82,r*.82,.87,1,.61)
  for(let j=0;j<6;j++){
    const p=(j/6+t*1.8)%1
    f.ring(0,y,-1.52*p,r*(1-p*.71),.012,1,1-p,PI/2,0,0,t*3+j,4.7)
  }
  for(let i=0;i<24;i++){
    const a=tau*i/24+t*.44,b=ease((t-i*.009)*9)*u
    const d=r+.16+.78*(1-b)
    f.gem(d*cos(a),y+d*sin(a),0,.136,.172,.17,i%3?1:2,b,0,1.57*(1-b),a,'box')
    f.gem(r*cos(a),y+r*sin(a),.12,.06,.076,.08,2,b,0,t*3,a)
  }
  const n=f.count(110)
  for(let i=0;i<n;i++){
    const p=(f.rand(i)+1.4*t)%1,a=7*p+i,d=r*p
    f.gem(d*cos(a),y+d*sin(a),-1+p*1.54,.017,.024,.044,2,4*p*(1-p))
  }
}
