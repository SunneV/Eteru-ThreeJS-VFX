import {bolt,cracks,ease,halo,sparks,tau} from './flightMotion.js'

const {PI,sin,cos,max}=Math

// A crater throws a crown of cinders. Hot columns stretch up, while the
// outer shock remains low and cools into a ring of smoke.
export function inferno(f,x,y,t,u){
  const front=ease(u*3.4),life=1-u
  cracks(f,x,0,u)
  f.fog(x,y,0,1.32,.37,.98,2,life,2)
  f.ring(x,.08,0,.24+front*1.41,.044*life,1,life)
  for(let i=0;i<14;i++){
    const a=tau*i/14,r=(.32+.94*f.rand(i))*front
    const h=(.63+f.rand(i+19))*sin(PI*(.15+.85*u))
    const X=x+r*cos(a),Z=r*sin(a)
    f.fog(X,.14+u*.57,Z,.43,.32+.44*u,.41,0,life*.7,1)
    f.fog(X,.19+h*.63,Z,.38,h,.32,i%3?1:2,life*.95,2,cos(a)*.41,0,-sin(a)*.38)
    const b=a+u*1.63
    f.ring(x,y,0,.28+r,.016+life*.02,i%2+1,life,b,t*.4,a,PI,1.18)
    f.line(x,.12,0,X,.26+h*1.07,Z,.033*life,2,life)
  }
  sparks(f,x,.55,0,u,87,true)
}

// A falling fan of slivers for the dart, a row of ground eruptions for
// the forged spear. Shards retain momentum from the incoming projectile.
function shatter(f,x,y,u,lance){
  const life=1-u,d=ease(u*4),n=f.count(lance?84:52)
  f.fog(x,y,0,.96,.26,.45,2,life)
  for(let i=0;i<n;i++){
    const a=f.rand(i)*tau,r=d*(.37+f.rand(i+83)*1.21)
    const Y=max(.09,y+r*cos(a)-1.9*u*u),Z=r*sin(a)
    const X=x+d*(.78-2.2*f.rand(i+161))
    const w=.026+.073*f.rand(i+45)
    f.gem(X,Y,Z,w,w*(2.5+i%4),w*.88,i%3,life,a+u*4,u*6,a+u)
    f.line(X,Y,Z,X-.18*(X-x),max(Y*.8,Y-(Y-y)*.34),Z*.83,.009,2,life)
    if(i%4===0)f.fog(X,Y,Z,.37,.21,.28,1,.48*life,1)
  }
  if(!lance)return
  const spread=ease(u*2.7)
  f.ring(x,.04,0,1.61*spread,.035,1,life)
  for(let i=0;i<12;i++){
    const a=i*tau/12,h=(.29+f.rand(i)*.67)*spread
    const X=x+cos(a)*1.18*spread,Z=sin(a)*1.18*spread
    f.gem(X,h,Z,.18,h,.14,i%2+1,life,.44*sin(a),0,-.44*cos(a))
    f.fog(X,.21,Z,.53,.42,.55,2,.81*life,1)
  }
}
export const frost=(f,x,y,t,u)=>shatter(f,x,y,u,false)
export const glacier=(f,x,y,t,u)=>shatter(f,x,y,u,true)

export function rotor(f,x,y,t,u){
  const d=ease(u*3),life=1-u,r=.74+d*.72
  for(let i=0;i<12;i++){
    const a=tau*i/12-t*16+u*3,c=cos(a),s=sin(a)
    const Z=sin(a*3)*d*.63,X=x+r*c,Y=max(.07,y+r*s-.28*u*u)
    f.gem(X,Y,Z,.13,.33,.15,i%2+1,life,2*u,0,a-1.83,'cone')
    f.ring(x,y,Z,r,.046,1,life,PI/2,0,0,-a,.39-.25*d)
    f.fog(X,Y,Z,.23,.49,.21,1,.75*life,1,0,0,a)
    f.line(X,Y,Z,X-.38*c,Y-.38*s,Z*.74,.012,2,life)
  }
  sparks(f,x,y,0,u,34)
}

export function singularity(f,x,y,t,u){
  const life=1-u,d=ease(u*4)*(.4+.6*life)
  f.fog(x,y,0,.41,1.43,.67,0,.97*life,1)
  for(let k=0;k<4;k++){
    const roll=k*.91+t*7
    let px,py,pz
    for(let i=0;i<=26;i++){
      const v=i/26,b=roll+v*3.8,h=sin(v*PI),r=.15+(1.42-.73*v)*d
      const X=x+cos(b)*r-.51*u,Y=y+sin(b)*r,Z=.85*cos(roll)*h
      if(i)f.line(px,py,pz,X,Y,Z,.059*h+.01,k%2+1,life)
      if(i%2===0)f.fog(X,Y,Z,.32,.28,.21,k%2,.89*life,1)
      if(i%3===0)f.gem(X-.28*d,Y,Z+.29,.27,.055,.16,0,life,roll,u,b)
      px=X;py=Y;pz=Z
    }
  }
}

export function runeGate(f,x,y,t,u){
  const life=1-u,r=.32+ease(u*3.7)
  f.fog(x,y,0,r,.96*r,.28,0,.82*life,1)
  for(let k=0;k<3;k++){
    const a=k*tau/3+u*2.6,X=x+r*cos(a),Y=y+r*sin(a),Z=.39*sin(a*2)
    const b=a+tau/3
    f.line(X,Y,Z,x+r*cos(b),y+r*sin(b),.39*sin(2*b),.023,2,life)
    f.gem(X,Y,Z,.14,.41,.19,2,life,t*5,t*12,a)
    f.fog(X,Y,Z,.43,.61,.41,1,.88*life,0,0,0,a)
    f.ring(X,Y,Z,.34,.018,1,life,PI/2,a*.2)
  }
  for(let k=0;k<18;k++){
    const a=k*tau/18-u*2
    f.ring(x,y,.23,r*.78,.014,2,life,PI/2,0,0,a,.23)
    f.gem(x+r*.96*cos(a),y+r*.96*sin(a),-.25,.048,.12,.038,1,life,0,0,a)
  }
  sparks(f,x,y,0,u,32)
}

export function cyclone(f,x,y,t,u){
  const life=1-u
  for(let j=0;j<4;j++){
    let px,py,pz
    for(let i=0;i<=48;i++){
      const v=i/48,a=v*11.3+j*PI/2+t*21
      const r=.18+(.3+ease(u*4))*(1-v*.83)
      const X=x+.51-v*(1.16+1.94*u),Y=y+cos(a)*r,Z=sin(a)*r
      if(i)f.line(px,py,pz,X,Y,Z,.033-v*.026,j%2+1,life)
      if(i%2===0)f.fog(X,Y,Z,.33,.15,.13,1,life*.62,1)
      px=X;py=Y;pz=Z
    }
  }
  f.fog(x-.51,y,0,1.62,.26,.26,2,.62*life)
}

function arcBloom(f,x,y,t,u,gold){
  const life=1-u,d=ease(u*4),r=.26+d*1.14
  f.fog(x,y,0,1.63,.19,.24,2,life)
  f.fog(x,y,0,.26,1.48,.29,1,life)
  if(gold){
    halo(f,x,y,0,r,2,life)
    f.ring(x,y,0,r*.91,.035,1,life,.59)
    f.gem(x-.27,y,0,.91,.14,.14,2,life,u*13)
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8+f.rand(i+83)*.37
    const R=r*(.66+.56*f.rand(i))
    const X=x+R*cos(a)-.27*d,Y=y+R*sin(a),Z=R*(f.rand(i+74)-.5)
    bolt(f,x,y,0,X,Y,Z,t,.19+.27*life,i%3?1:2,i,false,life)
    f.fog(X,Y,Z,.42,.13,.19,1,life*.83,0,0,0,a)
    f.line(X,Y,Z,X+.39*cos(a),Y+.39*sin(a),Z*1.24,.014,2,life)
  }
  sparks(f,x,y,0,u,58)
}
export const lightning=(f,x,y,t,u)=>arcBloom(f,x,y,t,u,false)
export const thunder=(f,x,y,t,u)=>arcBloom(f,x,y,t,u,true)

export function starfall(f,x,y,t,u){
  const life=1-u,d=ease(u*4)
  f.fog(x,y,0,.72,.72,.72,1,life,2)
  for(let i=0;i<16;i++){
    const a=tau*i/16+u*.47,b=i%4===0?1.69:i%2===0?.97:.56
    const X=x+cos(a)*b*d,Y=y+sin(a)*b*d,Z=sin(3*a)*.69*d
    f.line(x,y,0,X,Y,Z,b*.036,2,life)
    f.fog(X,Y+.44*u,Z,.34,.49,.32,i%3?0:'#8c23da',life*.8,1)
    f.gem(X,Y,Z,.041,.19,.058,2,life,0,0,a+PI/2)
  }
  sparks(f,x,y,0,u,83)
}
