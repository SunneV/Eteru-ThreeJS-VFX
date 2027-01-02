import {blend,held,lattice,painted,plus,smooth,strata,times} from './noise.js'

// The sun of formKit/sun.js in two pictures: its boiling face, which fills the
// square, and what seethes round its edge, which reaches WIDE radii far.
export const WIDE=2.3
export function sunFace({size,pattern,spots=1,deep,body,glow}){
  const edge=2.2/size,spun=(a,b,t)=>[a*Math.cos(t)-b*Math.sin(t),a*Math.sin(t)+b*Math.cos(t)]
  const dark=times(deep,.045),red=times(deep,.40),orange=times(blend(deep,body,.5),.72),gold=times(blend(body,glow,.3),1.02)
  const threads=(x,y,z)=>(1-Math.abs(2*strata(x,y,z)-1))**4
  return painted(size,size,(a,b)=>{
    const X=(a*2-1)*(1+edge),Y=(1-b*2)*(1+edge),r=Math.hypot(X,Y)
    if(r>1)return null
    const nz=Math.sqrt(Math.max(0,1-r*r));let [x,z]=spun(X,nz,pattern),y=Y;[x,y]=spun(x,y,.4)
    const wx=lattice(x*4.6,y*4.6,z*4.6+pattern)-.5,wy=lattice(x*4.6+1,y*4.6+7,z*4.6+pattern)-.5,wz=lattice(x*4.6+3,y*4.6+pattern,z*4.6-1)-.5
    const broad=strata(x*3.4+wx*1.2+pattern,y*3.4+wy*1.2,z*3.4+wz*1.2),web=threads(x*8.5+wx*3.2,y*8.5+wy*3.2+pattern,z*8.5+wz*3.2)
    const grain=lattice(x*34+wx*9,y*34+wy*9,z*34+wz*9+pattern)*.6+lattice(x*71-wx*12,y*71-wy*12,z*71-wz*12+pattern)*.4
    const spot=smooth(.72,.79,strata(x*2.6+wx*.35+17,y*2.6+wy*.35+pattern,z*2.6+wz*.35)+.06*spots),rim=spot*(1-spot)*4,limb=1-nz
    let heat=.17+.80*(broad-.5)+.72*web*(.3+broad)+.36*(grain-.5)-.34*spot+.34*rim
    heat=heat*(.62+.38*Math.sqrt(nz))+.40*limb**3.6*(.6+.8*web)
    let col=blend(dark,red,smooth(0,.36,heat))
    col=blend(col,orange,smooth(.32,.68,heat))
    col=blend(col,gold,smooth(.68,1.12,heat))
    return [...col,smooth(1,1-edge*1.6,r)]
  })
}
export function corona({size,pattern,rays:far=1,deep,body,glow}){
  return painted(size,size,(a,b)=>{
    const x=(a*2-1)*WIDE,y=(1-b*2)*WIDE,r=Math.hypot(x,y)
    if(r<.95||r>WIDE)return null
    const dx=x/r,dy=y/r,up=r-1,bx=lattice(dx*3.1,dy*3.1,up*2.4+pattern)-.5,by=lattice(dx*3.3+9,dy*3.3+9,up*2.1)-.5,g=.30*(.3+up)
    const sway=strata((dx+bx*g)*9.5,(dy+by*g)*9.5,up*3.6+pattern),tall=.05+.30*lattice(dx*4.5,dy*4.5,pattern*1.9)**2+.06
    const tongues=smooth(.42,.95,sway+.30*Math.exp(-up/tall*1.6)-.26*up/tall)*Math.exp(-up/tall*.7)
    const rays=strata((dx+bx*.1*up)*7.5,(dy+by*.1*up)*7.5,pattern)**2.4*Math.exp(-up*2.3/far)*(.5+.8*sway)*(.6+.4*far)
    const light=(.62*tongues+1.30*rays+.30*Math.exp(-up*9)+.07*Math.exp(-up*2.3))*smooth(.975,1.012,r)*smooth(WIDE,WIDE*.62,r)
    if(light<.004)return null
    let col=blend(times(deep,.8),blend(deep,body,.62),smooth(.10,.62,light))
    col=blend(col,blend(body,glow,.4),smooth(.62,1.4,light))
    return [...col,held(1.12*light**1.35)]
  })
}
