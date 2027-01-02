const {sin,cos,sqrt,max,pow,PI}=Math,tau=2*PI
const zero=[0,0,0]
const shardFaces=[0,1,2,0,2,3,0,3,1,4,1,3,4,3,2,4,2,1]

// Each particle type selects a ballistic law in the vertex shader. Bind its
// writer once so the inner loops only pass the changing launch parameters.
export function bladeParticles({accent,film,real,rnd}){
  const sprites={p:[],uv:[],vel:[],span:[],info:[],i:[]}
  const chips={p:[],v:[],s:[],b:[],i:[]}
  const seed=rnd()
  function shard(origin,velocity,start,life,size,phase){
    const first=chips.p.length/3,h=accent===4?2.16:1.04+phase*.84
    for(let i=0;i<5;i++){
      chips.p.push(origin[0],origin[1],origin[2])
      chips.v.push(velocity[0],velocity[1],velocity[2])
      chips.s.push(start,life,size,phase)
    }
    chips.b.push(.13,h,.15,1,-.14,.42,.43,.17,-.87,-.81,.03,-.21,-.33,-.77,.16)
    for(const index of shardFaces)chips.i.push(first+index)
  }
  function emitter(type){
    const solid=type===2&&(film||real)
    return function particle(origin,velocity,start,life,size,weight=1){
      // Solid chips also consume the rotation draw to keep later seeds aligned.
      const phase=rnd(),rotation=rnd()
      if(solid)return shard(origin,velocity,start,life,size,phase)
      const first=sprites.p.length/3
      for(let i=0;i<4;i++){
        sprites.p.push(origin[0],origin[1],origin[2])
        sprites.vel.push(velocity[0],velocity[1],velocity[2])
        sprites.span.push(start,life,type,size)
        sprites.info.push(phase,rotation,weight,seed)
      }
      sprites.uv.push(-1,-1,1,-1,1,1,-1,1)
      sprites.i.push(first,first+1,first+2,first,first+2,first+3)
    }
  }
  return {sprites,chips,spark:emitter(0),dust:emitter(1),shard:emitter(2),streak:emitter(3),
    flash:emitter(4),ring:emitter(5),flare:emitter(6),pulse:emitter(7),glow:emitter(8)}
}

export function bladeImpacts(context,particles,trace){
  const {rnd,random,shape,unshape,nearest,accent,mirror,arcFlash,spirit,real,paint,ink,density}=context
  const contacts=[]
  const gravity=[1,1.1,1,1.22,.97,.94,1.3,1,.94,1.1][accent]
  const strongStone=accent===3&&!arcFlash

  function spray(at,o,power,axis,ground,strength){
    const mult=density*power*(real?.72:paint?.76:ink?.42:1.04)
    for(let i=0;i<Math.ceil((arcFlash?79:98)*mult);i++){
      const a=rnd()*tau,l=pow(rnd(),.71)
      const ny=ground?random(.09,1):random(-.83,1)
      const R=sqrt(max(0,1-ny*ny)),speed=(1.34+5.51*l)*sqrt(power)
      const velocity=[cos(a)*R*speed+axis[0]*2.62*mirror,ny*speed+axis[1]*2.36+(ground?1.46:1.12),sin(a)*R*speed*.69+axis[2]]
      const t=at+pow(rnd(),3)*.061,d=random(.14,.41)*gravity
      particles.spark(o,velocity,t,d,random(.009,.029)*(ink?1.58:1),random(.7,1.37))
    }
    for(let i=0;i<Math.ceil((ground?20:7)*mult*(strongStone?1.57:1));i++){
      const a=tau*rnd(),v=random(1.3,4)*power
      const u=ground?random(1.1,5.3):random(.6,2.7)
      const radius=random(.026,.093)*power*(strongStone?1.32:1)
      particles.shard(o,[cos(a)*v+axis[0]*mirror,u,sin(a)*v*.63],at+random(.0,.058),random(.25,.55),radius,random(.63,1.09))
    }
    const smoke=ground?25:arcFlash?7:13
    for(let i=0;i<Math.ceil(smoke*max(.5,mult));i++){
      const a=tau*rnd(),speed=random(.82,3.8)*sqrt(power)
      particles.dust(o,[cos(a)*speed+axis[0]*mirror,ground?random(.41,2.1):random(-.6,.93),sin(a)*speed*.85],
        at+random(-.01,.082),random(.25,.59),random(.31,.77)*(strongStone?1.22:1)*strength,ground?1:.64)
    }
  }

  function cracks(at,point,power,ground,strong){
    if(ground&&power>.66){
      const count=3+Math.floor(6*power)
      for(let n=0;n<count;n++){
        const a=tau*n/count+random(-.14,.14),l=random(.74,1.96)*sqrt(power)
        trace(at,.102,.016+power*.027,f=>{
          const u=l*f,s=a+.15*sin(16.*f+2.6*n)
          return [point[0]+u*cos(s),.038,point[2]+u*sin(s)]
        },{role:3,decay:.47,count:12})
      }
    }
    if((strong&&arcFlash)||spirit||ink){
      const n=ink?17:11
      for(let i=0;i<n;i++){
        const a=tau*(i+rnd()*.44)/n,size=random(.67,1.96)*power
        trace(at-.001,.105,random(.018,.054)*(ink?1.63:1),u=>{
          const l=(.16+.84*u)*size
          return [point[0]+cos(a)*l,point[1]+(ground?Math.abs(sin(a)):sin(a))*l,point[2]+.16*u]
        },{role:2,decay:.17,count:5})
      }
    }
  }

  function hit(at,point=[0,2.14,0],power=1,axis=zero,ground=point[1]<.35){
    const binding=nearest(at)
    if(binding){
      point=unshape(binding.sample(.5,.86))
      if(ground)point[1]=.035
    }
    const o=shape(point),strong=power>1.18
    contacts.push({at,point:o,power,ground})
    const strength=power*(real?.82:ink?1.13:1)
    particles.flash([o[0],max(.24,o[1]),o[2]],zero,at-.015,.168,.83*strength,power)
    particles.flare([o[0],max(.25,o[1]),o[2]],zero,at-.012,.245,.82*strength,1.)
    spray(at,o,power,axis,ground,strength)
    if(arcFlash||strong||ground){
      const wave=ground?particles.ring:particles.pulse
      for(let m=0;m<(arcFlash?2:1);m++)wave(o,zero,at+m*.062,ground?.32:.26,strength*(m?1.18:1.64),1)
    }
    cracks(at,point,power,ground,strong)
    if(accent===9){
      particles.flash([o[0],o[1],o[2]+.09],zero,at+.118,.13,.71*power)
      particles.pulse(o,zero,at+.12,.27,1.21*power)
    }
    if(accent===4||accent===0&&arcFlash){
      for(let i=0;i<10;i++){
        const a=random(.16,2.96),w=random(.81,1.42)*power
        trace(at,.12,i%2?.054:.025,u=>[point[0]+w*u*cos(a),point[1]+1.25*w*u*sin(a),point[2]+.33*u],{role:2,decay:.28,count:4})
      }
    }
  }

  function charge(p,from,to,size=1){
    const o=shape(p)
    particles.glow(o,zero,from,max(.061,to-from),size)
    for(let i=0;i<Math.ceil((arcFlash?57:22)*density);i++){
      const a=rnd()*tau,d=random(.52,1.91)*size,f=rnd()
      particles.streak(o,[cos(a)*d,sin(a)*d,random(-1,1)*size],from+f*(to-from)*.55,(1-.48*f)*(to-from),random(.012,.036)*(ink?1.42:1))
    }
  }

  return {contacts,hit,charge}
}
