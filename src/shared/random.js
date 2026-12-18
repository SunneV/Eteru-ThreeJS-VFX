// Seeded uniform numbers in [0, 1): the LCG every renderer may share, so a
// new pack draws the same stream from the same seed without its own copy.
export function generator(seed){
  let s=seed>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
export function jumpGenerator(seed,squarings){
  let mult=1664525,offset=1013904223
  for(let i=0;i<squarings;i++){
    offset=Math.imul(mult+1,offset)
    mult=Math.imul(mult,mult)
  }
  return generator((Math.imul(mult,seed>>>0)+offset)>>>0)
}
