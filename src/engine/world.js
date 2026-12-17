import * as THREE from 'three'

// One procedural, seeded mesh per material. Coordinates are in metres, Y up.
export function makeWorld(scene) {
  const group = new THREE.Group()
  group.name = 'Polana'
  scene.add(group)
  let seed = 227
  const rnd = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
  const rand = (a,b) => a+(b-a)*rnd()
  const pick = a => a[Math.floor(rnd()*a.length)]
  const {sin,cos,hypot,PI} = Math, TAU=2*PI
  const clamp = x => Math.min(1,Math.max(0,x))
  const C = (hex,k=1) => new THREE.Color(hex).multiplyScalar(k)
  const mul = (c,k) => c.clone().multiplyScalar(k)
  const mix = (a,b,t) => a.clone().lerp(b,t)
  const plus = ([x,y,z],a,b,c) => [x+a,y+b,z+c]
  const polar = (x,y,z,r,a,h=0) => [x+r*cos(a),y+h,z-r*sin(a)]
  const time = { value:0 }, breeze = {value:new THREE.Vector2()}
  const extent = 11
  class Batch {
    p=[]; c=[]; uv=[]
    constructor(mode) { this.mode=mode }
    add(v,c) {
      this.p.push(v[0],v[1],v[2])
      this.c.push(c.r,c.g,c.b)
      if(this.mode==='land') this.uv.push(.5+.5*v[0]/extent,.5-.5*v[2]/extent)
      if(this.mode==='sway') this.uv.push(v[3]||0,0)
      if(this.mode==='water') this.uv.push(v[3],v[4])
      if(this.mode==='grove') this.uv.push(this.treeX||0,this.treeZ||0)
    }
    tri(a,b,c,ca,cb=ca,cc=ca) { this.add(a,ca);this.add(b,cb);this.add(c,cc) }
    quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca) {
      this.tri(a,b,d,ca,cb,cd); this.tri(b,c,d,cb,cc,cd)
    }
    band(lower,upper,bottom,top=bottom,jitter=.06) {
      for(let i=0;i<lower.length;i++) {
        const j=(i+1)%lower.length, k=rand(1-jitter,1+jitter)
        const a=mul(bottom,k), b=mul(top,k)
        this.quad(lower[i],lower[j],upper[j],upper[i],a,a,b,b)
      }
    }
    cap(edge,o,col,tip=col) {
      for(let i=0;i<edge.length;i++) this.tri(o,edge[i],edge[(i+1)%edge.length],tip,col,col)
    }
    bake(material,casts=false,receives=false) {
      const g=new THREE.BufferGeometry()
      g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3))
      g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3))
      if(this.uv.length) g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
      if(!material.isMeshBasicMaterial) {
        g.computeVertexNormals()
        if(this.mode==='sway') {
          const n=g.attributes.normal
          for(let i=0;i<n.count;i++) n.setXYZ(i,0,1,0)
        }
      }
      material.vertexColors=true
      const m = new THREE.Mesh(g,material)
      m.castShadow=casts
      m.receiveShadow=receives
      group.add(m)
      this.p=this.c=this.uv=null
      return m
    }
  }
  const opaque=new Batch('grove'), land=new Batch('land'), herb=new Batch('sway')
  const islands=new Batch(), mountain=new Batch(), lit=new Batch(), water=new Batch('water')
  const ring=(x,y,z,r,n,rot=0) => Array.from({length:n},(_,i)=>polar(x,y,z,r,rot+i*TAU/n))
  const column=(batch,x,y,z,h,r0,r1,color,n=6,rot=0) => {
    const a=ring(x,y,z,r0,n,rot), b=ring(x,y+h,z,r1,n,rot)
    batch.band(a,b,mul(color,.77),color)
    batch.cap(b,[x,y+h,z],mul(color,1.08))
  }
  const beam=(batch,a,b,w,h,c) => {
    const dx=b[0]-a[0], dz=b[2]-a[2], k=.5*w/hypot(dx,dz), vx=dz*k, vz=-dx*k
    const base=[plus(a,-vx,-h/2,-vz),plus(b,-vx,-h/2,-vz),plus(b,vx,-h/2,vz),plus(a,vx,-h/2,vz)]
    const top=base.map(p=>plus(p,0,h,0))
    batch.band(base,top,mul(c,.75),c)
    batch.quad(...top,mul(c,1.07))
    batch.quad(...base.reverse(),mul(c,.56))
  }

  // Baked contact shading for even the smallest leaves and cobbles.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,1024,1024)
  ctx.translate(512,512)
  ctx.scale(512/extent,512/extent)
  const smudge=ctx.createRadialGradient(0,0,0,0,0,1)
  smudge.addColorStop(0,'#000')
  smudge.addColorStop(.52,'rgba(0,0,0,.68)')
  smudge.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=smudge
  function ao(x,z,rx,rz,k=.51) {
    ctx.save()
    ctx.translate(x,z)
    ctx.scale(rx,rz)
    ctx.globalAlpha=k
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  const turf=(x,z) => {
    const d=hypot(x,z)
    const w=clamp((d-2.4)*.58)
    return -.13+w*(.125+.13*sin(.84*x+.34*z)+.115*cos(1.7*z-.72*x)+.035*sin(3*x+z))
  }
  const lawn=(x,z) => {
    const detail=.5+.09*sin(2.5*x-z)+.14*sin(z*2.7+.3*x)+.11*sin(z*.62+x*1.6)+.14*cos(1.6*z+.8*x)
    const tint=clamp(detail+rand(-.06,.06))
    const bright=mix(C(0x82b939),C(0xc3dd4b),tint)
    return mix(bright,C(0x498342),.42*clamp((hypot(x,z)-3.4)/3))
  }
  const coast=a=>1+.052*sin(5*a)+.035*cos(7*a+.8)+.019*sin(11*a+.33)
  let prev=[[0,-.13,0]], prevC=[lawn(0,0)]
  const shoreN=88
  for(let j=1;j<=23;j++) {
    const p=[],col=[]
    for(let i=0;i<shoreN;i++) {
      const a=i/shoreN*TAU+rand(-.009,.009), r=(j+(j===23?0:rand(-.31,.31)))/23*coast(a)
      const x=8.55*r*cos(a),z=.52*r-6.1*r*sin(a)
      p.push([x,turf(x,z),z]);col.push(lawn(x,z))
    }
    for(let i=0;i<shoreN;i++) {
      const k=(i+1)%shoreN
      if(j===1) land.tri(prev[0],p[i],p[k],prevC[0],col[i],col[k])
      else land.quad(prev[i],p[i],p[k],prev[k],prevC[i],col[i],col[k],prevC[k])
    }
    prev=p;prevC=col
  }
  const lip=prev.map(([x,y,z])=>[x*1.004,y-.16,z*1.004])
  const base=lip.map(([x,,z])=>[x*1.029,-1.2,z*1.029])
  opaque.band(lip,prev,C(0x548131),C(0x82aa3c))
  opaque.band(base,lip,C(0x907760),C(0xcdb795),.18)

  function pebble(batch,x,y,z,w,h,d,col,kind='rock',n=7) {
    const a=rand(0,TAU),lean=rand(-.23,.23), mid=[], low=[], top=[]
    const shrub=kind==='bush'
    for(let i=0;i<n;i++) {
      const t=a+TAU*i/n, r=rand(.81,1.13)
      const xx=w*cos(t)*r, zz=-d*sin(t)*r
      const k=shrub?.53:rand(.46,.79)
      low.push([x+xx*.86,y-.08*h,z+zz*.86])
      mid.push([x+xx,y+(shrub?.43:rand(.47,.78))*h,z+zz])
      top.push([x+k*xx+lean*w,y+rand(.82,.99)*h,z+k*zz])
    }
    batch.band(low,mid,mul(col,shrub?.41:.62),mul(col,.9),.17)
    batch.band(mid,top,mul(col,.89),mul(col,1.12),.11)
    batch.cap(top,[x+lean*w,y+h,z],mul(col,1.1))
  }
  function rock(x,z,r) {
    const d=r*rand(.68,1.1)
    pebble(opaque,x,turf(x,z)-.06,z,r,r*rand(.78,1.47),d,C(pick([0x959388,0x899093,0x93938b,0xa9a28d])))
    ao(x,z,r*1.75,d*1.8,.72)
  }
  function bush(x,z,r) {
    const c=C(pick([0x72a63c,0x4e963d,0x689f30,0x90b635,0x549041]))
    const y=turf(x,z)
    pebble(opaque,x,y-.06,z,r,r*1.27,r*.87,c,'bush',8)
    ao(x,z,r*1.8,r*1.55,.63)
    for(let i=0;i<5;i++){
      const a=rand(0,TAU),k=rand(.28,.65)
      const spot=polar(x,y+r*(1.15-k*.33),z,k*r,a)
      const tips=mul(c,rand(1.08,1.42))
      opaque.tri(plus(spot,-r*.15,0,0),plus(spot,r*.15,0,0),plus(spot,r*rand(-.33,.33),r*.31,r*.14),tips,tips,mul(tips,1.32))
    }
  }

  // Bent trunks and overlapping scalloped tiers. Tiny faraway trees use a simpler silhouette.
  function pine(batch,x,y,z,h,slim=1,distant=false) {
    batch.treeX=x;batch.treeZ=z
    const bark=C(0x794729), bend=rand(-.048,.048)*h
    column(batch,x,y-.06,z,.55*h,h*.048,h*.027,bark,distant?4:7)
    if(!distant) {
      ao(x,z,h*.32,h*.27,.54)
      ao(x,z,h*.104,h*.091,.64)
    }
    const tone=rand(.87,1.14)
    const low=C(pick([0x206547,0x276d47,0x266947,0x347438]),tone)
    const high=C(pick([0x89b638,0x73a339,0x649d40,0x81b343]),tone)
    const count=distant?3:4
    for(let l=0;l<count;l++) {
      const q=l/(count-1), angle=rand(0,1.57), r=(.217-.112*q)*h*slim
      const color=mix(low,high,.06+.94*q)
      const b=(.196+.491*q)*h+y, cx=x+bend*(.2+.67*q)
      const tip=[x+bend*(.57+.43*q),b+h*(.337-.024*q),z]
      if(distant) {
        const skirts=ring(cx,b,z,r,7,angle)
        for(let i=0;i<7;i++) skirts[i][1]+=rand(-.025,.022)*h
        batch.cap(skirts,tip,mul(color,.74),mul(color,1.29))
      } else {
        const skirt=[], upper=[]
        const N=16
        for(let i=0;i<N;i++) {
          const t=angle+TAU*i/N
          const k=(i%2?.86:1.04)*rand(.91,1.09)
          const offset=(i%2?.137:-.089)+rand(-.07,.06)
          skirt.push(polar(cx,b,z,r*k,t,offset*r))
          upper.push(polar(cx+bend*.13,b,z,r*(i%2?.59:.71),t+.075,h*.103+rand(-.012,.012)*h))
        }
        const mid=mul(color,.72+.18*q)
        batch.band(skirt,upper,mul(color,.86),mid,.17)
        batch.cap(upper,tip,mid,mul(color,l===count-1?1.52:1.08))
        batch.cap(skirt.reverse(),[cx,b+h*.048,z],mul(color,.44))
      }
    }
    batch.treeX=batch.treeZ=0
  }
  for(const [x,z,h,k] of [
    [-7.05,-.16,6.6,1],[-6.34,-2.16,5.63,1.02],[-5.21,-3.46,3.95,.99],[-4.27,-4.24,2.76,.94],
    [6.65,-1.44,6.23,.99],[5.49,-3.47,4.52,1.07],[4.32,-3.86,3.24,.89],[7.3,.73,4.46,1.2],
    [-6.25,2.08,4.22,1],[5.7,3.32,3.1,1.1],[-4.4,4.64,2.32,1],
    [2.26,5.83,2.19,1],[-.61,5.84,1.81,1.1],[-2.35,5.42,1.68,1]
  ]) pine(opaque,x,turf(x,z),z,h,k)
  for(const [x,z,r] of [
    [-5.64,-1.62,.76],[-4.93,-1.38,.49],[-4.31,-3.3,.67],[-3.43,-4.04,.37],
    [3.83,-3.26,.49],[5,-2.58,.81],[5.35,-1.73,.5],[6.02,-.26,.84],
    [-4.6,2.68,.64],[-5.3,1.87,.93],[4.15,2.68,.54],[4.84,2.12,.71],
    [2.74,4.31,.66],[-2.25,4.77,.66],[.03,5.19,.84]
  ]) {
    bush(x,z,r)
    bush(x+r*.86,z+r*.39,r*.52)
    bush(x-r*.69,z+r*.48,r*.6)
  }
  for(const [x,z,r] of [
    [-5.18,-.56,.74],[-4.55,-.34,.34],[-4.23,-.76,.3],[-4.13,-2.64,.52],[-3.34,-3.45,.34],
    [3.14,-3.57,.79],[2.46,-3.84,.46],[4.67,-1.82,.33],[5.53,-.34,.63],[5.03,.22,.38],
    [-4.29,1.89,.44],[3.59,2.68,.37],[3.07,2.97,.23],[-.39,4.61,.42],[1.26,4.35,.72]
  ]) {
    rock(x,z,r); rock(x-r*.63,z+r*.7,r*.48)
  }

  // Broken, sun-bleached flagstones lead up the hill.
  const pathX=z=>-.59*z-.48+.36*sin(1.64*z+.38)
  for(let i=0;i<11;i++) {
    const z=1.77+i*.346, x=pathX(z), row=(i%3===0?2:3)
    const w=1.66/row
    for(let j=0;j<row;j++) {
      const sx=x+w*(j-(row-1)*.5)+rand(-.04,.04), sz=z+rand(-.031,.031)
      if(hypot(sx,sz)<2.51) continue
      const y=turf(sx,sz), rot=rand(-.13,.13)
      const c=C(pick([0xb4a283,0xdbc696,0xc0ad89,0xe0ceaa,0xcebb95]))
      const rim=[[-.78,-1],[-1,-.68],[-1,.75],[-.73,1],[.81,1],[1,.59],[1,-.67],[.76,-1]]
        .map(([u,v])=>{
          const px=sx+u*w*.47+rot*v*.2, pz=sz+v*.154-rot*u*w*.47
          return [px,turf(px,pz)+.052,pz]
        })
      opaque.band(rim.map(p=>plus(p,0,-.1,0)),rim,mul(c,.69))
      opaque.cap(rim,[sx,y+.059,sz],c)
      ao(sx,sz,w*.88,.34,.45)
    }
  }
  for(let i=0;i<44;i++) {
    const z=rand(1.66,4.9), x=pathX(z)+pick([-1,1])*rand(.87,1.43)
    if(hypot(x,z)<2.61) continue
    const r=rand(.055,.175)
    pebble(opaque,x,turf(x,z)-.022,z,r,r*.44,r*.69,C(pick([0xb5ab8e,0xb7b39d,0xc3af86])),'rock',5)
    ao(x,z,r*1.61,r*1.44,.52)
  }

  const timber=C(0xb67539), darkWood=C(0x754126), gold=C(0xe4ac44)
  function fence(points) {
    let last
    for(const [x,z] of points) {
      const y=turf(x,z)-.065, h=rand(.91,1.04), rot=.89+rand(-.17,.17)
      const p=[x,y,z]
      const cap=ring(x,y+h,z,.151,4,rot)
      opaque.band(ring(x,y,z,.17,4,rot),cap,mul(darkWood,.89),timber)
      opaque.band(cap,ring(x,y+h+.088,z,.099,4,rot),C(0xc28944),C(0xe5ac61))
      opaque.cap(ring(x,y+h+.088,z,.099,4,rot),[x,y+h+.088,z],C(0xe8b161))
      ao(x,z,.38,.32,.6)
      if(last) {
        for(const level of [.345,.687]){
          const a=plus(last,.006,level,-.037), b=plus(p,.006,level+.009,-.037)
          beam(opaque,a,b,.111,.145,mul(timber,rand(.87,1.03)))
          beam(opaque,plus(a,0,.052,.056),plus(b,0,.045,.056),.005,.014,C(0xd38f4d))
          pebble(opaque,x,y+level,z+.114,.026,.046,.023,C(0x5c4331),'rock',4)
        }
      }
      last=p
    }
  }
  fence([[-6.18,1.33],[-5.87,-.34],[-5.4,-1.82],[-4.04,-2.4],[-2.61,-2.89],[-1.24,-3.53]])
  fence([[.97,-4.33],[2.65,-4.08],[4.18,-3.39],[5.43,-2.24],[6.43,-.97]])
  fence([[5.57,1.18],[4.96,2.75],[4.18,3.88],[3.02,4.79],[1.72,5.33],[.38,5.57],[-1.04,5.44]])
  fence([[-6.4,1.28],[-5.47,2.58],[-4.53,3.64]])

  // A wayfinding lantern hung from a braced oak post.
  const lamps=[]
  function lantern(x,z,side) {
    const y=turf(x,z)-.06
    const w=x+.594*side
    column(opaque,x,y,z,2.3,.164,.125,timber,4,.86)
    column(opaque,x,y,z,.28,.21,.21,darkWood,4,.86)
    column(opaque,x,y+.27,z,.06,.22,.207,gold,4,.86)
    column(opaque,x,y+2.28,z,.12,.17,.052,gold,4,.86)
    beam(opaque,[x-.19*side,y+2.04,z],[x+.76*side,y+2.13,z],.154,.155,timber)
    beam(opaque,[x,y+1.62,z],[x+.384*side,y+2.048,z],.121,.101,darkWood)
    column(opaque,w,y+1.808,z,.26,.026,.026,darkWood,5)
    column(opaque,w,y+1.24,z,.095,.193,.239,darkWood,6)
    column(opaque,w,y+1.318,z,.042,.213,.213,gold)
    column(lit,w,y+1.36,z,.317,.183,.212,C(0xffeb88),6)
    column(opaque,w,y+1.675,z,.042,.24,.254,gold)
    column(opaque,w,y+1.717,z,.139,.29,.07,C(0x37534c),6)
    for(const p of ring(w,y+1.34,z,.186,6)) column(opaque,...p,.339,.019,.019,darkWood,4)
    lamps.push([w,y+1.52,z])
    ao(x,z,.51,.45,.53)
  }
  lantern(4.21,-.96,-1)

  // Grass, meadow daisies, buttercups and bellflowers all sway in a single draw.
  const greens=[0x53972d,0x679c27,0x568b32,0x779f2f,0x90ad2e]
  function tuft(x,z,r,count=5) {
    const y=turf(x,z)-.024
    const base=C(pick(greens)), top=mix(base,C(0xe4f773),rand(.29,.81))
    const dark=mul(base,.59)
    for(let i=0;i<count;i++) {
      const t=i*TAU/count+rand(-.4,.4)
      const w=r*rand(.08,.195), h=r*rand(.61,1.23)
      const dx=w*cos(t),dz=-w*sin(t), arch=rand(.24,.92)
      const p=polar(x,y,z,r*.25,t)
      const bend=polar(p[0],y+h*.58,p[2],r*.23*arch,t)
      const tip=polar(p[0],y+h,p[2],r*arch,t)
      const a=plus(p,-dz,0,dx), b=plus(p,dz,0,-dx)
      const u=plus(bend,-dz*.68,0,dx*.68),v=plus(bend,dz*.68,0,-dx*.68)
      u[3]=v[3]=h*.26;tip[3]=h
      herb.quad(a,b,v,u,dark,dark,base,base)
      herb.tri(u,v,tip,base,base,top)
    }
    ao(x,z,r*1.23,r*.96,.44)
  }
  function bloom(x,z,h,col) {
    const y=turf(x,z)-.018
    const stem=C(0x548524), top=C(0x98b52a), off=rand(-1,1)*.063
    const tip=[x+off,y+h,z], r=h*rand(.19,.28)
    const a=plus(tip,-.008,0,0),b=plus(tip,.008,0,0)
    a[3]=b[3]=h
    herb.quad([x-.012,y,z],[x+.012,y,z],b,a,stem,stem,top,top)
    const ang=rand(-PI,PI)
    const petal=(l,t,dy=0)=>{
      const u=l*cos(t), v=l*sin(t)
      return [tip[0]+u,tip[1]+v*.6+dy,tip[2]-v*.8,h]
    }
    const p=[]
    for(let i=0;i<5;i++){
      const t=ang+TAU*i/5
      const inner=petal(r*.24,t), center=petal(r*1.07,t,r*.19)
      herb.quad(inner,petal(r*.72,t-.51,r*.15),center,petal(r*.72,t+.51,r*.15),mul(col,.72),col,col,col)
      p.push(petal(r*.39,t))
    }
    herb.cap(p,petal(0,0,r*.31),C(0xffab0d),C(0xffec6a))
    ao(x,z,.13,.09,.28)
  }
  const inGrass=(x,z) => (x*x/57+z*z/24<1 && hypot(x,z)>2.50 && (z<1.6 || Math.abs(x-pathX(z))>.93))
  for(let i=0;i<580;i++) {
    const x=rand(-7,7),z=rand(-4.75,4.7)
    if(!inGrass(x,z)) continue
    const big=rnd()<.18
    tuft(x,z,big?rand(.24,.38):rand(.078,.209),big?6:4)
  }
  const blooms=[0xfffdf2,0xfefaef,0xffdb31,0xff8346,0xa487ed]
  for(const [x,z,n,idx] of [
    [-3.88,2.13,11,0],[-3.32,2.46,7,2],[-2.25,2.72,6,0],
    [3.76,2.15,10,1],[3.17,2.48,5,4],[4.07,1.93,6,2],[5.3,1.11,9,0],
    [2.78,-1.62,5,0],[3.86,-1.27,5,2],[-3.42,-.19,7,0],[-4.67,.37,4,3],
    [-4.62,-1.67,8,2],[-2.36,-2.36,8,2],[1.82,-3.11,8,0],[-.47,-3.68,6,4],
    [-.82,3.54,8,0],[1.25,3.79,11,3],[5.7,-1.27,5,4]
  ]) {
    for(let i=0;i<n;i++){
      const u=x+rand(-.43,.43),v=z+rand(-.34,.34)
      if(!inGrass(u,v)) continue
      bloom(u,v,rand(.19,.41),C(blooms[idx]))
      if(i%2===0) tuft(u,v,rand(.1,.19))
    }
  }
  function toadstool(x,z,h) {
    const y=turf(x,z)-.02
    column(opaque,x,y,z,h*.76,h*.17,h*.126,C(0xffe6bc))
    const rim=ring(x,y+h*.63,z,h*.52,9)
    opaque.cap([...rim].reverse(),[x,y+h*.55,z],C(0xf5c688))
    const top=ring(x,y+h*.94,z,h*.29,9,.12)
    opaque.band(rim,top,C(0xb72d20),C(0xfc5740))
    opaque.cap(top,[x,y+h,z],C(0xf05131))
    for(let i=0;i<4;i++) {
      const [u,v,w]=polar(x,y+h*.834,z,h*.347,i*PI*.5+.35)
      pebble(opaque,u,v,w,h*.088,h*.088,h*.099,C(0xffefcf),'rock',5)
    }
    ao(x,z,h*.72,h*.61,.5)
  }
  for(const [x,z] of [[-4.1,.65],[4.65,.58],[-2.78,-2.21],[3.39,3.54]]) {
    toadstool(x,z,.39)
    toadstool(x-.24,z+.15,.262)
  }

  // Island chains are separate from the near geometry so they do not consume shadow-map space.
  const sea=-.76
  function islet(x,z,r,y,n) {
    const rim=ring(x,y,z,r,18,.27).map(([xx,yy,zz])=>[x+(xx-x)*rand(.89,1.08),yy+rand(-.14,.14),z+(zz-z)*rand(.71,.91)])
    const dirt=rim.map(([u,v,w])=>[u,v-.19,w])
    islands.band(rim.map(([u,,w])=>[x+(u-x)*1.13,sea-.28,z+(w-z)*1.13]),dirt,C(0x6a8880),C(0xaaab91),.2)
    islands.band(dirt,rim,C(0x477b42),C(0x86ba51))
    islands.cap(rim,[x,y+.22,z],C(0x98c251))
    for(let i=0;i<n;i++) {
      const [u,,w]=polar(x,y,z,r*rand(.13,.74),i*2.4)
      pine(islands,u,y-.16,w,rand(1.46,3.97),rand(.82,1.04),true)
    }
    for(let i=0;i<n;i++) {
      const [u,,w]=polar(x,y,z,r*rand(.82,1.25),i*2.4+.34)
      const size=rand(.54,1.39)
      pebble(islands,u,sea-.2,w,size,size*1.06,size,C(0x75908b),'rock',5)
    }
  }
  islet(-10.2,-12.1,4.7,.32,17)
  islet(9.4,-12.7,4.2,.03,14)
  islet(-3.9,-18.46,4.03,.12,12)
  islet(3.92,-21.6,5.75,.22,14)
  for(let i=0;i<7;i++) {
    const [x,,z]=polar(0,0,0,rand(14.5,17),.18-i*.56)
    islet(x,z,rand(2.8,4.36),rand(-.13,.32),10)
  }
  // Layered mist-blue mountain ridges and sunlit clouds above the treeline.
  for(let layer=0;layer<2;layer++) {
    const count=layer?42:32
    let last
    for(let i=0;i<=count;i++) {
      const angle=TAU*(i%count)/count, d=layer?25:34
      const h=layer?rand(2.1,5.55):rand(4.5,9.3)
      const base=polar(0,sea-.48,0,d*.8,angle)
      const tip=polar(0,h,0,d+rand(-2,2),angle+.024)
      const mid=polar(0,h*.59,0,d*.91,angle-.021)
      const bottom=C(layer?0xb7e2d3:0xc2e8e4)
      const peak=layer?C(0x75b4b1):C(0x9bced1)
      if(i===0) last={base,tip,mid}
      else {
        const c=mul(peak,rand(.94,1.06))
        mountain.quad(last.base,last.mid,mid,base,bottom,c,c,bottom)
        mountain.quad(last.mid,last.tip,tip,mid,c,mul(c,.95),c,c)
        last={base,tip,mid}
      }
    }
  }
  for(let i=0;i<23;i++){
    const [x,y,z]=polar(0,rand(9.1,17),0,rand(32,44),i*TAU/23)
    for(let j=-2;j<3;j++) {
      const h=rand(.86,2.12)*(1-.14*Math.abs(j))
      pebble(mountain,x+2.1*j,y,z,3.4,h*1.51,2.73,C(0xe4f7f5),'rock',6)
    }
  }

  // Cell-shaded lake. These narrow facets turn into surface glints in the vertex shader.
  const wpt=(x,z,offset=0,phase=0,e=0)=>[x,sea+e,z,offset,phase]
  const seaC=C(0x5bc8ce), edgeC=C(0xa6e7dc)
  const circle=(r)=>ring(0,sea,0,r,88).map(([x,,z])=>wpt(x,z))
  const near=prev.map(([x,,z])=>wpt(x*1.11,z*1.11))
  const far=circle(15.6)
  water.cap(near,wpt(0,0),C(0x76e1cc))
  water.band(near,far,C(0x56d4c7),seaC,.038)
  water.band(far,circle(42),seaC,edgeC,.018)
  for(let i=0;i<850;i++) {
    const a=rand(0,TAU), r=rand(6.6,24)
    const x=r*cos(a),z=r*sin(a), w=rand(.17,.95),h=rand(.021,.116)
    const phase=rand(.25,6.53)
    const c=C(pick([0xc3faf1,0x91e4dd,0x4abcc9,0x8fe6dc,0xc0f4e9]))
    water.quad(wpt(x-w,z,-w,phase,.021),wpt(x,z+h*.5,0,phase,.021),wpt(x+w,z,w,phase,.021),wpt(x,z-h*.5,0,phase,.021),c)
  }
  const aoMap=new THREE.CanvasTexture(canvas)
  const ground=land.bake(new THREE.MeshLambertMaterial({map:aoMap}),false,true)
  // With the platform removed, raise only the clearing to meet the emitter at Y=0.
  const positions=ground.geometry.attributes.position
  const groundY=new Float32Array(positions.count)
  for(let i=0;i<positions.count;i++) groundY[i]=positions.getY(i)
  let platformVisible=true
  function setPlatform(visible) {
    if(visible===platformVisible)return
    platformVisible=visible
    for(let i=0;i<positions.count;i++) {
      const r=hypot(positions.getX(i),positions.getZ(i))
      const rise=visible?0:Math.fround(.13)*(1-THREE.MathUtils.smoothstep(r,2.06,2.48))
      positions.setY(i,groundY[i]+rise)
    }
    positions.needsUpdate=true
    ground.geometry.computeVertexNormals()
  }
  const surfaces=new THREE.MeshLambertMaterial()
  // Keep the emitter unobstructed when a user orbits around the trees.
  surfaces.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      if(dot(uv,uv)>1.) {
        float viewCone = dot(cameraPosition.xz,normalize(uv)) / max(0.001,length(cameraPosition.xz));
        transformed.y = mix(transformed.y,-.35,smoothstep(.72,.93,viewCone));
      }`)
  }
  opaque.bake(surfaces,true,true)
  islands.bake(new THREE.MeshLambertMaterial())
  const horizonMat=new THREE.MeshBasicMaterial({fog:false,side:THREE.DoubleSide})
  mountain.bake(horizonMat)
  lit.bake(new THREE.MeshBasicMaterial())
  const leaves=new THREE.MeshLambertMaterial({side:THREE.DoubleSide})
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uWind=breeze
    shader.vertexShader='uniform float uTime; uniform vec2 uWind;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float sway = .62 + .22 * sin(2.06*uTime + position.x * 2.26 + position.z * 1.5)
                        + .16 * sin(3.17*uTime - position.x * 1.14 + position.z * .7);
      transformed.xz += uv.x * sway * uWind;
      transformed.y -= uv.x * .21 * dot(uWind,uWind) * sway;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  herb.bake(leaves,false,true)
  const lake=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
  lake.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uWind=breeze
    shader.vertexShader='uniform float uTime; uniform vec2 uWind;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      if(uv.y>0.0) {
        float t = uTime * (.92 + .28*length(uWind));
        transformed.x += .37 * sin(uv.y+t*.87) - uv.x*(.52+.42*sin(t*1.8 + uv.y*7.37));
        transformed.z += .14 * sin(uv.y*5.0 + t);
      }`)
  }
  water.bake(lake)
  const skyGeom=new THREE.SphereGeometry(64,24,16)
  const colors=[],v=skyGeom.attributes.position
  for(let i=0;i<v.count;i++) {
    const color=mix(C(0xd5f4ed),C(0x5fbde5),clamp(v.getY(i)*.026))
    colors.push(color.r,color.g,color.b)
  }
  skyGeom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const skyMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})
  const sky=new THREE.Mesh(skyGeom,skyMat)
  sky.renderOrder=10
  group.add(sky)

  const halo=document.createElement('canvas')
  halo.width=halo.height=96
  const cg=halo.getContext('2d')
  const g=cg.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'rgba(255,235,115,1)')
  g.addColorStop(.33,'rgba(255,196,64,.55)')
  g.addColorStop(1,'rgba(255,160,50,0)')
  cg.fillStyle=g
  cg.fillRect(0,0,96,96)
  const lampMat = new THREE.SpriteMaterial({map:new THREE.CanvasTexture(halo),blending:THREE.AdditiveBlending,opacity:.48,depthWrite:false})
  for(const p of lamps){
    const glow=new THREE.Sprite(lampMat)
    glow.position.set(...p)
    glow.scale.set(1.35,1.35,1)
    group.add(glow)
  }
  let glowStrength=.48
  function setMood(name) {
    const night=name==='night', dusk=name==='dusk'
    lake.color.setHex(night?0x234d86:dusk?0xe69291:0xffffff)
    skyMat.color.setHex(night?0x19294b:dusk?0xffad86:0xffffff)
    horizonMat.color.setHex(night?0x2a466c:dusk?0xe1a18a:0xffffff)
    glowStrength=night?1.67:dusk?1.05:.48
  }
  function update(t,wx=0,wz=0) {
    time.value=t
    const k=.95/Math.sqrt(40+wx*wx+wz*wz)
    breeze.value.set(wx*k,wz*k)
    lampMat.opacity=glowStrength*(.93+.065*sin(t*7.58)+.03*sin(t*15.19))
  }
  return {group,update,setMood,setPlatform}
}
