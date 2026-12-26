import {bindWings} from './wings.js'

const {sin:S,cos:C,PI:pi}=Math,tau=2*pi

export function bindFinish(ctx){
  const {frame,scene,steps,add,polar,each,both,down,portal,path,line,flare,arc,rune,shard}=ctx
  const {spin=0,height=1,width=1,density=1}=ctx.engraving||{}
  const ribs=Math.round(3*(density-1))
  const wings=scene.impact==='wings'&&bindWings(ctx)
  return function finish(p,g,b){
    const {t,wx,wz}=frame
    if(wings)return wings(p)
    if(g<.003)return
    const R=g*(1+b*.72)*width,at=add(p,0,.071)
    flare(p,1.64*g,.91)
    switch(scene.impact){
      case 'crater':
        for(let i=0;i<4;i++)arc(at,(2.21-.35*i)*R,t+i,5.6,.15-i*.029,{tilt:down,bright:.83,fade:.43})
        each(14,a=>line(polar(at,1.72*R,a,down),polar(at,2.61*R,a+.083,down),.068*g))
        break
      case 'petals':
        each(11,(a,i)=>path(27,.077*g,.87,f=>polar(add(at,0,.65*g*S(f*pi)),R*2.27*S(f*pi),a+.59*(f-.5)+.37*t,1.1),.83))
        break
      case 'fence':
        for(let i=-7-ribs;i<=7+ribs;i++){
          const x=i*.34*R
          path(13,.081*g,.91,v=>add(at,x+.092*S(v*37+i+t*20),v*(1.26+.73*S(i+t+spin))*g*height,.23*S(i*3)+spin*v*v),.54)
        }
        break
      case 'wave':
        for(let i=0;i<6;i++)path(steps,.093*g,.8,f=>polar(add(at,0,.093*S(f*31+t*3)),R*(.81+.41*i+.19*S(f*12+t)),tau*f,down),.49)
        break
      case 'cuts':
        for(let i=-2;i<=2;i++)path(17,.133*g,1.74,v=>add(at,(i*.79+1.47*(v-.5))*R,.07+v*1.36*g,(v-.5)*1.26),.96)
        break
      case 'prison':
        each(9+2*ribs,a=>path(23,.088*g,.95,v=>polar(add(at,0,v*2.26*g*height),R*1.41*(1.-.83*v**3),a+spin+v*(.54+spin),down),.31))
        rune(at,1.54*R,t+spin,down)
        break
      case 'well':
        portal(at,R*1.73,R*1.73,{type:0,spin:0,tilt:1.39})
        each(5,a=>path(steps,.139*g,1.,v=>polar(at,(2.57-2.28*v)*R,a+v*4.11-t,1.42),.91))
        break
      case 'lava':
        each(10,(a,j)=>path(21,.12*g,1.,v=>polar(at,2.36*v*R,a+.12*S(v*24+j),down),.62))
        break
      case 'shard':
        each(12,(a,j)=>{
          const p=polar(at,R*.57,a,down)
          shard(p,polar(add(at,0,(1.98+.78*S(j*13))*g),1.4*R,a+.26,down),.15*g)
        })
        break
      case 'wall':
        for(let i=-4-ribs;i<=4+ribs;i++){
          const x=.53*i*R,h=(1.74+.48*S(i*4+spin*5))*g*height
          both(s=>line(add(at,x+.19*s*R),add(at,x+.19*s*R,h),.081*g))
          line(add(at,x-.19*R,h),add(at,x+.19*R,h),.083*g)
        }
        break
      case 'tree':
        for(let i=0;i<8;i++){
          const p=add(at,0,(1.59-.14*i)*g),z=(i%2?1:-1)*R
          const v=add(p,z*(.64+.13*i),.76*g,.47*C(i))
          shard(at,p,.096*g);shard(p,v,.061*g)
          both(s=>line(v,add(v,.37*s*R,.51*g),.045*g))
        }
        break
      case 'halo':
        rune(add(at,0,1.37*g),R*1.53,t*.66,.9)
        each(3,a=>arc(add(at,0,1.37*g),R*1.83,a+t,1.86,.13,{tilt:.9,bright:.95,fade:.82}))
        break
      case 'rift':
        portal(add(at,0,1.09*g,.42),2.71*R,.94*g,{type:3,spin:-.17})
        both(i=>path(steps,.089*g,.91,v=>add(at,5.95*R*(v-.5),g*(1.04-(v-.5)+i*S(pi*v)*.97+.19*C(v*23+t)),.44),.84))
        break
      case 'cross':
        each(4,a=>shard(at,polar(at,2.46*R,a+pi*.24,1.31),.19*g))
        arc(at,1.14*R,t,tau,.062,{tilt:1.31})
        break
      case 'net':
        each(9,a=>line(at,polar(at,2.03*R,a,down),.043*g))
        for(let i=1;i<5;i++)each(9,a=>line(polar(at,.51*i*R,a,down),polar(at,.51*i*R,a+tau/9,down),.036*g))
        break
      case 'crown':
        rune(at,1.49*R,t,down)
        each(10,(a,i)=>{
          const p=polar(at,1.43*R,a,down),b=polar(add(at,0,g*(i%2?1.32:1.91)),1.71*R,a,down)
          shard(p,b,.21*g);flare(b,.32*g)
        })
        break
      case 'veil':
        for(let i=-12;i<=12;i++)path(28,.057*g,.63,f=>add(at,.194*i*R+.18*S(8*f+t+i*.34)+.054*wx*f*f,g*f*2.57,.54*C(i*.39)+.052*wz*f*f),.76)
        break
    }
  }
}
