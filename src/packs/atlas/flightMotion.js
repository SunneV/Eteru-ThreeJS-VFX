const {PI,cos,sin,min,max}=Math
export const tau=2*PI
export const clamp=x=>max(0,min(1,x))
export function ease(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}

// A cut through the beam normal, around the local X axis.
export function halo(f,x,y,z,r,c=2,a=.8){
  f.ring(x,y,z,r,.016,c,a,0,0,PI/2)
}

export function sparks(f,x,y,z,t,n=30,stone=false){
  const count=f.count(n)
  for(let i=0;i<count;i++){
    const u=(t+f.rand(i+30))%1,b=tau*f.rand(i+136)
    const v=u*(.4+f.rand(i+272)*1.3),dx=cos(b)*v,dz=sin(b)*v
    const dy=(f.rand(i+370)*2.8-1)*u-u*u
    const h=max(.04,y+dy)
    if(stone&&i%3===0)f.gem(x+dx,h,z+dz,.063,.1,.049,0,1-u,b,u*8,b,'rock')
    else f.line(x+dx,h,z+dz,x+dx*.84,max(.015,y+dy*.84),z+dz*.84,.006+f.rand(i)*.01,i%2+1,1-u)
  }
}

export function cracks(f,x,z,t,n=10){
  const d=ease(t*4)
  f.fog(x,.08,z,1.52*d+.06,.13,1.52*d+.06,1,.48*(1-t),2)
  for(let i=0;i<n;i++){
    const a=tau*i/n,length=(.65+f.rand(i+4))*d
    let px=x,pz=z
    for(let j=1;j<=6;j++){
      const b=a+(f.rand(i*7+j)-.5)*.49
      const X=x+cos(b)*length*j/6,Z=z+sin(b)*length*j/6
      f.line(px,.026,pz,X,.026,Z,.024-.003*j,i%2+1,1-t)
      px=X;pz=Z
    }
  }
}

export function bolt(f,x,y,z,X,Y,Z,t,width,color,seed,forks){
  let px=x,py=y,pz=z
  const key=(Math.floor(t*40)+seed)*79
  for(let i=1;i<=21;i++){
    const u=i/21,s=sin(PI*u)*width
    const ax=x+(X-x)*u,ay=y+(Y-y)*u+(f.rand(key+i)-.5)*s,az=z+(Z-z)*u+(f.rand(key+i+22)-.5)*s
    f.line(px,py,pz,ax,ay,az,.012+width*.013,color,.93)
    if(forks&&i%4===0){
      const side=f.rand(key+i+45)>.5?1:-1
      const bx=ax+.17,by=ay+side*width*.43,bz=az+width*(f.rand(key+i+47)-.5)
      f.line(ax,ay,az,bx,by,bz,.01,2,.8)
      f.line(bx,by,bz,bx-.056,by+width*.2*side,bz+.072,.007,1,.7)
      f.line(bx,by,bz,bx+.3,by+.15*side,bz-.13,.008,2,.6)
    }
    px=ax;py=ay;pz=az
  }
}
