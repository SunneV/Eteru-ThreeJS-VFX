const {PI,cos,sin,min,max}=Math
export const tau=2*PI
export const clamp=x=>max(0,min(1,x))
export function ease(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}

// A cut through the beam normal, around the local X axis.
export function halo(f,x,y,z,r,c:string|number=2,a=.8){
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

export function bolt(f,x,y,z,X,Y,Z,t,width,color,seed,forks,alpha=1){
  let px=x,py=y,pz=z
  const key=(Math.floor(t*28)+seed*13)*101
  const dx=X-x,dy=Y-y,dz=Z-z
  const length=Math.hypot(dx,dy)||1
  const nx=-dy/length,ny=dx/length
  for(let i=1;i<=27;i++){
    const u=i/27,s=sin(PI*u)*width
    // Changes in direction occur at two scales. Displace normal to the
    // strike so vertical branches do not collapse into the central ray.
    const j=Math.floor(i/5),v=(i%5)/5
    const wobble=f.rand(key+j)*(1-v)+f.rand(key+j+1)*v-.5
    const bend=(1.68*wobble+(f.rand(key+i+8)-.5)*.45)*s
    const ax=x+dx*u+nx*bend,ay=y+dy*u+ny*bend
    const az=z+dz*u+s*(.29*sin(11*u+seed)+(f.rand(key+i+36)-.5)*.34)
    const radius=.011+width*.013
    f.line(px,py,pz,ax,ay,az,radius,color,.96*alpha)
    if(i%3===0)f.fog(ax,ay,az,.16,.11,.12,1,alpha*.42)
    if(forks&&i%7===0){
      const side=f.rand(key+i+66)>.5?1:-1
      const len=width*(.63+.82*f.rand(key+i+72))
      let bx=ax,by=ay,bz=az
      for(let k=1;k<=7;k++){
        const w=k/7,jitter=f.rand(key+i*4+k)-.5
        const cx=ax+len*(w*.64+jitter*.17),cy=ay+side*len*(w+jitter*.33)
        const cz=az+len*(jitter*.34+w*sin(i))
        f.line(bx,by,bz,cx,cy,cz,.015-.01*w,1,alpha*(1-w*.64))
        if(k===4)f.line(cx,cy,cz,cx+.16,cy+.18*side,cz-.21,.007,2,.68*alpha)
        bx=cx;by=cy;bz=cz
      }
    }
    px=ax;py=ay;pz=az
  }
}
