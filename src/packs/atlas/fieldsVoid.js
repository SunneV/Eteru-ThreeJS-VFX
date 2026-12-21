import {tau,sat,ease,seal,wave,cracks} from './fieldsMotifs.js'
const {cos,sin,PI,max,min}=Math

function core(f,y,r,c){
  f.gem(0,y,0,.92*r,.92*r,.92*r,4,1,0,0,0,'orb')
  f.fog(0,y,0,1.13*r,1.13*r,1.13*r,c,.27,3)
  f.ring(0,y,.09,r,.03,2,.81,PI/2)
}

// Streams bend above the far side of the sphere, then cross the foreground.
function disk(f,t,y,r,spectral){
  const tilt=spectral ? .57 : f.variant ? .85*f.rand(49)-.42 : .06
  for(let i=0;i<13;i++){
    let x=0,h=0,z=0
    for(let j=0;j<=81;j++){
      const p=j/81,a=t*7+i*2.4+p*7,radius=r*(1.09+(1-p)*2.09)
      const u=radius*cos(a),v=radius*sin(a)
      const lift=(i%2?1:-1)*r*max(0,-sin(a))**4
      const X=u*cos(tilt)-lift*sin(tilt),Y=y+lift*cos(tilt)+u*sin(tilt)+.062*sin(3*a+i),Z=v*.78
      const c=spectral?f.hue(p+t+i*.08):i%3?1:2
      if(j>0)f.line(x,h,z,X,Y,Z,.009+.019*p,c,.31+.57*p)
      if(j%17===0)f.fog(X,Y,Z,.31,.16,.29,c,.36)
      x=X;h=Y;z=Z
    }
  }
}

export function lens(f,t){
  const r=(f.variant ? .51+.32*f.rand(12) : .68)+.04*sin(t*12)
  core(f,1.55,r,2)
  disk(f,t,1.55,r,false)
  f.fog(0,1.55,0,2.52,.15,1.97,1,.25)
}

export function quasar(f,t){
  const p=sat((t-.73)/.27),y=1.79,r=.67*(1-.82*ease(p*1.72))
  core(f,y,r,1)
  disk(f,t,y,r,true)
  for(let j=-1;j<=1;j+=2){
    for(let i=0;i<16;i++){
      const h=(.3+1.54*i/16)*j,w=.16+i*.011
      f.fog(-.54*h,y+.84*h,0,w,.39,w,f.hue(t+i*.06),.61*(1-p),2,0,0,.57)
    }
  }
  const n=f.count(134)
  for(let i=0;i<n;i++){
    const u=(f.rand(i)+1.85*min(t,.73))%1,a=i*2.4+4*u
    const d=(2.51-2.12*u)*(1-p)+2.71*p
    const h=(f.rand(i+300)-.5)*d
    const x=d*cos(a),z=d*sin(a),c=f.hue(i/n)
    f.gem(x,y+h,z,.028,.087,.033,c,1-p*.71,a,t*7,i)
    if(p>0){
      const heat=sin(PI*p)
      f.line(x,y+h,z,x*1.18,y+1.18*h,z*1.18,.014,c,heat)
      if(i<83)f.fog(x,y+h,z,.176,.179,.176,c,.63*heat)
    }
  }
}

function arcs(f,t,y,width,height,k,count=9){
  for(let i=0;i<count;i++){
    const a=2.4*i
    let x=0,h=y,z=0
    for(let j=1;j<=12;j++){
      const p=j/12,idx=300*i+j+Math.floor(t*28)*12
      const X=width*p*cos(a)+.38*(f.rand(idx)-.5)
      const Y=y+(height-y)*p+.61*(f.rand(idx+4)-.5)
      const Z=width*p*sin(a)+.38*(f.rand(idx+8)-.5)
      f.line(x,h,z,X,Y,Z,.027,1,k)
      if(j%4===0)f.line(x,h,z,X+.22*cos(a+2),Y-.39,Z+.22*sin(a+2),.013,2,k)
      x=X;h=Y;z=Z
    }
  }
}

export function chains(f,t){
  const p=sat((t-.64)/.36),r=.95-.81*ease((t-.45)*5)
  seal(f,t,1.96)
  seal(f,-t,1.89,3.24)
  core(f,1.61,r,1)
  f.fog(0,1.61,0,r+.76,1.73,r+.73,0,.76,1)
  for(let i=0;i<6;i++){
    const a=i*tau/6+t*.43
    for(let j=0;j<21;j++){
      const u=1-(j+(t*14)%2)/21,d=1.76*u+p*1.1
      const x=d*cos(a),z=d*sin(a),y=1.64+(i%2?1:-1)*1.57*u
      const k=(1-p)*sat(u*5)
      // Alternating links use short hexagonal loops instead of full circles.
      let X=0,Y=0,Z=0
      for(let m=0;m<=6;m++){
        const s=tau*m/6,radial=.103*cos(s),side=.068*sin(s)
        const U=x+cos(a)*radial-sin(a)*side*(j%2)
        const H=y+(i%2?1:-1)*(radial+side*(1-j%2))
        const V=z+sin(a)*radial+cos(a)*side*(j%2)
        if(m)f.line(X,Y,Z,U,H,V,.012,j%2?1:'#b73480',k)
        X=U;Y=H;Z=V
      }
    }
  }
  if(p>0){
    arcs(f,t,1.62,2.36,.41,1-p)
    wave(f,p,.14,2.21)
  }
}

export function gravity(f,t,_study,lod=2,orbit){
  const p=sat((t-.62)/.38),drop=ease((t-.42)/.2)
  const y=2.36-1.86*drop,r=(.36+.66*ease(t*3))*(1-p*.92)
  core(f,y,r,1)
  f.fog(0,y,0,r*1.69,r*1.59,r*1.69,1,.45,1)
  arcs(f,t,y,1.65+p,.05,1-p,3+lod*3)
  orbit?.(f,t,y,r,lod)
  for(let i=0;i<16+lod*24;i++){
    const u=(f.rand(i)+1.53*min(t,.62))%1,a=7*u+i
    const d=2.3-1.92*u+1.01*p,h=y*u+sin(PI*p)*f.rand(i+65)*1.93
    const w=.063+.093*f.rand(i+120)
    f.gem(d*cos(a),h,d*sin(a),w,w*.74,w*.86,0,1-p,a+t*6,i,2*t,'rock')
  }
  if(p>0){
    cracks(f,t,ease(p*4)*2.31)
    wave(f,p,.18,2.21)
    if(p>.2)wave(f,(p-.2)*1.25,.42,1.86)
  }
}
