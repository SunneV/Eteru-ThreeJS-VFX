import {lcg} from '../core/rng.js'

export const sat=x=>Math.min(1,Math.max(0,x))
export function smooth(x){
  const u=sat(x)
  return u*u*(3-2*u)
}
export const mix=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u)

// Independent channels keep incidental draws from changing later poses.
export function stream(seed,id){
  let x=(seed^Math.imul(id+1,0x9e3779b1))>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return lcg((x^(x>>>16))>>>0)
}

export const angular=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
