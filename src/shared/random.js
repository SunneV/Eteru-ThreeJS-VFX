// Seeded uniform numbers in [0, 1): the LCG every renderer may share, so a
// new pack draws the same stream from the same seed without its own copy.
export function generator(seed){
  let s=seed>>>0
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
