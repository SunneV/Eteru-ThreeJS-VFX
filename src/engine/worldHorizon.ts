import {palette} from './worldPalette.js'

const {sin,cos,PI}=Math,TAU=2*PI
const sea=-.76

export function buildHorizon({islands,mountain,mul,paint,polar,rand,ring},{pebble,pine}){
  // Island chains are separate from the near geometry so they do not consume shadow-map space.
  function islet(x,z,radius,elevation,count) {
    const rim=ring(x,elevation,z,radius,18,.27).map(([xx,yy,zz])=>[x+(xx-x)*rand(.89,1.08),yy+rand(-.14,.14),z+(zz-z)*rand(.71,.91)])
    const dirt=rim.map(([u,v,w])=>[u,v-.19,w])
    islands.band(rim.map(([u,,w])=>[x+(u-x)*1.13,sea-.28,z+(w-z)*1.13]),dirt,paint(palette.island.coast),paint(palette.island.sand),.2)
    islands.band(dirt,rim,paint(palette.island.earth),paint(palette.island.grass))
    islands.cap(rim,[x,elevation+.22,z],paint(palette.island.crown))
    for(let i=0;i<count;i++) {
      const [u,,w]=polar(x,elevation,z,radius*rand(.13,.74),i*2.4)
      pine(islands,[u,elevation-.16,w],rand(1.46,3.97),rand(.82,1.04),true)
    }
    for(let i=0;i<count;i++) {
      const [u,,w]=polar(x,elevation,z,radius*rand(.82,1.25),i*2.4+.34)
      const size=rand(.54,1.39)
      pebble(islands,[u,sea-.2,w],{width:size,height:size*1.06,depth:size,sides:5},paint(palette.island.rock))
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
      const bottom=paint(layer?palette.mountain.near:palette.mountain.far)
      const peak=layer?paint(palette.mountain.nearPeak):paint(palette.mountain.farPeak)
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
      pebble(mountain,[x+2.1*j,y,z],{width:3.4,height:h*1.51,depth:2.73,sides:6},paint(palette.mountain.cloud))
    }
  }
}

export function buildLake({paint,pick,rand,ring,water},coast){
  // Cell-shaded lake. These narrow facets turn into surface glints in the vertex shader.
  const wpt=(x,z,offset=0,phase=0,e=0)=>[x,sea+e,z,offset,phase]
  const seaC=paint(palette.lake.water), edgeC=paint(palette.lake.edge)
  const circle=(r)=>ring(0,sea,0,r,88).map(([x,,z])=>wpt(x,z))
  const near=coast.map(([x,,z])=>wpt(x*1.11,z*1.11))
  const far=circle(15.6)
  water.cap(near,wpt(0,0),paint(palette.lake.center))
  water.band(near,far,paint(palette.lake.rim),seaC,.038)
  water.band(far,circle(42),seaC,edgeC,.018)
  for(let i=0;i<850;i++) {
    const a=rand(0,TAU), r=rand(6.6,24)
    const x=r*cos(a),z=r*sin(a), w=rand(.17,.95),h=rand(.021,.116)
    const phase=rand(.25,6.53)
    const c=paint(pick(palette.lake.glints))
    water.quad(wpt(x-w,z,-w,phase,.021),wpt(x,z+h*.5,0,phase,.021),wpt(x+w,z,w,phase,.021),wpt(x,z-h*.5,0,phase,.021),c)
  }
}
