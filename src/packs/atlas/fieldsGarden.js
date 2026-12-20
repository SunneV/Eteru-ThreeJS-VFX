import {tau,ease,seal,sparks,wave} from './fieldsMotifs.js'
const {cos,sin,PI}=Math

function daisy(f,x,y,z,w,c){
  for(let i=0;i<5;i++){
    const a=tau*i/5
    f.gem(x+w*cos(a),y+.25*w,z+w*sin(a),1.2*w,.34*w,.59*w,c,.96,0,-a,.2,'rock')
  }
  f.gem(x,y+.69*w,z,.61*w,.58*w,.61*w,'#ffd957',1,0,0,0,'orb')
  f.fog(x,y,z,3.8*w,2.7*w,3.8*w,c,.59)
}

export function briar(f,t){
  seal(f,-t,1.63)
  f.fog(0,.52,0,1.4,1.22,1.35,1,.39,1)
  for(let i=0;i<7;i++){
    const a=i*tau/7,u=ease(2*t-i*.061),h=1.94+.72*sin(8*i)
    let x=.7*cos(a),y=.09,z=.7*sin(a)
    for(let j=1;j<=33;j++){
      const p=u*j/33,b=a+p*2.7,d=.7+.61*sin(PI*p)+.33*p
      const X=d*cos(b),Y=.09+p*h,Z=d*sin(b)
      f.line(x,y,z,X,Y,Z,.043-.024*p,1)
      if(j%4===0){
        f.gem(X+.088*cos(b),Y,Z+.088*sin(b),.036*u,.19*u,.036*u,2,.97,0,-b,-1)
        f.gem(X+.06*sin(b),Y+.09,Z-.06*cos(b),.088*u,.27*u,.05*u,1,.92,0,PI/2-b,-.84)
      }
      x=X;y=Y;z=Z
    }
    daisy(f,x,y,z,.135*ease((u-.61)*3),2)
  }
  sparks(f,t,1.72,3.1,56)
}

export function meadow(f,t){
  f.gem(0,.022,0,2.29,.047,2.29,0,.91,0,0,0,'orb')
  for(let i=0;i<11;i++){
    const d=.57*(i%4)
    f.fog(d*cos(i*7),.12,d*sin(i*7),.95,.36,.83,1,.18,1)
  }
  const n=f.count(217)
  for(let i=0;i<n;i++){
    const r=2.26*(i/n)**.5,a=2.4*i,x=r*cos(a),z=r*sin(a)
    const h=.31+.44*f.rand(i),wind=.29*sin(t*13+x*2.07+z)+.061*f.wx
    const sway=.21*sin(t*8+i)+.1*f.wz
    f.gem(x+.27*wind*h,.41*h,z,.14,h*.69,.115,i%4?1:0,.97,sway,a,wind,'cone')
    if(i%11===0){
      const X=x-wind*h*.58,Z=z+sway*h*.37
      f.line(x,.03,z,X,h,Z,.012,0)
      daisy(f,X,h,Z,.054,3)
    }
  }
}

export function restore(f,t){
  seal(f,t,1.29)
  f.fog(0,1.41,0,1.23,1.85,1.23,1,.43)
  for(let i=0;i<2;i++){
    const a=i*PI+t*6
    let x=0,y=.15,z=0
    for(let j=1;j<=86;j++){
      const p=j/86,b=a+p*9,r=(.36+.84*sin(p*PI))
      const X=r*cos(b),Y=.15+p*3.1,Z=r*sin(b)
      f.line(x,y,z,X,Y,Z,.012+.019*sin(PI*p),i+1,.89)
      if(j%8===0)f.fog(X,Y,Z,.21,.24,.21,1,.55)
      x=X;y=Y;z=Z
    }
  }
  const n=f.count(26)
  for(let i=0;i<n;i++){
    const p=(t*1.29+f.rand(i))%1,b=7*p+i,r=1.1+.51*f.rand(i+39)
    f.gem(r*cos(b),.19+p*3.2,r*sin(b),.069,.17,.023,i%2+1,sin(p*PI),b,t*4+b,.7)
  }
  sparks(f,t,1.6,3.52,51)
}

export function revive(f,t){
  const u=ease((t-.05)*2.1),y=.11+.98*u
  f.fog(0,y,0,1.17,.54+1.23*u,1.17,1,.71)
  wave(f,(t*1.6)%1,.08,1.84)
  for(let j=0;j<3;j++){
    const opening=ease(t*2.9-j*.32)
    for(let i=0;i<11;i++){
      const a=i*tau/11+j+t*.6,d=.21+opening*(.51-.15*j)
      const tilt=.18+opening*(1.12-.33*j)
      const x=d*cos(a),z=d*sin(a),h=.13+cos(tilt)*u*1.32
      f.gem(x,h,z,.16,u+.09,.44,j%2+1,.89,0,-a,-tilt)
      f.fog(x,h,z,.22,u+.2,.42,1,.49,0,0,-a,-tilt)
    }
  }
  sparks(f,t,.71,3.3*u,102)
}

function rose(f,x,y,z,size,t){
  const growth=ease(t*2.35)
  f.fog(x,y,z,size,size,size*.8,1,.57,2)
  for(let i=0;i<30;i++){
    const a=i*2.4+t*.38,p=i/30,k=size*(.18+.82*growth),r=k*p*.84
    const width=k*(.15+.38*p)
    const X=x+r*cos(a),Y=y+r*sin(a),Z=z+(.4-.42*p)*k
    // Nested red cups around a raised, tightly wound heart.
    const color=i%4===0?'#ab183d':i%3===0?'#ed375c':'#d11a48'
    f.gem(X,Y,Z,k*.27,width,k*.17,color,.98,.18,-.21,a+.31,'orb')
    f.ring(X,Y,Z+.11*k,k*.248,.009,2,.72,-PI/2,0,0,a-.95,2.01)
  }
  for(let i=0;i<6;i++){
    const a=tau*i/6+t*.67
    f.gem(x+.72*size*cos(a),y+.72*size*sin(a),z-.26,.22*size,.84*size,.13*size,
      '#1a885e',.98,.2,0,a-1.6)
  }
}

export function roses(f,t){
  for(let i=0;i<3;i++){
    const x=(i-1)*1.27,h=i===1?2.16:.98+.21*i,z=i===1?0:.46
    const y=h*(.26+.74*ease(t*2.5))+.07*sin(8*t+i)
    f.line(0,.07,0,x,y,z-.19,.041,'#217553')
    f.fog(x,.61*y,z,.46,.88*y,.57,1,.36,2)
    rose(f,x,y,z,i===1?1.14:.52,t-.054*i)
  }
  sparks(f,t,2.2,3.67,108,'#ffda83')
}

export function pyre(f,t){
  seal(f,t*3,1.96)
  const flare=.56+.72*sin(t*PI)**6
  for(let i=0;i<24;i++){
    const a=i*tau/24-3*t
    f.ring(0,.29,0,1.74,.026,f.hue(i/24),.95,0,0,0,a,tau/24)
    f.ring(0,.51,0,1.63,.012,f.hue(i/24),.86,0,0,0,-a,tau/24)
  }
  for(let i=0;i<25;i++){
    const a=i*2.4+t*3,p=(t*2.8+f.rand(i))%1
    const r=1.36*(i/25)**.5,h=(.77+1.04*sin(PI*p))*flare
    const x=r*cos(a),z=r*sin(a),c=f.hue((i/25+t)%1)
    f.fog(x,.43*h,z,.46,h,.41,c,.76,2,.27*sin(a),0,-.27*cos(a))
    f.fog(x,.21*h,z,.17,h*.6,.19,2,.51,2)
  }
  const n=f.count(54)
  for(let i=0;i<n;i++){
    const p=(t*1.6+f.rand(i))%1,a=i*2.4+t*3
    const r=.71+.84*f.rand(i+19),x=r*cos(a),z=r*sin(a),y=.26+3.36*p
    const w=sin(p*PI)*.121,c=f.hue(i/n)
    f.gem(x,y,z,.023,w*1.34,.023,3,.94)
    f.gem(x,y,z,w,.024,.024,c,.98,0,t*3+i)
  }
}
