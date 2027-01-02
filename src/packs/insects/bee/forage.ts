import {joint,smooth,bell,hz} from '../../../shared/meadow/motion.js'
import {land,lift} from './score.js'

const defaults={land,lift}
export const contact=(t,row,{land,lift}=defaults)=>{
  // The forefeet catch the head, then the middle pair take the load.
  // At push-off the back pair follow the toes in front of them.
  const touch=land-.036*(2-row)
  return smooth(touch-.235,touch,t)*(1-smooth(lift+.029*row,lift+.147+.041*row,t))
}

// Opposite combs lead successive transfers. A small secondary pass
// finishes the other basket while the worker changes support.
export function passes(rhythm){
  const a=4.53-(rhythm-1)*.92,b=5.51-(rhythm-1)*.78
  return {a,b,near:a-.049,far:b-.048,followFar:a+.087,followNear:b+.086}
}

export function gather(f,t,pass,load){
  const first=t-pass.a,second=t-pass.b
  const a=bell((t-pass.near)*6.32),b=bell((t-pass.far)*6.35)
  const c=bell((t-pass.followFar)*6.39),d=bell((t-pass.followNear)*6.37)
  f.brushNear=a+.762*d
  f.brushFar=b+.741*c
  f.brush=Math.max(f.brushNear,f.brushFar)
  f.near=load*(.083+.656*smooth(-.153,.038,first)+.261*smooth(-.023,.166,second))
  f.far=load*(.083+.237*smooth(-.023,.171,first)+.68*smooth(-.149,.049,second))
  f.load=.5*(f.near+f.far)
}

export function foothold({land,lift}=defaults){
  const side=joint(),fore=joint(),lateral=joint()
  return (f,t,gait,settled,mass,dip)=>{
    const step=smooth(0,.154,f.walk)*(1-smooth(1.86,2,f.walk))
    const shift=f.brushNear-f.brushFar
    const sway=.098*Math.sin(gait-.39)*step-.126*shift
    f.sway=side.step(sway,354,19,mass)
    const at=Math.round(t*hz)
    if(at===Math.ceil((land-.071)*hz))fore.kick(-.91)
    if(at===Math.ceil(land*hz))lateral.kick(.61)
    if(at===Math.ceil(lift*hz))fore.kick(-.87*mass)
    const centre=.055*(1-f.walk*.5)-.021+.031*f.load
    f.slopeX=fore.step(settled*(centre+.049*dip-.027*f.feed),138,7.53,1.05)
    f.slopeZ=lateral.step(settled*(.48*f.sway-.041*(f.near-f.far)),128,7.09,1.04)
  }
}
