import {TAU,arc,copy,ease,mix,point,radial,shift,up,Y} from './mesh.js'
import {burst,frame,shard} from './motion.js'

function eyes({body,light},head,r,dragon=false){
  for(const s of [-1,1]){
    const p=head.local(s*r*.82,.28*r,.51*r),d=r*(dragon?.218:.161)
    const axis=copy(head.side).multiplyScalar(s*.8).addScaledVector(head.forward,.6)
    body.bulb(p,d,.85,1.13)
    const iris=shift(p,axis,d*.61)
    body.bulb(iris,d*.79,dragon?.19:.05,.43,2)
    const pupil=shift(iris,axis,d*.42)
    body.bulb(pupil,d*.55,.01,.015,2)
    const dot=shift(pupil,axis,d*.49).addScaledVector(head.high,d*.24)
    light.flare(dot,d*.55,1,3.8)
    if(dragon){
      body.tube(8,1,head.high,u=>({
        p:head.local(s*(.53+.66*u)*r,(.33+.61*u)*r,(.82-1.34*u)*r),
        w:d*.78*(1-u*u),h:d*.93*(1-u*u),tone:.95-.65*u,gain:1.13
      }),6)
    }
  }
}

// A rayed fan follows the fish's tangent and cups back under the water.
function finFan(f,frame,k,base,ray,tone){
  const {body,light}=f
  const end=v=>{
    const [x,y,z]=ray(v)
    return frame.local(x*k,y*k,z*k)
  }
  const steps=f.detail>.6?9:5
  body.grid(4,steps,7,(u,v)=>{
    const p=mix(base,end(v),u).addScaledVector(frame.high,.041*k*arc(u))
    const n=copy(end(v+.01)).sub(end(v)).cross(copy(p).sub(base)).normalize()
    return {p,n,tone:tone+u*(.87-tone),gain:.92}
  })
  for(let i=0;i<4;i++)light.streak(base,end(i/3),(i?.009:.019)*k,.83,.62)
}

function fish(f,path,size,side,t,roll){
  const pose=u=>{
    const basis=frame(path,u)
    basis.side.applyAxisAngle(basis.forward,roll(u))
    basis.high.crossVectors(basis.forward,basis.side)
    return basis
  }
  const {body,light}=f,head=pose(0)
  const pigment=u=>{
    const mark=Math.sin(u*18+side*1.88)+.46*Math.cos(u*29)
    return 1-.52*ease(-.15,.05,mark+side*.24)
  }
  body.tube(38,11,Y,u=>{
    const taper=(1-u)**.49*(.73+.61*arc(u)**.72)
    return {p:path(u),w:.199*size*taper,h:.233*size*taper,tone:pigment(u),gain:1.04,roll:roll(u)}
  },14)
  const r=.153*size
  body.bulb(head.at,r,pigment(0),.91,2)
  body.bulb(head.local(0,-.038*size,.109*size),.061*size,.69,.79,1)
  body.tube(12,1,Y,u=>({
    p:head.local(size*(u-.5)*.11,-size*(.043+.015*arc(u)),size*(.149+.018*arc(u))),
    w:.008*size,tone:.061,gain:.21
  }),5)
  eyes(f,head,r)
  const fin=pose(.27),tail=pose(.91)
  for(const s of [-1,1]){
    const base=fin.local(s*.119*size,-.05*size,0)
    const flutter=Math.sin(t*24+side*2.7+s)
    finFan(f,fin,size,base,v=>[
      s*(.49-.39*v+.097*arc(v)),-.091-.101*arc(v)+.106*flutter,-.19-.31*v-.11*arc(v)
    ],.58)
    finFan(f,tail,size,tail.at,v=>[
      .124*arc(v)*s+.12*flutter,s*(.42*(1-v)+.048*arc(v)),-.26-.36*(1-v)**2
    ],.56)
    const gill=pose(.13)
    body.tube(10,7,gill.forward,u=>({
      p:gill.local(s*size*(.12+.071*arc(u)),(.127-.252*u)*size,-.046*arc(u)*size),
      w:.012*size,tone:.62,gain:.91
    }),5)
    light.ribbon(9,u=>({
      p:head.local(s*(.09+.22*u)*size,-.045*size-.09*u*u*size,(.12-.18*u)*size),
      w:.021*(1-u)*size,tone:.89,gain:1.11
    }))
  }
  finFan(f,fin,size,path(.35),v=>[0,.13+.21*arc(v)**.58,.22-.72*v],.49)
}

// Separate launches. The speed peaks at the waterline and falls as the
// fish rises. A shallow run-up and recovery keep the tangent continuous.
export function koiHead(time,side){
  const t=time+side*.036
  const phase=(t-.19)/.556
  const jump=Math.max(0,4*phase*(1-phase))
  const kick=ease(.02,.24,t)+ease(.66,.91,t)
  const a=5.34*(t-.49)+.81*(kick-1)+side*Math.PI*.5+.09
  const r=1.38+.25*Math.sin(a*1.6+side)+.17*jump
  const height=.14+(2.72+.21*side)*jump*ease(0,.27,jump)+.06*Math.sin(t*21+side)
  return radial(a,r,height)
}

// Walk backwards along the trajectory in metres, not seconds. Tail lag
// then varies with speed without stretching the spine on takeoff.
function koiSpine(t,s,length,beat){
  const samples=[koiHead(t,s)],distance=[0]
  for(let i=1;i<=86&&distance.at(-1)<length*3.1;i++){
    const p=koiHead(t-i/100,s)
    distance.push(distance.at(-1)+samples.at(-1).distanceTo(p))
    samples.push(p)
  }
  return u=>{
    const d=u*length
    let i=1
    while(i<distance.length-1&&distance[i]<d)i++
    const p=mix(samples[i-1],samples[i],(d-distance[i-1])/Math.max(.0001,distance[i]-distance[i-1]))
    const wag=.14*Math.sin(beat-5.8*u)*Math.min(u*u,1)
    return shift(p,radial(Math.atan2(p.z,p.x)),wag)
  }
}

export function koi(f,t){
  water(f,t)
  for(const s of [-1,1]){
    const age=t+.036*s
    const life=ease(.025,.16,age)*(1-ease(.84,.96,age))
    if(life<=.001)continue
    const size=life*(1+.09*s)
    const beat=age*24+5.4*ease(.08,.26,age)+4.8*ease(.68,.85,age)+s
    const roll=u=>.23+.46*Math.sin((age-.11)*9.4-u*.81)+.13*Math.sin(beat-u*4)
    const path=koiSpine(t,s,1.39*(1+.09*s),beat)
    fish(f,path,size,s,beat/24,roll)
    for(const entry of [.19,.746]){
      const phase=(age-entry)/.18
      if(phase<=0||phase>=1)continue
      const contact=koiHead(entry-.036*s,s)
      f.light.ribbon(40,u=>({
        p:shift(contact,radial(u*TAU,.18+1.05*phase,.12+.04*Math.sin(36*u))),
        w:.074*arc(phase),tone:.95,gain:1.1*(1-phase)
      }))
    }
    const wake=u=>{
      const p=path(.93+1.94*u)
      p.y=mix(p,point(0,.15,0),u**1.37).y
      return p
    }
    f.body.tube(41,6,Y,u=>({
      p:wake(u),w:life*(.026+.074*arc(u))*(.71+.28*Math.sin(24*u-t*17)),tone:.021,gain:.96
    }),6)
    for(let i=0;i<4;i++){
      const offset=i*.20
      f.light.ribbon(42,u=>{
        const a=s*1.54+u*4.3+offset*TAU-t*7
        const p=shift(wake(u),radial(a),arc(u)*.21)
        p.y=Math.max(.08,p.y)
        return {p,w:(i===0?.096:.04)*life*arc(u),tone:i%2?.04:.97,gain:i%2?1.79:.82}
      })
    }
    for(let i=0;i<23;i++){
      const u=(f.random(i+26)+t*1.81)%1
      const p=shift(wake(u),radial(i*2.4,.34*arc(u),f.random(i)*.27))
      f.light.flare(p,.071*arc(u)*life,i%3?.87:.08,1.79*life)
    }
  }
}

// Include the fifth point explicitly. The final sine sample is taken at
// 2π to match the original winding and floating-point seam exactly.
const diamond=Array.from({length:5},(_,i)=>{
  const angle=TAU*i/4
  return {x:Math.cos(angle),z:Math.sin(angle)}
})

function droplet(body,light,drop,size,dragon){
  const top=up(drop,size*1.52),bottom=up(drop,-size*1.19)
  const radius=size*.69
  let a=point(drop.x+radius,drop.y,drop.z)
  for(let m=1;m<diamond.length;m++){
    const corner=diamond[m]
    const b=point(drop.x+radius*corner.x,drop.y,drop.z+radius*corner.z)
    body.facet(a,b,top,dragon?.57:.14,1.21,1)
    body.facet(a,b,bottom,.81,.94,1)
    a=b
  }
  light.flare(top,size*1.41,.93,1.16)
}

// A curling crown folds outward as the water hits the ground.
function spray(f,t,amount,dragon){
  const {body,light,mist,random}=f
  for(let i=0;i<17;i++){
    const phase=(random(i)+1.73*t)%1
    const curve=arc(phase)
    const a=TAU*i/17+1.53*t
    const turn=.15+.46*random(i+88),spread=.24+.32*phase
    const r=(dragon?.78:1.24)+.34*random(i+70)
    const h=(.39+.74*random(i+190))*amount*curve
    const path=u=>radial(a+turn*u,r+u*spread,.064+h*arc(u*.77))
    if(i%2===0)body.tube(11,6,Y,u=>({
      p:path(u),w:(.08+.08*random(i))*amount*(1-u)*curve,h:.052*(1-u)*amount,
      tone:dragon?.42:.018,gain:.84
    }),5)
    light.ribbon(12,u=>({p:path(u),w:.064*arc(u)*amount,tone:.91,gain:1.2*curve}))
    const p=up(path(.91),h*.31)
    light.flare(p,.062*amount,.96,1.78*curve)
    for(let j=0;j<3;j++){
      const d=(.018+.032*random(i+27*j))*curve*amount
      const drop=shift(p,radial(i+j,.11+j*.061,h*(.04+j*.24)))
      droplet(body,light,drop,d,dragon)
    }
    mist.flare(radial(a,r*1.16,.19),(.46+.31*random(i))*amount,dragon?.53:.91,.44*amount,1+random(i))
  }
}

function water(f,t){
  const {body,light,random}=f
  const height=ease(0,.14,t)*(1-ease(.82,1,t))
  spray(f,t,height,false)
  const rows=Math.round(24*f.detail)
  body.grid(rows,rows*2,12,(u,v)=>{
    const a=TAU*v,b=u*23-t*17+1.11*Math.sin(a*4+t*8)+.39*Math.sin(a*9+u*17)
    const h=(.156+.071*Math.sin(b)+.055*Math.cos(a*7+b*.41))*arc(u)*height
    const radius=2.19+.13*Math.cos(a*5+t*6)+.134*Math.sin(a*8-t*13)
    return {p:radial(a,u*radius*height,h+.027),n:radial(a,-.79*Math.cos(b),1).normalize(),
      tone:.01+.04*Math.sin(b),gain:.78+.31*Math.cos(b)}
  })
  for(let i=0;i<4;i++){
    const phase=(t*1.8+i*.25)%1
    light.ribbon(68,u=>{
      const a=u*(2.58+i*.43)+1.4*i+t*3.1,r=.31+1.91*phase+.056*Math.sin(a*6+phase*14)
      const p=radial(a,r,.21+.06*Math.sin(a*9+t*9))
      return {p,w:.046*arc(u),tone:.94,gain:.83*height*arc(phase)}
    })
  }
  for(let i=0;i<f.count(59);i++){
    const u=(random(i)+t*1.67)%1
    const p=radial(i*2.4+u*.42,.81+u*1.37,.04+height*(.42+1.47*random(i+94))*arc(u))
    light.flare(p,height*.076*arc(u),.89,1.34)
  }
}

// Two pairs of articulated legs follow the local curvature of the torso.
function claws(f,path,t,k){
  const {body}=f
  for(const s of [-1,1])for(const u of [.119,.58]){
    const hip=frame(path,u)
    const size=k*(u<.2?1:.73)
    const at=(x,y,z)=>hip.local(x*size,y*size,z*size)
    const stride=.14*Math.sin(t*13+u*6+s*1.1)
    const root=at(s*.105,0,0),elbow=at(.43*s,-.14,-.27+stride)
    const ankle=at(.53*s,-.48+stride,.039),paw=at(.55*s,-.56+stride,.23)
    const points=[root,elbow,ankle,paw]
    body.tube(21,2,hip.forward,x=>{
      const i=Math.min(2,Math.floor(x*3))
      const p=mix(points[i],points[i+1],x*3-i)
      return {p,w:size*(.096-.049*x+.027*x**5),tone:.34+.21*x,gain:.95}
    },7)
    for(let i=-1;i<=1;i++){
      const end=at(.55*s+.091*i,-.61+stride,.37-.056*Math.abs(i))
      body.tube(6,1,hip.side,x=>({
        p:shift(mix(paw,end,x),hip.high,size*.07*arc(x)),w:size*.037*(1-x),
        tone:.76+.21*x,gain:1.04
      }),5)
    }
  }
}

export function dragon(f,t){
  const {body,light}=f
  const gain=ease(0,.18,t)*(1-ease(.76,.93,t))
  if(gain>.001){
    const path=u=>{
      const a=(t-.86*u)*TAU*1.47-4.31+u*.36*Math.sin(9*t-6*u)
      const r=1.51+.43*Math.sin(6.31*u+t*5.19)
      const rise=ease(0,.55,t-.53*u),dive=ease(.55,.834,t-.13*u)
      const dip=.58*arc(Math.min(1,u*2.15))**1.7*rise*(1-dive)
      const p=radial(a,r,.37+2.58*rise-2.21*dive+.22*Math.sin(a*2)-dip)
      p.z*=.81
      return p
    }
    body.tube(104,2,Y,u=>({
      p:path(u),w:.233*gain*Math.sqrt(1-u),tone:.37+.04*Math.cos(u*TAU*9),gain:.91
    }),14)
    dragonHead(f,frame(path,0),gain*1.12,t)
    claws(f,path,t,gain)
    for(let i=0;i<42;i++){
      const u=(i+.65)/44,r=.22*gain*Math.sqrt(1-u)
      const ridge=frame(path,u)
      const top=ridge.local(.31*Math.sin(i+t*13)*r,(1.48+.65*f.random(i))*r,-1.34*r)
      const base=path(u+.027)
      body.facet(ridge.at,top,base,.69,.97,1)
      body.facet(ridge.local(.21*r,.13*r,0),top,base,.81,1.01,1)
      light.streak(ridge.at,top,.045*gain,.94,.87)
    }
    for(const sign of [-1,1]){
      light.ribbon(76,u=>{
        const wave=.65*Math.sin(TAU*u*4-7*t)
        const p=frame(path,u).local(.24*sign*gain*Math.sqrt(1-u),.11*wave,0)
        return {p,w:.043*gain*(1-u),tone:.88,gain:1.04}
      })
      body.tube(24,7,Y,u=>{
        const p=frame(path,.86+.14*u).local(.22*gain*sign*arc(u),.12*gain*arc(u),0)
        return {p,w:.071*gain*arc(u),h:.047*gain*arc(u),tone:.67,gain:1}
      },5)
    }
    spray(f,t,gain,true)
  }
  burst(f,point(0,.1,.68),(t-.73)/.27,2.1,2.48,.86)
}

function dragonHead(f,head,k,t){
  const {body,light}=f
  const at=(x,y,z)=>head.local(x*k,y*k,z*k)
  const jaw=.031*Math.sin(t*16)+.033*arc(t)**2
  body.bulb(head.at,k*.285,.37,.98,2)
  body.tube(12,2,head.high,u=>({
    p:at(0,.016+.044*arc(u),.54*u),w:k*(.23-.12*u),h:k*(.16-.09*u),tone:.41,gain:1.05
  }))
  body.tube(11,2,head.high,u=>({
    p:at(0,-.22+.051*arc(u)-jaw*u,.53*u),w:k*(.167-.092*u),h:k*.055,tone:.69,gain:.81
  }))
  body.bulb(at(0,.027,.529),k*.105,.25,.91,2)
  body.bulb(at(0,-.22-jaw,.53),k*.059,.63,.94,2)
  body.facet(at(0,-.085,.41),at(-.131,-.19,.25),at(.131,-.19,.25),.11,.22,1)
  eyes(f,head,.286*k,true)
  for(const s of [-1,1]){
    const horn=u=>at(s*(.139+.23*u),.17+.59*u+.061*Math.sin(6*u),-.03-.67*u)
    body.tube(17,1,head.side,u=>({
      p:horn(u),w:k*(.078-.078*u),tone:.6+.32*u,gain:1.07
    }),7)
    for(let i=0;i<2;i++){
      const root=horn(.37+.21*i)
      const tip=shift(root,head.high,.22*k).addScaledVector(head.side,.14*s*k)
      body.tube(7,1,head.forward,u=>({
        p:shift(mix(root,tip,u),head.forward,.036*arc(u)*k),w:k*.041*(1-u),tone:.81,gain:1.08
      }),5)
    }
    body.bulb(at(.075*s,.069,.584),.029*k,.02,.15)
    shard(f,at(.087*s,-.015,.49),copy(head.high).multiplyScalar(-.11*k),.023*k,.95,1.16)
    shard(f,at(.064*s,-.194-jaw,.47),copy(head.high).multiplyScalar(.085*k),.021*k,.92,.89)
    const chin=at(.11*s,-.016,.47)
    for(let i=0;i<4;i++){
      const base=at(.09*s,-.2,.43-.081*i)
      const tip=at((.06+.061*i)*s,-.41-.041*i,.32-.134*i)
      body.facet(base,tip,at(.079*s,-.16,.5-.086*i),.73,.95,1)
      light.streak(base,tip,.027*k,.81,1)
    }
    light.ribbon(26,u=>{
      const p=shift(chin,head.side,s*.86*u*k).addScaledVector(head.high,-.19*Math.sin(6*u+Math.sin(11*t)*u)*k)
        .addScaledVector(head.forward,-u*u*k)
      return {p,w:.043*k*(1-u),tone:.88,gain:1.51}
    })
    for(let i=0;i<6;i++){
      const v=i*.2
      const mane=u=>at(s*(.18+(.16+.27*v)*u),.19-.31*v+u*(.24-.31*v+.1*Math.sin(t*14+i+u*7)),-(.04+.87*u))
      body.tube(13,7,head.side,u=>({
        p:mane(u),w:.053*k*arc(u),h:.076*k*arc(u),tone:.73-.33*u,gain:.91
      }),5)
      light.ribbon(12,u=>({p:mane(u),w:.037*k*(1-u),tone:.87,gain:.97}))
    }
  }
}
