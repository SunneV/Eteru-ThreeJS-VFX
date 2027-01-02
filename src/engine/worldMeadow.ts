import {palette} from './worldPalette.js'

const {sin,cos,hypot,PI}=Math,TAU=2*PI

export function buildPath({ao,mul,opaque,paint,pick,plus,rand,turf,pathX},{pebble}){
  // Broken, sun-bleached flagstones lead up the hill.
  for(let i=0;i<11;i++) {
    const z=1.77+i*.346, x=pathX(z), row=(i%3===0?2:3)
    const w=1.66/row
    for(let j=0;j<row;j++) {
      const sx=x+w*(j-(row-1)*.5)+rand(-.04,.04), sz=z+rand(-.031,.031)
      if(hypot(sx,sz)<2.51) continue
      const y=turf(sx,sz), rot=rand(-.13,.13)
      const c=paint(pick(palette.stones.path))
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
    pebble(opaque,[x,turf(x,z)-.022,z],{width:r,height:r*.44,depth:r*.69,sides:5},paint(pick(palette.stones.gravel)))
    ao(x,z,r*1.61,r*1.44,.52)
  }
}

export function buildFence({ao,beam,column,lit,mul,opaque,paint,plus,rand,ring,turf},{pebble}){
  const timber=paint(palette.fence.timber), darkWood=paint(palette.fence.darkWood), gold=paint(palette.fence.gold)
  function fence(points) {
    let last
    for(const [x,z] of points) {
      const y=turf(x,z)-.065, h=rand(.91,1.04), rot=.89+rand(-.17,.17)
      const p=[x,y,z]
      const cap=ring(x,y+h,z,.151,4,rot)
      opaque.band(ring(x,y,z,.17,4,rot),cap,mul(darkWood,.89),timber)
      opaque.band(cap,ring(x,y+h+.088,z,.099,4,rot),paint(palette.fence.cap),paint(palette.fence.capEdge))
      opaque.cap(ring(x,y+h+.088,z,.099,4,rot),[x,y+h+.088,z],paint(palette.fence.capTop))
      ao(x,z,.38,.32,.6)
      if(last) {
        for(const level of [.345,.687]){
          const a=plus(last,.006,level,-.037), b=plus(p,.006,level+.009,-.037)
          beam(opaque,a,b,.111,.145,mul(timber,rand(.87,1.03)))
          beam(opaque,plus(a,0,.052,.056),plus(b,0,.045,.056),.005,.014,paint(palette.fence.rail))
          pebble(opaque,[x,y+level,z+.114],{width:.026,height:.046,depth:.023,sides:4},paint(palette.fence.nail))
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
    column(opaque,[x,y,z],timber,{height:2.3,base:.164,top:.125,sides:4,rotation:.86})
    column(opaque,[x,y,z],darkWood,{height:.28,base:.21,top:.21,sides:4,rotation:.86})
    column(opaque,[x,y+.27,z],gold,{height:.06,base:.22,top:.207,sides:4,rotation:.86})
    column(opaque,[x,y+2.28,z],gold,{height:.12,base:.17,top:.052,sides:4,rotation:.86})
    beam(opaque,[x-.19*side,y+2.04,z],[x+.76*side,y+2.13,z],.154,.155,timber)
    beam(opaque,[x,y+1.62,z],[x+.384*side,y+2.048,z],.121,.101,darkWood)
    column(opaque,[w,y+1.808,z],darkWood,{height:.26,base:.026,top:.026,sides:5})
    column(opaque,[w,y+1.24,z],darkWood,{height:.095,base:.193,top:.239})
    column(opaque,[w,y+1.318,z],gold,{height:.042,base:.213,top:.213})
    column(lit,[w,y+1.36,z],paint(palette.fence.lantern),{height:.317,base:.183,top:.212})
    column(opaque,[w,y+1.675,z],gold,{height:.042,base:.24,top:.254})
    column(opaque,[w,y+1.717,z],paint(palette.fence.hood),{height:.139,base:.29,top:.07})
    for(const p of ring(w,y+1.34,z,.186,6)) column(opaque,p,darkWood,{height:.339,base:.019,top:.019,sides:4})
    lamps.push([w,y+1.52,z])
    ao(x,z,.51,.45,.53)
  }
  lantern(4.21,-.96,-1)
  return lamps
}

export function buildMeadow(site,{pebble}){
  const {ao,column,herb,mix,mul,opaque,paint,pathX,pick,plus,polar,rand,ring,rnd,turf}=site
  // Grass, meadow daisies, buttercups and bellflowers all sway in a single draw.
  const greens=palette.plants.grass
  function tuft(x,z,r,count=5) {
    const y=turf(x,z)-.024
    const base=paint(pick(greens)), top=mix(base,paint(palette.plants.tip),rand(.29,.81))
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
    const stem=paint(palette.plants.stem), top=paint(palette.plants.stemTop), off=rand(-1,1)*.063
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
    herb.cap(p,petal(0,0,r*.31),paint(palette.plants.pollen),paint(palette.plants.pollenTop))
    ao(x,z,.13,.09,.28)
  }
  const inGrass=(x,z) => (x*x/57+z*z/24<1 && hypot(x,z)>2.50 && (z<1.6 || Math.abs(x-pathX(z))>.93))
  for(let i=0;i<580;i++) {
    const x=rand(-7,7),z=rand(-4.75,4.7)
    if(!inGrass(x,z)) continue
    const big=rnd()<.18
    tuft(x,z,big?rand(.24,.38):rand(.078,.209),big?6:4)
  }
  const blooms=palette.plants.flowers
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
      bloom(u,v,rand(.19,.41),paint(blooms[idx]))
      if(i%2===0) tuft(u,v,rand(.1,.19))
    }
  }
  function toadstool(x,z,h) {
    const y=turf(x,z)-.02
    column(opaque,[x,y,z],paint(palette.mushroom.stem),{height:h*.76,base:h*.17,top:h*.126})
    const rim=ring(x,y+h*.63,z,h*.52,9)
    opaque.cap([...rim].reverse(),[x,y+h*.55,z],paint(palette.mushroom.gills))
    const top=ring(x,y+h*.94,z,h*.29,9,.12)
    opaque.band(rim,top,paint(palette.mushroom.rim),paint(palette.mushroom.top))
    opaque.cap(top,[x,y+h,z],paint(palette.mushroom.cap))
    for(let i=0;i<4;i++) {
      const [u,v,w]=polar(x,y+h*.834,z,h*.347,i*PI*.5+.35)
      pebble(opaque,[u,v,w],{width:h*.088,height:h*.088,depth:h*.099,sides:5},paint(palette.mushroom.spot))
    }
    ao(x,z,h*.72,h*.61,.5)
  }
  for(const [x,z] of [[-4.1,.65],[4.65,.58],[-2.78,-2.21],[3.39,3.54]]) {
    toadstool(x,z,.39)
    toadstool(x-.24,z+.15,.262)
  }
}
