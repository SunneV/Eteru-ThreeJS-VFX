// Each factory binds only the operations used by this authored attack.
const {sin,cos,floor,PI}=Math,tau=2*PI

export function judgment({sat,front,origin,shift,flare,rays,glyph,shock,impact,burst}){
  return (p,t,w,hit)=>{ // executioner
    const v=sat((p-.31)/.24)**3
    const q=[0,.03+3.54*(1.-v),0],top=shift(q,0,5.87,0)
    glyph([0,4.41,-.09],front,2.79,w(.0,.78),t*.23)
    rays(q,top,2.48,w(.0,.81),2)
    rays(shift(q,0,.4,0),top,.23,w(.0,.85),0)
    flare(q,1.93,w(.13,.68),.72)
    impact(origin,(p-hit)/.45,1.55)
    rays([-4.72,.23,0],[4.72,.23,0],.54,w(.57,.74))
    burst([0,1.98,0],(p-.71)/.29,1.36,34)
    shock(origin,(p-.71)/.29,5.19)
  }
}

export function constellation({ease,front,origin,shift,sphere,flare,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // constellation
    const k=w(.03,.71),c=[0,2.44,0],span=1.-ease((p-.47)/.16)
    const points=[]
    for(let i=0;i<11;i++){
      const a=i*tau/11+t*.23
      const q=shift(c,4.32*cos(a)*span,2.27*sin(a)*span,1.28*cos(3*a)*span)
      points.push(q)
      flare(q,1.43,w(i*.02,.68),.74)
      sphere(q,.148,w(i*.02,.67),0)
    }
    for(let i=0;i<11;i++){
      rays(points[i],points[(i+4)%11],.088,w(.072+i*.021,.69),0,i)
      if(i%2===0)rays(points[i],c,.113,w(.28,.69),3,i)
    }
    glyph(c,front,2.16,k,t)
    rays(c,origin,.99,w(.56,.78))
    burst(c,(p-hit)/.36,1.31);impact(origin,(p-hit)/.37,1.37)
  }
}

export function caldera({out,up,origin,shift,shards,flare,rays,disc,impact,burst}){
  return (p,t,w,hit)=>{ // caldera
    for(let j=0;j<18;j++){
      const i=floor(j*.5),d=j%2?1:-1,a=i*.041
      const x=d*(.84+2.87*sin(i*.36))
      const q=[x,.049,2.32-i*.58]
      const k=w(a,a+.43)
      const h=(1.79+shards[i][1]*2.53)*out((p-a)*7.4)
      const end=shift(q,d*.44,h,.0)
      disc(q,up,1.58,k,2,t*.07)
      rays(q,end,.39,k,0,i)
      flare(end,.84,k)
      impact(q,(p-a)/.33,.46)
    }
    rays(origin,[0,6.2,0],1.73,w(.43,.79))
    burst(origin,(p-hit)/.34,1.57,42)
    impact(origin,(p-hit)/.34,1.81)
  }
}

export function heart({ease,out,pulse,shift,shards,sphere,flare,rays,disc,shock,burst}){
  return (p,t,w,hit)=>{ // supernova
    const c=[0,2.91,0],u=ease(p/.39)
    const s=(.63+1.27*u)*(1.-ease((p-.39)/.17))*(.91+.09*sin(t*9.6))
    sphere(c,s,1.,0)
    for(let i=0;i<3;i++){
      const a=i*tau/3+t*.42
      disc(c,[cos(a),.61,sin(a)],1.26*s,w(.0,.59),1,t*i)
    }
    flare(c,3.48,pulse(p,hit,.078)*1.36,.87)
    for(let i=0;i<25;i++){
      const a=tau*i/25,v=out((p-hit)/.34),dist=4.72*v
      const q=shift(c,cos(a)*dist,sin(a)*dist*.69,shards[i][1]*v*2.4)
      rays(c,q,.11+shards[i][3]*.21,w(hit,.89),4,i,[sin(a)*.41,cos(a)*.31,0])
    }
    burst(c,(p-hit)/.44,1.35,34)
    for(let j=0;j<3;j++)shock(c,(p-hit-j*.051)/.33,4.22+j*.48,1.14,[.36*j,.19*j,1.])
  }
}

export function apotheosis({sat,up,front,origin,shift,mix,sphere,flare,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // apotheosis
    const c=[0,3.51,-.66],k=w(.0,.73)
    sphere(c,1.54,k,2)
    glyph(c,front,2.66,k,t*.28)
    for(let i=0;i<9;i++){
      const a=i*PI/8,q=[4.34*cos(a),1.16+4.48*sin(a),-1.11]
      const s=w(i*.023,.66+i*.012)
      glyph(q,front,.89,s,-t+i)
      const end=[q[0]*.78,.036,.13]
      const p0=mix(q,end,sat((p-.19-i*.028)/.18)**2)
      rays(p0,shift(p0,.4*cos(a),2.11,.0),.56,s,2)
      rays(q,p0,.19,s)
      impact(end,(p-.37-i*.028)/.26,.5)
    }
    const q=[0,1.3,.03]
    for(let d of [-1,1])rays([d*4.85,5.63,.02],q,1.01,w(.49,.78),0,d)
    flare(q,3.1,w(.54,.77),.79)
    glyph(origin,up,4.02,w(.21,.88),-t*.43)
    burst(q,(p-hit)/.33,1.4,42);impact(origin,(p-hit)/.32,1.78)
  }
}
