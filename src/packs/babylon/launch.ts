const {sin:S,cos:C,PI:pi,min}=Math,tau=2*pi

export function bindLaunch(ctx){
  const {frame,scene,detail,steps,u,add,between,polar,each,both,down,portal,path,line,flare,arc,rayBeam,links,shard}=ctx
  return function launch(a,b,g,z){
    const {t,h,wx,wz}=frame
    if(z<.002)return
    const end=between(a,b,g),at=v=>between(a,b,v*g)
    const w=.41*z
    flare(a,.48+z*.91,1.22)
    switch(scene.flight){
      case 'lance':
        rayBeam(a,end,w*1.41)
        both(i=>path(steps,.09,.89,v=>add(at(v),i*v*.58*z,.12*S(v*12+t),.24*C(v*8)),.78))
        break
      case 'braid':
        both(i=>path(steps,w*.68,2.1,f=>add(at(f),i*.7*S(f*10.-3.*t)*S(f*pi),0,i*.7*C(f*10.-3.*t)*S(f*pi)),.47))
        for(let i=1;i<5;i++)arc(at(i/5),.67*S(pi*i/5),i+t,4.19,.042,{tilt:down})
        break
      case 'zig':{
        const q=Math.floor(t*13.)+.91*u((t*13.)%1,.52,1)
        const bolt=(v,j)=>add(at(v),S(v*pi)*S(v*67+q+j)*.38,S(v*pi)*C(v*39-q+j)*.31,.2*S(v*117+q))
        path(detail?78:39,w*.37,2.12,v=>bolt(v,0))
        path(27,w*1.47,.43,v=>bolt(v,0))
        if(detail)for(let i=0;i<5;i++)path(12,.054,.78,v=>add(bolt((i+.5+v*.63)/6,0),v*.56*S(i+q),v*.78*C(2*i+q)),.73)
        break
      }
      case 'arch':
        each(5,(s,i)=>path(steps,w*(i?.19:.82),i?.83:1.9,v=>{
          const f=v*g,e=S(f*pi)
          return add(at(v),.32*e*C(s+t),e*(2.5+.51*S(s+t)),e*S(s+t))
        },.37))
        break
      case 'bite':
        both(i=>{
          const p=add(at(.48),1.29*i,.57)
          shard(a,p,w*.63);shard(p,end,w*.85)
          path(steps,w*.53,.86,v=>add(at(v),i*1.38*S(v*pi),.57*S(v*pi)),.83)
        })
        break
      case 'chain':
        links(a,end,.23+.24*S(t*3),.207)
        both(i=>line(add(a,i*.3),end,.074*z,.64))
        shard(at(.77),end,.24)
        break
      case 'flute':
        rayBeam(a,end,w*.61)
        for(let i=0;i<9;i++){
          const v=(i+t*3)%9/9
          arc(at(v),(.31+v*1.11)*z,0,tau,.022+.087*v,{tilt:1.21,bright:.89})
        }
        break
      case 'spiral':
        each(3,s=>path(steps,w*.48,1.8,f=>polar(at(f),z*(1.29-.99*f),s+f*10-t*2.7,1.31),.83))
        break
      case 'arc':{
        const angle=Math.atan2(end[1]-a[1],end[0]-a[0])
        const p=polar(end,-1.62,angle)
        for(let i=0;i<4;i++)arc(p,1.62-i*.15,angle-1.42,2.84,i?.045:w,{tilt:.24,bright:i?.9:1.93,fade:1.})
        both(i=>line(a,polar(p,1.62,angle+i*1.41),.066*z,.69))
        break
      }
      case 'drill':
        rayBeam(a,end,w)
        each(3,s=>path(steps,w*.42,2.05,v=>polar(at(v),z*(1.-v)*1.53,s+v*18-t*4,1.31),.42))
        break
      case 'refract':{
        const p=at(.32)
        rayBeam(a,p,w)
        each(6,s=>{
          const f=polar(at(.71),1.24*z,s+t,.72)
          line(p,f,.11*z,1.03);line(f,end,.15*z,1.21);flare(f,.62*z)
        })
        break
      }
      case 'rake':
        for(let i=0;i<7;i++){
          const f=S(h*15-.13*i)
          const p=add(end,1.78*f,.01,.77*C(h*15-.13*i))
          if(!i)rayBeam(a,p,w*.82)
          else line(a,p,.09*z,.83-i*.09)
          flare(p,.49*z)
        }
        break
      case 'vein':
        path(steps,w*.63,1.89,f=>add(at(f),.29*S(f*9+t)*S(f*pi),.33*S(f*12)*S(f*pi)),.61)
        for(let i=0;i<8;i++){
          const d=(i+.5)/9,p=add(at(d),.29*S(d*9+t)*S(d*pi),.33*S(d*12)*S(d*pi))
          path(18,.052*z,.91,v=>add(p,v*.84*S(i*4.),v*1.27+.11*S(v*10.),v*.34),.75)
        }
        break
      case 'orbit':
        each(3,(s,i)=>{
          const atAngle=f=>polar(at(f),1.33*S(f*pi),s+7*f+t*1.86,.99)
          path(steps,w*.27,.92,atAngle,.53)
          const p=atAngle(.24+.54*(.5+.5*S(t+s)))
          portal(p,.27*z,.27*z);flare(p,.62*z)
        })
        break
      case 'cut':
        path(steps,w*.63,1.86,v=>add(at(v),.53*S(v*pi),0,.41*S(v*pi)),.81)
        for(let i=0;i<5;i++){
          const p=at(.14+.17*i),f=(-.63+.23*S(i))*(i%2?1:-1)
          path(22,w*(i===2?.76:.27),1.22,v=>polar(p,z*(2*v-1)*(2.66-.37*i),f+.19*(v-.5)),.98)
        }
        break
      case 'spear':
        shard(a,end,w*.91)
        both(i=>{shard(at(.74),add(at(.51),.64*i),w*.26)
          line(add(at(.36),.17*i),end,.045*z,.89)})
        arc(at(.74),.67*z,t,tau,.087,{tilt:1.15})
        break
      case 'pendulum':{
        const p=add(end,1.39*S(t*2.7),.71*(1-C(t*2.7)))
        links(a,p,.18)
        portal(p,.49*z,.49*z,{type:2,spin:t})
        arc(a,Math.hypot(p[0]-a[0],p[1]-a[1]),-2.42,1.88,w*.38,{tilt:.15,bright:.95,fade:.97})
        break
      }
      case 'rain':
        for(let i=0;i<(detail?51:26);i++){
          const v=(t*.63+i*.174)%1,x=S(i*52)*1.81,y=C(i*41)*1.33
          line(add(at(v),x,0,y),add(at(min(1,v+.17)),x+.046*wx,0,y+.045*wz),(.034+.036*(i%3))*z,.93)
        }
        break
      case 'ribbon':
        for(let i=-6;i<=6;i++)path(steps,.042*z,.71,v=>add(at(v),(.47*i/6+1.12*S(v*8-t*2))*S(pi*v),.092*i*S(pi*v)*S(v*5),.66*C(v*8-t*2)),.82)
        break
    }
    flare(end,1.28*z,1.07)
  }
}
