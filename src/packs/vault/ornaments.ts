export function ornaments({sub,lerp,polar,hor,line,arc,stroke,flare,gem,tube,spike,rail,plate,hoop,leaf,crystal,ribbon,each,sides,random,detail,steps}){
  const {sin:S,cos:C,PI:pi,min,max}=Math,tau=2*pi
  function seal(p,R,a=0,tilt=0){
    if(R<.012)return
    const at=(r,q,d=0)=>sub(p,r*C(q),r*S(q)*C(tilt)-d*S(tilt),r*S(q)*S(tilt)+d*C(tilt))
    hoop(p,R,.047*R,{start:a,length:tau,tilt,tone:.47})
    arc(p,R*.797,a,tau,{width:.023,brightness:.82,tilt})
    const n=R<.55?6:12
    each(n,(q,i)=>{
      const x=q+a
      const inner=at(.85*R,x),outer=at(.98*R,x)
      line(inner,outer,.026,.87)
      line(inner,at(.91*R,x+.083),.014,.82)
      if(i%2===0){
        line(at(R*.765,x),at(R*.765,x+tau/3),.016,.63)
        gem(at(.939*R,x,.071*R),R*.049,.84)
        if(R>.62)arc(p,1.08*R,x-.36,.72,{width:.046,brightness:.82,tilt,taper:.91})
      }
      if(detail&&R>.65){
        for(let j=1;j<=4;j++)line(at(.89*R,x+j*.104),at((.956-.04*(j%2))*R,x+j*.104),.016,.7)
      }
    })
    flare(p,R*.97,.32)
  }
  function gear(p,R,a,n=16){
    if(R<.02)return
    hoop(p,R*.795,R*.083,{start:0,length:tau,tilt:0,tone:.47})
    hoop(p,R*.578,R*.033,{start:0,length:tau,tilt:0,tone:.71})
    const face=sub(p,0,0,.096*R)
    arc(face,R*.759,0,tau,{width:.026,brightness:.77})
    each(n,(z,i)=>{
      const f=z+a
      const root=polar(p,R*.801,f),end=polar(p,R*.986,f)
      tube(root,end,R*1.72/n,R*1.17/n,{tone:.51,edges:5,twist:pi*.21})
      if(i%2===0){
        rail(x=>polar(p,R*(.14+.62*x),f+.37*S(pi*x)),.037*R,.58,9,4)
        line(polar(face,.63*R,f),polar(face,.829*R,f),.029,.83)
        gem(polar(face,R*.68,f),.04*R)
      }
    })
    tube(sub(p,0,0,-.17),sub(p,0,0,.19),.25*R,.19*R,{tone:.42,edges:12})
    crystal(sub(p,0,0,.19),R*.174,a,1.06,8)
  }
  function chain(a,b,bend=.44,s=.125,time=0,n=22){
    // Fixed link count. Stretch the link axes as the chain is pulled taut.
    const at=v=>sub(lerp(a,b,v),0,-S(v*pi)*bend,.18*S(v*pi*2+time)*S(pi*v))
    stroke(n,.13,.14,at)
    for(let i=0;i<n;i++){
      const p=at(i/n),d=at((i+1)/n),z=lerp(p,d,.5)
      const angle=Math.atan2(d[1]-p[1],d[0]-p[0])
      const path=f=>{
        const w=s*S(f*tau)*(i%2?.42:.74),v=C(tau*f)
        const center=lerp(p,d,.5+.51*v)
        return sub(polar(center,s*.35*v,angle),-S(angle)*w,C(angle)*w,s*S(f*tau)*(i%2?.88:.21))
      }
      rail(path,s*.204,.59,detail?10:7,4)
      if(detail)stroke(8,s*.159,.79,f=>sub(path(f),0,0,s*.18))
      if(i%5===0)flare(z,.19,.49)
    }
  }
  function bolt(a,b,w=.06,time=0){
    if(w<.001)return
    const path=f=>{
      const s=S(f*pi)
      return sub(lerp(a,b,f),s*(.22*S(f*37+time*11)+.089*S(f*138-time*17)),s*.14*C(f*67-time*13),s*.17*S(f*57+time*6))
    }
    stroke(47,w*3.14,.32,path,.69)
    stroke(47,w,1.18,path,.47)
    for(let i=0;i<5;i++){
      const f=.15+.128*i
      stroke(10,.47*w,.63,x=>sub(path(f+x*.21),x*(random(i+44)-.5)*1.37,.11*S(x*7)*x,.43*x),.94)
    }
    flare(b,6*w)
  }
  function eye(p,R,g,t=0){
    const c=sub(p,.26*R*g*S(t*2),0,.23)
    sides(i=>{
      const at=f=>sub(p,(f-.5)*R*2,i*R*.55*g*S(pi*f),.14*S(pi*f))
      rail(at,R*.044,.62,steps)
      stroke(steps,R*.051,.94,f=>sub(at(f),0,0,.05),.78)
      each(11,(_,j,f)=>{if(j>0)leaf(at(f),sub(at(f),(f-.5)*.51,i*R*(.15+.19*S(f*pi)),.08),.049*R,{bend:i*.079,roll:.32,tone:.71})})
    })
    hoop(c,.405*R*g,.051*R*g,{start:0,length:tau,tilt:0,tone:.84})
    each(24,(a,i)=>line(polar(c,.19*R*g,a),polar(c,(.31+.079*random(i))*R*g,a+.19),.039,.92))
    crystal(c,R*.187*g,t*.25,1.56)
    flare(sub(c,0,0,.21),.81*R*g,.98)
  }
  function crown(p,R,g,t=0){
    if(R<.02)return
    for(const y of [-.16,0,.13])hoop(sub(p,0,R*y),R,R*(y===0?.12:.049),{start:0,length:tau,tilt:pi/2,tone:.67})
    each(10,(a,i)=>{
      const v=a+.34*t,z=hor(p,R,v),H=(.56+.64*g)*(i%2?.61:1)*R
      const tip=hor(p,R*(1.55-.61*g),v,H)
      leaf(z,tip,R*.23,{bend:.061*R,roll:-v+pi/2,tone:.86})
      crystal(tip,R*.079,0,1.24)
      rail(f=>hor(p,R*(1+.14*S(pi*f)),v+tau/10*f,.23*R+.18*R*C(tau*f)),R*.042,.57,9)
      gem(hor(p,1.14*R,v,.046*R),R*.089)
    })
  }
  function hammer(p,a,R=1){
    const at=(x,y)=>sub(p,R*(x*C(a)-y*S(a)),R*(x*S(a)+y*C(a)))
    tube(at(0,-1.82),p,.078*R,.126*R,{tone:.29,edges:9})
    for(let j=0;j<8;j++)tube(at(0,-1.72+j*.16),at(0,-1.67+j*.16),.123*R,.12*R,{tone:.76,edges:9})
    plate(p,.73*R,.343*R,a,.26)
    sides(i=>{
      plate(at(.65*i,0),.132*R,.41*R,a,.72)
      plate(at(.41*i,0),.039*R,.371*R,a,.78)
    })
    crystal(sub(p,0,0,.33*R),.183*R,a)
  }
  function timepiece(c,R,a){
    gear(c,R,a*.5,24)
    hoop(c,.996*R,.031*R)
    const dial=sub(c,0,0,.17)
    each(60,(z,i)=>{
      const major=i%5===0
      line(polar(dial,R*.95,z),polar(dial,R*(major?.793:.91),z),major?.046:.018,major?1.12:.59)
      if(major)gem(polar(dial,R*.745,z),.034*R)
    })
    for(const [angle,d] of [[-2*a,.77],[-a,.52]])leaf(dial,polar(dial,R*d,angle),.062*R,{bend:.0,roll:.13,tone:.88})
    flare(dial,R*.79,.42)
  }
  function curtain(left,bottom,height,width,phase){
    const at=(f,g)=>[left+f*width+.13*f*S(phase+g*7),bottom+height*g-.36*f*f,.46*f*C(f*8+phase+g*4)]
    for(let i=0;i<13;i++){
      const f=i/12
      stroke(23,.026,i%3?.64:1,g=>at(f,g),.22)
      if(i!==12)ribbon(g=>at(f+.04,g),.1,1.62,phase+f*2,.48,18)
    }
  }
  return {seal,gear,chain,bolt,eye,crown,hammer,timepiece,curtain}
}
