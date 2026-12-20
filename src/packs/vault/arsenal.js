const {sin:S,cos:C,abs:A,PI:pi}=Math,tau=2*pi

function phantomForge({sub,sword,pedestal,pulse,plate,leaf,ribbon,hammer,t,b,c,kick}){
  const center=[-.27,1.51,0]
  pedestal(1.47,.11)
  plate([0,.81,0],.86,.52,0,.32,.52)
  plate([0,1.22,0],1.61,.154)
  leaf([1.51,1.17,0],[2.38,1.31,0],.23)
  const head=f=>[-1.28+f,4.34-2.42*f,.15*S(f*pi)]
  const strike=b-.74*c-.031*kick
  hammer(head(strike),.63*(1-b)-.53*c)
  sword([0,1.51+c*1.52,0],pi*.5*(1-c),1.04)
  ribbon(f=>sub(head(strike*(1-f*.62)),.51,0,0),.25*(1-c),1.81,t)
  pulse(center,1.94)
}

function cometEdge({sub,each,gem,tube,pulse,rail,leaf,ribbon,t,b,c}){
  const at=f=>[-2.84+3.53*f,4.83-4.21*f+.96*S(f*pi),.43*S(f*pi)]
  const p=at(b),angle=9.42*b+.34*c
  const loc=(x,y)=>sub(p,x*C(angle)-y*S(angle),x*S(angle)+y*C(angle))
  tube(loc(0,-1.69),loc(0,.39),.082,.141,{tone:.49,edges:9})
  for(const i of [-1,1]){
    const axe=f=>loc(i*(.73+.54*S(f*pi)),(f-.5)*1.74)
    rail(axe,.096,.92)
    each(9,(_,j,f)=>leaf(p,axe(f),.188,{bend:.094*i,roll:.39*i,tone:.72}))
  }
  gem(sub(p,0,0,.23),.21)
  ribbon(x=>at(b*(1-.64*x)),.39*(1-c),4,t)
  pulse(at(1),2.51)
}

function bowOfSevenWinds({sub,each,sides,line,gem,tube,u,pulse,rail,leaf,crystal,ribbon,t,h,c}){
  const draw=u(h,.14,.53),loose=u(h,.53,.594)
  const fly=u(h,.53,.78),flex=draw-loose+.18*S(51*(h-.53))*u(h,.53,.59)*(1-u(h,.59,.78))
  const grip=[-1.81,2.52,0],nock=[-2.31-.82*flex,2.52,0]
  sides(i=>{
    const limb=f=>sub(grip,-(.5+.73*flex)*f*f+.31*S(pi*f),i*(2.14-.31*flex)*f,.17*S(pi*f))
    rail(limb,.084,.79)
    leaf(limb(.03),limb(.77),.158,{bend:-.23*i,roll:.21,tone:.76})
    leaf(limb(.81),sub(limb(1),.29,i*.27),.111,{bend:-.1*i})
    line(limb(1),nock,.032,.88)
    gem(limb(1),.086)
  })
  const tip=[-2.31-.82*draw+5.69*fly,2.52,0]
  const end=sub(tip,1.24)
  tube(tip,end,.043,.036,{tone:.68,edges:8})
  leaf(sub(end,-.32),end,.109,{bend:0,roll:0,tone:.87})
  each(7,(ang,i)=>ribbon(f=>[tip[0]-f*(.36+3.46*fly),2.52+.46*f*S(ang+6*f-t),.46*f*C(ang+6*f-t)],.061*draw*(1-c),3,t+i))
  const target=f=>sub([3.8,2.52,0],.37*C(f*tau),(.87+.39*c)*S(f*tau),.91*C(f*tau))
  rail(target,.077,.68,39)
  each(9,(_,i,f)=>crystal(target(f),.113,1.26))
  pulse(end,1.66)
}

function oathLance({sub,hor,lerp,each,tube,ring,low,pulse,rail,leaf,w,b,c}){
  ring(low,1.91,w)
  const p=[-.28+1.84*b,3.7-1.68*b,0]
  const impact=[1.56,2.02,0]
  const heel=sub(p,-3.21,2.43)
  tube(heel,p,.074,.114,{tone:.52,edges:8})
  leaf(sub(p,-.64,.52),p,.251,{bend:.06,roll:.24,tone:.87})
  each(14,a=>{
    const tip=hor(impact,1.49-1.31*b,a+.28,.57*c)
    const root=hor(low,1.77,a)
    rail(f=>sub(lerp(root,tip,f),.47*C(a)*S(pi*f),0,.41*S(a)*S(pi*f)),.073,.47)
    leaf(lerp(root,tip,.71),tip,.143,{bend:.29,roll:a})
  })
  pulse(impact)
}

function eclipseBuckler({sub,polar,lerp,o,line,arc,pulse,ribbon,seal,gear,t,w,b,c}){
  gear(o,1.84,w)
  seal(sub(o,0,0,.23),1.46,-w)
  const impact=sub(o,0,0,.38)
  const source=[-3.52,5.11,.82]
  line(source,lerp(source,impact,b),.154,1)
  ribbon(f=>polar(impact,.14+c*f*3.06,-.61+1.64*f,.88*f),.31*c,2.11,t)
  arc(impact,1.71+c,.22,2.65*c,{width:.28,brightness:.96,tilt:.46,taper:.91})
  pulse(impact)
}

function trialOfSteel({sub,hor,each,sides,u,sword,pulse,hoop,crystal,ribbon,t,h,w,c,kick}){
  const turn=u(h,.18,.51),strike=u(h,.49,.67)
  const center=[0,3.28-.72*strike+.18*kick,0]
  sword(center,pi+(1-turn)*pi/2,1.22)
  sides(i=>{
    const at=[i*.82*c,.389,0]
    hoop(at,1.94,.057,{start:pi/2+(i<0?0:pi),length:pi,tilt:pi/2,tone:.79})
    each(9,(a,j,f)=>crystal(hor(at,1.91,(f-.5)*pi+(i<0?pi:0)),.091))
    ribbon(f=>sub(at,i*f*2.9*c,.26*S(pi*f),.16*S(f*9)),.164*c,1.67,t)
  })
  const path=f=>[2.17*S(pi*(1-f)/2),3.28-2.17*C(pi*(1-f)/2)-.72*strike,0]
  ribbon(f=>path(turn*(1-f*.6)),.27*(1-strike),2,w)
  pulse([0,.389,0],2.41)
}

function scytheOfOblivion({sub,sides,tube,pulse,rail,leaf,ribbon,curtain,t,w,b,c}){
  sides(i=>curtain(i*(.14+.91*c),.62,3.93,2.61*i,w))
  const at=f=>[-2.61+5.22*f,2.94-1.01*f,.56*S(f*pi)]
  const blade=at(.5*(b+c))
  tube(sub(blade,-.82,-1.72),sub(blade,.23,.78),.083,.095,{tone:.46,edges:9})
  const edge=f=>sub(blade,1.59*f,.78-1.27*f*f)
  rail(edge,.092,.73);leaf(edge(0),edge(1),.173,{bend:-.34,roll:.4})
  ribbon(f=>at(.5*(b+c)*(1-f)),.38,3,t)
  pulse(at(.5))
}

function abyssalTrident({sub,each,tube,u,low,pulse,hoop,leaf,ribbon,t,h,w,b}){
  const shaft=[0,.18+2.67*b,0]
  tube(low,shaft,.13,.087,{tone:.58,edges:9})
  hoop(shaft,.59,.099)
  for(const i of [-1,0,1]){
    const head=sub(shaft,i*.72,.31)
    leaf(shaft,head,.138,{bend:.26*i})
    leaf(head,sub(head,i*.18,1.48-.34*A(i)),.162,{bend:-i*.34,roll:.16})
    const jump=u(h,.18+.12*(i+1),.49+.12*(i+1))
    each(3,(_,n)=>ribbon(f=>[(f-.5)*6.11,.46+(.74+i*.33)*S(7*f+w+i)+jump*(1.56+.71*i)+.11*n,.57*i+.41*C(f*6+t+n*.4)],.33*jump,3.82,t+n*.37))
  }
  pulse(low,2.1)
}

function galeWhip({sub,each,pulse,pivot,rail,hoop,bolt,t,h,w,b,c}){
  const path=f=>[5.71*f-2.93,1.61+1.57*f*S(6.7*f-12*h)+1.08*b,.56*S(7*f-w)]
  rail(path,.067,.71,59)
  each(31,(a,i,f)=>hoop(path(f),.119,.032,{start:a,length:tau,tilt:a+.31*t}))
  const end=path(1)
  each(6,(a,i)=>bolt(end,sub(end,.89*C(a),1.71*S(a),.51*S(3*a)),.071*b*(1-c),t+i))
  pulse([2.78,1.61+1.57*S(6.7-12*pivot)+1.08,0])
}

function partingDaggers({sub,polar,sides,sword,pulse,ribbon,t,b,c}){
  sides(i=>{
    const axis=[i*(2.23*(1-b)+.34*c),2.18+.61*S(pi*b),.19*i]
    const angle=i*(.17+1.16*b-.81*c)
    const pivot=sub(axis,-.79*S(angle),.79*C(angle))
    sword(pivot,angle,.81)
    ribbon(f=>polar(axis,1.96,angle+pi/2+i*f*1.72,.61*f),.191,3.3*i,t)
  })
  pulse([0,2.18,0],2.03)
}

function bastionMaze({sub,hor,each,floor,flare,low,pulse,plate,crystal,ribbon,column,w,b}){
  const track=f=>hor(low,.51+2.59*f,f*(tau*1.68+2.71*b),.24)
  each(29,(a,i,f)=>{
    const p=track(f),lift=.31+.76*(1-f)+.21*S(a*4+w)
    plate(sub(p,0,.46*lift),lift,.196,pi/2+.24*S(a*3+w))
    crystal(sub(p,0,1.43*lift),.086)
  })
  const route=f=>sub(track(f),0,1.79-1.11*f)
  ribbon(f=>route(f*b),.176,4,w)
  flare(route(b),1.14,1.33)
  each(6,(a,i)=>{
    const p=hor(floor,2.93,a+.37*b)
    column(p,.21,.43+1.07*b)
  })
  column(floor,.41,1.83*b)
  pulse(low)
}

function triangularSnare({sub,polar,lerp,each,o,pulse,hoop,crystal,ribbon,chain,t,w,v,b}){
  crystal(o,.87,.31*v)
  each(3,a=>{
    const point=f=>polar(o,2.51-.93*b,f+w*.21,.44*S(3*a+t))
    const p=point(a),q=point(a+tau/3)
    chain(p,o,.76*(1-b),.127,t,11)
    ribbon(f=>sub(lerp(p,q,f),0,.49*S(pi*f)*(1-b),.37*S(pi*f)),.197,2,t+a)
    crystal(p,.366,a+t)
    hoop(p,.57,.046,{start:0,length:tau,tilt:.46*C(a+w)})
  })
  pulse(o)
}

function gateBeneathTheWave({each,sides,ring,pin,pulse,crystal,ribbon,t,w,v,b}){
  sides(i=>{
    each(6,(ang,n,f)=>{
      const at=q=>[i*(2.19+.23*S(q*pi*2+t+f)-q*q*2.19*b),.12+q*(2.17+2.12*b),f-.42+.29*S(7*q+t)]
      ribbon(at,.288+.073*S(ang),4.12,t+ang)
      pin(at(.69+.26*S(t+ang)),.076)
    })
    ring([2.15*i,.12,0],.84,w)
  })
  crystal([0,4.29,0],.37*b,.21*v)
  pulse([0,4.29,0])
}

function galleryOfMirrors({sub,hor,lerp,each,o,line,flare,gem,tri,pin,cycle,hoop,column,t,h,w}){
  const panel=f=>hor(o,2.61,f+w*.54)
  const idx=Math.floor(5*h),prop=cycle(h*5)
  each(5,(a,i)=>{
    const p=panel(a)
    const tilt=.41*S(t+a)
    const surface=f=>sub(p,.81*C(f),.81*S(f)*C(tilt),.81*S(f)*S(tilt))
    hoop(p,.87,.094,{start:0,length:tau,tilt})
    each(12,(g,j)=>{
      tri(sub(p,0,0,-.116),surface(g),surface(g+tau/12),1.18+.07*S(j))
      if(j%2===0)gem(surface(g),.073)
    })
    column([p[0],.14,p[2]],.098,1.51)
  })
  const point=f=>sub(panel(f*tau/5),0,0,.16)
  const light=lerp(point(idx),point(idx+1),prop)
  line(point(idx),point(idx+1),.084,S(pi*prop));pin(light,.34)
  flare(light,1.98,1.31)
}

function inductionCage({sub,hor,each,o,low,up,pulse,hoop,crystal,column,bolt,t,b}){
  each(12,(a,i)=>{
    const p=hor(low,1.93-b*1.14,a+t*.38)
    column(p,.104,3.81,a)
    if(i%3===0)bolt(sub(p,0,1.52),o,.074,t+i)
  })
  for(const y of [.37,4.19])hoop([0,y,0],1.94-b*1.14,.085,{start:0,length:tau,tilt:pi/2})
  bolt(up,low,.11,t);crystal(o,.77-.39*b,t)
  pulse(o)
}

function templeRoots({sub,hor,each,floor,up,rail,leaf,bloom,column,t,w,v}){
  each(5,a=>{
    const p=hor(floor,1.83,a),y=3.78+.27*v
    column(p,.201,y)
    const root=f=>hor(p,.27+.21*(1-f),a+f*14+t,y*f)
    rail(root,.073,.61,36)
    each(9,(z,i,f)=>leaf(root(f),hor(root(f),.44,z+w,.28),.117,{bend:.12,roll:z}))
    leaf(sub(p,0,y),sub(up,0,.27*v),.171,{bend:.37,roll:a})
  })
  bloom(sub(up,0,.27*v),1.27,t,8)
}

function shadowCauseway({sub,each,flare,u,pin,plate,ribbon,column,t,h}){
  const track=f=>[(f-.5)*6.13,2.13+S(f*6)*.56,.81*C(f*7)]
  each(15,(_,i)=>{
    const f=i/14,n=u(h,.73*f-.12,.73*f+.17)
    const p=track(f)
    plate(sub(p,0,-.72-(1-n)*1.3),.244,.173*n,.26*(1-n),.54,.48)
    if(i%3===0)column([p[0],.17,p[2]],.14,(p[1]-.94)*n)
  })
  const f=u(h,.05,.91)
  pin(track(f),.34);flare(track(f),1.61,.91)
  ribbon(x=>track(f*(1-.41*x)),.26,4,t)
}

function ironPortcullis({sub,each,sides,tube,pulse,plate,leaf,crystal,column,b,kick}){
  sides(i=>column([2.61*i,.16,0],.281,4.41))
  each(11,(_,i)=>{
    const x=(i-5)*.417
    const p=[x,.13+2.53*(1-b)+.22*A(kick),0]
    tube(p,sub(p,0,3.41),.067,.091,{tone:.47,edges:8})
    leaf(sub(p,0,.61),p,.185,{bend:.021,roll:.22})
    crystal(sub(p,0,3.53),.14)
  })
  for(let i=0;i<4;i++)plate([0,.86+.79*i+2.53*(1-b)+.22*A(kick),0],2.42,.09)
  pulse([0,.13,0],2.17)
}

function stairwayOfWind({sub,hor,lerp,each,low,plate,crystal,ribbon,t,w,b}){
  each(14,(a,i,f)=>{
    const p=lerp([(f-.5)*5.92,.17+2.64*f,0],hor(low,1.84,a+w,4.33*f),b)
    plate(p,.45,.153,t*f*b,.47,.29)
    crystal(sub(p,0,.21),.132,a)
  })
  each(3,a=>ribbon(f=>hor(low,1.87,a+tau*f+w,4.34*f*b),.242*b,3,t+a))
}

function towerOfSpheres({hor,each,floor,gem,cycle,low,hoop,ribbon,column,h,w,v}){
  column(floor,.46,4.73)
  each(3,a=>{
    const path=g=>hor(low,1.57+.27*v,a+g*10+w,4.16*g)
    ribbon(path,.166,5,w+a)
    each(10,(_,i,f)=>{
      const g=cycle(f+h)
      gem(path(g),.183*S(pi*g))
    })
  })
  for(const y of [.47,4.59])hoop([0,y,0],1.54+.27*v,.089,{start:0,length:tau,tilt:pi/2})
}

export const arsenal={
  40:phantomForge,
  41:cometEdge,
  42:bowOfSevenWinds,
  43:oathLance,
  44:eclipseBuckler,
  45:trialOfSteel,
  46:scytheOfOblivion,
  47:abyssalTrident,
  48:galeWhip,
  49:partingDaggers,
  50:bastionMaze,
  51:triangularSnare,
  52:gateBeneathTheWave,
  53:galleryOfMirrors,
  54:inductionCage,
  55:templeRoots,
  56:shadowCauseway,
  57:ironPortcullis,
  58:stairwayOfWind,
  59:towerOfSpheres
}
