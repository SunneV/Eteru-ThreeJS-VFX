const {sin,cos,min,max,PI}=Math
export const tau=2*PI
export const sat=x=>min(1,max(0,x))
export function ease(x){
  const u=sat(x)
  return u*u*(3-2*u)
}

// Two rotating tracks with an alternating radial alphabet.
export function seal(f,t,r,y=.05){
  f.ring(0,y,0,r,.014,1,.85)
  f.ring(0,y,0,r*.81,.009,2,.75)
  f.ring(0,y,0,r*.97,.006,2,.55)
  for(let i=0;i<36;i++){
    const a=i*tau/36+t,b=a+.046,x=r*cos(a),z=r*sin(a)
    const inner=i%3?.87:.82
    f.line(x*inner,y,z*inner,x*.94,y,z*.94,.008,2,.8)
    if(i%2)f.line(x*.94,y,z*.94,r*.88*cos(b),y,r*.88*sin(b),.009,2,.92)
    else f.line(x*.89,y,z*.89,r*.89*cos(b),y,r*.89*sin(b),.008,1,.9)
  }
}

export function sparks(f,t,r,h,n,c:string|number=2){
  const count=f.count(n)
  for(let i=0;i<count;i++){
    const s=(t+f.rand(i+307))%1,a=3*s+tau*f.rand(i+500)
    const w=r*(.3+.7*f.rand(i+12)),l=.038*sin(s*PI)
    f.gem(w*cos(a),.18+h*s,w*sin(a),l,l*1.6,l,c,.92)
  }
}

export function cracks(f,t,r){
  for(let i=0;i<10;i++){
    let x=0,z=0
    for(let j=1;j<=7;j++){
      const a=i*tau/10+.25*f.rand(i*7+j),d=j*r/7
      const u=d*cos(a),v=d*sin(a)
      f.line(x,.04,z,u,.04,v,.006*(8-j),j<3?2:1,.6+.35*sin(t*24+j+i))
      if(j===5)f.line(x,.04,z,d*cos(a-.2),.04,d*sin(a-.2),.012,1,.7)
      x=u;z=v
    }
  }
}

export function wave(f,t,y,r,c=2){
  const q=sat(t),w=.1+r*(1-(1-q)**2)
  f.ring(0,y,0,w,.012+.025*(1-q),c,1-q)
  f.ring(0,y+.045,0,w*.93,.01,1,1-q)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    f.fog(w*cos(a),y+.08,w*sin(a),.34,.18+.38*q,.6,c,.4*(1-q),1,0,-a)
  }
}
