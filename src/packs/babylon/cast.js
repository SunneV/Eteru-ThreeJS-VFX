const {sin:S,cos:C,PI:pi}=Math,tau=2*pi

export function bindCast(ctx){
  const {frame,scene,steps,add,polar,each,both,down,portal,path,line,arc,rune,links,shard,floor,up,left,right}=ctx
  return function cast(g,b){
    const {t}=frame
    let A=up,B=floor
    const z=1.-.42*b,d=t*.41
    switch(scene.source){
      case 'sun':
        portal(A,1.56*g,1.56*g,{type:0,spin:0,tilt:.53})
        rune(A,1.71*g,d,.53)
        each(16,(a,i)=>shard(polar(A,1.57*g,a+d,.53),polar(A,(i%2?2.16:1.88)*g,a+d,.53),.046))
        break
      case 'fault':
        A=[-.32,3.86,-.65];B=[1.29,.17,.42]
        portal(A,g*3.47,g*.85*z,{type:3,spin:.18})
        both(i=>path(steps,.073,1.02,v=>add(A,(v-.5)*7.8*g,((v-.5)*1.45+.91*i*S(v*pi)+.23*S(v*27+t))*g),.84))
        break
      case 'twins':
        A=left;B=right
        both(i=>{
          const p=i<0?A:B
          portal(p,1.25*g,1.25*g,{type:0,spin:0,tilt:.14*i})
          rune(p,1.33*g,d*i,.14*i)
          arc(p,1.62*g,d*i,4.31,.11,{tilt:.14*i,bright:.88,fade:.84})
        })
        break
      case 'tidal':
        A=[-2.76,.46,0];B=[2.76,.46,0]
        both(i=>{
          const p=i<0?A:B
          portal(p,1.67*g,1.61*g,{type:0,spin:0,tilt:1.24})
          each(3,(a,j)=>arc(add(p,0,j*.14),g*(1.9-j*.24),a+t*i,4.,.082,{tilt:1.26,bright:.94,fade:.87}))
        })
        break
      case 'iris':
        A=[0,3.62,-.52]
        portal(A,g*2.15,1.43*g*z,{type:0,spin:0,tilt:.1})
        both(i=>path(steps,.154,1.,v=>add(A,(v-.5)*5.82*g,i*g*S(v*pi)*1.49*z),.87))
        portal(add(A,.25*S(t),0,.21),.34*g,1.27*g*z,{type:2})
        break
      case 'locks':
        A=[0,3.69,-.38];portal(A,g*1.58,g*1.58,{type:1,spin:pi/4});rune(A,g*1.73,d)
        both(i=>{
          const p=add(A,i*1.44*g,0,.12)
          links(add(A,i*4.44*g,1.56,.16),p,.9*(1-b))
          shard(p,add(p,i*.45,.67),.11)
        })
        break
      case 'lily':
        A=[0,3.6,-.61];portal(A,1.66*g,1.66*g,{type:4})
        each(7,(a,i)=>path(Math.floor(steps*.55),.072,.96,f=>polar(A,g*(.76+1.6*S(f*pi)),a+.59*(f-.5)+d*.67,.12),.65))
        break
      case 'abyss':
        A=[0,3.62,-.75]
        portal(A,g*1.86,g*1.86)
        each(5,a=>path(steps,.125,.79,f=>polar(A,g*(1.67+f*1.42),a+f*2.74-t,.25*S(5*f)),.94))
        break
      case 'kite':
        A=[-1.6,3.55,-.39];B=[1.71,.26,.45]
        portal(A,1.93*g,2.21*g,{type:2})
        each(4,(a,i)=>{const p=polar(A,g*(i%2?2.13:1.87),a)
          line(p,polar(A,g*(i%2?1.87:2.13),a+down),.068)
          shard(p,polar(A,g*2.46,a),.08)})
        break
      case 'furnace':
        A=[0,3.82,-.56]
        for(let i=3;i>=0;i--){
          const p=add(A,0,i*.53)
          const R=g*(1.16+i*.23-.19*S(t*2+i))
          if(i===0)portal(p,R,R,{type:0,spin:0,tilt:1.08})
          arc(p,R,0,tau,.14,{tilt:1.08});arc(p,R*1.13,d*(i%2?1:-1),4.4,.046,{tilt:1.08})
        }
        break
      case 'spire':
        A=[-2.2,4.66,-.34];B=[1.6,.14,.12]
        portal(A,g,g,{type:2})
        both(i=>{line(add(A,i*1.04*g,-4.55),A,.097)
          for(let j=1;j<=4;j++)shard(add(A,i*.23*j*g,-j),add(A,i*.41*j*g,-j+.66),.092)})
        break
      case 'steps':
        A=[-1.9,4.31,-.62];B=[1.64,.21,.13]
        portal(A,g*1.13,g*1.13,{type:1})
        for(let i=0;i<7;i++){
          const p=add(A,0,-.96-.47*i,i*.16)
          each(4,a=>line(polar(p,(1.27+i*.31)*g,a+.69,down),polar(p,(1.27+i*.31)*g,a+.69+down,down),.065))
        }
        break
      case 'roots':
        A=[-2.44,1.68,-.35];B=[1.58,.22,.46]
        portal(A,1.16*g,1.32*g,{type:4})
        each(9,(a,i)=>path(22,.081,.88,f=>add(A,(.45+1.35*f)*C(a)*g+.089*S(f*9+i+t),-1.62*f,1.35*S(a)*f),.61))
        break
      case 'moon':
        A=[1.22,3.77,-.7];B=[-1.26,.51,.28]
        portal(A,1.9*g,1.9*g)
        both(i=>arc(add(A,i*.34,0,.12),g*1.71,.63+d*i,3.91,.28,{tilt:.26,bright:.92,fade:1}))
        break
      case 'eclipse':
        A=[0,3.58,-.8]
        portal(A,1.92*g,1.92*g)
        portal(add(A,.46*C(d),.21,.16),1.53*g,1.53*g)
        each(4,(a,i)=>arc(A,g*(2.08+i*.1),a-d,2.4,.11,{tilt:.17,bright:.85,fade:.96}))
        path(28,.086,.78,v=>add(A,(v-.5)*8.73*g),1)
        break
      case 'horns':
        portal(A,1.27*g,1.27*g,{type:1,spin:.785})
        both(i=>{for(let j=0;j<3;j++)path(32,.11-j*.025,.93,f=>add(A,i*g*(.37+(2.56+j*.22)*f),1.46*f-1.57*S(f*pi),.47*f),.86)})
        break
      case 'pendulum':
        A=[1.71*S(d*2),3.35+.53*Math.abs(C(d*2)),-.38]
        links([0,5.97,-.53],A,.16)
        portal(A,1.19*g,1.22*g,{type:2,spin:d})
        rune(A,1.24*g,d)
        B=[-.83*A[0],.22,.44]
        break
      case 'basin':
        A=[0,4.21,-.59]
        portal(A,2.84*g,2.84*g,{type:0,spin:0,tilt:1.2})
        for(let i=0;i<5;i++)arc(add(A,0,.26*i),g*(2.91-.17*i),0,tau,.052,{tilt:1.2})
        break
      case 'pylons':
        A=[-2.52,3.94,-.5];B=[2.52,1.19,.28]
        both(i=>{
          const p=add(floor,i*2.52)
          shard(p,add(p,0,5.22*g),.46)
          const a=i<0?A:B
          portal(a,g*1.11,g*1.11,{type:2})
          for(let j=0;j<4;j++)arc(add(p,0,.63+1.19*j),g*.71,d,5.5,.072,{tilt:down})
        })
        break
      case 'wheel':
        A=[1.38,3.45,-.41];B=[-1.76,.18,.64]
        portal(A,1.42*g,1.42*g)
        rune(A,2.12*g,d)
        each(12,a=>line(polar(A,1.24*g,d+a),polar(A,2.1*g,d+a+.13),.089))
        break
    }
    return [A,B]
  }
}
