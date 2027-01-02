// Each factory binds only the operations used by this authored attack.
const {sin,cos,min,PI}=Math,tau=2*PI

export function crown({ease,out,up,origin,polar,shards,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // closing stone ring
    for(let i=0;i<23;i++){
      const a=i*tau/23
      const q=polar(a,3.75,.026,.55)
      const start=.21*shards[i][0]
      const u=out((p-start)/.25),v=ease((p-.36)/.27)
      const y=.38+2.63*u+shards[i][1]
      const end=polar(a,4.43-3.97*v,y*u,.57)
      rays(end,q,.39+.26*shards[i][2],w(start,.83),1,a)
      impact(q,(p-start)/.33,.41)
    }
    const h=4.94*out((p-.22)/.42)
    rays([0,h,0],origin,1.24,w(.16,.88),1,t*.21)
    glyph([0,h*.74,0],up,2.86,w(.29,.83),t*.24)
    burst([0,3.73,0],(p-hit)/.36,1.16)
    impact(origin,(p-hit)/.37,1.66)
  }
}

export function bastion({ease,out,up,front,origin,polar,sphere,flare,rays,glyph,shock,burst}){
  return (p,t,w,hit)=>{ // closing cage
    const v=ease((p-.23)/.42)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      const q=polar(a,3.41,.03,.69)
      const top=polar(a,3.41*(1.-v),out((p-.018*i)*4.)*(5.17-2.24*v),.69)
      rays(q,top,.26,w(.018*i,.84),0,a,[v*2.21*cos(a),v*2.11,v*2.21*sin(a)])
      flare(top,1.07,w(.015*i,.74),.19)
      if(i%3===0)glyph(q,up,1.26,w(.05,.81),t*.43)
    }
    glyph(origin,up,4.11,w(.0,.83),t*.38)
    const c=[0,2.91,0]
    sphere(c,v*.87,w(.44,.8),2);burst(c,(p-hit)/.35,1.09)
    shock(c,(p-hit)/.32,4.64,.97,front)
  }
}

export function cascade({out,up,origin,shift,dir,sphere,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // cascading sigils
    for(let i=0;i<9;i++){
      const a=i*tau/9,q=[(i-4)*1.06,.042,1.32*sin(a*2.)]
      const start=i*.037,at=.199+i*.04
      glyph(q,up,1.25,w(start,at+.18),t*dir+a)
      const top=shift(q,.18*cos(a),.13+3.4*out((p-at)/.11),.18*sin(a))
      rays(q,top,.37,w(at,at+.19),0,a)
      rays(top,[0,1.17,0],.12,w(.424+i*.018,.67),3,i)
      impact(q,(p-at)/.211,.53)
    }
    sphere([0,1.17,0],.68,w(.44,.68),0)
    impact(origin,(p-hit)/.34,1.49);burst([0,1.17,0],(p-hit)/.31)
  }
}

export function hourglass({sat,ease,origin,shift,mix,dir,sphere,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // hourglass
    const v=ease((p-.42)/.24),k=w(.0,.72)
    const c=[0,2.71,0]
    for(let d of [-1,1]){
      const q=shift(c,0,d*2.45*cos(v*PI),sin(v*PI)*d*2.45)
      const normal=[0,cos(v*PI),sin(v*PI)]
      glyph(q,normal,3.4,k,t*d)
      for(let i=0;i<12;i++){
        const a=i*tau/12+dir*t*.61
        const edge=shift(q,2.58*cos(a),-2.58*sin(a)*normal[2],2.58*sin(a)*normal[1])
        rays(edge,c,.135,k,4,a)
        const crystal=mix(edge,c,.52+.42*sin(p*6.+a))
        rays(crystal,shift(crystal,.14,.38,.0),.14,k,1,a)
      }
    }
    const q=shift(c,.0,-2.62*sat((p-.53)/.15)**2,0)
    sphere(q,.71,w(.0,.73),1,p)
    impact(origin,(p-hit)/.32,1.69);burst(origin,(p-hit)/.31)
  }
}

export function barrage({ease,up,sphere,flare,rays,disc,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // orbital sweep
    const v=ease(p/.74),k=w(.0,.81)
    const satPos=[-3.63+7.26*v,5.47,-.74]
    const target=[-4.3+8.56*v,.04,1.48*sin(v*PI*5.)]
    glyph(satPos,[0,.82,.59],1.44,k,-t)
    sphere(satPos,.47,k,1,1.71)
    rays(satPos,target,.54,k)
    glyph(target,up,1.56,k,t)
    flare(target,1.83,k,.39)
    for(let i=0;i<13;i++){
      const u=i/12,q=[-4.3+8.56*u,.05,1.48*sin(u*PI*5.)]
      impact(q,(v-u)/.28,.58)
      if(u<v)disc(q,up,.84,w(.0,.84),2,t*.06)
    }
    const c=[4.21,.06,0]
    impact(c,(p-hit)/.3,1.51);burst(c,(p-hit)/.28,1.09)
  }
}

export function braid({ease,up,origin,polar,dir,sphere,flare,rays,glyph,impact,burst}){
  return (p,t,w,hit)=>{ // three spirit serpents
    const v=ease(p/hit),k=w(.0,.72)
    for(let i=0;i<3;i++){
      let prev
      for(let j=0;j<=17;j++){
        const u=j/17
        const a=dir*(t*1.26-2.81*u)+i*tau/3
        const radius=(1.34+2.66*sin(PI*v))*(1.-ease((v-.67)*3.1-u*.61))
        const pos=polar(a,radius,.14+(1.-v)*3.73+1.02*(1.+cos(2.*a))*u,.72)
        if(prev)rays(prev,pos,.38*(1.-u)+.061,k,4,j)
        if(j===0){sphere(pos,.34,k,0);flare(pos,1.14,k)}
        prev=pos
      }
    }
    glyph(origin,up,3.46,w(.19,.74),t*.71)
    impact(origin,(p-hit)/.32,1.58);burst(origin,(p-hit)/.33,1.41)
  }
}

export function awakening({sat,ease,up,origin,polar,shift,shards,dir,sphere,rays,glyph,shock,impact,burst}){
  return (p,t,w,hit)=>{ // reverse meteor
    const v=ease(p/.42)
    for(let j=0;j<21;j++){
      const a=j*2.39996,s=shards[j]
      const y=.18+v*(.69+s[0]*2.46)+3.79*sat((p-.48-s[1]*.093)/.23)**2
      const k=w(s[1]*.12,.73+s[2]*.031)
      const q=polar(a+dir*.42*t*(1.-v),1.02+2.89*s[2],y,.67)
      sphere(q,.17+s[3]*.27,k,1,v)
      rays(q,shift(q,.0,-min(y-.03,1.84),0),.14,k,0,j)
      if(j%4===0)impact([q[0],.03,q[2]],(p-s[1]*.14)/.28,.51)
    }
    glyph(origin,up,4.46,w(.01,.84),-t*.3)
    rays(origin,[0,6.1,0],1.17,w(.43,.88),0)
    burst([0,3.47,0],(p-hit)/.33,1.46)
    shock(origin,(p-hit)/.35,4.67)
  }
}
