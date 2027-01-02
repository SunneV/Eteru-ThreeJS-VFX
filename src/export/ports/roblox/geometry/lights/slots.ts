import {corona} from '../particles.js'
import {distribute} from './budget.js'

import {bindPool} from '../pool.js'

function activeAt(a,i){
  if(i>=a.active)return false
  const {world:w,colors:c}=a
  const k=4*(a.offset+9*i)
  if(!w[k+19]||!Number.isFinite(w[k+16]+w[k+17]+w[k+18]))return false
  let lit=false,area=false
  for(let j=k;j<k+36;j+=4){
    if(!w[j+3]||!Number.isFinite(w[j]+w[j+1]+w[j+2]))continue
    const level=Math.max(c[j],c[j+1],c[j+2])*c[j+3]
    if(Number.isFinite(level)&&(level>.003||!a.additive&&c[j+3]>.01))lit=true
    if(Math.abs(w[j]-w[k+16])+Math.abs(w[j+1]-w[k+17])+Math.abs(w[j+2]-w[k+18])>1e-5)area=true
    if(lit&&area)return true
  }
  return false
}

// Append groups only after all other surfaces have their actual sizes.
// The unchanged gather() already skips IDs >= a.active; a.count is the sentinel.
export function attachLights(rows,remaining,{layers,append,core,spark}){
  const plans=distribute(rows.filter(a=>a.track),remaining),work=[]
  for(const p of plans){
    if(!p.n)continue
    const {a,chosen,cores}=p
    // Dedicated emitters keep their identity throughout the take. A small
    // unrelated speck must not occupy the head when the hit begins.
    if(cores){
      const analytic=a.material.fragmentShader?.includes('float corona=exp(-abs(edge)')&&
        a.geometry.attributes.info?.itemSize===4
      append(a,chosen.slice(0,cores),analytic?corona:core,true)
    }
    if(cores===chosen.length)continue
    const start=layers.length
    append(a,chosen.slice(cores),spark,true)
    const pool=cores?p.ids.slice(cores):p.ids
    work.push(bindPool(a,pool,layers.slice(start),i=>activeAt(a,i),!cores))
  }
  // Run once after a fresh src.read(), immediately before gather().
  return ()=>{for(const update of work)update()}
}
