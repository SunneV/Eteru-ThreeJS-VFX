const {sin,cos,PI,max,min,hypot}=Math,tau=PI*2
export const clamp=x=>max(0,min(1,x))
export const smooth=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const P=(x,y,z=0)=>[x,y,z]
const G=(x=0,z=0)=>P(x,.14,z)
const circle=(n,r,h,rot=0)=>Array.from({length:n},(_,i)=>P(r*cos(rot+i*tau/n),h,r*sin(rot+i*tau/n)))
const ring=(n,r,h=2.86,rot=PI/2)=>Array.from({length:n},(_,i)=>P(r*cos(rot+i*tau/n),h+r*sin(rot+i*tau/n),.48*sin(i*2)))
const row=(n,w,h)=>Array.from({length:n},(_,i)=>P(w*(i/(n-1)-.5),h))
const signs=[-1,1]
export const names=['lance','beam','shell','bolt','hook','shard','arc','vortex']

const families=[interception,convergence,bombardment,bounces,penetration,transfer,transit,infall]

// A projectile owns both its flight and the contact at its end. Interception
// and redirected fire share the same 3D point by construction.
export function score(v){
  const nodes=[],paths=[],hits=[]
  const family=Math.floor(v/5),m=v%5
  const core=P(0,2.77),L=P(-4.15,2.31,.21),R=P(4.15,2.31,.21)
  function node(kind,o,r=.75,tilt=0,mode=0){
    nodes.push({kind,o,r,tilt,mode});return o
  }
  function hit(at,o,power=1,type='impact',dir=[0,-1]){
    hits.push({at,o,power,type,dir});return o
  }
  function shoot(a,b,from,to,{kind='beam',arc=0,bank=0,curl=0,power=.46,width=1}={}){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy)||1
    paths.push({a,b,from,to,kind,arc,bank,curl,width})
    if(power)hit(to,b,power,b[1]<.3?'quake':'impact',[dx/d,dy/d])
  }
  const muzzle=(o,t=0,r=.86)=>node('cannon',o,r,t)
  const lens=(o,t=0,r=.66)=>node('lens',o,r,t)
  const well=(o,r=.7)=>node('well',o,r)
  const gate=(o,t,r=1.03)=>node('gate',o,r,t)
  const ground=o=>node('mine',o,.68)
  const chain=(list,from,to,kind='beam')=>{
    list.forEach((a,i)=>{
      if(i)shoot(list[i-1],a,from+(to-from)*(i-1)/(list.length-1),from+(to-from)*i/(list.length-1),{kind,arc:0,bank:0,curl:0,power:.53})
    })
  }
  const first=.225+.014*(v%4)
  const build=families[family]??infall
  const {focus,main,hinge}=build({m,core,L,R,node,shoot,muzzle,lens,well,gate,ground,chain,first,
    focus:core,main:.654,hinge:.44})
  // Strongest contact replaces simultaneous arrivals at its exact position.
  for(const h of hits)h.at=Math.round(h.at*1e7)/1e7
  hit(main,focus,1.42,'blast')
  hits.sort((a,b)=>a.at-b.at||b.power-a.power)
  // Compare with every simultaneous arrival, even an already hidden one.
  const marks=hits.filter((h,i)=>{
    for(let j=i-1;j>=0&&h.at-hits[j].at<.001;j--){
      const other=hits[j].o
      if(hypot(h.o[0]-other[0],h.o[1]-other[1],h.o[2]-other[2])<.13)return false
    }
    return true
  })
  const wave=main+.078
  const contacts=marks.map(({at,o,power,type,dir})=>({at,point:o,power,type,x:dir[0],y:dir[1],span:power>1?.39:.18}))
  contacts.push({at:wave,type:'wave',point:focus,power:.39,x:0,y:-1,span:.38})
  contacts.sort((a,b)=>a.at-b.at)
  const cine={rig:'siege',launch:first,hit:main,wave,origin:paths[0].a,focus}
  return {nodes,paths,hits:marks,contacts,cine,hinge}
}

function interception({m,L,node,shoot,muzzle,ground,first,focus,main,hinge}){
  const wall=node('wall',P(2.31,2.7),2.26,-.77,m===3?1:0)
  const guns=m===2?[muzzle(P(-3.85,4.52),-.33),muzzle(P(-3.85,1.12),.33)]:[muzzle(L,.08,1.14)]
  focus=guns[0]
  if(m===3){
    hinge=.39
    for(let j=0;j<3;j++)shoot(L,wall,first+.067*j,hinge+.067*j,{kind:'shell',arc:.28+j*.2,bank:(j-1)*.76,curl:0,power:.54})
    focus=ground(G(4.16))
    shoot(wall,focus,hinge+.134,main,{kind:'shell',arc:.25,bank:0,curl:0,power:0,width:1.4})
  }else{
    guns.forEach((a,i)=>shoot(a,wall,first+i*.025,hinge,{kind:'lance',arc:m===2?i?-.59:.64:.9,bank:1.3,curl:0,power:.9,width:1.5}))
    const n=[1,3,1,1,7][m]
    for(let j=0;j<n;j++){
      const x=j-(n-1)*.5
      if(m===2)focus=G(-3.85)
      const target=m===4&&x!==0?P(-3.8,2.44+x*.68,.55):focus
      shoot(wall,target,hinge+.022,main+Math.abs(x)*.016,{kind:m===4?'shard':m===1?'arc':'beam',arc:m===1?x*2:m===2?.77:-.54,bank:x*.81+.42,curl:m===0?1:0,power:x?.28:0,width:n===1?2:1})
    }
  }
  return {focus,main,hinge}
}

function convergence({m,core,L,R,shoot,muzzle,well,ground,first,focus,main,hinge}){
  const guns=[ [L,R],[L,R,P(0,5.46)], [L,R],[P(-3.9,1),P(3.9,4.8)],ring(5,2.54) ][m]
  const goal=well(core,1)
  if(m===2){
    hinge=.515
    for(let i=0;i<2;i++){
      const a=muzzle([L,R][i]),b=muzzle(P(-a[0]*.78,4.5),i?.5:-.5)
      shoot(a,b,first,.405,{kind:'beam',arc:0,bank:i?.7:-.7})
      shoot(b,goal,.411,hinge,{kind:'beam',arc:.28})
    }
  }else guns.forEach((o,j)=>{
    muzzle(o,Math.atan2(core[1]-o[1],-o[0]),m===4?.61:.89)
    shoot(o,goal,first+j*.011,hinge,{kind:'beam',arc:m===3?j?1:-1:0,bank:0,curl:m===4?.74:0,power:.42,width:1.25})
  })
  if(m===1){
    for(const q of ring(7,2.12))shoot(q,core,.47,main,{kind:'vortex',arc:.38,bank:1.18,curl:1,power:0})
  }else{
    focus=ground(G(m===3?3.9:0))
    shoot(goal,focus,.509,main,{kind:'beam',arc:m===3?1.31:0,bank:1.04,curl:m===4?1.23:0,power:0,width:2.45})
  }
  return {focus,main,hinge}
}

function bombardment({m,L,shoot,muzzle,well,ground,chain,first,focus,main,hinge}){
  main=.705
  if(m===0){
    const mines=row(5,5.4,.15).map(([x,y])=>ground(P(x+1.29,y)))
    shoot(muzzle(P(-4.61,.98),.97),mines[0],first,hinge,{kind:'shell',arc:3.76})
    chain(mines,hinge,main,'arc');focus=mines[4]
  }else if(m===1||m===4){
    for(const s of signs){
      const a=muzzle(P(s*4.44,.95),s>0?2.36:.73),b=ground(G(s*(m===4?2.49:-1.98)))
      shoot(a,b,first,hinge,{kind:'shell',arc:3.31,bank:s*.65})
      if(m===1)shoot(b,G(),hinge,main,{kind:'arc',arc:.73,bank:0,curl:.43})
      else for(let j=0;j<5;j++)shoot(b,G(),hinge+j*.013,main,{kind:'vortex',arc:2.4+j*.48,bank:j*.52-.98,curl:0,power:0})
    }
    focus=ground(G())
  }else if(m===2){
    const top=P(0,5.4)
    shoot(muzzle(L,1.1),top,first,hinge,{kind:'shell',arc:.91})
    focus=G()
    circle(10,3.55,.18,.27).forEach((q,j)=>shoot(top,ground(q),hinge,main+(j-5)*.009,{kind:'shell',arc:1,bank:0,curl:0,power:.36}))
    shoot(top,focus,hinge+.08,main,{kind:'lance',arc:0,bank:0,curl:0,power:0})
  }else{
    const a=muzzle(P(-4.65,1.05),1.16)
    row(5,5.6,.15).forEach(([x],j)=>{
      const b=well(P(x+1,.32+j*.96),.55)
      shoot(a,b,first+j*.052,hinge+(main-hinge)*j/4,{kind:'shell',arc:3.2-.36*j,bank:.1*j})
      focus=b
    })
  }
  return {focus,main,hinge}
}

function bounces({m,core,shoot,lens,ground,chain,first,focus,main,hinge}){
  main=.704
  if(m===3){
    const a=lens(P(0,5.23))
    focus=ground(G())
    for(const s of signs){
      const b=lens(P(s*3.23,3.61),s*.62)
      shoot(a,b,first,hinge);shoot(b,focus,hinge,main,{kind:'beam',arc:0,bank:0,curl:.53})
    }
  }else{
    const star=ring(5,2.56)
    const list=[[P(-4,1),P(-2.87,4.69),P(0,1.13),P(2.79,4.9),P(4,1.45)],
      [P(-3,1),P(0,5.18),P(3,1),P(-3,1),core],[...Array.from({length:6},(_,i)=>star[(i*2)%5]),core],
      [],[P(-4,1.6),P(-2.86,3.82),P(-.12,2.7),P(2.63,4.51),G(4.1)]][m]
    const key=new Set()
    for(const q of list)if(!key.has(q.join())){key.add(q.join());lens(q,q[0]*.16,.65)}
    focus=list.at(-1);hinge=first+(main-first)/(list.length-1)
    chain(list,first,main,'beam')
  }
  return {focus,main,hinge}
}

function penetration({m,L,node,shoot,muzzle,lens,gate,ground,first,focus,main,hinge}){
  if(m===0||m===1){
    const wall=node('wall',P(1.37,2.71),2.29,-.71,1)
    const n=m===0?3:5
    for(let j=0;j<n;j++){
      const y=(j-(n-1)/2)*(m===0?1.46:.79)
      const a=gate(P(-3.93,2.71+y),.88,m===0?.81:.61)
      shoot(a,m===0?wall:P(wall[0],2.71+y,0),first+j*.026,hinge+j*.03,{kind:'lance',arc:0,bank:.66,curl:0,power:.52,width:1.36})
    }
    focus=m===0?ground(G(4.39)):wall
    if(m===0)shoot(wall,focus,hinge+.066,main,{kind:'lance',arc:.2,bank:0,curl:0,power:0,width:1.58})
    else shoot(L,wall,.487,main,{kind:'lance',arc:0,bank:0,curl:0,power:0,width:2.65})
  }else if(m===3){
    const a=muzzle(P(-4.2,3.32),.11,1.19),b=lens(P(1.4,4),-.49,.87)
    shoot(a,b,first,hinge,{kind:'lance',arc:.21,bank:0,curl:0,power:.98,width:2.46})
    row(7,5.71,.19).forEach(([x,y],j)=>{
      const q=P(x+1.4,y)
      shoot(b,q,hinge+.028,main+.012*Math.abs(j-3),{kind:'shard',arc:.64,bank:0,curl:0,power:.24})
    })
    focus=G(1.4)
  }else{
    focus=m===2?G():P(0,5.1)
    for(const s of signs){
      const base=gate(P(3.55*s,m===2?4.59:1.04),s*.52,1.22)
      for(let j=0;j<5;j++){
        const a=P(base[0]+s*(j-2)*.35,base[1]+(j-2)*.41,.63*sin(j))
        shoot(a,focus,first+j*.043,hinge+(main-hinge)*j/4,{kind:'lance',arc:.27,bank:s*.46,curl:0,power:.27,width:1.21})
      }
    }
  }
  return {focus,main,hinge}
}

function transfer({m,core,shoot,lens,well,ground,chain,first,focus,main,hinge}){
  main=.705
  if(m===0||m===2){
    const rail=row(5,7.88,3.63).map(([x,y],j)=>well(P(x,y+(m===0?sin(j*2.15)*1.4:0)),.54))
    hinge=first+.069
    chain(rail,first,first+.276,'arc')
    for(let j=m===0?4:1;j<=4;j++){
      const q=ground(G(rail[j][0]))
      shoot(rail[j],q,first+j*.069,main-(4-j)*.069,{kind:'arc',arc:0,bank:.53,curl:0,power:.56,width:1.58});focus=q
    }
  }else if(m===3){
    const q=well(core,.95)
    ring(5,2.41).forEach((v,i)=>{
      lens(v,.42*sin(i),.55)
      shoot(q,v,first,hinge,{kind:'arc',arc:.31,bank:0,curl:0,power:.25})
      shoot(v,q,hinge,main,{kind:'arc',arc:-.43,bank:.72,curl:1,power:0})
    })
  }else{
    for(const s of signs){
      const points=[P(0,5.26),P(2.77*s,3.71),P(1.62*s,1.27),m===1?G():G(-s*4.13)]
      points.forEach((p,j)=>{if(j||s<0)well(p,.52)})
      chain(points,first,main,'arc')
      hinge=first+(main-first)/3;focus=points.at(-1)
    }
  }
  return {focus,main,hinge}
}

function transit({m,core,shoot,muzzle,gate,ground,first,focus,main,hinge}){
  if(m===0||m===2){
    const enter=gate(P(-1.28,1.88),-.71,1.17)
    shoot(muzzle(P(-4.52,1.72),.08),enter,first,hinge,{kind:'lance',arc:.36})
    focus=ground(G(1.72))
    for(const z of m===0?[0]:[-1,0,1]){
      const b=gate(P(1.62+z*2.47,5.12),z*.49,.99)
      shoot(b,focus,hinge+.036,main,{kind:'lance',arc:.18,bank:z*.86,curl:0,power:0,width:m===0?1.61:1})
    }
  }else if(m===3){
    const a=gate(P(-3.35,3.84),.83,1.46),b=gate(P(3.35,3.84),-.83,1.46)
    for(let j=0;j<2;j++)shoot(a,b,first+j*.151,first+.14+j*.151,{kind:'bolt',arc:j?1:-1,bank:1.49,curl:0,power:.57})
    hinge=first+.14
    focus=ground(G())
    shoot(a,focus,first+.3,main,{kind:'bolt',arc:.35,bank:.97,curl:.56,power:0,width:1.83})
  }else{
    const top=gate(P(0,5.1),0,1)
    for(const s of signs){
      const a=gate(P(s*3.45,1.64),-s*.71,1.22)
      shoot(P(-s*1.41,.38),a,first,hinge,{kind:'bolt',arc:1.64,bank:s*.67})
      if(m===1){focus=G(-s*4.33);shoot(a,focus,hinge+.03,main,{kind:'bolt',arc:1.35,bank:-s*.7})}
    }
    if(m===4){
      focus=G()
      for(const [x,y] of row(5,6.17,.23))shoot(top,P(x,y),hinge+.03,main,{kind:'lance',arc:.96,bank:0,curl:0,power:.32,width:1.48})
    }else shoot(top,core,hinge+.035,main,{kind:'arc',arc:0,bank:.65,curl:0,power:.42})
  }
  return {focus,main,hinge}
}

function infall({m,core,shoot,lens,well,first,focus,main,hinge}){
  const a=well(core,1.33),n=[7,2,3,4,6][m]
  ring(n,2.46,2.95,m*.66).forEach((o,j)=>{
    if(m===4)lens(o,sin(j)*.42)
    shoot(o,a,first+j*.017,hinge+.038*j/n,{kind:'vortex',arc:.68,bank:1.28,curl:m===0?1.4:.94,power:.28,width:1.13})
  })
  if(m===0){focus=G();shoot(a,focus,.52,main,{kind:'beam',arc:0,bank:0,curl:0,power:0,width:2.81})}
  if(m===1||m===2)for(const s of signs){
    focus=P(4.38*s,2.64+(m===1?.3:2.31)*s)
    shoot(a,focus,.51,main,{kind:m===1?'beam':'shard',arc:.21,bank:0,curl:0,power:.69,width:2})
  }
  if(m===3){
    focus=G()
    for(const [x,y] of row(9,8,.14))shoot(a,P(x,y),.52,main+.012*Math.abs(x),{kind:'shell',arc:1.04,bank:0,curl:0,power:.27})
  }
  if(m===4){
    // A late axial charge triggers the central blast on the same exposure
    // as the outward wave reaches its perimeter.
    shoot(P(0,5.91,-.77),a,.499,main,{kind:'beam',arc:0,bank:0,curl:.42,power:0,width:1.34})
    for(const q of circle(10,4,.13))shoot(a,q,.49,main,{kind:'vortex',arc:1.04,bank:0,curl:.5,power:.26})
  }
  return {focus,main,hinge}
}
