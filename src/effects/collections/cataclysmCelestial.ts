// Each factory binds only the operations used by this authored attack.
const {sin,cos,max,floor,PI}=Math,tau=2*PI

export function collision({flavor,ease,out,pulse,mix,shards,flare,rays,shock,impact,burst,bodies}){
  return (p,t,w,hit)=>{
    bodies.moons(p,t,hit)
    const c=[0,2.6,0],age=p-hit
    flare(c,2.67,pulse(p,hit,.024)*1.5,1)
    if(age>0)for(let i=0;i<20;i++){
      const a=i*2.4,s=shards[i],d=out(age/.23)*(.55+3.26*s[0])
      const point=[(s[1]-.5)*d*.74,2.6+cos(a)*d,sin(a)*d]
      rays(mix(c,point,.58),point,.027+.11*s[2],1-ease(age/.18),flavor===2?3:1,a)
    }
    burst(c,(p-hit)/.39,1.36,37)
    impact(c,(p-hit)/.43,1.6)
    shock(c,(p-hit)/.29,4.6,.41,[.18,.71,.67])
  }
}

export function throne({out,origin,polar,mix,dir,flare,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // successive seals feed a descending celestial shaft
    for(let i=0;i<5;i++){
      const a=w(i*.046,.76-i*.041)
      const h=5.81-i*.83
      const s=(3.91-i*.49)*out((p-i*.046)*4.6)
      glyph([0,h,0],[.1*sin(t+i),1,.13],s,a,dir*t*(i%2?.6:-.6))
      if(i>0)rays([0,h,0],[0,h+.89,0],.37,a)
      for(let j=0;j<3;j++){
        const angle=t*.6+j*tau/3+i*.42
        flare(polar(angle,s*.833,h),.74,a,.38)
      }
    }
    const top=[0,5.87,0],v=out((p-.27)/.27)
    rays(top,mix(top,origin,v),1.17,w(.27,.83),0,t)
    flare([0,5.72,0],2.42,w(.13,.74),.66)
    impact(origin,(p-hit)/.46,1.68);burst(origin,(p-hit)/.41,1.2)
  }
}

export function rain({flavor,ease,fine,origin,shift,mix,shards,flow,dir,rays,impact,burst,bodies}){
  return (p,t,w,hit)=>{ // meteor chain
    bodies.begin(t,p)
    const num=floor(flow*21)
    for(let i=0;i<num;i++){
      const s=shards[i],x=(p-.39*s[0]-.01)/.279
      if(x<0)continue
      const q=[(s[1]-.5)*8.71,.075,(s[2]-.5)*5.7]
      const size=.115+.256*s[3]
      if(x<1){
        const head=bodies.fall(i,x,s,q,dir)
        bodies.stone(head,size,t,i)
        const tail=bodies.fall(i,max(0,x-.34),s,q,dir)
        rays(head,tail,size*(flavor===6?1.39:1.06),.79,flavor===2?3:0,i,[.26*sin(i),.18*cos(t+i),.29])
        if(fine)rays(head,shift(tail,.38*sin(i),-.29,.25*cos(i)),size*.27,.55,0,i+3)
      }
      impact(q,(x-1)*1.6,size*1.88)
    }
    const x=ease((p-.35)/.32),a=[-2.67*dir,6.55,-.86],b=mix(a,origin,x)
    bodies.stone(b,.93*w(.32,.71),t,11)
    rays(a,b,.53,w(.35,.69),0,2,[.24,.59,-.57])
    impact(origin,(p-hit)/.33,1.87);burst(origin,(p-hit)/.32,1.23)
  }
}

export function arsenal({sat,ease,origin,polar,shift,dir,flare,rays,impact,burst}){
  return (p,t,w,hit)=>{ // rain of swords
    for(let j=0;j<15;j++){
      const a=tau*j/15,b=.27+j*.014
      const h=(1.-sat((p-b)/.124)**2)*(3.66+.48*cos(3*a))
      const base=polar(a+.85*dir*(1.-ease(p/.4)),2.81,.048,.73)
      const sword=shift(base,0,h,0)
      rays(sword,shift(sword,.43*cos(a),1.87,.43*sin(a)),.63,w(.009*j,.83),2,a)
      flare(sword,.65,w(.036,.63),.14)
      impact(base,(p-b-.124)/.23,.56)
    }
    const s=[0,4.35*(1.-sat((p-.46)/.18)**2),0]
    rays(s,shift(s,0,4.35,0),1.32,w(.36,.86),2)
    rays(s,[0,6.17,0],.59,w(.38,.69))
    impact(origin,(p-hit)/.36,1.64);burst(origin,(p-hit)/.31)
  }
}

export function hunger({ease,pulse,front,shift,shards,dir,sphere,flare,rays,disc,shock,burst}){
  return (p,t,w,hit)=>{ // accretion disk
    const c=[0,2.8,0],v=w(.0,.68)
    const size=(.32+1.24*ease(p/.39))*(1.-ease((p-.52)/.13))
    sphere(c,size,1,2)
    for(let i=0;i<4;i++)disc(c,[.18,.88,.27+i*.09],size*(1.64+i*.41),v*.72,1,t*.87+i)
    for(let i=0;i<26;i++){
      const s=shards[i],a=t*dir*(.36+s[1]*.83)+i*2.399
      const u=(1.-ease((p-.15*s[3])/(.64-.15*s[3])))
      const rad=(2.51+2.48*s[1])*u
      const start=shift(c,rad*cos(a),u*(s[2]-.5)*4.,rad*.51*sin(a))
      rays(start,shift(start,.44*sin(a),.69*u,.41*cos(a)),.217*u,v,1,a)
      if(i%3===0)rays(start,c,.21,v,4,a,[sin(a),1.26*s[2],cos(a)])
    }
    flare(c,3.54,pulse(p,.65,.061)*1.83,.77)
    burst(c,(p-hit)/.35,1.13,32);shock(c,(p-hit)/.28,5.3,1.19,front)
  }
}

export function eclipse({ease,front,shift,shards,dir,sphere,flare,rays,glyph,shock,burst}){
  return (p,t,w,hit)=>{ // eclipse
    const c=[0,3.21,0],k=w(0,.82)
    sphere(c,1.57,k,0)
    sphere([3.62*dir*(1.-ease(p/.54)),3.21,.26],1.61,k,2)
    glyph(c,front,2.78,k,t*.26)
    for(let j=0;j<24;j++){
      const a=t*.22+j*tau/24
      const v=w(.015*j,.79)
      rays(shift(c,1.63*cos(a),1.63*sin(a),0),shift(c,(1.8+shards[j][1])*cos(a),(1.8+shards[j][1])*sin(a),.02),.096,v,4,j)
    }
    rays([-5.22,3.21,.1],[5.22,3.21,.1],.38,w(.49,.81),0,1.2)
    flare(c,2.97,w(.46,.79),1.25)
    burst(c,(p-hit)/.4,1.32)
    shock(c,(p-hit)/.43,5.42,1.24)
  }
}

export function gates({out,up,origin,mix,dir,sphere,flare,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // array of seven portals
    for(let j=0;j<7;j++){
      const a=j*PI/6,pos=[4.26*cos(a),1.31+3.68*sin(a),-.8]
      const n=[-.4*cos(a),-.33*sin(a),1]
      const k=w(.036*j,.79-j*.018)
      glyph(pos,n,1.16,k,t*dir*(j%2?1:-1))
      sphere(pos,.31*k,1,0)
      flare(pos,1.23,k)
      const f=.29+.04*j
      rays(pos,mix(pos,origin,out((p-f)/.092)),.38,w(f,.765),0,j)
    }
    const k=w(.27,.75)
    glyph(origin,up,3.7,k,t*.7)
    flare(origin,2.54,k,.66)
    burst(origin,(p-hit)/.39,1.37)
    impact(origin,(p-hit)/.38,1.51)
  }
}

export function spiral({ease,up,front,origin,sphere,flare,rays,glyph,shock,burst}){
  return (p,t,w,hit)=>{ // double helix
    const v=ease(p/hit),k=w(.0,.73)
    const h=.29+4.06*v,c=[0,h,0]
    for(let d of [-1,1]){
      let a=origin
      for(let j=1;j<=16;j++){
        const u=j/16,theta=t*2.8+u*tau*1.67
        const s=sin(PI*u)*d*(2.15-.67*v)
        const b=[cos(theta)*s,h*u,sin(theta)*s]
        rays(a,b,.31,k,4,j)
        if(j%3===0)flare(b,.81,k*.66)
        a=b
      }
    }
    sphere(c,.38+.71*v,k,0)
    glyph(c,up,1.42+v,k,t)
    shock(c,(p-hit)/.29,4.1,1.,front)
    burst(c,(p-hit)/.3,1.24)
  }
}
