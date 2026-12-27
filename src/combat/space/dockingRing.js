import {sweep} from './swept.js'

// The two counter-rotating flywheels sit in matching wells, directly
// above and below the same core. Each fixed stator is part of the armor.
export const reactorX=-2.1
export const outerRace=1.38
export const innerRace=.89
export const raceHeight=1.18

const shell='#1d2b37',titanium='#61717b',carbon='#0e1b25'

export function dockingRing(d,small){
  const n=small?12:24,step=2*Math.PI/n
  function cylinder(batch,color,y,h,r,tip){
    const row=(v,w)=>[reactorX,v,0,w,w]
    sweep(batch,color,[row(y,r),row(y+h,tip)],{sides:n,up:[1,0,0]})
  }
  for(const s of [-1,1]){
    cylinder(d,carbon,.71*s,.41*s,1.52,1.45)
    cylinder(d,shell,1.07*s,.24*s,.55,.44)
    cylinder(d.lights,'#48a2c6',1.22*s,.1*s,.481,.442)
    cylinder(d,carbon,1.31*s,.075*s,.374,.284)
    cylinder(d.lights,'#b4e8fb',1.36*s,.03*s,.224,.186)
    for(let i=0;i<n;i++){
      const anchor=i%(n/4)===0
      const pt=(r,u,h)=>[reactorX+r*Math.cos((i+u)*step),s*h,r*Math.sin((i+u)*step)]
      const lip=(batch,c,r,w,h,t,a,b)=>batch.plate(c,[0,s*t,0],pt(r,a,h),pt(r+w,a,h),pt(r+w,b,h),pt(r,b,h))
      lip(d,anchor?titanium:shell,1.46,anchor?.27:.12,.86,anchor?.48:.35,.023,.977)
      if(!small){
        lip(d,'#40505f',1.472,.082,1.19,.06,.142,.91)
        if(anchor)lip(d.lights,'#f1ae63',1.49,.137,1.33,.019,.34,.66)
      }
    }
  }
}
