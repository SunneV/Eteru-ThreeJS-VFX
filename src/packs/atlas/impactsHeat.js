import {tau,turn,sat,rise,life} from './impactsKit.js'
const {cos,sin,PI,max}=Math

// Surface billows travel around the blast as it rises. Put the dark cap
// behind a thin, offset tongue of flame instead of a uniform glowing ball.
export function billows(f,u,x,y,z,size,count,air=false){
  if(u<=0)return
  const spread=rise(2.23*u)
  for(let i=0;i<count;i++){
    const v=(i+.5)/count,b=i*turn,d=size*(.87+.28*f.rand(i))*spread*Math.sqrt(1-v*v)
    const roll=5.1*u+f.rand(i+133)*PI
    const radius=size*(.29+.17*f.rand(i+36))*(.45+.55*spread)
    const h=y+size*(.15+v*spread*1.38+u*.44+.11*cos(roll))
    const X=x+d*cos(b),Z=z+d*sin(b)
    const cool=sat((u-.26-.3*v-.12*f.rand(i+22))*2.4)
    const heat=(1-cool)*sat(16*u)
    const e=radius*.51*sin(roll)
    const facing=air?'#452634':'#6d3535'
    f.fog(X,h,Z,radius*1.23,radius,radius*1.23,cool>.47?'#393240':facing,.53+cool*.45,1)
    f.fog(X+e*cos(b),h-.27*radius,Z+e*sin(b),radius,radius*1.26,radius,i%3?'#fe4012':1,heat*.93,2)
    if(i%2===0)f.fog(X+.67*radius*cos(b),h-.28*radius,Z+.67*radius*sin(b),
      radius*.78,radius*.61,radius*.78,i%4?2:'#ff8115',heat*.97,0)
  }
}

// Ballistic streaks and a long-lived bed of incandescent embers.
export function embers(f,u,x,y,z,radius,number=108){
  if(u<=0)return
  const n=f.count(number)
  for(let i=0;i<n;i++){
    const b=turn*i,v=sat((u-f.rand(i+360)*.23)*1.31)
    if(!v||v===1)continue
    const spread=radius*(.37+.91*f.rand(i))
    const height=radius*(.46+1.25*f.rand(i+155)),dx=cos(b)*spread,dz=sin(b)*spread
    const p=max(0,v-.02-.12*(1-v)*f.rand(i+411)),heat=.55+.45*sin(i+u*37)
    const color=i%4?i%2?'#ff6434':'#ffaf26':2
    f.line(x+dx*p,y+height*(2.83*p-2.65*p*p),z+dz*p,
      x+dx*v,y+height*(2.83*v-2.65*v*v),z+dz*v,
      .005+.009*heat,color,life(v)*(.43+.57*heat))
  }
}

export function ejecta(f,u,size=1){
  if(u<=0)return
  const front=rise(2.65*u),a=sat(1.46-u*1.28)
  for(let i=0;i<27;i++){
    const b=i*tau/27,d=size*(1.09+.66*f.rand(i))*front
    const x=d*cos(b),z=d*sin(b),w=size*(.13+.16*f.rand(i+80))
    const h=w*(.73+1.31*f.rand(i+55))*a
    f.gem(x,.074+h*.28,z,w,h,.28*size,i%3?'#442737':'#694235',a,-.54,-b+PI*.5,.34*sin(b),'rock')
    f.fog(x,.11,z,w*1.9,.26,w*1.9,1,1-u,2)
    const r=d*(1.37+.35*f.rand(i+71)),y=front*size*(.21+1.43*f.rand(i+62))
    f.line(x,.08,z,r*cos(b),y,r*sin(b),.016+.022*f.rand(i+101),i%3?1:2,life(u*1.53))
  }
  embers(f,u,0,.03,0,2.4*size)
}

export function spiral(f,t,x,z,r,h,turns,color,gain){
  let X,Y,Z
  for(let i=0;i<=42;i++){
    const v=i/42,b=t+tau*turns*v,d=r*(.88+.16*sin(v*9+t*.5))
    const p=x+d*cos(b),q=.03+h*v,w=z+d*sin(b)
    if(i)f.line(X,Y,Z,p,q,w,.009+.019*sin(PI*v),color,gain*sin(v*PI)**.53)
    X=p;Y=q;Z=w
  }
}
