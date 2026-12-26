import {classes} from './classes.js'

// The belt streams past the firing line along -Z. At each crossing a pilot
// chooses the opposite face of a boulder. The same schedule places the rocks.
export const beltSpeed=8.6
export const crossings=[.215,.512,.821]
export function crestTime(unit,pass){
  return crossings[pass]+(unit.left?-.022:.022)+.009*unit.index
}
export function dodgeHeight(unit,pass){
  const radius=Math.max(...classes[unit.key].radii)
  const side=((unit.left?0:1)+pass)%2?1:-1
  return side*(radius+3.46)
}
export function dodge(plan,unit,t){
  const u=(t-plan.entry)/(plan.duration-plan.entry)
  let rise=0
  for(let i=0;i<crossings.length;i++){
    const x=(u-crestTime(unit,i))/.162
    if(Math.abs(x)<1)rise+=dodgeHeight(unit,i)*(1-x*x)**3
  }
  return rise
}
