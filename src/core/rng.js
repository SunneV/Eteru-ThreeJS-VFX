// Deterministic 32-bit LCG (Numerical Recipes constants) shared across all
// renderers and tools. Every stream derived from the same seed is identical.
export function lcg(seed){
  let s=seed>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
export const generator=lcg

export function jumpGenerator(seed,squarings){
  let mult=1664525,offset=1013904223
  for(let i=0;i<squarings;i++){
    offset=Math.imul(mult+1,offset)
    mult=Math.imul(mult,mult)
  }
  return lcg((Math.imul(mult,seed>>>0)+offset)>>>0)
}

export function lcgBytes(seed){
  let s=seed>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)>>>24)
}

export function lcgUint32(seed){
  let s=seed>>>0
  return ()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)
}

export function lcgStep(seed){
  return (Math.imul(seed,1664525)+1013904223)|0
}
