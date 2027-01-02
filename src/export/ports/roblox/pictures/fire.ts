import {blend,held,lattice,mix,painted,plus,ringed,smooth,strata,times} from './noise.js'

// A sheet of fire: `fires` in formKit/fire.js with its folds, its veins of heat
// and its lace. x from -1 to 1, y from its foot to its end, Y: where on the
// moving air it lies, which repeats after `rounds` times CELLS. `endless`: it has no end.
const CELLS=4
interface FirePalette {pattern:number,deep:number[],body:number[],glow:number[]}
function sheetOf({pattern,deep,body,glow}:FirePalette,endless,rounds=1){
  const hot=blend(body,glow,.62).map((x,k)=>x*[1.5,1.2,.9][k]),warm=times(blend(deep,body,.9),1.12)
  return (x,y,Y)=>{
    const id=7.31+pattern,z=id*1.7,X=2.4*x+id
    const bx=ringed(X*.88,Y*.75,z*.88,3*rounds)-.5,by=ringed(X*.94+8.1,Y,z*.94+2.7,4*rounds)-.5,bz=ringed(X*.68+21.4,Y*.75,z*.68+5,3*rounds)-.5
    const px=X+bx*.95,py=Y+by*.95,pz=z+bz*.95
    const lace=ringed(px*5.7+bx*3.3,py*5.75+by*3.3,pz*5.7+bz*3.3,23*rounds),fine=ringed(px*12+bx*5,py*11.5+by*5,pz*12+bz*5,46*rounds)
    const curls=.6*ringed(px*1.4,py*1.5,pz*1.4,6*rounds)+.4*ringed(px*3.1+3.7,py*3,pz*3.1+1,12*rounds)+(fine-.5)*.1
    const root=endless?0:1-smooth(0,.32,y),lean=x+(endless?.46:.32+.45*y)*(curls-.49)*.95+.11*bx
    const pillar=Math.abs(lean)*(endless?1.02:.91+.42*y),taper=endless?.50:.66+.1*Math.sin(y*5.4)-.62*y-.07*root
    const inside=taper-pillar+((curls-.49)*(endless?1.15:.95+.25*y)+bx*.22+.06*(lace-.5))*.95
    const rim=1-smooth(.018,.28,Math.abs(inside)),shreds=smooth(.47,.86,lace+.12*fine),gap=.32+.68*smooth(.16,.62,curls+.08*(fine-.5))
    const veil=Math.exp(-Math.abs(inside-.018)*9.4)*smooth(.34,.79,lace+.14*(fine-.5))
    const alpha=(smooth(-.17,.15,inside)*(.22+.58*gap)+rim*shreds*.23+veil*.16)*(1-smooth(.70,.97,Math.abs(x)))*(endless?1:(1-smooth(.7,.98,y))*smooth(0,.05,y))
    if(alpha<.004)return null
    const heat=.6+.36*inside-.44*(endless?.66:y)+.42*(curls-.5)+.2*rim+.2*shreds-.12*root+(endless?.2:.34*(1-smooth(0,.57,y)))*(1-Math.abs(x))+veil*.14-.1*(1-gap)
    let col=blend(blend(times(deep,.62),warm,smooth(.02,.72,held(heat))),hot,smooth(.66,1.06,heat))
    col=plus(plus(col,body,veil*(.32+.3*shreds)),glow,.2*Math.exp(-16*Math.abs(inside+.012))*shreds)
    return [...col,Math.min(1,alpha*1.25)]
  }
}
// It repeats from its top to its foot, so a Beam can let it stream.
export function flames({width,height,...look}:FirePalette & {width:number,height:number}){
  const sheet=sheetOf(look,true)
  return painted(width,height,(a,b)=>sheet((a*2-1)*1.04,.5,(1-b)*CELLS))
}
// A flipbook of one flame that burns on its foot, for particles. The air rises
// by whole periods, so the last picture leads to the first one.
export const FRAMES=8
export function burning({size,...look}:FirePalette & {size:number}){
  const sheet=sheetOf(look,false,2),each=size/FRAMES,pad=1.5/each
  return painted(size,size,(a,b)=>{
    const c=Math.floor(a*FRAMES),r=Math.floor(b*FRAMES),u=((a*FRAMES-c)-pad)/(1-2*pad),v=1-((b*FRAMES-r)-pad)/(1-2*pad)
    if(u<0||u>1||v<0||v>1)return null
    return sheet((u*2-1)*1.02,v,v*3.8-(r*FRAMES+c)/FRAMES**2*2*CELLS)
  },1)
}
// A flipbook of one billow of an explosion: it swells, folds, cools from gold
// to smoke and falls apart. A cloud of them is a ball of fire.
export function billow({size,pattern,deep,body,glow}){
  const soot=times(deep,.16),ember=times(blend(deep,body,.25),.8),hot=times(blend(body,glow,.42),1.12)
  return painted(size,size,(a,b)=>{
    const c=Math.floor(a*FRAMES),r=Math.floor(b*FRAMES),x=((a*FRAMES-c)*2-1)*1.04,y=((b*FRAMES-r)*2-1)*1.04,far=Math.hypot(x,y)
    if(far>=1)return null
    const t=(r*FRAMES+c)/(FRAMES**2-1),near=2.5-1.0*t,X=x*near+pattern,Y=y*near+t*.8,z=t*1.7+pattern*.7
    const wx=lattice(X*1.3,Y*1.3,z)-.5,wy=lattice(X*1.3+7,Y*1.3+3,z)-.5,n=strata(X+wx*1.5,Y+wy*1.5,z),fold=1-Math.abs(2*strata(X*1.7+wy*2.2,Y*1.7-wx*2.2,z+9,3)-1)
    const body0=1-far*1.12,mass=1.5*body0+2.1*(n-.5)+.3*(fold-.7)-.02-1.05*t**1.7
    if(mass<=0)return null
    const heat=.72-.70*t+1.6*(n-.5)+.9*(fold-.74)+.18*body0
    let col=blend(soot,ember,smooth(.02,.40,heat))
    col=blend(col,times(body,1.05),smooth(.34,.70,heat))
    col=blend(col,hot,smooth(.66,1.12,heat))
    return [...col,smooth(0,.42,mass)*(1-.35*t)*smooth(1,.8,far)]
  },1)
}
// A thread of light with a soft flesh and finer threads in it, for lines,
// ribbons and rays. It repeats along its length like the fire.
export function streak({width,height,pattern,body,glow}){
  return painted(width,height,(a,b)=>{
    const x=a*2-1,Y=(1-b)*8,sway=(ringed(pattern,Y,1.5,8)-.5)*.16,d=x-sway
    const threads=ringed(d*7+pattern,Y*.5,4.2,4)*.6+ringed(d*15,Y,pattern,8)*.4,core=Math.exp(-((d/.13)**2)),flesh=Math.exp(-((d/.42)**2))
    const light=core+flesh*(.18+.62*smooth(.38,.75,threads))
    const edge=smooth(1,.72,Math.abs(x))
    return [...blend(times(body,1.05),times(glow,1.1),held(light*.8)),held(light)*edge]
  })
}
// A soft light with a hot middle, for flashes and for what fire throws on the
// ground.
export function glare({size,deep,body,glow}){
  const far=blend(deep,body,.35)
  return painted(size,size,(a,b)=>{
    const r=Math.hypot(a*2-1,b*2-1)
    if(r>=1)return null
    const light=.62*Math.exp(-r*r*5.5)+.38*Math.exp(-r*r*26),fade=smooth(1,.55,r)
    return [...blend(blend(far,body,smooth(.05,.35,light)),times(glow,1.15),smooth(.42,.95,light)),light*fade]
  })
}
