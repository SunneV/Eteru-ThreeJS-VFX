import {clamp,smooth} from './load.js'

const side=128
const cycle=x=>x-Math.floor(x)
const grain=(x,y)=>cycle(Math.sin(x*92.105+y*187.327)*4177.27)

// Individual blades have different contours from the clustered leaves.
// Preserve the shader's drip tips, needle gaps, paired veins and petal cleft
// as small object-space UV tiles. Emit only kinds present on the plant.
function edge(k,u,t){
  const r=Math.abs(u*2-1),paper=grain(Math.floor(67*u),Math.floor(113*t))
  const rib=1-smooth(0,.067,r)
  let value=.805+.112*Number(u>.5)+.058*t+.035*paper+.13*rib
  if(k===1){
    const needle=Math.abs(cycle(t*14-r*1.61+paper*.27)-.5)
    if(r>.28+needle*1.51+paper*.15)return 0
    value+=needle*.39-.19+.14*t-.08*r
  }else if(k>=6&&k<8.5){
    const wet=4*t*(1-t),saw=Math.abs(cycle(t*13+.22*paper)-.5)
    let curve=k<6.55?wet*(1.07-.35*t):wet**.7*(1.08-.32*t)
    if(k>7.5)curve=Math.min(.11+smooth(0,.32,t),(1-t)*(1.96-.82*t))*(.924+.152*saw)
    const steps=cycle(k+.03)>.15?2:3
    const width=r*(.43+.57*Math.min(1,Math.min(t,1-t)*steps))
    const vein=Math.abs(cycle(t*7+.094*paper-width*.88)-.5)
    const depth=width/Math.max(.001,curve*(.97+.052*vein+.043*(paper-.51)))
    if(depth>1)return 0
    value+=.62*(1-smooth(0,.11,vein))*depth*(1-depth)-.11*depth-.14*smooth(.87,1,depth)
  }else if(k===4){
    const stria=Math.sin(237*t-r*9.5+1.6*paper)
    value+=.085*stria-.09*Number(u>.5)+.035*Math.sin(363*t-22*r+.49*stria)-.086*r
  }else if(k===3)value+=.064*Math.sin(u*20)-.073*r+.049*Math.sin(t*47-r*3)
  else if(k>=10){
    const cleft=k===11?.046*(1-smooth(0,.28,r)):0
    const tip=1-.23*r**4-cleft-.024*(.66-paper)
    if(t>tip)return 0
    const vein=Math.abs(cycle(u*7+.06*paper+.14*t)-.5)
    value+=.17*(1-smooth(0,.10,vein))*(1-t)+.086*r-.15*(1-t)
  }
  return Math.max(.18,clamp(value))
}

export function detailMap(name,a){
  const key=k=>name==='Sprays'?Math.round(k*10)/10:k>5.5?11:k>4.5?10:-1
  const types=new Set<number>()
  for(let i=0;i<a.pigment.count;i++)types.add(key(a.pigment.getX(i)))
  if(types.size===1&&types.has(-1))return
  const nx=Math.ceil(Math.sqrt(types.size)),ny=Math.ceil(types.size/nx)
  const width=nx*side,height=ny*side,pixels=new Uint8Array(width*height)
  const tiles=new Map(),mask=[...types].some(k=>k===1||k>5.85)
  for(const k of types){
    const ox=side*(tiles.size%nx),oy=side*Math.floor(tiles.size/nx)
    tiles.set(k,[ox,oy,side,side])
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const u=clamp((i-2)/(side-5)),v=clamp((j-2)/(side-5))
      pixels[(oy+j)*width+ox+i]=k<0?255:Math.round(edge(k,u,v)*255)
    }
  }
  function locate(v){
    const rect=tiles.get(key(v.kind)),[x,y]=rect
    if(mask){
      v.shape=rect
      v.uv.clampScalar(0,1)
      return
    }
    v.uv.set((x+2.5+clamp(v.uv.x)*(side-5))/width,(y+2.5+clamp(v.uv.y)*(side-5))/height)
  }
  return {width,height,pixels,locate,mask}
}
