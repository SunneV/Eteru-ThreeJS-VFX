const {sin:S,cos:C,abs:A,PI:pi}=Math,tau=2*pi

function earthenFangs({random,hor,lerp,each,floor,spike,pulse,leaf,crystal,ribbon,t,b,c,kick}){
  each(14,(a,i)=>{
    const root=hor(floor,2.14,a)
    const tip=hor([0,2.21*b+.16*kick,0],2.42-2.27*b,a+.18)
    leaf(root,tip,.344,{bend:.79*C(a),roll:-a+.39,tone:1.22+.26*random(i)})
    const point=lerp(root,tip,.47)
    spike(point,hor(point,.39,a,.69),.153)
  })
  crystal([0,2.27,0],.89-.51*c,t*.21)
  each(5,(a,i)=>ribbon(f=>hor([0,2.18,0],.67+f*1.16,a+f*3+t,f*1.83*c),.17*c,2,t+i))
  pulse([0,2.21,0])
}

function northernRampart({random,sub,each,tube,u,pulse,leaf,crystal,ribbon,t,h,b}){
  each(18,(a,i,f)=>{
    const x=(f-.47)*5.83,n=u(h,f*.48,.31+.34*f),H=(2.68+1.03*random(i))*n
    const p=[x,.13+H,.36*S(i)]
    const root=[x,.08,p[2]]
    tube(root,p,.314*n,.19*n,{tone:1.19+.44*random(i),edges:6,twist:i})
    crystal(p,.31*n,.26*C(i),1.81)
    leaf(root,sub(p,.49*S(a),-.46*n,.41),.219*n,{bend:.17,roll:a,tone:1.43})
  })
  ribbon(f=>[-2.8+5.66*f,.25+2.61*b+.28*S(f*7+t),.29],.196*b,4,t)
  pulse([.11,2.81,0])
}

function scarletWeb({sub,hor,each,stroke,line,flare,u,pulse,rail,crystal,h,v,kick}){
  const flight=u(h,.13,.56)
  const stretch=flight+.23*kick
  const web=(a,f)=>hor([0,3.54-2.38*stretch*(1-f*f),0],2.86*f,a)
  each(14,a=>{
    rail(f=>web(a,f),.025,.61,17,4)
    const root=web(a,1)
    crystal(root,.186,-.38*C(a))
    line(root,sub(root,0,.81,.21),.034)
  })
  each(9,(_,i,f)=>stroke(65,.043,.92,x=>web(x*tau,(f+.07)*(.97-.053*S(14*pi*x)**2))))
  const p=[0,5.09-3.68*flight-.53*kick,0]
  crystal(p,.427,.24*v,.93+.56*S(pi*flight))
  flare(p,.93)
  pulse([0,1.36,0])
}

function smithsClamp({each,sides,tube,pedestal,pulse,plate,leaf,gear,t,b,kick}){
  pedestal(2.16,.13)
  plate([0,1.55,0],.17,1.21,.04,.62,.57)
  sides(i=>{
    const n=i*(2.49-1.91*b+.12*kick)
    plate([n,1.43,0],1.27,.291,pi/2)
    gear([n+i*.46,1.59,-.34],.71,t*i,12)
    tube([n,1.46,0],[3.1*i,1.46,0],.16,.19,{tone:.59,edges:9})
    each(7,(_,k,f)=>leaf([n,.46+2.13*f,0],[n-.43*i,.53+2.13*f,0],.131,{bend:.031,roll:.18}))
  })
  pulse([0,1.39,0])
}

function lensTrap({sub,polar,lerp,each,o,line,flare,tri,cycle,pulse,hoop,crystal,t,h,v,z,b}){
  const center=[2.21*z,2.11+v,.38]
  each(5,(a,i)=>{
    const p=polar(o,2.13,a+t,.53*C(2*a+t))
    hoop(p,.624,.086,{start:0,length:tau,tilt:.46*S(t+a)})
    each(10,(g,j)=>{
      const at=f=>sub(p,.57*C(f),.57*S(f)*C(.46*S(t+a)),.57*S(f)*S(.46*S(t+a)))
      tri(sub(p,0,0,.21),at(g),at(g+tau/10),1.23+.21*S(j))
    })
    line(p,center,.071*b,.91)
    const beam=lerp(p,center,cycle(i*.13+h*3))
    flare(beam,.72*b,S(cycle(i*.13+h*3)*pi))
  })
  crystal(center,.41,.38*v)
  flare(center,1.57*b)
  pulse(center)
}

function emberFault({random,sub,hor,each,stroke,line,u,pulse,pivot,crystal,ribbon,t,h}){
  const fissure=f=>[-3.14+6.28*f,.14,.27*S(53*f)+.17*C(29*f)]
  const reach=u(h,.05,.79)
  stroke(117,.162,.98,f=>fissure(f*reach))
  each(24,(a,i,f)=>{
    const from=fissure(f),n=u(reach,f-.08,f+.03)*(1-u(reach,f+.13,f+.55))
    const tip=hor(from,.49,a,.32)
    line(from,tip,.073*n)
    ribbon(x=>hor(from,.34*x*S(x*7+t),a+x*7+2*t,x*n*(2.11+1.92*random(i))),.221*n,4,t+i)
    crystal(sub(tip,0,.54*n),.28*n,a)
  })
  pulse(fissure(u(pivot,.05,.79)),2.41)
}

function thornBuds({hor,lerp,each,spike,low,pulse,leaf,bloom,t,b,c}){
  each(16,(a,i)=>{
    const p=hor(low,1.58,a)
    const tip=hor([0,3.64*b,0],.29+c*1.91,a+.31*t)
    leaf(p,tip,.244,{bend:.44*C(a),roll:a})
    spike(lerp(p,tip,.57),hor(lerp(p,tip,.69),.32,a),.146)
  })
  bloom([0,3.11*b,0],.14+1.72*c,t,12,.31+.69*c)
  pulse([0,3.16,0])
}

function prisonShadow({sub,hor,lerp,each,o,tube,pulse,crystal,ribbon,seal,t,w,b,kick}){
  const R=1.89-1.19*b+.09*kick
  const at=n=>sub(o,n&1?R:-R,n&2?R:-R,n&4?R:-R)
  for(let i=0;i<8;i++){
    crystal(at(i),.247,t*.27+i)
    for(const j of [1,2,4])if(!(i&j)){
      const p=at(i),q=at(i^j)
      tube(p,q,.076,.076,{tone:.48,edges:7})
      ribbon(f=>sub(lerp(p,q,f),.23*S(pi*f)*S(t+i),.29*S(pi*f)*C(t+j),.24*S(f*7)),.128,3,t+j)
    }
  }
  crystal(o,.67,-t)
  each(3,(a,i)=>ribbon(f=>hor(o,.51+.16*S(9*f+t),a+f*6+t,(f-.5)*1.24),.108*b,4,t+i))
  seal(o,.61,-w,.21)
  pulse(o)
}

function gustRings({sub,hor,each,sides,arc,pin,cycle,low,pulse,ribbon,t,h,w}){
  sides(i=>{
    const path=g=>[3*i*(1-g)**3,.28+4.41*g*g,.52*S(g*7+w)]
    each(5,(_,j,f)=>{
      const q=cycle(h*1.75+f)
      const p=path(q)
      arc(p,.54+q*.58,0,tau,{width:.11,brightness:S(pi*q),tilt:pi*.5*q})
      pin(sub(p,.57*C(7*q+t),0,.57*S(7*q+t)),.136*S(pi*q))
    })
    each(4,(a,j)=>ribbon(f=>hor(path(f),.47+.21*f,a+f*13+t),.19,3,t+j))
  })
  pulse(low)
}

function abyssalSink({steps,hor,each,floor,stroke,gem,ring,anchor,low,pulse,ribbon,t,w,b,c}){
  const p=[0,4.91-3.89*b,.37+.37*b]
  anchor(p,1.07)
  each(5,(a,i)=>{
    const path=f=>hor(floor,.37+2.11*f,a+f*7+t*1.41,.2+3.89*f*f*(1-.63*c))
    ribbon(path,.29,5,t+i)
    stroke(steps,.048,.87,path)
    each(7,(_,j,x)=>gem(path(x),.069))
  })
  ring(low,2.52,w)
  pulse([0,1.02,0],2.11)
}

function throneOfRadiance({each,sides,pedestal,pulse,plate,leaf,column,crown,t,a,b}){
  pedestal(1.71,.15)
  plate([0,1.23,0],1.24,.31,0,.41,.79)
  each(9,(_,i,f)=>{
    const x=(i-4)*.31
    const height=b*(3.25-1.13*A(x))
    column([x,1.32,-.71],.167,height)
  })
  sides(i=>{
    plate([i*1.13,.91,0],.76,.18,pi/2)
    leaf([i*1.18,1.34,.66],[i*1.68,2.69,.67],.27,{bend:.41*i})
  })
  crown([0,3.64+.26*S(t),.27],1.01*a,b,t)
  pulse([0,3.87,0])
}

function stormMuster({sides,u,low,pulse,column,bolt,curtain,t,h,c}){
  sides(i=>{
    column([2.31*i,.08,0],.133,4.48)
    curtain(i*2.31,2.37,1.94,-1.47*i,t)
    const power=u(h,.31+.09*i,.54+.069*i)*(1-u(h,.71,.88))
    bolt([2.31*i,4.53,0],[i*c,.29,0],.138*power,t+i)
    bolt([2.31*i,4.53,0],[.97*i,5.67,0],.079*power,t)
  })
  pulse(low,2.32)
}

function nebularEdge({random,sub,hor,each,o,line,sword,pulse,crystal,ribbon,t,b,c}){
  sword(o,0,1.31)
  each(5,(a,i)=>{
    const path=f=>hor(o,(.2+3.16*f)*(1-.96*b),a+7*f+t*1.59,(f-.5)*1.86)
    ribbon(path,.27*(1-.76*b),4,t+i)
    each(18,(_,j,f)=>{
      const p=path(f)
      const r=(.041+.089*random(i*18+j))*(1-.76*b)
      crystal(sub(p,0,.21*S(t+j)*(1-b)),r,a)
    })
  })
  line(sub(o,0,-1.2,.11),sub(o,0,2.31,.11),.116*c)
  pulse(o)
}

function nightDiadem({sub,hor,each,pulse,hoop,leaf,crystal,eye,t,b}){
  eye([0,2,0],1.87,b,t)
  each(11,a=>{
    const p=hor([0,4.41,0],1.68,a+t*.48)
    leaf(p,sub(p,0,-1.23,.18),.271,{bend:.27*C(a),roll:a,tone:1.38})
    crystal(p,.24,a)
  })
  hoop([0,4.52,0],1.67,.11,{start:0,length:tau,tilt:pi/2})
  pulse([0,2.13,0])
}

function contractRose({sub,polar,each,o,u,cycle,pulse,leaf,bloom,seal,t,h,w,b}){
  each(3,(_,i)=>bloom(o,(2.21-i*.52)*(.21+.79*u(h,.06+i*.093,.48+i*.13)),w*(i%2?-1:1)+i*.55,9+i,.19+.81*b))
  each(21,(a,i,f)=>{
    const q=cycle(h+f),p=polar(o,3.29*(1-q),a+t*1.51,.94*C(a+w))
    leaf(p,sub(p,.33*C(t+i),.51,.26),.146*S(pi*q),{bend:.19,roll:a+t})
  })
  seal(sub(o,0,0,1.07),.64*b,-t)
  pulse(o)
}

function pillarOfAges({sub,hor,each,line,arc,gem,tube,u,low,pulse,hoop,t,h}){
  each(8,(_,i,f)=>{
    const p=[.27*S(i+t),.24+f*5.1*u(h,.21*f,.46+.32*f),.23*C(t-i)]
    const angle=t*(i%2?-1:1),R=1.22-f*.53
    tube(p,sub(p,0,.41),R,R-.076,{tone:.44,edges:9,twist:angle})
    tube(sub(p,0,.41),sub(p,0,.43),R-.076,0,{tone:.29,edges:9,twist:angle})
    hoop(p,R,.064,{start:angle,length:5.71,tilt:pi/2})
    each(9,a=>{
      const at=hor(p,R-.01,a+angle,.23)
      gem(at,.071)
      line(sub(at,0,.17),sub(at,0,-.17),.043,.89)
    })
    arc(sub(p,0,.49),R*.91,angle,5.91,{width:.083,brightness:.9,tilt:pi/2})
  })
  pulse(low)
}

function wingsOfReturn({feather,sub,polar,lerp,each,sides,o,stroke,u,pin,pulse,rail,hoop,leaf,crystal,ribbon,t,h,w,b}){
  sides(i=>{
    const arcAt=f=>polar(sub(o,i*1.16),1.16,(i>0?pi:0)+i*tau*f)
    const arm=f=>sub(o,i*(1.17*f+.91*f*f),.23*S(f*pi)+1.55*f,.33*S(3*f))
    hoop(sub(o,i*1.16),1.16,.093,{start:w,length:tau*(1-b)})
    each(14,(_,n,f)=>{
      const lift=u(h,.11+.22*f,.43+.23*f)
      const root=lerp(arcAt(f),arm(f),lift)
      const flutter=.13*S(4*f+t*3)+.19*S(6*f+t*1.6)
      const tip=sub(o,i*(1.31+2.49*f+.31*S(pi*f)),(-1.63+4.38*f)+flutter,-.84*S(pi*f))
      feather(root,lerp(arcAt(f+.086),tip,lift),(.168+.061*S(pi*f))*lift,.29+.39*f,i,t+n*.79)
    })
    rail(f=>arm(f*b),.087*b,.59,19)
    stroke(21,.067*b,1,f=>sub(arm(f*b),0,0,.074))
    each(7,(_,n,f)=>{
      const p=arm(f*b)
      crystal(sub(p,0,0,.13),.128*b,i*.53)
      leaf(p,sub(p,i*.57*b,-.41*b,.33*b),.156*b,{bend:.106,roll:i*.17})
    })
    ribbon(f=>sub(arm(b*(1-f)),i*(.18+f*.42),.41*S(pi*f),-.19),.089*b,3,w)
  })
  hoop(o,.54,.051)
  crystal(sub(o,0,0,.19),.37,t*.31)
  pin(o,.29);pulse(o)
}

function eternalCrucible({random,hor,each,sides,globe,pedestal,pulse,ribbon,crown,hammer,t,b,c}){
  const squeeze=b-.77*c
  sides(i=>hammer([i*(2.86-1.91*squeeze),1.36,0],i*pi*.5,.92))
  globe([0,1.34,0],.58-.18*b+.31*c)
  pedestal(1.18,.21)
  crown([0,2.17,0],1.24*b,c,t)
  each(11,(a,i)=>ribbon(f=>hor([0,1.51,0],.43+.64*S(pi*f),a+f*4+t*2,f*(2.21+.86*random(i))*b),.218*b,4,t+i))
  pulse([0,1.31,0],2.34)
}

function cathedralOfLight({sub,hor,each,o,floor,stroke,line,u,low,up,pulse,rail,crystal,ribbon,column,seal,t,h,w,b,c}){
  each(10,(a,i)=>{
    const p=hor(floor,2.42,a)
    const height=2.66*u(h,.014*i,.31+.014*i)
    column(p,.14,height)
    const rib=f=>hor(sub(p,0,height,0),-2.42*(1-C(f*pi*.5)),a,(5.19-height)*S(f*pi*.5))
    rail(f=>rib(f*b),.092*b,.66,26)
    stroke(26,.043,.91,f=>sub(rib(f*b),0,.094,0))
    crystal(rib(b),.17*b,a)
  })
  seal(o,1.67*b,w)
  crystal([0,5.12,0],.41*b,w)
  each(6,a=>ribbon(f=>hor(low,(1.52-1.37*f),a+f*4+t,4.56*f),.188*c,2,w+a))
  line(low,up,.21*c,.93)
  pulse([0,5.19,0])
}

function finalInvestiture({sub,hor,lerp,each,sides,o,line,sword,low,up,pulse,ribbon,column,seal,crown,curtain,t,a,b,c}){
  sword([0,2.14+.52*a,0],pi*(1-b),1.26)
  sides(i=>{
    curtain(2.44*i,.89,3.16,-1.31*i,t)
    column([2.47*i,.11,0],.164,4.39)
    ribbon(f=>sub(lerp([2.44*i,3.84,0],o,f),0,.42*S(f*pi),.62*S(f*7)),.26*b,3,i+t)
  })
  crown([0,4.36-.61*b,0],1.03,.22+b*.65,t)
  line(low,up,.39*c,.66)
  seal(low,1.89*b,t,pi*.5)
  each(8,(a,i)=>ribbon(f=>hor(low,(1.81-1.36*f)*c,a+f*4+t,4.21*f*c),.16*c,4,t+i))
  pulse(o,2.64)
}

export const monuments={
  80:earthenFangs,
  81:northernRampart,
  82:scarletWeb,
  83:smithsClamp,
  84:lensTrap,
  85:emberFault,
  86:thornBuds,
  87:prisonShadow,
  88:gustRings,
  89:abyssalSink,
  90:throneOfRadiance,
  91:stormMuster,
  92:nebularEdge,
  93:nightDiadem,
  94:contractRose,
  95:pillarOfAges,
  96:wingsOfReturn,
  97:eternalCrucible,
  98:cathedralOfLight,
  99:finalInvestiture
}
