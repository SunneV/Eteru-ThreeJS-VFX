const {sin:S,cos:C,PI:pi,max,exp}=Math,tau=2*pi

function crownOfTheOath({sub,lerp,sides,low,pulse,crystal,seal,chain,crown,t,w,a,b,c,kick}){
  const center=[0,.74+1.94*a-.18*b+.12*kick,0]
  const R=.64+.71*a
  seal(low,1.98,-w,pi/2)
  crown(center,R,b,t)
  sides(i=>{
    const hook=sub(center,i*R,0,0)
    const p=lerp(hook,[i*2.56,.39,.2],c)
    chain([i*2.89,.25,-.72],p,.12+.38*b,.093,t,15)
    crystal(p,.16,i*.29)
  })
  pulse(center)
}

function crossedFetters({sub,sides,o,pulse,hoop,crystal,seal,chain,t,w,v,b,kick}){
  sides(i=>{
    const p=[-3.1*i,.59,-.34],q=[(2.07+b)*i,3.8+.67*b,.45]
    chain(p,q,1.42*(1-b)+.09+.13*kick,.173,t,29)
    for(const end of [p,q]){
      hoop(end,.31,.069,{start:.4,length:5.25,tilt:.39*i})
      crystal(sub(end,0,.24),.146)
    }
  })
  seal(o,1.57-.54*b+.17*kick,.41*w)
  crystal(o,.87-.32*b,.31*v)
  pulse(o)
}

function truceKnot({sub,sides,o,flare,pulse,crystal,ribbon,seal,w,v,z,b,c}){
  sides(i=>{
    const p=[i*(1.93-.54*b+.49*c),2.48,.33*i*v]
    crystal(p,.76,i*.29*z)
    seal(p,1.01,w*i,.39*i)
    ribbon(f=>[i*(2.37*S(pi*f)+1.42*c),2.51+S(tau*f)*1.51*(1-.32*b),i*.72*C(tau*f)+.19*v],.24-.12*c,4.7*i,w+i)
    flare(sub(p,0,.84),.55)
  })
  pulse(o)
}

function lightningCatcher({sub,sides,u,ring,anchor,low,pulse,pivot,chain,bolt,t,h,w,v,z,a,b,c,kick}){
  const p=[.33*v,1.19+2.32*a-.46*b-.88*c+.14*kick,.26*z]
  anchor(p,1.01)
  chain(low,sub(p,0,-.7),.12,.129,t,13)
  const charge=u(h,.21,pivot)*(1-u(h,.49,.79))
  sides(i=>bolt(sub(p,i*(1.74+.31*S(t)),2.35),sub(p,0,1),.115*charge,t+i))
  bolt(p,low,.146*charge,t)
  ring(low,.58+1.71*c,w)
  pulse(low,2)
}

function priceOfFreedom({sub,each,o,u,pulse,plate,hoop,crystal,ribbon,chain,t,h}){
  each(3,(_,i)=>{
    const x=(i-1)*1.92,f=u(h,.31+.15*i,.44+.15*i)
    const p=[x,2.52+.21*S(t+i)-1.81*f,0]
    chain([x,5.05,0],sub(p,.31*f,.57),.22,.11,t,14)
    plate(p,.59,.5,.18*f)
    hoop(sub(p,.49*f,.48),.43,.083,{start:-.12+f,length:pi*1.17,tilt:.54*f})
    crystal(sub(p,0,0,.37),.19+.13*f)
    ribbon(x=>sub(p,.49*S(x*7+t+i)*x,3.54*x*f,.37*C(x*6+t)),.31*f,3.2,t+i)
  })
  pulse(o)
}

function tideHunter({sub,each,sides,left,pulse,leaf,ribbon,chain,t,w,v,z,b,c}){
  const p=[-2.65+5.14*b-4.23*c,2.38+.53*v,.36*z]
  chain(left,p,.44+.38*z,.111,t,19)
  sides(i=>leaf(p,sub(p,.91,.39*i),.146,{bend:.23*i,roll:.26,tone:.81}))
  each(3,(_,i)=>ribbon(f=>[6.9*f-3.45,1.03+.41*i+(.36+.61*b)*S(7*f+w+i),i*.42-.66+.34*C(w+5*f)],.41,2.63,t+i))
  pulse([2.62,2.15,0],1.61)
}

function verdantYoke({hor,each,sides,u,ring,low,pulse,rail,leaf,bloom,chain,t,h,w,b}){
  chain([-2,.55,.13],[2,.55,.13],-.82,.13,t,19)
  ring(low,1.92,w)
  sides(i=>{
    const at=f=>hor(low,.57+.31*S(pi*f),i*(f*6.28+w),3.22*b*f)
    rail(at,.096*b,.42)
    each(7,(ang,j,f)=>leaf(at(f),hor(at(f),1.01*b,ang+w,.47*b),.24*b,{bend:.3*b,roll:ang}))
  })
  bloom([0,.52+3.19*b,0],.24+1.17*u(h,.36,.78),w,11,b)
  pulse([0,3.69,0])
}

function exileCrossing({sub,each,sides,stroke,flare,pin,plate,crystal,ribbon,column,chain,t,w,v,z}){
  const bridge=f=>[-2.91+5.82*f,3.29-S(pi*f)*(1.23+.32*v),.34*S(5*f+w)]
  sides(i=>{
    column([i*2.91,.1,0],.24,3.64+.16*v)
    chain([-2.91,3.29,.56*i],[2.91,3.29,.56*i],1.23+.32*v,.143,t,24)
  })
  each(15,(_,i)=>plate(bridge(i/14),.205,.113,.2*S(i+w),.48,.49))
  const trail=f=>sub(bridge(.5+.5*C(w-f*1.38)),0,.39)
  pin(trail(0),.29);ribbon(trail,.211,2.72,t)
  flare(trail(0),1.69,1.53)
  sides(i=>{
    stroke(41,.044,.88,f=>sub(bridge(f),0,.19,.41*i))
    const lantern=sub(bridge(i>0?1:0),0,.67)
    crystal(lantern,.31,.14*v)
    flare(lantern,1.31,.45+.64*(1+i*z)*.5)
  })
}

function threadOfFate({sub,lerp,sides,stroke,left,pulse,hoop,leaf,ribbon,t,w,b,c}){
  const point=f=>[-2.51+5.02*f,2.49-.33*C(9*tau*f),.32*S(9*tau*f)]
  sides(i=>ribbon(f=>[5.46*f-2.73,2.47+i*(.29-.18*c)+.09*S(f*9+t),.09*i],.18,2.71,w))
  stroke(113,.043,1,f=>point(f*b))
  const p=point(b)
  leaf(sub(p,.68,1.96),p,.087,{bend:.013,roll:.15,tone:.87})
  const loop=sub(p,.68,1.96)
  hoop(loop,.145,.028)
  ribbon(f=>sub(lerp(loop,left,f),0,.41*S(f*9+w)*S(f*pi),.64*S(f*pi)),.079,3,t)
  pulse(p)
}

function venomLink({seed,hor,each,stroke,pin,low,pulse,rail,leaf,b,c}){
  const route=f=>hor(low,1.91-f*.98,f*14+seed,1.44*f)
  rail(route,.119,.45,72)
  stroke(86,.11,1,f=>route(f*b))
  pin(route(b),.26)
  each(13,a=>{
    const root=hor(low,2.21,a)
    leaf(root,hor(low,2.71-2.24*c,a+.34,1.02+2.26*c),.25,{bend:-.47,roll:a,tone:.89})
  })
  pulse(route(1))
}

function atlasOfNight({sub,polar,each,sides,line,tablet,pin,pulse,plate,hoop,ribbon,seal,t,w,v,b}){
  sides(i=>{
    const page=[i*.91,1.41,0]
    tablet(page,1.06,i*(.56-.34*b))
    for(let j=0;j<4;j++)plate(sub(page,0,.32+j*.041,.12),.943,.046,i*(.62-.36*b+.057*j),.65)
    ribbon(f=>[i*(1.62*f+.19*S(6*f+w)),1.78+1.74*f*b,.47*S(f*5+t)],.103*b,3,w)
  })
  const map=[0,1.67+1.59*b,0]
  each(9,(a,i)=>{
    const at=x=>polar(map,b*(1.11+.47*S(5*x)),x,.4*C(3*x+t))
    const f=a+.52*t
    pin(at(f),.113*b);line(at(f),at(f+tau/9),.026*b)
  })
  hoop(map,1.88*b,.051,{start:0,length:tau,tilt:.46*v})
  seal(map,.63*b,-w,.31)
  pulse(map)
}

function reliquaryHeart({sub,polar,each,o,stroke,flare,pulse,rail,plate,leaf,crystal,h,w,v}){
  const beat=exp(-((h-.292)**2)*284)+exp(-((h-.68)**2)*271)
  const path=f=>{const x=f*tau,m=.066+.024*beat;return sub(o,16*m*S(x)**3,m*(13*C(x)-5*C(2*x)-2*C(3*x)-C(4*x)),.16*C(x*3))}
  each(12,(g,i)=>{
    const x=g+.24*v
    const p=polar(o,1.43+.51*beat,x,.29*C(g*3+w))
    plate(p,.398,.181,x+pi/2+.92*beat)
    leaf(p,polar(o,2+.53*beat,x+.32),.127,{bend:.16,roll:x})
    crystal(sub(p,0,0,.18),.097,x)
  })
  rail(path,.101,.84,52);stroke(55,.13,1,path)
  crystal(o,.45+.25*beat,.28*v);flare(o,2.18,beat)
  pulse(o)
}

function windLantern({sub,hor,lerp,each,line,arc,flare,gem,rail,hoop,crystal,ribbon,cycle,chain,t,h,v,z}){
  const p=[1.36*v,2.43+v*v*.41,.36*z],target=[p[0]+v*1.44,.15,.29*z]
  chain([0,5.46,0],sub(p,0,.81),.14,.095,t,13)
  crystal(p,.77,.31*v,1.08,9)
  for(const i of [-1,1])hoop(sub(p,0,i*.53),.53,.084,{start:0,length:tau,tilt:pi/2})
  each(6,q=>rail(f=>hor(p,.52+.19*S(pi*f),q,-.53+1.06*f),.046,.56,10))
  each(9,(a,i)=>{
    const onFloor=hor(target,1.21,a)
    line(p,onFloor,.21,.11)
    ribbon(f=>lerp(p,onFloor,f),.21,1.6,t+a,.11,19)
    const mote=cycle(h*3+i*.618)
    gem(lerp(p,onFloor,mote),.071*S(pi*mote))
  })
  flare(p,1.33);flare(target,1.59,.48)
  arc(target,1.27,0,tau,{width:.071,brightness:.66,tilt:pi/2})
}

function mirrorOfSilence({random,polar,lerp,each,o,line,tri,u,sword,pulse,pivot,hoop,crystal,h,v,b,c}){
  const blade=[0,2.54,-1.45+1.45*b+.91*c]
  sword(blade,pi+.31*v,1.14)
  hoop(o,2.02,.126)
  each(14,(f,i)=>{
    const g=u(h,pivot,pivot+.18+.176*random(i))
    const p=polar(o,1.51+1.1*g,f+g*.24,(.3+random(i))*g)
    const center=lerp(o,p,g)
    tri(center,polar(p,.58,f+pi/2+g),polar(p,-.58,f+pi/2+g),1.23+.34*random(i))
    line(center,p,.021,.64)
    crystal(p,.139+g*.061,f+g*3)
  })
  pulse(o)
}

function oracleBreath({hor,each,tube,u,pedestal,low,pulse,hoop,ribbon,eye,t,h,w,b}){
  pedestal(.92,.12)
  const bowl=[0,1.46,0]
  tube(low,bowl,.18,.61,{tone:.41,edges:14})
  hoop(bowl,.68,.079,{start:0,length:tau,tilt:pi/2})
  each(5,(a,i)=>ribbon(f=>hor(bowl,.49+.26*f*S(w+f*7),a+t+5*f,2.14*b*f),.19*b,3.51,t+i))
  eye([0,3.63,0],1.83,u(h,.28,.61),t)
  pulse([0,3.63,0])
}

function victorsTorch({hor,each,arc,tube,u,low,pulse,pivot,ribbon,t,h}){
  const run=u(h,.09,.68)
  const p=hor(low,1.89,tau*run,1.16)
  tube(low,p,.08,.159,{tone:.59,edges:9})
  each(6,(a,i)=>ribbon(f=>hor(p,.33*(1-f),a+f*6-t*2,1.46*f),.142,3,t+i))
  arc(low,1.91,0,tau*run,{width:.14,brightness:1,tilt:pi/2})
  each(21,(a,i,f)=>{
    const heat=u(run,f,f+.08)
    ribbon(x=>hor(low,1.93+.18*S(6*x+t*3),a+x*.27,x*(.76+.31*S(4*t+i))*heat),.16*heat,2,t+i)
  })
  pulse(hor(low,1.9,tau*u(pivot,.09,.68)))
}

function bellOfReprisal({hor,each,arc,gem,tube,u,up,pulse,hoop,leaf,w,lag}){
  const y=[1.94,2.02,2.16,2.35,3.46,3.98,4.27,4.36],r=[1.43,1.44,1.29,1.16,1.02,.83,.47,.12]
  for(let i=1;i<y.length;i++)tube([0,y[i-1],0],[0,y[i],0],r[i-1],r[i],{tone:.53,edges:26})
  for(const i of [1,3,5,6])hoop([0,y[i],0],r[i],.063,{start:0,length:tau,tilt:pi/2})
  each(12,a=>leaf(hor([0,2.34,0],1.17,a),hor([0,3.78,0],.94,a),.146,{bend:.19,roll:a}))
  const end=[1.13*S(w)*exp(-max(0,lag)*5),1.82,0]
  tube(up,end,.062,.088,{tone:.36});gem(end,.32)
  each(5,(_,i)=>{
    const f=u(lag,.052*i,.59+.052*i)
    arc([0,1.89-1.74*f,0],1.27+2.26*f,0,tau,{width:.09,brightness:S(pi*f),tilt:pi/2})
  })
  pulse([1.13,1.92,0])
}

function usurpersStamp({sub,tube,u,pedestal,pulse,plate,hoop,seal,gear,h,w,b,c,kick}){
  const p=[0,3.71-2.83*b+1.35*c+.16*kick,0]
  pedestal(1.98,.14);hoop(sub(p,0,.94),.96,.171)
  gear(p,.71,w*.4);plate(p,1.16,.33)
  tube(sub(p,0,-.31),sub(p,0,-.54),.9,1.17,{tone:.46,edges:14})
  seal([0,.389,0],1.74*u(h,.48,.67),.32*w,pi/2)
  pulse([0,.38,0],1.97)
}

function rebirthSeed({hor,each,sides,pulse,rail,leaf,crystal,bloom,t,b,c}){
  sides(i=>{
    crystal([i*(.43+.94*b),1.34-.28*b,0],.83,-i*.63*b)
    const path=f=>[i*S(f*6)*.46,1.22+2.91*f*b,.23*C(f*7)]
    rail(path,.086*b,.51)
    each(7,(a,j,f)=>leaf(path(f),hor(path(f),1.07*b,a,.51*b),.21*b,{bend:.29*b,roll:a}))
  })
  bloom([0,1.22+b*2.91,0],.16+1.03*c,.37*t)
  pulse([0,1.41,0])
}

export const relics={
  0:crownOfTheOath,
  1:crossedFetters,
  2:truceKnot,
  3:lightningCatcher,
  4:priceOfFreedom,
  5:tideHunter,
  6:verdantYoke,
  7:exileCrossing,
  8:threadOfFate,
  9:venomLink,
  11:atlasOfNight,
  12:reliquaryHeart,
  13:windLantern,
  14:mirrorOfSilence,
  15:oracleBreath,
  16:victorsTorch,
  17:bellOfReprisal,
  18:usurpersStamp,
  19:rebirthSeed
}
