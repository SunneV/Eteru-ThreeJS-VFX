import {TAU,arc,copy,ease,mix,point,radial,shift,Y,Z} from './mesh.js'
import {burst,sparks} from './motion.js'

function tail(i,t,u,turb){
  const order=i-4,wave=i*1.72+u*TAU-t*11
  const a=order*.336+.14*u*Math.sin(t*7.9+i*.93)
  const fan=ease(.009*Math.abs(order),.22+.054*Math.sin(i*2.1),t)
  const snap=ease(.49+Math.abs(order)*.012,.665,t)
  const tip=point(0,1.35,1.28)
  const bend=point(-Math.cos(a),Math.sin(a),.41)
  const p=point(.033*order,.43,.24)
  p.addScaledVector(point(2.37*Math.sin(a),.52+2.31*Math.cos(a),-.56+1.04*Math.cos(wave*.74)),fan*u)
  p.addScaledVector(bend,fan*(arc(u)*.21*Math.sin(wave)*turb+.29*u*u*Math.sin(wave*1.39)))
  p.y+=fan*u*.24*Math.sin(t*9.1+i*3.1)
  return p.lerp(tip,snap*(.68+.32*u))
}

// A suspended lacquer mask sits in front of the spreading tails.
function foxMask(f,t,k){
  const {body,light}=f
  const pivot=point(0,.68+.13*Math.sin(t*7),.64)
  const at=(x,y,z)=>shift(pivot,point(x,y,z).applyAxisAngle(Y,.26*Math.sin(t*9)),k)
  const brow=at(0,.42,.18),nose=at(0,-.11,.48),chin=at(0,-.32,.19),back=at(0,.07,-.29)
  for(const s of [-1,1]){
    const ear=at(.49*s,.76,-.07),temple=at(.39*s,.28,0),cheek=at(.34*s,-.073,.16)
    const eye=at(.16*s,.091,.338),inner=at(.1*s,.32,.11)
    body.facet(brow,ear,temple,.79,.78,1)
    body.facet(inner,ear,back,.18,.84,1)
    body.facet(temple,ear,back,.24,.64,1)
    body.facet(brow,eye,temple,.89,.86,1)
    body.facet(brow,nose,eye,.93,.91,1)
    body.facet(eye,cheek,temple,.61,.72,1)
    body.facet(eye,cheek,nose,.94,.87,1)
    body.facet(chin,cheek,nose,.49,.79,1)
    body.facet(cheek,temple,back,.22,.69,1)
    body.facet(chin,cheek,back,.12,.65,1)
    body.facet(at(s*.22,.37,.11),at(s*.44,.651,.006),at(s*.34,.34,.079),.09,.34,1)
    const corner=at(s*.338,.204,.214),inside=at(s*.069,.042,.447)
    body.facet(corner,inside,at(s*.234,.022,.331),.04,.21,1)
    light.streak(inside,corner,.056*k,.82,1.63)
    body.facet(at(0,.37,.242),at(.076*s,.26,.302),at(0,.161,.356),.08,.54,1)
    body.facet(at(.14*s,.21,.328),at(.32*s,.29,.098),at(.19*s,.15,.315),.24,.71,1)
    light.streak(at(0,.352,.269),at(.076*s,.253,.316),.021*k,.68,1.18)
    light.streak(at(.076*s,.253,.316),at(0,.165,.365),.021*k,.68,1.18)
    for(let i=0;i<3;i++){
      const start=at(s*.21,-.03-.034*i,.36)
      const end=at(s*(.55+.08*i),.12-.13*i,.24)
      light.streak(start,end,.034*k,.68,.94)
    }
  }
  body.bulb(nose,.057*k,.06,.33)
  light.flare(brow,.17*k,.91,1.24,2)
}

export function fox(f,t){
  const {body,light,turb}=f
  const gain=ease(0,.12,t)*(1-ease(.62,.715,t))
  if(gain>.001){
    for(let i=0;i<9;i++){
      const path=u=>tail(i,t,u,turb)
      body.tube(31,8,Z,u=>{
        const w=(.104+.108*u)*arc(u)**.71*gain
        return {p:path(u),w:w*1.15,h:w,tone:.16+.44*u,gain:.81}
      })
      for(const sign of [-1,1])light.ribbon(40,u=>{
        const a=sign*Math.PI*.5+9.4*u+t*8
        const p=shift(path(u),radial(a),gain*.217*arc(u))
        return {p,w:gain*Math.sqrt(arc(u))*.081,tone:.37+.47*u*u,gain:1.11}
      })
      light.ribbon(24,u=>{
        const p=tail(i,t-.058*u,1-u*.58,turb)
        p.y+=.36*u
        return {p,w:.087*gain*arc(u),tone:.71,gain:1.24*(1-u)}
      })
      const tip=path(.976)
      const flicker=.84+.26*Math.sin(t*23+i*2.4)
      light.flare(tip,.31*gain*flicker,.86,.96)
      body.tube(10,4,Z,u=>{
        const p=shift(tip,point(.116*Math.sin(t*15+i+5*u),.32,-.05),gain*u*flicker)
        const w=.085*gain*arc(u)**.72*(1.3-u)*flicker
        return {p,w,tone:.86-.61*u,gain:1.52-.63*u}
      },6)
    }
    foxMask(f,t,gain)
  }
  const at=point(0,1.35,1.28)
  const flash=ease(.57,.66,t)*(1-ease(.66,.91,t))
  light.flare(at,1.06*flash,.81,1.73*flash,2)
  burst(f,at,(t-.64)/.36,2.31,1.9,.76)
  sparks(f,point(0,.07,0),2.6,1.87,t,.68)
}

// A trefoil with a travelling gold filament folds in on a ruby at the bind.
function knot(f,at,t,r){
  const {body,light,random}=f
  const path=u=>{
    const a=TAU*u,b=a*2+t*3.1,d=.37+.15*Math.cos(3*a)
    return shift(at,point(d*Math.cos(b),d*Math.sin(b),.23*Math.sin(3*a)),r)
  }
  body.tube(106,10,Z,u=>({p:path(u),w:.066*r,tone:.32+.14*arc(6*u),gain:1.14}),9)
  body.bulb(at,.128*r,.76,1.09)
  light.flare(at,.62*r,.48,1.05)
  light.ribbon(86,u=>({
    p:shift(path(u),Z,.069*r),w:.024*r,tone:.87,gain:.81+.56*Math.sin(6*TAU*u-22*t)
  }))
  for(const s of [-1,1]){
    const tie=u=>shift(at,point(s*(.12+.34*u*u)+.1*u*Math.sin(u*7-t*18),
      -.17-.74*u,.12+.17*Math.sin(u*4+s*t*6)),r)
    body.tube(27,10,Z,u=>({p:tie(u),w:r*.032,tone:.44,gain:1.03}),6)
    const cord=tie(1)
    body.bulb(cord,.068*r,.84,1.33)
    for(let i=0;i<10;i++)light.ribbon(12,u=>{
      const p=shift(cord,radial(i*2.4,.043+.063*u,-u*(.24+.12*random(i))),r)
      p.x+=u*r*(s*.15+.063*Math.sin(t*18+2*u))
      return {p,w:.025*r*(1-u*u),tone:i%3?.37:.79,gain:1.1}
    })
  }
  for(let i=0;i<f.count(59);i++){
    const a=random(i)*TAU+t*6,d=r*(.25+random(i+47)*.56)
    const p=shift(at,radial(a,d,(random(i+96)-.5)*1.46*r))
    const w=arc((random(i+436)+t*1.68)%1)
    light.flare(p,(.031+.038*w)*r,.78,1.3*w)
  }
}

export function thread(f,t){
  const {body,light,random}=f
  const bind=ease(0,.32,t),tight=ease(.43,.62,t),sever=ease(.62,.93,t)
  const radius=bind*(1.59-.91*tight),weight=bind*(1-sever)
  const at=point(0,.32+1.50*bind,0)
  const count=6+Math.round(5*f.detail)
  if(weight>.001)knot(f,at,t,(.96+.12*tight)*radius*(1-sever))
  if(weight>.001)for(let i=0;i<count;i++){
    const angle=i*TAU/count
    const tilt=1.16*Math.sin(angle*3+t*.72)
    const rotate=p=>p.applyAxisAngle(Z,tilt).applyAxisAngle(Y,angle+1.97*t)
    const x=rotate(point(1,0,0)),y=rotate(copy(Y)),z=rotate(copy(Z))
    const path=u=>{
      const a=TAU*(u+angle*.17)+1.75*t
      const flutter=.26*Math.sin(3*a+t*13)*(1-tight)
      const stretch=1.13+.39*Math.sin(angle*4)
      const p=shift(at,x,Math.cos(a)*radius*stretch).addScaledVector(y,Math.sin(a)*radius*.76).addScaledVector(z,flutter*radius)
      if(sever>0)p.addScaledVector(radial(angle+(u-.5)*2.1,1.27+.22*Math.sin(t*38+4*a),-1.22),sever)
      return p
    }
    const node=(.32*random(i)+1.38*t)%1
    body.tube(52,10,z,u=>({p:path(u),w:(.008+.009*random(i))*weight,tone:.46,gain:1.08}),f.detail<.6?4:6)
    light.ribbon(65,u=>{
      const pulse=1-ease(0,.055,Math.abs(u-node))
      return {p:path(u),w:.053*weight,tone:.39+.44*pulse,gain:.59+1.81*pulse}
    })
    const knot=path(node)
    body.bulb(knot,.056*weight,.84,1.86)
    light.flare(knot,.19*weight,.96,1.34,2)
  }
  const snap=ease(.55,.64,t)*(1-ease(.64,.78,t))
  light.flare(at,1.35*snap,.93,2.56*snap,2)
  light.ring(at,1.98*ease(.61,.81,t),.084,.52,snap*2.1)
  if(weight>.001)for(let i=0;i<17;i++){
    const a=TAU*random(i+92)+2.21*t
    const p=shift(at,radial(a,1.21+.32*random(i),1.81*random(i+184)-.92),radius)
    const w=weight*.11*(.34+random(i+212))
    const tip=shift(p,radial(a+.62,w,.46*w))
    const base=shift(p,radial(a+.62,-w,-.46*w))
    const split=shift(p,radial(a+1.9,.26*w,.23*w))
    body.facet(base,tip,split,.48,.96,1)
    body.facet(base,tip,mix(p,split,-1),.69,.87,1)
  }
  burst(f,at,(t-.64)/.36,2.2,.99,.85)
}

export function moon(f,t){
  const {body,light,random,detail}=f
  const grow=ease(0,.24,t),split=ease(.44,.66,t)
  const radius=1.17*grow*(1-ease(.69,.91,t))
  const center=point(0,.18+grow*1.69,0)
  const tilt=p=>p.applyAxisAngle(Z,.33)
  const slices=Math.round(62*detail)
  if(radius>.002){
    for(const side of [-1,1]){
      const spin=p=>tilt(p.applyAxisAngle(point(1,0,0),-side*.45*split))
      const at=shift(center,tilt(point(.33,.26,0)),side*split)
      body.grid(Math.round(22*detail),slices,3,(u,v)=>{
        const a=u*Math.PI*.5
        const n=spin(radial(TAU*v,Math.cos(a),side*Math.sin(a)))
        const fracture=.033*(random(Math.floor(v*slices)%slices+175)-.5)*split*(1-u)**5
        return {p:shift(at,n,radius+fracture),n,tone:side,gain:1.04}
      })
      if(split>0)body.grid(3,slices,5,(u,v)=>({
        p:shift(at,spin(radial(TAU*v)),u*radius),n:spin(point(0,-side,0)),tone:.81,gain:.9
      }))
      light.ribbon(70,u=>({p:shift(at,spin(radial(TAU*u)),radius),w:.11*radius,tone:.93,gain:.17+split}))
    }
    const blade=ease(.31,.49,t)*(1-ease(.49,.73,t)),reach=ease(.29,.55,t)
    const cut=u=>shift(center,tilt(point((u-.5)*5.85,.19*arc(u),1.31*arc(u))))
    for(let i=0;i<4;i++)light.ribbon(54,u=>{
      const p=cut(u*reach)
      p.y+=i*.082*arc(u)*Math.cos(6*u+i+t*6)
      p.z-=i*.091*arc(u)
      return {p,w:(i?.039:.135)*Math.sqrt(arc(u))*blade,tone:i?.55:.9,gain:i?.81:1.71}
    })
    light.flare(cut(reach),.53*blade,.91,1.63,2)
    // Gravitationally bound fragments are carried away by the two hemispheres.
    for(let i=0;i<38;i++){
      const side=i%2?1:-1
      const a=i*2.4+t*(1.17+random(i)*1.57)
      const orbit=radial(a,1.04+random(i+41)*.62,.26*Math.sin(2*a)+side*(.29+split*.56))
      const p=shift(center,tilt(orbit),radius)
      const d=(.019+.102*random(i+173)**2)*radius
      const top=shift(p,radial(a+t*7,d,d)),base=mix(p,top,-1)
      for(let j=0;j<4;j++){
        const x=shift(p,radial(a+j*TAU/4,d))
        const y=shift(p,radial(a+(j+1)*TAU/4,d))
        body.facet(top,x,y,.23,.69)
        body.facet(base,x,y,.42,.71)
      }
      if(i%3===0)light.flare(p,.13*radius,.76,.73)
      if(i<18)f.mist.flare(p,radius*(.31+.46*random(i)),.49,.31,1+random(i))
    }
  }
  for(let i=0;i<f.count(89);i++){
    const u=(t-.55-random(i+428)*.19)/.36
    if(u<=0||u>=1)continue
    const a=i*2.4,d=Math.sqrt(random(i))
    const loc=point(Math.cos(a),Math.sin(a),.29).multiplyScalar(d)
    const at=shift(center,loc,1.05+u).addScaledVector(radial(a+3.4*u),u).addScaledVector(f.wind,u*.34)
    at.y-=2.38*u*u
    const r=.079*(1-u)*ease(0,.12,u)
    light.ribbon(7,s=>{
      const b=s*1.4*Math.PI+a+u*5
      return {p:shift(at,point(Math.cos(b),Math.sin(b),0),r),w:r*.72*arc(s),tone:.95,gain:1.8}
    })
  }
}
