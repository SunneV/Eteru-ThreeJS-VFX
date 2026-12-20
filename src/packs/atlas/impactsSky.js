import {turn,remap,sat,rise,life,ripple,cracks,debris,seal,star,cloud,fork} from './impactsKit.js'
const {cos,sin,sqrt}=Math

function meteor(f,t,hit,size,drift,prism=false){
  const u=remap(t,hit),travel=1-sat(t/hit)**2
  const x=drift*travel,y=3.76*travel+size*.7,z=-travel*.56
  const a=sat(1-u*2.7),radius=size*(1-.72*u)
  if(a){
    f.gem(x,y,z,radius,radius,radius,prism?1:'#5a2926',a,t*3,t*2,t*7,'rock')
    f.fog(x,y,z,size*1.25,size*1.31,size*1.25,1,a,3)
    for(let i=0;i<17;i++){
      const b=turn*i+t*3,d=(.47+.5*f.rand(i))*size,w=size*(.35+.46*f.rand(i+66))
      const q=.26+.89*f.rand(i+60)
      const X=x+d*cos(b),Z=z+d*sin(b),c=prism?f.hue(i*turn):i%3?1:2
      f.fog(X+.31*q*drift,y+q,Z,w,1.4*q,w,c,.83*a,prism?0:2,0,0,-.24*drift)
      f.line(X,y,Z,X+.59*q*drift,y+2.21*q,Z-.22*q,.018,c,a)
    }
  }
  if(!u)return
  cracks(f,u,13)
  ripple(f,u)
  debris(f,u,112,0,.1,0,1.2,prism?'crystal':'rock',prism?2:'#432626')
}

function slag(f,t,{hit}){
  const u=remap(t,hit)
  meteor(f,t,hit,.56,-2.16)
  if(!u)return
  cloud(f,u,.17,1,'#755657')
  for(let i=0;i<14;i++){
    const d=rise(2*u)*(.4+f.rand(i)),a=i*turn
    const h=.45+1.6*f.rand(i+55)
    f.fog(d*cos(a),.25+u*h,d*sin(a),.69,h*.77,.69,i%2?1:2,1-u,2)
  }
}

function mountain(f,t,{hit}){
  const u=remap(t,hit)
  // The hole in the cloud deck widens ahead of the descending body.
  cloud(f,rise(t/hit),3.29,1.31,'#896365')
  meteor(f,t,hit,1.23,.33)
  if(!u)return
  cloud(f,u,.31,1.33,'#bb6954')
  f.fog(0,1.33,0,1.32,2.1,1.32,1,life(u),2)
  f.fog(0,.66,0,.89,1.56,.89,2,life(u))
  for(let i=0;i<26;i++){
    const b=i*turn,d=1.84*rise(u),h=1.4+2.34*f.rand(i)
    f.line(d*.48*cos(b),.1,d*.48*sin(b),d*cos(b),h*rise(2*u),d*sin(b),.02,1,life(u))
  }
}

function sword(f,t,{hit}){
  const u=remap(t,hit),y=3.47*(1-sat(t/hit)**3),a=1-u*u
  seal(f,-t,0,3.54,0,1.93,1,a)
  seal(f,t,0,3.31,0,1.1,2,a)
  f.fog(0,3.43,0,2.12,.39,2.12,1,a,1)
  f.gem(0,y+1.35,0,.28,1.36,.14,2,a,0,.24,0)
  f.gem(0,y+2.51,0,1.01,.12,.19,1,a,0,0,0)
  f.gem(0,y+2.92,0,.089,.51,.099,0,a,0,0,0,'box')
  for(let i=-1;i<=1;i+=2){
    f.gem(.65*i,y+2.71,0,.099,.46,.12,2,a,0,0,-i*.81)
    f.fog(.16*i,y+1.57,0,.35,1.7,.45,1,a,2)
  }
  if(!u)return
  cracks(f,u,16)
  ripple(f,u)
  debris(f,u,95)
  for(let i=0;i<8;i++){
    const b=i*turn+t*3,d=.78*rise(2*u)
    f.fog(d*cos(b),1.31,d*sin(b),.54,2.12,.54,1,life(u),2)
  }
}

function opal(f,t,{hit}){
  const u=remap(t,hit)
  meteor(f,t,hit,.71,2,true)
  if(!u)return
  ripple(f,remap(u,.13),2.61,0,0,1)
  for(let i=0;i<23;i++){
    const b=i*turn,d=(1.68-i*.046)*rise(u*1.38),r=.37+.57*rise(u)
    const x=d*cos(b),z=d*sin(b),y=.32+i*.086*rise(u*1.26),c=f.hue(i*.134+u*.44)
    f.fog(x,y,z,r,r,r,c,1-u*u,1)
    f.fog(x,y,z,r,r,r,c,(1-u)*.54,3)
    if(i<7)fork(f,t,x,y,z,1.5*x,y+1.6,1.5*z,c,.019,life(u),i)
  }
}

function festival(f,t,{hit}){
  for(let i=0;i<3;i++){
    const x=(i-1)*1.48,z=i===1?-.61:.44,h=i===1?2.54:1.75
    const v=t-hit-i*.09,u=sat(v/.57),y=h*rise((v+hit)/hit)
    const c=f.hue(.47+i*.22),r=.18+rise(u)*.82
    f.fog(x,y,z,r,r,r,c,.83*(1-.8*u))
    if(v<0){
      star(f,x,y,z,.089,2)
      f.line(x,y,z,x,y*.54,z,.013,2,.81)
      continue
    }
    const n=f.count(64)
    for(let j=0;j<n;j++){
      const b=j*turn,k=2*(j+.5)/n-1,w=sqrt(1-k*k)
      const vx=cos(b)*w,vz=sin(b)*w,d=.85+.62*f.rand(j+100*i)
      let X=x,Y=h,Z=z
      for(let m=0;m<=4;m++){
        const s=u*(.45+m*.1375),dist=d*rise(s)
        const p=x+dist*vx+s*s*f.wx*.12,q=h+dist*k-s*s*1.38,l=z+dist*vz+s*s*f.wz*.12
        if(m)f.line(X,Y,Z,p,q,l,.008,s>.67?'#ffbf5b':c,(1-u*u)*m/4)
        X=p;Y=q;Z=l
      }
      if(j%4===0)star(f,X,Y,Z,.036,sin(j+t*40)>0?3:c,1-u*u)
    }
  }
}
export const sky={slag,mountain,sword,opal,festival}
