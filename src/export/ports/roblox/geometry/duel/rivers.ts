import {tau,tint,smooth,mix,clamp,vec,unit,cross,plus,rgb} from './surface.js'

const {cos,sin,max,min,exp}=Math
const white=[1.35,1.30,1.45]
// Use the frame of the authored river. The bounding box is only the
// integration interval of the original fragment shader.
export function rivers(m,u,tier,grit){
  const n=[5,6,8,11][tier],rows=[10,14,18,28][tier],turns=[13,17,23,31][tier]
  const {uWhirl:w,uRun:run}=u,R=w.w,cone=min(1,run.z),T=run.x
  const centre=vec(w),right=vec(u.uRight),up=vec(u.uUp),axis=vec(u.uAxis)
  const frame=(x,y)=>plus(plus([0,0,0],right,x),up,y)
  const point=(p,c,l=1,a=1)=>m.put(p[0],p[1],p[2],c,l,a)
  const active=R>.2?1:0
  for(let i=0;i<2;i++){
    const from=i?u.uMouthB:u.uMouthA,to=i?u.uEndB:u.uEndA,turn=i?-1:1
    const base=rgb(i?u.body2:u.body),glow=rgb(i?u.glow2:u.glow),deep=rgb(i?u.deep2:u.deep)
    const power=from.w*to.w>.01?1:0
    const start=power?vec(from):centre,end=power?vec(to):centre
    const delta=plus(end,start,-1),len=Math.hypot(...delta),dir=unit(delta)
    const x=unit(cross(dir,[.11,1,.07])),y=cross(dir,x)
    function pigment(g,s){
      const hot=clamp(.72*g+.21+run.y*.52+s*.48)
      return hot>.70?tint(base,glow,smooth(.70,1,hot)):tint(deep,base,smooth(.25,.68,hot))
    }
    m.mark('river'+i)
    m.fan(m.count,m.count+1,n,true)
    point(start,glow,1.2,power)
    m.band(rows,n)
    for(let j=0;j<rows;j++){
      const v=j/(rows-1),h=len*v,p=plus(start,delta,v)
      const width=from.w*to.w*(.09+.91*smooth(0,.30,v)+run.z*v*(1.2+4.6*v))*mix(1,.06+.94*max(0,1-v**3)**.7,cone)
      for(let k=0;k<n;k++){
        const a=tau*k/n
        const r=width*(1+.15*sin(2*a+turn*(h*.42-T*8.5))+.07*sin(3*a-turn*(h*.9-T*13)))
        const angle=a+turn*(h*mix(.30,.07,.94*cone)-T*6.5)
        const g=grit(1.15*cos(angle),1.15*sin(angle),h*mix(.17,.074,cone)-T*(i?7.8:6.2)+turn*3)
        const p1=plus(plus(p,x,r*cos(a)),y,r*sin(a))
        point(p1,pigment(g,.13*cos(a*2+h*.41-T*4)),.28+.85*g,.95*power*(1-.64*cone*smooth(.84,1,v)))
      }
    }
    m.mark('end'+i)
    m.fan(m.count,m.count-n,n)
    point(end,glow,1.2,power*(1-.78*cone))

    // Follow the zero crossings of psi. Sweep a perpendicular ring
    // around each arm, allowing the two ridges to meet in the centre.
    m.mark('arm'+i)
    m.band(turns,n)
    for(let j=0;j<turns;j++){
      const r=1-.93*j/(turns-1),a=(i?0:Math.PI)+4.6*(1-r)**1.2
      const slope=5.52*r*(1-r)**.2,c=cos(a),s=sin(a)
      const perpendicular=unit(frame(-s+slope*c,c+slope*s))
      const p=plus(centre,frame(c,s),r*R),radius=R*mix(.15,.105,smooth(.15,1,r))
      for(let k=0;k<n;k++){
        const b=tau*k/n,g=grit(cos(b)*1.5,sin(b)*1.5,r*4+T*.97+i*3)
        const d=radius*(.85+.36*g),heat=exp(-r*r*22)
        const q=plus(plus(p,perpendicular,d*cos(b)/1.12),axis,d*sin(b)/.92)
        point(q,tint(pigment(g,heat),white,heat),.38+.83*g+.68*heat,active*min(1,.73+g*.46))
      }
    }
  }
  m.mark('core')
  m.jewel()
  for(const [d,k] of [[axis,-1],[right,1],[up,1],[right,-1],[up,-1],[axis,1]] as const){
    point(plus(centre,d,k*R*.235),white,1.1,active)
  }
}