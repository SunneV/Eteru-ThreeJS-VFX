// The same parametric paths drive the 3D ribbons and projected canvas paths.
// All motion is derived from the requested time, so seek and reverse are exact.
const {sin,cos,min,max,sqrt,PI,exp,abs}=Math,tau=2*PI
export const clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
export const hash=i=>{const x=sin(i*79.691)*25739.774;return x-Math.floor(x)}
export function frame(s,t){
  const p=t/s.duration,f=Math.floor(s.variant/5),a=s.variant%5
  const {launch:L,hit:H,wave:W}=s.cine
  const step=(b,c)=>smooth(clamp((p-b)/(c-b)))
  const life=step(0,.063)*(1-step(.843,.997)),grow=step(.02,L+.04),close=step(W+.04,.972)
  const frozen=f===2?max(0,min(p,W)-H-.043):0
  // Freeze real geometry as well as texture animation. The light-release
  // cue and the ground pulse still follow the original timeline.
  const local=p-frozen
  const charge=step(L,H),kick=smooth(clamp((local-H)/.043))*(1-smooth(clamp((local-H-.043)/.097)))
  const clock=t-s.duration*frozen
  const age=(p-H-frozen)*s.duration,wave=(p-W)*s.duration
  const hit=p<H?0:exp(-age*5.7),burst=p<W?0:exp(-wave*4.8)
  const turn=a===3?-1:1,θ=turn*clock*.43
  const windGain=f===2?step(W,W+.1):1
  const A=[.86,.48,-.72,1.25,0][a]
  const wide=(.1+.9*grow)*(1-.93*close)
  const opening=.24+.76*grow
  const dist=wide*(1+.085*kick)
  const gates=[]
  // Gate transforms are in local metres. The film and the orthographic
  // fallback both see the same register, including the side portals.
  function add(x,y,z,{rx,ry,angle=0,yaw=0}){
    gates.push({x,y:2.7+y,z,rx:rx*dist,ry:ry*dist,angle,yaw})
  }
  switch(f){
  case 0:{
    const n=[1,3,2,4,1][a],gap=(.018+.95*step(H-.022,H+.098))*(1-.38*close)
    for(let i=0;i<n;i++){
      const tilt=A+(a===2?i*1.57:a===3?i*.76+θ:0),d=a===1?(i-1)*1.23:0
      add(-d*sin(tilt),d*cos(tilt),-.25*i,{rx:a===4?4.8:a===2?3.13:3.34,ry:(n===1?1.86:n===3?.67:.82)*gap,angle:tilt,yaw:.13*sin(clock+i)})
    }
    break
  }
  case 1:{
    if(a===1){
      for(const k of [-1,1])add(k*2*cos(θ*3)*(1-charge),k*1.54*sin(θ*3)*(1-charge),-.18,{rx:1.37+.53*charge,ry:1.37+.53*charge,angle:k*.54+θ*.19})
    }else add(0,0,-.23,{rx:1.97,ry:1.97,angle:[-.29,.1,.35,.64,-.83][a]+.16*sin(θ),yaw:.22*sin(θ)})
    break
  }
  case 2:{
    const n=[1,2,1,1,3][a]
    for(let i=0;i<n;i++){
      const phi=i*tau/n+θ,r=n>1?1.7*(1-step(L,H)*.65):0
      add(r*cos(phi),r*.73*sin(phi),-.43*i,{rx:n>1?1.36:2.26,ry:n>1?1.36:2.26,angle:θ*.28+i,yaw:tau*.047*sin(θ+i)})
    }
    break
  }
  case 3:case 5:{
    const n=f===3?2:3+a,angle=f===3?[0,PI/2,.14,.46,-.32][a]:PI/2
    for(let i=0;i<n;i++){
      const b=angle+i*tau/n,r=f===3?1.39:1.04-.077*a
      const d=(1+.14*kick+.12*close)*(.57+.43*grow)
      const ellipse=f===3&&a===1?.56:1
      add(cos(b)*3.35*d,sin(b)*1.93*d,sin(2*b)*.41+.25*cos(θ+i),{rx:r*ellipse,ry:r*(f===3&&a!==1?1.32:1),angle:b+θ*.39,yaw:-.83*cos(b)})
    }
    break
  }
  case 4:{
    const slant=[0,.18*cos(θ*4),PI/2,-.12,.36][a]
    const b=a===2?2.45:a===3?2.68:3.68
    add(0,0,-.18,{rx:b,ry:(1.2+.63*opening)*(1-.49*kick),angle:slant,yaw:.12*sin(θ*2)})
    if(a===3)for(let i=0;i<5;i++){
      const b=tau*i/5+θ
      add(3.43*cos(b),2.13*sin(b),.39*cos(2*b),{rx:.82,ry:.38,angle:.35*sin(b),yaw:-.37*cos(b)})
    }
    break
  }
  case 6:{
    add(0,0,-.43,{rx:2.51,ry:2.51,angle:θ*.64+.37*a,yaw:.28*sin(θ)})
    break
  }
  case 7:{
    const count=a===2?2:a===4?3:1
    for(let i=0;i<count;i++){
      const d=(i-.5*(count-1))*(1-(a===2?.94:.18)*charge)
      add(2.94*d,a===4?abs(d)*1.18-.48:0,-.39*i,{rx:count>1?1.58:2.65,ry:count>1?1.58:2.65,angle:θ*(i%2?.69:-.71),yaw:.37*cos(i+θ)})
    }
    break
  }
  }
  return {s,p,f,a,L,H,W,step,windGain,clock,age,wave,life,grow,charge,kick,hit,burst,turn,θ,A,wide,close,gates}
}

// A curve receives [0,1] and writes into the same reusable vector at each
// sample. Width is the full feathered contour, in local metres.
export function paths(state,line,section?){
  const {s,p,f,a,L,H,W,step,clock:t,age,wave,life,grow,charge,kick,hit,burst,turn,θ,A,wide,close,gates}=state
  if(life<=0)return
  const detail=s.lod<2,N=detail?13:7
  const arc=(r,rx,rz,{rotation:rot,width:w,opacity,color,start=0,span=tau,z=0,height:h=2.7})=>{
    if(section==='Threads')return
    const C=cos(rot),S=sin(rot)
    line(w,opacity,color,(u,v)=>{
      const b=start+span*u,x=r*cos(b),y=rx*sin(b)
      v[0]=x*C-y*S;v[1]=h+x*S+y*C;v[2]=z+rz*sin(b)
    })
  }
  // Strong silhouette against the sky, illuminated seams on the ground.
  const strike=step(H,H+.12)*(1-step(W+.04,.927))
  for(let i=0;i<(detail?3:1);i++){
    const r=(.85+.22*i+1.14*charge+.24*kick)*wide
    arc(r,0,r,{rotation:0,width:.048+.02*i,opacity:.35+.32*charge,color:.32,start:t+i,span:tau*.86,z:0,height:.076+i*.014})
  }
  if(wave>=0){
    for(let i=0;i<3;i++){
      const r=.21+sqrt(wave+.002)*(5.42-.41*i)
      arc(r,0,r,{rotation:0,width:.26-.075*i,opacity:exp(-wave*2.7),color:.81-i*.31,start:0,span:tau,z:0,height:.084+.039*i})
    }
  }
  if(age>=0){
    const R=.14+4.9*(1-exp(-age*2.46))
    arc(R,R,0,{rotation:0,width:.25,opacity:exp(-3.23*age),color:.56,start:0,span:tau,z:.21})
    arc(R*.86,R*.5,R*.7,{rotation:A,width:.077,opacity:exp(-age*2.64),color:.89})
  }
  if(f===0){
    for(let j=0;j<gates.length;j++){
      const g=gates[j],cs=cos(g.angle),sn=sin(g.angle)
      const sign=j%2===1?-1:1
      // The blade tip arrives at the seam on the cut contact. A second,
      // faster stroke traverses the far side after the recoil.
      const reach=.96*(clamp((p-L)/(H-L))**2-1+step(H,H+.064)*1.36)
      for(let i=-1;i<=1;i++)line(i===0?.37:.067,step(L-.035,L+.04)*(1-step(H+.014,H+.119)),i===1?.28:.9,(u,v)=>{
        const x=sign*(reach-.98*(1-u))*4.1,y=.32*x*x*.083+i*.18*(1-u)
        v[0]=g.x+cs*x-sn*y;v[1]=g.y+sn*x+cs*y;v[2]=.44+.51*cos(u*PI)
      })
      for(let k=0;k<6;k++){
        const sign=k%2?-1:1,d=(k-2.5)*.043
        line(k<2?.13:.058,(.93-.08*k)*strike,.16+k*.09,(u,v)=>{
          const x=(u-.5)*2,plume=sin(u*PI)
          const b=g.rx*x,e=sign*g.ry*plume*(1.07+d+.1*sin(u*15+t*3+k))+.038*sin(u*61+t+k*33)
          v[0]=g.x+cs*b-sn*e;v[1]=g.y+sn*b+cs*e;v[2]=.15*sin(t+k+x*5)+.07
        })
      }
    }
  }else if(f===1){
    const angle=gates[0].angle,ca=cos(angle),sa=sin(angle)
    for(let i=0;i<N+5;i++){
      const b=i*2.39996+t*(1+i%3)*.65
      const z=hash(i+3),r=wide*(2.1+z*1.83)
      const incline=a===3&&i%2?-.76:.33
      line(.083+z*z*.36,.8-.25*z,z*.57,(u,v)=>{
        const q=b+u*5.1,x=cos(q)*r,y=sin(q)*r*incline+.093*cos(q*3+i)
        v[0]=x*ca-y*sa;v[1]=2.7+x*sa+y*ca;v[2]=sin(q)*r-.65
      })
    }
    for(let i=0;i<(a===2?14:7);i++){
      const sign=i%2?-1:1
      line(.17,(a===2?.72:.46)*strike,.51+i%3*.19,(u,v)=>{
        const q=t*3+12*u+i,x=sin(q)*(.11+u*.44),y=u*sign*3.1
        v[0]=ca*x-sa*y;v[1]=2.7+sa*x+ca*y;v[2]=.12+cos(q)*.34
      })
    }
  }else if(f===2){
    for(const g of gates){
      for(let i=0;i<3;i++){
        const end=(i+1)*turn,phase=age<0?charge:1
        const b=PI*.5+t*.16*turn+end*(1-phase)*tau*.75+(wave>0?wave*end:0)
        line(i===0?.17:.104,1,.62,(u,v)=>{
          v[0]=g.x+cos(b)*g.rx*(u-.075)*(1-.19*i)
          v[1]=g.y+sin(b)*g.ry*(u-.075)*(1-.19*i);v[2]=g.z+.31
        })
      }
    }
    if(a===2){
      const b=sin(3*age)*.73
      for(let j=0;j<5;j++)line(.088,.88,.72,(u,v)=>{
        v[0]=3.7*u*sin(b)+.068*(j-2)*u;v[1]=4.77-3.7*u*cos(b);v[2]=.48+u*.09
      })
    }
    for(let i=0;i<4;i++)arc(wide*(2.67+.1*i),1.96*wide,1.72,{rotation:.54*i,width:.055,opacity:.69,color:.34,start:t*.78+i,span:PI*1.43})
  }else if(f===3||f===5){
    const n=f===5?4:9
    for(let i=0;i<gates.length;i++){
      const g=gates[i],b=Math.atan2(g.y-2.7,g.x)
      for(let k=0;section!=='Rings'&&k<n;k++){
        const speed=k===0?1:1-.067*(k%4)
        const lead=clamp(charge*speed+.41*step(H,H+.09))
        const fade=step(L-.047,L+.024)*(1-step(H+.038,H+.246))
        const length=1-.92*step(H+.069,H+.248)
        line(k===0?.44:.114,fade*(1-.054*k),k===0?.88:.2+k*.033,(u,v)=>{
          const q=lead*(1-length+length*u),pulse=sin(q*PI)
          const swirl=(f===3?[8,1,1,16,3]:[1,2,1,6,13])[a]
          const w=(k===0?0:cos(k*3.44+q*swirl+t*3)*(.37+.05*a))+((f===3&&a===2)?1.53:i%2?.24:-.24)
          v[0]=g.x*(1-q)-sin(b)*w*pulse
          v[1]=2.7+(g.y-2.7)*(1-q)+cos(b)*w*pulse
          v[2]=g.z*(1-q)+pulse*(.42+.47*sin(k*3.44+q*swirl+t*3))
        })
      }
      for(let ring=0;section!=='Threads'&&ring<(detail?2:1);ring++){
        const radius=1.09+.071*ring,c=cos(g.angle),h=sin(g.angle)
        line(.061,.82,.62,(u,v)=>{
          const b=u*PI*1.74+t*(ring?-.61:.67)+i+ring*3
          const x=cos(b)*radius*g.rx,y=sin(b)*radius*g.ry
          v[0]=g.x+cos(g.yaw)*(x*c-y*h)
          v[1]=g.y+x*h+y*c;v[2]=g.z-sin(g.yaw)*(x*c-y*h)+.012
        })
      }
    }
  }else if(f===4){
    const g=gates[0]
    for(let i=0;i<N+1;i++){
      const sign=i%2?-1:1,dist=i/(N+1)
      line(.07+.14*dist,.85-.52*dist,.07+.61*dist,(u,v)=>{
        const x=g.rx*(2*u-1)*1.13
        const y=(1.03+dist*.51)*sin(PI*u)*g.ry*sign+.12*sin(9*u+t*4+i)
        v[0]=x*cos(g.angle)-y*sin(g.angle);v[1]=2.7+x*sin(g.angle)+y*cos(g.angle);v[2]=.3*cos(6*u+i+t)
      })
    }
    for(let i=0;i<9;i++){
      const b=tau*i/9
      line(.107,.72*step(L,L+.08)*(1-step(H,H+.08)),.33,(u,v)=>{
        const q=charge*(.48+.52*u),d=4.23*(1-q),angle=b+q*(a===4?3.1:1.23)
        v[0]=cos(angle)*d;v[1]=2.7+.66*d*sin(angle);v[2]=.74+d*.4
      })
    }
  }else if(f===6){
    const n=[6,3,4,9,7][a]
    for(let j=0;j<(a===2?3:2);j++){
      const spin=θ*(j%2?-1:1),r=wide*(2.96-.19*j)+.33*(1-charge)
      for(let i=0;i<n;i++){
        const angle=(i*2/n)*PI+spin
        line(.116,.91,.41+.23*j,(u,v)=>{
          const y=r*((1-u)*sin(angle)+u*sin(angle+tau/n))
          const x=r*((1-u)*cos(angle)+u*cos(angle+tau/n))
          v[0]=x;v[1]=2.7+y*cos(j*1.17);v[2]=.21+y*sin(j*1.17)
        })
      }
    }
  }else{
    const n=6+a*2
    for(let i=0;i<n;i++){
      const b=tau*i/n+θ*.84,lobe=.49+.51*(i%2)
      for(let j=0;j<(detail?3:2);j++)line(j===2?.27:.083,.76,.14+.24*j,(u,v)=>{
        const k=b+sin(u*tau)*(.35+j*.067)+.46*cos(u*PI+t*.85)
        const r=(.7+sin(u*PI)*(2.18+.63*lobe+.72*strike))*wide
        v[0]=cos(k)*r;v[1]=2.7+.74*sin(k)*r;v[2]=.25+sin(u*tau+i+t)*1.16
      })
    }
  }
}
