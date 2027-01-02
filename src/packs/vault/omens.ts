const {sin:S,cos:C,abs:A,PI:pi,exp}=Math,tau=2*pi

function markOfRebellion({polar,each,o,line,arc,star,pulse,hoop,crystal,ribbon,t,w,b,c}){
  each(7,(a,i)=>{
    const p=polar(o,1.51*c,a+.42,.37*c*C(a*3))
    hoop(p,1.81,.139,{start:a,length:.817,tilt:.41*c,tone:.66})
    arc(p,1.57,a,.811,{width:.054,brightness:1,tilt:.41*c})
    crystal(polar(p,1.69,a+.39),.144,a)
  })
  star(o,1.37*(1-.83*c),w*.26)
  const strokePath=f=>[-2.15+4.31*f,4.63-4.25*f,.37]
  const strokeEnd=.5*b+.5*c
  ribbon(f=>strokePath(f*strokeEnd),.19,1.56,t)
  line(strokePath(0),strokePath(strokeEnd),.098,1)
  pulse(o)
}

function quillOfTruth({sub,lerp,each,sides,o,stroke,gem,tube,pulse,plate,leaf,a,b}){
  const point=f=>[-2.41+4.82*f,2.52+.34*S(f*18)+.14*S(f*52),.49]
  const nib=point(b)
  plate(o,2.63*a,.719,0,.37)
  sides(i=>{
    const p=sub(o,i*2.52*a,0,.27)
    tube(sub(p,0,-.96),sub(p,0,.96),.165,.166,{tone:.74,edges:12})
    gem(sub(p,0,.96),.139)
  })
  stroke(117,.061,1,f=>point(f*b))
  const handle=sub(nib,.99,1.84,.17)
  tube(nib,handle,.056,.011,{tone:.74,edges:7})
  sides(i=>each(14,(_,j,f)=>{
    const start=lerp(nib,handle,.19+f*.79)
    const width=S(pi*f)*.48
    leaf(start,sub(start,.26+i*width,.51-i*width*.47,.11*S(j)),.092,{bend:.082*i,roll:.46*i})
  }))
  pulse(point(1))
}

function wardensLaurel({sub,polar,each,sides,o,gem,star,pulse,rail,leaf,crystal,t,w,b}){
  sides(i=>{
    const path=f=>polar(o,1.81,-pi*.5+i*f*2.89*b,.37*S(pi*f))
    rail(path,.086*b,.61,39)
    each(13,(_,n,f)=>{
      const p=path(f),q=path(f+.12)
      for(const d of [-1,1])leaf(p,sub(q,.39*i*d*b,.14*b,.14*d*b),.157*b,{bend:.17*d*b,roll:.64*d})
      if(n%2===0)gem(sub(p,0,0,.12),.067*b)
    })
  })
  star(o,1.08+.27*S(4*t),w)
  crystal(o,.43,t*.41)
  pulse(o)
}

function sevenSeals({polar,each,o,arc,flare,u,star,pulse,hoop,crystal,seal,t,h,w,b}){
  hoop(o,1.82,.122)
  arc(o,1.49,w,tau,{width:.049,brightness:.89})
  each(7,(a,i,f)=>{
    const x=u(h,.08+.56*f,.34+.56*f)
    const p=polar(o,2.98-1.16*x,a+.46*S(pi*x),.71*S(pi*x))
    seal(p,.461,t+i)
    crystal(p,.19,.64*t)
    flare(p,.71,exp(-((h-.34-.56*f)**2)*461))
  })
  star(o,1.39*b,-w);pulse(o)
}

function brokenCovenant({sub,polar,hor,lerp,each,sides,o,line,u,tablet,low,pulse,crystal,bolt,t,h,b,c}){
  sides(i=>{
    const p=[i*(1.12+b*.61),2.71-.82*c,.17*i]
    tablet(p,1.12,i*b*.65)
    const at=f=>sub(polar(p,(f-.5)*1.61,.64*i*b),0,0,.53)
    each(8,(a,j,f)=>{
      const q=at(f)
      const target=hor(low,1.4,a)
      const n=u(h,.35+f*.17,.74+f*.17)
      const letter=sub(lerp(q,target,n),.34*S(n*7),.76*S(n*pi),0)
      crystal(letter,.097,a+t)
      line(letter,sub(letter,.066,.24),.036)
    })
  })
  bolt([0,4.34,0],low,.11*b*(1-c),t)
  pulse(o)
}

function rayOfMercy({polar,each,line,low,up,pulse,crystal,ribbon,seal,t,b}){
  each(21,(a,i,f)=>{
    const angle=pi*.5+(f-.48)*2.71*(1-b)
    const path=g=>polar(low,4.86*g,angle+.19*S(g*pi)*(1-b),.79*S(pi*g)*C(a))
    ribbon(path,.157*(1-.91*b),1.6,t+a)
    if(i%3===0)crystal(path(1),.177*(1-.81*b),angle-pi/2)
  })
  line(low,up,.24*b,.79)
  seal(low,1.66,t,pi/2)
  pulse(low,2.17)
}

function runicAccord({sub,polar,lerp,each,sides,o,line,gem,pulse,plate,ribbon,seal,t,w,b}){
  each(22,(a,i,f)=>{
    const from=polar([i%2?1.54:-1.54,2.43,0],1.26,a+t,.54*C(a+t))
    const p=lerp(from,polar(o,1.91,a+.13*t),b)
    const q=sub(p,0,.25,.19)
    plate(p,.151,.083,a)
    line(p,q,.038)
    line(q,sub(q,i%2?.13:-.13,.061),.041)
    gem(q,.049)
  })
  seal(o,.21+1.49*b,t)
  sides(i=>ribbon(f=>polar([1.54*i*(1-b),2.43,0],1.31+.46*b,t*i+5.23*f,.56*C(t+f*6.28)),.128,4,w*i))
  pulse(o)
}

function crystalArbiter({hor,each,o,gem,low,up,hoop,leaf,crystal,eye,t,w,v,z}){
  const p=[0,2.47,0]
  crystal(p,2.03,0,1.01,8)
  each(8,(a,i)=>{
    const f=a+w,p=hor(o,1.64,f)
    leaf(i%2?up:low,p,.111,{bend:.16,roll:f})
    gem(p,.091)
  })
  const lid=.21+.63*(1-exp(-((z+1)**2)*14))
  eye([0,2.52,1.68],1.29,lid,t)
  hoop([0,2.52,1.12],1.72,.056,{start:0,length:tau,tilt:.27*v})
}

function lawOfWeight({sub,each,line,u,ring,low,pulse,plate,crystal,seal,gear,t,h,w,b,c}){
  each(9,(a,i,f)=>{
    const n=u(h,.03+.45*f,.27+.45*f)
    const p=[(f-.45)*5.92,4.22-3.71*n,.48*C(a)]
    crystal(p,.441,.31*S(a))
    ring([p[0],.139,p[2]],.67*n,t)
    line(p,sub(p,0,.76*S(pi*n)),.066)
  })
  plate([0,.31,0],2.96,.14,-.11+.22*b)
  const shield=[0,.68+c*1.65,.91]
  gear(shield,.28+1.07*c,w)
  seal(sub(shield,0,0,.19),.97*c,w)
  pulse(low)
}

function armillarySphere({sub,polar,each,o,flare,tube,globe,star,hoop,crystal,ribbon,t,w,v}){
  each(5,(a,i)=>{
    const tilt=a+.74*v,R=1.44+i*.221
    hoop(o,R,.047,{start:0,length:tau,tilt,tone:.59})
    const at=f=>sub(o,R*C(f),R*S(f)*C(tilt),R*S(f)*S(tilt))
    const p=at(w+a)
    crystal(p,.19+.04*C(i),w+a)
    flare(p,.73)
    ribbon(f=>at(w+a-1.52*f),.113,3,w+a)
  })
  star(o,1.14+.073*v,t)
  tube(polar(o,-2.61,1.61+.62*v),polar(o,2.61,1.61+.62*v),.049,.057,{tone:.69,edges:9})
  globe(o,.6)
}

function risingSun({polar,each,gem,globe,pulse,hoop,leaf,ribbon,t,w,b}){
  const p=[0,.24+2.33*b,0]
  globe(p,1.06)
  hoop(p,1.42,.09)
  each(29,(a,i,f)=>{
    const angle=pi*f
    const root=polar(p,1.41,angle)
    leaf(root,polar(p,1.62+(i%2?.78:1.26)*b,angle),.085,{bend:.15*S(3*a+w),roll:.33,tone:.81})
    if(i%3===0)gem(root,.089)
  })
  each(4,(a,i)=>ribbon(f=>[(f-.5)*7,.37+.12*S(9*f+t+i),1.28+.32*i],.111,3,w+i))
  pulse(p)
}

function moonOfDusk({corona,uni,detail,steps,sub,polar,each,stroke,arc,flare,globe,u,ribbon,t,h,v,wx,wz}){
  const eclipse=u(h,.06,.47),part=u(h,.65,.95)
  const center=[.25-2.85*(1.-eclipse)+2.53*part,2.57+.064*v,.19]
  globe(center,1.65)
  corona.position.set(-.19,2.51,-.14);corona.scale.setScalar(3.21)
  const at=[-.19,2.51,-.14]
  each(detail?16:9,(angle,i)=>{
    const drift=.27*C(t*.78+i)
    const light=.5+.4*C(angle+pi)
    stroke(steps,.067+.017*C(i),light,f=>{
      const rise=S(pi*f),R=1.69+rise*(.086+.34*S(i*19.+t*.67)**2)
      return sub(polar(at,R,angle+t*.23+f*(.74+drift),.14*rise),wx*.014*rise,.034*S(13.*f+i),wz*.023*rise)
    },.96)
  })
  arc(at,1.81,pi*.61+t*.18,1.93,{width:.11,brightness:.73,tilt:.11,taper:.97})
  arc(at,1.87,pi*1.54-t*.26,.86,{width:.055,brightness:.9,tilt:-.08,taper:.96})
  flare(sub(at,-1.69,.13),.79,.89)
  uni.spark.value.set(-1.77,2.55,-.03)
  each(7,(a,i)=>{
    const stream=f=>polar(at,1.73+.43*S(pi*f),a+.37*t+f*.72,.46*S(t+f*7))
    ribbon(stream,.13,4,t+i)
  })
}

function starfallThunder({lerp,each,floor,line,flare,u,star,low,pulse,bolt,t,h,b,c}){
  each(15,(_,i,f)=>{
    const p=[(f-.47)*5.76,3.11+2.07*A(f-.47),.17]
    star(p,.31,.71+t*.36)
    const q=lerp(p,[0,3.11,0],b)
    line(p,q,.04)
    flare(q,.67)
  })
  bolt([0,3.11,0],floor,.178*u(h,.39,.49)*(1-c),t)
  pulse(low,2.14)
}

function coldConjunction({random,sub,polar,hor,each,sides,o,line,u,pulse,crystal,ribbon,t,h,w,b,c}){
  sides(i=>{
    const p=polar(o,i*2.19*(1-b),w,.21*i)
    crystal(p,.73*(1-c),i*w)
    ribbon(f=>polar(o,i*2.19*(1-b*f),w-1.97*(1-f),.31*i),.241*(1-c),3.7,t)
  })
  each(26,(a,i)=>{
    const fall=u(h,.54,.976)
    const q=hor(o,fall*(1.93+1.24*random(i)),a,(1.27*S(a*3)-.23)*S(pi*fall)-2.34*fall**2)
    crystal(q,.301*S(fall*pi),a+fall*6)
    line(q,sub(q,0,.39*S(pi*fall),0),.043,S(pi*fall))
  })
  pulse(o,2.02)
}

function tidalDance({polar,each,o,globe,anchor,ribbon,t,w}){
  anchor(o,1.43)
  globe(polar(o,2.02,w),.57)
  each(4,(_,i)=>{
    ribbon(f=>polar(o,2.11-i*.15+.14*S(f*9+t),w-f*4.21,.41*S(f*7+i)),.219,5,t+i)
    ribbon(f=>[(f-.5)*6.47,.35+.27*S(7*f+t+i),.61*i],.163,3,t+i)
  })
}

function skySail({steps,each,sides,stroke,rail,column,quad,t,w,v,wx}){
  sides(i=>column([2.44*i,.17,0],.144,4.54))
  const at=(x,y)=>[(x-.5)*4.88,.59+y*3.48+.38*S(x*pi)*v,2.21*S(x*pi)*S(y*pi)*S(w+.17*wx)+.12*S(x*21+t*3)*S(y*pi)]
  each(19,(_,i,f)=>{
    stroke(steps,.029,.71,n=>at(n,f))
    stroke(23,.029,.81,n=>at(f,n))
    for(let j=0;j<20;j++)quad(at(f,j/20),at(f+1/19,j/20),at(f+1/19,(j+1)/20),at(f,(j+1)/20),1.93)
  })
  sides(i=>rail(f=>at(f,i>0?1:0),.067,.6))
}

function meteorHeart({random,hor,lerp,each,flare,globe,u,pulse,crystal,ribbon,t,h,b,c}){
  const at=f=>[-2.23+2.7*f,5.1-4.47*f,.37*S(pi*f)]
  const p=at(b)
  globe(p,.79-.43*b)
  each(16,(a,i)=>{
    const g=u(h,.18+.14*random(i),.66)
    const q=hor(p,.91+1.87*g,a+t,.57*S(a*4)+2.26*g-2.37*c)
    crystal(q,.41*(1-g*.86),a+t)
    ribbon(f=>lerp(q,at(b*(1-.74*f)),f),.181*(1-c),5,t+i)
  })
  flare(p,1.23)
  pulse([.47,.26,0],2.65)
}

function heavensRim({polar,lerp,each,line,gem,pulse,hoop,crystal,gear,t,w,b}){
  const p=[-1.32+2.61*b,4.22-3.01*b,0]
  line([-1.9,5.03,0],[2.12,.18,0],.147)
  gear(p,1.38,t*1.85)
  hoop(p,1.83,.057)
  each(12,(a,i)=>{
    const q=polar(p,1.62,a+w)
    crystal(q,.137,a)
    const j=polar(p,1.62,a+w+tau/12)
    line(q,j,.023)
    gem(lerp(q,j,.5),.059)
  })
  pulse(p)
}

export const omens={
  61:markOfRebellion,
  62:quillOfTruth,
  63:wardensLaurel,
  64:sevenSeals,
  65:brokenCovenant,
  66:rayOfMercy,
  67:runicAccord,
  68:crystalArbiter,
  69:lawOfWeight,
  70:armillarySphere,
  71:risingSun,
  72:moonOfDusk,
  73:starfallThunder,
  74:coldConjunction,
  75:tidalDance,
  76:skySail,
  78:meteorHeart,
  79:heavensRim
}
