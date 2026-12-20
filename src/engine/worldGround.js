import {palette} from './worldPalette.js'

const {sin,cos,hypot,PI}=Math,TAU=2*PI

export function buildGround({clamp,land,mix,opaque,paint,rand,turf}){
  const lawn=(x,z) => {
    const detail=.5+.09*sin(2.5*x-z)+.14*sin(z*2.7+.3*x)+.11*sin(z*.62+x*1.6)+.14*cos(1.6*z+.8*x)
    const tint=clamp(detail+rand(-.06,.06))
    const bright=mix(paint(palette.lawn.leaf),paint(palette.lawn.sun),tint)
    return mix(bright,paint(palette.lawn.shade),.42*clamp((hypot(x,z)-3.4)/3))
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
  opaque.band(lip,prev,paint(palette.lawn.edge),paint(palette.lawn.edgeTop))
  opaque.band(base,lip,paint(palette.lawn.cliff),paint(palette.lawn.cliffTop),.18)
  return prev
}

export function buildWoodland({ao,column,mix,mul,opaque,paint,pick,plus,polar,rand,ring,turf}){
  function pebble(batch,[x,y,z],{width,height,depth,shrub=false,sides=7},color) {
    const a=rand(0,TAU),lean=rand(-.23,.23), mid=[], low=[], top=[]
    for(let i=0;i<sides;i++) {
      const t=a+TAU*i/sides, r=rand(.81,1.13)
      const xx=width*cos(t)*r, zz=-depth*sin(t)*r
      const k=shrub?.53:rand(.46,.79)
      low.push([x+xx*.86,y-.08*height,z+zz*.86])
      mid.push([x+xx,y+(shrub?.43:rand(.47,.78))*height,z+zz])
      top.push([x+k*xx+lean*width,y+rand(.82,.99)*height,z+k*zz])
    }
    batch.band(low,mid,mul(color,shrub?.41:.62),mul(color,.9),.17)
    batch.band(mid,top,mul(color,.89),mul(color,1.12),.11)
    batch.cap(top,[x+lean*width,y+height,z],mul(color,1.1))
  }
  function rock(x,z,r) {
    const d=r*rand(.68,1.1)
    pebble(opaque,[x,turf(x,z)-.06,z],{width:r,height:r*rand(.78,1.47),depth:d},paint(pick(palette.stones.rocks)))
    ao(x,z,r*1.75,d*1.8,.72)
  }
  function bush(x,z,r) {
    const c=paint(pick(palette.grove.bushes))
    const y=turf(x,z)
    pebble(opaque,[x,y-.06,z],{width:r,height:r*1.27,depth:r*.87,shrub:true,sides:8},c)
    ao(x,z,r*1.8,r*1.55,.63)
    for(let i=0;i<5;i++){
      const a=rand(0,TAU),k=rand(.28,.65)
      const spot=polar(x,y+r*(1.15-k*.33),z,k*r,a)
      const tips=mul(c,rand(1.08,1.42))
      opaque.tri(plus(spot,-r*.15,0,0),plus(spot,r*.15,0,0),plus(spot,r*rand(-.33,.33),r*.31,r*.14),tips,tips,mul(tips,1.32))
    }
  }

  // Bent trunks and overlapping scalloped tiers. Tiny faraway trees use a simpler silhouette.
  function pine(batch,[x,y,z],height,slim=1,distant=false) {
    batch.treeX=x;batch.treeZ=z
    const bark=paint(palette.grove.bark), bend=rand(-.048,.048)*height
    column(batch,[x,y-.06,z],bark,{height:.55*height,base:height*.048,top:height*.027,sides:distant?4:7})
    if(!distant) {
      ao(x,z,height*.32,height*.27,.54)
      ao(x,z,height*.104,height*.091,.64)
    }
    const tone=rand(.87,1.14)
    const low=paint(pick(palette.grove.pineShadow),tone)
    const high=paint(pick(palette.grove.pineTips),tone)
    const count=distant?3:4
    for(let l=0;l<count;l++) {
      const q=l/(count-1), angle=rand(0,1.57), r=(.217-.112*q)*height*slim
      const color=mix(low,high,.06+.94*q)
      const b=(.196+.491*q)*height+y, cx=x+bend*(.2+.67*q)
      const tip=[x+bend*(.57+.43*q),b+height*(.337-.024*q),z]
      if(distant) {
        const skirts=ring(cx,b,z,r,7,angle)
        for(let i=0;i<7;i++) skirts[i][1]+=rand(-.025,.022)*height
        batch.cap(skirts,tip,mul(color,.74),mul(color,1.29))
      } else {
        const skirt=[], upper=[]
        const N=16
        for(let i=0;i<N;i++) {
          const t=angle+TAU*i/N
          const k=(i%2?.86:1.04)*rand(.91,1.09)
          const offset=(i%2?.137:-.089)+rand(-.07,.06)
          skirt.push(polar(cx,b,z,r*k,t,offset*r))
          upper.push(polar(cx+bend*.13,b,z,r*(i%2?.59:.71),t+.075,height*.103+rand(-.012,.012)*height))
        }
        const mid=mul(color,.72+.18*q)
        batch.band(skirt,upper,mul(color,.86),mid,.17)
        batch.cap(upper,tip,mid,mul(color,l===count-1?1.52:1.08))
        batch.cap(skirt.reverse(),[cx,b+height*.048,z],mul(color,.44))
      }
    }
    batch.treeX=batch.treeZ=0
  }
  for(const [x,z,h,k] of [
    [-7.05,-.16,6.6,1],[-6.34,-2.16,5.63,1.02],[-5.21,-3.46,3.95,.99],[-4.27,-4.24,2.76,.94],
    [6.65,-1.44,6.23,.99],[5.49,-3.47,4.52,1.07],[4.32,-3.86,3.24,.89],[7.3,.73,4.46,1.2],
    [-6.25,2.08,4.22,1],[5.7,3.32,3.1,1.1],[-4.4,4.64,2.32,1],
    [2.26,5.83,2.19,1],[-.61,5.84,1.81,1.1],[-2.35,5.42,1.68,1]
  ]) pine(opaque,[x,turf(x,z),z],h,k)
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
  return {pine,pebble}
}
