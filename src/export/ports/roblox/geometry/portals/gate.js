import {band,tau,smooth,clamp,field,layout} from './mesh.js'

const {sin,cos,hypot,abs,min,max,exp}=Math
const shells=[
  [.42,.74,.88,.98,1.12],
  [.21,.5,.72,.83,.88,.935,.98,1.12],
  [.12,.29,.45,.62,.75,.83,.88,.908,.946,.98,1.01,1.12],
  [.08,.19,.3,.43,.55,.66,.76,.83,.864,.88,.897,.93,.97,.98,1.004,1.12]
]
const foam=[.39,.54,.606,.67,.72,.763,.87]

function stitch(faces,start,{steps,rings,extra}){
  if(extra)for(let i=0;i<steps;i++)faces.push(start,start+1+i,start+1+(i+1)%steps)
  band(faces,start+extra,rings.length,steps)
}

function build(slots,capacity,tier){
  return layout(slots,capacity,s=>{
    const shock=s.key===5,rings=shock?foam:shells[tier]
    return {s,rings,rank:s.rank*(shock?.52:1),extra:shock?0:1,unit:rings.length,
      steps:8,max:112,faces:stitch}
  })
}

// Invert the shader's radial masks. Perturb the actual rim instead of
// rasterising a displaced ring onto a flat sheet.
function render({s,start,steps,rings,extra},attr,u,out){
  const pos=attr.position.array,info=attr.gateInfo.array,type=s.key
  const p=s.first*3,k=s.first*4,t=u.t,opacity=info[k+3]
  const du=info[k+4]-info[k],dv=info[k+9]-info[k+5]
  if(!(abs(du)>.001&&abs(dv)>.001))return
  const ax=(pos[p+3]-pos[p])/du,ay=(pos[p+4]-pos[p+1])/du,az=(pos[p+5]-pos[p+2])/du
  const bx=(pos[p+6]-pos[p+3])/dv,by=(pos[p+7]-pos[p+4])/dv,bz=(pos[p+8]-pos[p+5])/dv
  const cx=pos[p]-ax*info[k]-bx*info[k+1],cy=pos[p+1]-ay*info[k]-by*info[k+1],cz=pos[p+2]-az*info[k]-bz*info[k+1]
  const scale=1/max(.0001,hypot(ax,ay,az),hypot(bx,by,bz))
  const nx=(ay*bz-az*by)*scale,ny=(az*bx-ax*bz)*scale,nz=(ax*by-ay*bx)*scale
  const age=clamp((u.phase-.526)*4.1)
  if(extra)out.put(start,cx-.76*nx,cy-.76*ny,cz-.76*nz,.4,.06,.025,opacity*.9)
  for(let j=0;j<steps;j++){
    const a=tau*j/steps,X=cos(a),Y=sin(a)
    for(let i=0;i<rings.length;i++){
      const d=rings[i],slot=start+extra+i*steps+j
      let r=d,qx=X*d,qy=Y*d,depth,ink,ray,star,alpha
      if(type===5){
        const angle=.11*t+.19*sin(7*d-2*t)
        const x=cos(a+angle)*d,y=sin(a+angle)*d
        let grit=field(x*8-.84*age,y*8-.84*age)
        if(u.level<2)grit=.61*grit+.39*field(x*19+grit-.79*age,y*19+grit-.79*age)
        const crest=exp(-abs(d-.72)*27),froth=exp(-abs(d-.59)*8.6)*smooth(.41,.69,grit)
        const jet=abs(cos(a*16+grit*3))**14,power=crest+froth*(.42+.92*jet)
        r-=.18*(grit-.5)
        qx=X*r;qy=Y*r
        depth=-.008-.057*crest-.061*froth*jet
        ink=.48-.39*grit;ray=(.52+.39*grit)*(.91+power)
        star=.89*crest+.77*froth
        alpha=(u.mode===3?Number(power>.51):power)*(1-smooth(.79,.87,d))
      }else{
        r-=(field(qx*8+t*.43,qy*8+t*.43)-.5)*(.036+.052*u.chaos)*smooth(.05,.58,d)
        if(type===1)r/=max(abs(X),abs(Y))+.21*min(abs(X),abs(Y))
        if(type===2)r/=abs(X)+abs(Y)
        if(type===4)r-=.12*cos(7*a+.67*t)*smooth(.02,.6,d)
        qx=r*X;qy=r*Y
        if(type===3)qy-=(.12*sin(5*qx+t)+.071*sin(14*qx-2*t))*smooth(0,.35,d)
        const rim=abs(d-.88),heat=exp(-rim*7.7)*(.29+.94*field(qx*22-t*1.9,qy*22-t*1.9))
        const b=1.9*d-.24*t-.34*sin(t*.39+d),c=cos(b),v=sin(b)
        const x=(qx*c-qy*v)*.95,y=(qy*c+qx*v)*.95
        const l=x*3.1+.2*sin(t*.4),m=y*3.1+.2*cos(t*.3)
        const dust=clamp((field(l,m)+.5*field(l*2.5,m*2.5)+.25*field(l*6.2,m*6.2)-.58)*1.59)
        const arm=exp(-abs(y+.14*sin(x*3.8))*3.8),glint=abs(sin(a*12+t*1.4+d*3))**14
        let line=exp(-rim/.011)+.52*exp(-abs(d-.98)/.009)
        if(u.mode===3)line=Number(rim<.032)
        const power=u.mode===1?.77:1
        ink=(.18+.47*dust)*power
        ray=(dust*dust*.35+.32*arm*dust+1.6*heat)*power
        if(u.mode===2)ray+=.18*(.5+.5*cos(d*51-6*t))
        star=(.45*arm*dust**3+line*(1.28+1.44*glint))*power
        alpha=1-smooth(.97,1.12,d)
        depth=-.76*(1-smooth(0,.91,d))+.044*line+.08*heat+.047*arm*dust
      }
      out.put(slot,cx+qx*ax+qy*bx+depth*nx,cy+qx*ay+qy*by+depth*ny,
        cz+qx*az+qy*bz+depth*nz,ink,ray,star,opacity*alpha)
    }
  }
}

function scan(g,observe){
  const {gateInfo,position}=g.attributes,u=gateInfo.array,p=position.array
  const end=min(position.count,g.drawRange.start+g.drawRange.count)
  for(let i=g.drawRange.start;i+6<=end;i+=6){
    const j=i*3,diag=hypot(p[j]-p[j+6],p[j+1]-p[j+7],p[j+2]-p[j+8])
    observe(u[i*4+2],i,i+2,diag*Math.sqrt(max(0,u[i*4+3])))
  }
}

export const gate={scan,build,render}
