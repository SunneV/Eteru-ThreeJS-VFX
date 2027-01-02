import {tau} from './surface.js'

const {sin,cos,PI,abs,sqrt}=Math

// Branches share the point at which the leader splits. Taper the width
// rather than cutting a thread off while it is still carrying light.
function lightning({panel,random},path,i,flux=1){
  for(let branch=0;branch<3;branch++){
    const sign=branch===1?1:-1,start=.19+.42*random(361*i+branch)
    const jitter=15*random(i+branch)
    panel('storm',3,55,(u,v)=>{
      const t=branch?start+v*.32:v,[x,y,z]=path(t)
      const drift=branch?sign*v*(.75+.34*sin(7.*v+jitter)):0
      const w=(u-.5)*(branch?.22:.42)*(1.-v*.7)
      const zig=(.082*sin(t*53+i)+.067*cos(t*109+i))*(branch?1-v:1)
      return [x+drift+zig+w,y,z+.13*sin(t*23+i)+w*.66]
    },9,(branch?.62:.87)*flux)
  }
}

export function faraday(g){
  const {panel,ring,jewel,random}=g
  for(const y of [.14,4.96]){
    ring(1.76,.18,y,0,0,5,'metal')
    ring(2.07,.072,y,0,0,6,'rune')
  }
  for(let i=0;i<10;i++){
    const a=tau*i/10
    const radius=1.86+.22*random(i)
    for(const y of [.35,4.76])jewel(radius*sin(a),y,radius*cos(a),.13,.37,'metal',0,4)
    panel('glass',3,18,(u,v)=>{
      const angle=a+.11*(u-.5),r=radius+.27*sin(PI*v)
      return [r*sin(angle),.19+4.69*v,r*cos(angle)]
    },0,.84)
    lightning(g,t=>{
      const r=radius+.27*sin(PI*t),a1=a+.14*sin(PI*t*4+i)*sin(PI*t)
      return [r*sin(a1),.43+t*4.22,r*cos(a1)]
    },i,.61)
  }
}

export function arcane({shell,random,panel,ring,jewel}){
  shell(2.35,2.38,2.48,'glass',.93)
  // Two inclined ecliptics meet at the poles of a translucent globe.
  for(const sign of [-1,1]){
    ring(2.41,.054,2.48,sign*1.12,0,5,'rune',.94)
    for(let i=0;i<9;i++){
      const a=i*tau/9
      jewel(2.43*cos(a),2.48+2.17*sin(a)*sign,1.05*sin(a),.067+.091*random(i),.16,'ice',5,4)
    }
  }
  for(let i=0;i<6;i++)panel('silk',4,24,(u,v)=>{
    const a=tau*i/6+sin(v*PI*2)*.34+(u-.5)*.24*sin(v*PI),r=2.44*sin(PI*v)
    return [r*sin(a),2.48+2.4*cos(PI*v),r*cos(a)]
  },6,.59)
  ring(1.48,.21,.08)
}

export function thunder(g){
  g.shell(2.12,2.22,2.54,'glass',.67)
  for(let i=0;i<8;i++){
    const start=tau*i/8,swirl=.51+.85*g.random(i)
    lightning(g,t=>{
      const r=2.27*sin(t*PI),a=start+swirl*t+.14*cos(17*t+i)
      return [r*cos(a),2.54+2.27*cos(t*PI),r*sin(a)]
    },i)
  }
  for(const sign of [-1,1]){
    g.jewel(0,2.54+2.21*sign,0,.26,.4,'ice')
    g.ring(.92,.13,2.54+2.13*sign,0,0,5)
  }
}

export function wildfire({panel,ring,random}){
  for(let i=0;i<27;i++){
    const h=random(i),a=tau*i/27,inner=i%3===0
    panel('fire',9,23,(u,v)=>{
      const b=a+v*(inner?-1.42:1.75)+sin(14*v+11*h)*v*.14+(u-.5)*.59*(1-.98*v)
      const d=(inner?1.49:2.24)+v*.45-.3*sin(v*PI)+.17*sin(u*PI)
      return [d*sin(b),.12+v*(2.88+2.45*h)+.38*u,d*cos(b)]
    },inner?6:5,inner?.46:.52)
  }
  ring(2.51,.19,.09,0,0,6,'rune')
  ring(1.86,.42,.18,0,0,5,'fire',.82)
}

// Irregular basalt plates leave open channels for the underlying lava.
export function magma({panel,shell,random}){
  shell(2,2.22,2.46,'fire',.54)
  for(let i=0;i<7;i++){
    const n=[4,8,11,12,11,8,4][i]
    for(let j=0;j<n;j++){
      const rough=random(i*23+j)
      panel('metal',4,5,(u,v)=>{
        const a=tau*(j+.9*u+.34*v+.11*rough)/n
        const b=PI*(i+v*.92+.08*sin(a*5))/7
        const d=(2.05+.48*sin(u*PI)*sin(v*PI)+rough*.41)*sin(b)
        return [d*sin(a),2.48+2.32*cos(b),d*cos(a)]
      },7,.51)
    }
  }
}

export function blood({shell,panel,jewel,random}){
  shell(2,2.33,2.6,'glass',.87)
  jewel(0,2.5,0,.53,1.1,'silk',10)
  for(let i=0;i<12;i++){
    const a=i*tau/12,h=random(i)
    for(const branch of [0,-1,1])panel('silk',3,32,(u,v)=>{
      const t=branch?.31+v*.52:v
      const k=a+.32*sin(7*t+6*h)+.053*sin(25*t+i)
      const theta=k+(branch?branch*.61*v:0)+(u-.5)*(branch?.06:.17)*(1.-.84*v)
      const d=2.11*sin(t*PI)
      return [d*sin(theta),2.6+2.35*cos(t*PI),d*cos(theta)]
    },10,branch?.91:1.34)
  }
}

export function dark({panel,shell,random,jewel},cloak=false){
  if(cloak){
    // Hood with a recessed face and two lit slits under the brow.
    panel('shade',36,22,(u,v)=>{
      const a=(u-.5)*4.77+PI,d=.79*sqrt(1-v*v)
      return [d*sin(a),3.7+1.41*v-.32*cos(a),d*cos(a)+.11]
    },11,1.45)
    for(const sign of [-1,1])jewel(sign*.25,4.02,.74,.2,.078,'ice',0,4)
  }else shell(2.11,2.32,2.45,'shade',1.31)
  for(let i=0;i<19;i++){
    const h=random(i),a=tau*i/19
    panel(i%4?'shade':'silk',6,32,(u,v)=>{
      const k=a+(u-.5)*.49+(cloak?.21:1.84)*v+.13*sin(9*v+i)
      const d=cloak?(.63+1.69*(1-v)+.37*sin(PI*v*2.7))*(1-.26*abs(cos(k))):
        1.59*sin(PI*v)**.51+.65*h+.29*sin(12*v+i)+.51*abs(sin(k))**4
      const y=cloak?.16+3.59*v+h*.67*(1-v):.16+v*4.77
      return [d*sin(k),y,d*cos(k)]
    },cloak?11:6,i%4?.88:cloak?1.13:.56)
  }
}
