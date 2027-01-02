const {sin:S,cos:C,abs:A,PI:pi}=Math,tau=2*pi

function imperialClock({sub,polar,o,arc,leaf,seal,gear,timepiece,w}){
  timepiece(o,2.27,-w)
  for(const i of [-1,1])gear(sub(o,i*1.04,-.46,-.22),.571,i*w*2,12)
  leaf(sub(o,0,0,.25),polar(o,1.56,6*w,.25),.061,{bend:.12,roll:.15})
  arc(o,2.44,w,5.74,{width:.073,brightness:.95,tilt:0,taper:.65})
  seal(sub(o,0,0,.31),.48,-w,.28)
}

function invertedHourglass({sub,each,o,tube,pin,cycle,pulse,plate,h,b}){
  const angle=pi*b
  const at=(y,x=0,z=0)=>sub(o,x*C(angle)-y*S(angle),y*C(angle)+x*S(angle),z)
  for(const i of [-1,1]){
    const p=at(1.86*i)
    plate(p,1.13,.124,angle,.51,.51)
    for(const z of [-1,1])tube(at(-1.85,.89*i,.31*z),at(1.85,.89*i,.31*z),.084,.086,{tone:.51,edges:8})
    const neck=at(i*.17)
    tube(p,at(i*1.32),.73,.67,{tone:1.34,edges:14})
    tube(at(i*1.32),neck,.67,.085,{tone:1.51,edges:14})
    tube(neck,o,.085,.081,{tone:.79,edges:9})
  }
  each(85,(a,i,f)=>{
    const y=1.69-3.38*cycle(f+h*2.7),d=.23*y*y
    const p=at(y,.72*d*C(a),.18+.43*A(y)+.07*S(a))
    pin(p,.041*S(pi*cycle(f+h*2.7)))
  })
  pulse(o)
}

function stolenSeconds({sub,polar,lerp,each,o,gem,u,pulse,plate,hoop,leaf,crystal,ribbon,t,h,v}){
  hoop(o,2.19,.079)
  const angle=2.1*t
  leaf(o,polar(o,2.12,angle),.14,{bend:.11,roll:.08,tone:.91})
  each(12,(f,i,g)=>{
    const x=u(h,.1+g*.51,.42+g*.43),p=polar(o,1.89-1.42*x,f+x*4+v*.28,.51*x*S(f+t))
    const tip=polar(o,.34,f+3*x)
    plate(p,.151,.208,f+x,.57)
    gem(sub(p,0,0,.19),.067)
    ribbon(l=>sub(lerp(p,tip,l),.29*S(pi*l)*C(f),.29*S(pi*l)*S(f),.36*S(pi*l)),.118*x,2.31,t+f)
  })
  crystal(o,.43,-t)
  pulse(o)
}

function frozenHour({random,sub,each,o,line,arc,u,low,pulse,crystal,timepiece,h,c}){
  const stop=u(h,.06,.33),drop=u(h,.61,.81)
  timepiece(o,1.53,pi*(stop+drop))
  each(26,(a,i,f)=>{
    const y=1.31+random(i)*2.59
    const p=[(f-.49)*6.21,5.16-(5.16-y)*stop-(y-.37)*drop,1.37*S(a*4)]
    crystal(p,.12+.17*random(i+61),a+stop*2+drop*4,1.49)
    line(p,sub(p,0,.39*S(pi*drop)),.067)
    if(i%4===0)arc([p[0],.14,p[2]],.78*c,0,tau,{width:.041,brightness:1-c,tilt:pi/2})
  })
  pulse(low,2.2)
}

function fragileEquilibrium({polar,each,line,flare,tube,plate,hoop,crystal,ribbon,w}){
  plate([0,4.91,0],2.65,.132)
  each(9,(_,i,f)=>{
    const p=[(f-.45)*5.11,4.89,.81*S(3*f)],len=2.2+1.79*f
    const at=x=>polar(p,len,-pi*.5+.61*S((w-x)*(2+i)),.39*C((w-x)*(2+i)))
    const n=at(0)
    tube(p,n,.019,.019,{tone:.69,edges:6})
    line(p,n,.022)
    hoop(p,.116,.032)
    crystal(n,.29+.067*S(i*3),.19*S(w))
    flare(n,1.07)
    ribbon(f=>at(.19*f),.094,1.2,i+w)
  })
}

function echoOfACut({polar,o,flare,u,sword,pulse,pivot,ribbon,t,h}){
  const angle=f=>-1.64+2.86*(u(f,.061,.49)-u(f,.49,.87))
  for(let i=5;i>=0;i--){
    const start=h-.024*i,x=angle(start)
    const path=g=>polar(o,2.02+.061*i,angle(start-.23*g),.081*i-.44*g)
    if(!i)sword(o,x-pi/2,1.17)
    ribbon(path,.32-.038*i,2.54,t+.17*i,.91-.12*i)
    flare(path(0),.57,.96-.11*i)
  }
  pulse(polar(o,2.02,angle(pivot)))
}

function recoilSpark({sub,polar,lerp,sides,o,pin,pulse,leaf,ribbon,bolt,timepiece,t,w,a,b,c}){
  sides(i=>{
    const p=[i*1.74,2.51,0]
    timepiece(p,1.31,w*i)
    const d=sub(p,-3.48*b*i,i*.36*S(pi*b),.33)
    leaf(d,polar(d,1.14,w*2),.093,{bend:0,roll:.21})
    pin(d,.17)
    ribbon(f=>sub(lerp(p,d,f),0,i*.47*S(pi*f),.26*S(6*f)),.15*S(pi*b),2,w)
  })
  bolt([-1.74,2.51,0],[1.74,2.51,0],.093*a*(1-c),t)
  pulse(o)
}

function eternalRatchet({random,polar,each,line,flare,u,pin,cycle,plate,leaf,gear,chain,t,h,w}){
  const jump=Math.floor(h*12)+u(cycle(h*12),.45,.82)
  gear([-.88,2.43,0],1.61,jump*tau/24,24)
  gear([1.62,2.43,0],1.06,pi/16-jump*tau/16,16)
  const pawl=[-.88+.24*C(w*12),4.12+.32*(.5+.5*S(w*12)),0]
  plate([-.88,5.04,0],1.07,.154)
  leaf([-.88,5.07,0],pawl,.25,{bend:.18,roll:0,tone:.61})
  pin(pawl,.14)
  const spark=.5-.5*S(w*12)
  flare(pawl,1.31,.94*spark)
  each(9,(a,i)=>line(pawl,polar(pawl,spark*(.37+.39*random(i)),a),.054,spark))
  chain([2.31,4.99,-.17],[2.28,3.21,-.19],.19,.093,t,11)
}

function memoryReplay({polar,each,arc,hoop,crystal,ribbon,seal,chain,t,w}){
  const at=f=>polar([0,4.58,0],2.51,-pi/2+.92*S(w*2-f*1.3),.54*C(w*2-f*1.3))
  chain([0,4.58,0],at(0),.12,.084,t,14)
  each(10,(_,i,f)=>{
    const p=at(f)
    arc(p,.92,0,tau,{width:.079,brightness:1-.94*f,tilt:.38*C(t+f)})
    if(!i){hoop(p,.88,.082);crystal(p,.54,w);seal(p,.66,-w)}
  })
  ribbon(at,.21,4.1,w)
}

function meridian({sub,polar,hor,lerp,each,line,flare,gem,pedestal,pulse,leaf,ribbon,seal,t,w,b}){
  const center=[0,1.37,0]
  pedestal(1.83,.17)
  seal(center,2.17,w,1.18)
  leaf(center,[.32,2.85,.44],.33,{bend:.16,roll:.28})
  const source=polar(center,3.98,.36+1.22*b)
  ribbon(f=>sub(lerp(source,center,f),.19*S(pi*f),0,.41*S(pi*f)),.239,2.57,t)
  line(source,center,.116,.93);flare(source,.96)
  each(13,(a,i)=>gem(hor(center,2.13,a),.077))
  pulse(center)
}

function vaultLock({sub,polar,sides,o,line,low,up,pulse,plate,hoop,leaf,gear,w,a,b,c}){
  sides(i=>{
    const p=[i*(1.22+1.72*c),2.43,-.36]
    plate(p,2.23,1.18,pi/2,.27)
    for(const y of [-1.52,0,1.52])plate(sub(p,0,y,.27),1.16,.114)
    for(const x of [-.93,.93])plate(sub(p,x,0,.33),2.09,.084,pi/2)
  })
  gear(o,1.52*(1-.82*c),w)
  hoop(o,1.78*(1-.82*c),.095)
  const base=[0,2.41,1.63-.93*a]
  const p=polar(base,1.08,pi/2+pi*b)
  hoop(p,.464,.107,{start:0,length:tau,tilt:.24*w})
  plate(base,1.04,.086,pi/2+pi*b)
  leaf(polar(base,-.99,pi/2+pi*b),polar(base,-1.13,pi/2+pi*b+.41),.13)
  line(low,up,.23*c);pulse(o)
}

function treasureFromAsh({sub,hor,lerp,each,sides,pulse,plate,crystal,ribbon,gear,t,w,b,c}){
  const box=[0,1.08,0],lid=[-1.34+1.34*C(b*1.74),1.73+1.34*S(b*1.74),0]
  plate(box,1.49,.62,0,.33,.79);plate(lid,1.5,.183,b*1.74,.43,.83)
  sides(i=>plate(sub(box,i*1.09,0,.81),.61,.12,pi/2))
  gear(sub(box,0,0,.86),.47,-w,10)
  const p=[0,1.19+2.37*c+.49*S(pi*c),0]
  crystal(p,.79,w*.27,1.34,9)
  each(4,(a,i)=>ribbon(f=>hor(lerp(box,p,f),.79*S(pi*f),a+t+5*f),.16*c,4,t+i))
  pulse(sub(box,0,.64))
}

function pearlOfTheDeep({hor,each,flare,globe,low,hoop,leaf,ribbon,w,v}){
  const y=3.31+.46*v
  each(14,(a,i,f)=>{
    const x=(f-.46)*2
    leaf(low,[2.46*x,1.25+1.27*C(x*1.58),-1.34+.63*x*x],.42,{bend:x*.31,roll:x,tone:1.3+.14*S(a)})
    leaf(low,[2.46*x,.41+.23*C(x*2),1.47-.71*x*x],.36,{bend:x*.21,roll:-x,tone:1.31})
  })
  each(5,(a,i)=>ribbon(f=>hor(low,.39+.26*S(f*9+w),a+w+f*5,(y-.52)*f),.19,3.79,w+i))
  globe([0,y,0],.84)
  hoop([0,y,0],1.09,.035,{start:0,length:tau,tilt:1.18+v*.37})
  flare([0,y,.77],.84)
}

function conductorsArch({polar,each,sides,floor,u,low,pulse,rail,crystal,column,bolt,t,h,b,c}){
  const base=[0,1.13,0],at=f=>polar(base,2.21,pi*f)
  rail(at,.153,.49,36)
  sides(i=>column([2.21*i,.1,0],.192,1.07))
  each(12,(_,i,f)=>{
    const p=at(f)
    crystal(p,.166,pi*f-pi/2)
    bolt(p,at(f+1/12),.095*u(b,f,f+.08)*(1-c),i+t)
  })
  bolt(at(.5),floor,.167*u(h,.39,.45)*(1-u(h,.51,.81)),t)
  pulse(low,2.22)
}

function stoneCurtain({sub,hor,each,sides,o,line,u,low,up,pulse,plate,crystal,ribbon,t,h,b}){
  sides(i=>each(5,(_,n,f)=>{
    const open=u(h,.16+f*.08,.48+f*.17)
    const p=[i*(.35+f*3.47+open*1.54),2.37+.18*S(n+t),-.41*n]
    plate(p,2.32,.37,pi/2,.31)
    for(const j of [-1,0,1])crystal(sub(p,0,j*1.32,.38),.21,0,1.76)
  }))
  each(4,(a,i)=>ribbon(f=>hor(low,(.92-.55*f)*b,a+t+f*5,f*4.62),.26*b,3,t+i))
  line(low,up,.25*b,.93)
  pulse(o)
}

function mintSurge({random,sub,hor,each,sides,o,arc,tube,pulse,crystal,hammer,t,b,c}){
  sides(i=>hammer([i*(2.94-2.46*b+1.51*c),2.38,0],i*pi/2,1.12))
  crystal(o,.42*(1-c),t)
  each(21,(a,i)=>{
    const x=c*(.48+.52*random(i)),p=hor(o,x*3.36,a,1.52*S(x*pi)-1.86*c)
    tube(p,sub(p,0,.089*c),.19*c,.19*c,{tone:.82,edges:10})
    arc(p,.163*c,0,tau,{width:.036,brightness:.87,tilt:pi/2})
  })
  pulse(o,1.97)
}

function hornOfPlenty({sub,hor,each,flare,gem,cycle,low,pulse,rail,hoop,leaf,ribbon,t,h,a,b}){
  const horn=f=>[1.49-2.83*f,4.11-1.02*f+.29*S(f*pi),.51*f]
  each(15,(_,i,f)=>hoop(horn(f),.12+.82*f,.103,{start:0,length:tau,tilt:pi*.321,tone:.61}))
  rail(horn,.173,.51)
  each(5,(a,i)=>{
    const path=f=>hor(horn(f),.12+.78*f,6.1*f+a,.39*f*S(6*f+a))
    rail(path,.049,.65)
    leaf(path(.83),sub(path(1),.29*C(a),-.46,.36*S(a)),.154,{bend:.18,roll:a})
  })
  const stream=f=>hor([-1.26+f*3.1,3.1-f*f*2.83,0],.49,t+f*7)
  ribbon(stream,.237,4.2,t)
  flare(stream(1),1.17,b)
  each(31,(_,i,f)=>{
    const q=cycle(f+h*1.33),p=hor([-1.32+q*3.1,3.1-q*q*2.8,0],.63,t+q*7)
    const size=S(pi*q)*a
    leaf(p,hor(p,.46*size,i+t,.41*size),.158*size,{bend:.13,roll:i})
    gem(p,.093*size)
  })
  pulse(low)
}

function frostCasket({sub,hor,lerp,each,o,u,pin,plate,leaf,crystal,ribbon,t,h,c}){
  each(12,(a,i,f)=>{
    const move=u(h,.12+.26*f,.43+.28*f)
    const p=lerp(hor(o,1.29,a),[(f-.49)*5.6,.34+3.63*f,.1],move)
    plate(p,.55,.185,(1-move)*pi/2,.44,.49)
    crystal(sub(p,0,0,.53),.124,a)
    leaf(p,sub(p,.17,.81*(1-move),.13),.174*(1-move),{bend:.1,roll:a})
  })
  const tip=f=>[-2.73+5.23*f,.73+3.62*f+.16*S(f*24*pi),.28]
  pin(tip(c),.27)
  ribbon(f=>tip(c*f),.18*c,5,t)
}

export const mechanisms={
  20:imperialClock,
  21:invertedHourglass,
  22:stolenSeconds,
  23:frozenHour,
  24:fragileEquilibrium,
  25:echoOfACut,
  26:recoilSpark,
  27:eternalRatchet,
  28:memoryReplay,
  29:meridian,
  30:vaultLock,
  33:treasureFromAsh,
  34:pearlOfTheDeep,
  35:conductorsArch,
  36:stoneCurtain,
  37:mintSurge,
  38:hornOfPlenty,
  39:frostCasket
}
