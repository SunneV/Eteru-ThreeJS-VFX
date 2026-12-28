export {stream} from '../core/rng.js'

export const sat=x=>Math.min(1,Math.max(0,x))
export function smooth(x){
  const u=sat(x)
  return u*u*(3-2*u)
}
export const mix=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u)

export const angular=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
