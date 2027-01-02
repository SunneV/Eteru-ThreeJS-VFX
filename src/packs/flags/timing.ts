// Moments of a flag in seconds: sparks gather and climb, the first blow, the
// flag stands, the second blow opens it, the last ember. Metres of the flag.
export const SHOW={climb:.42,blow:1.35,stands:2.5,rip:6.2,last:8.8}
// The same show for a flag that breaks at another moment: `free` in seconds. All
// that comes after the second blow moves with it, and the wind keeps its pace.
export const showOf=recipe=>{
  const rip=Math.max(SHOW.stands+.5,recipe.free??SHOW.rip)
  return rip===SHOW.rip?SHOW:{...SHOW,rip,last:+(rip+SHOW.last-SHOW.rip).toFixed(4)}
}
export const LONG=9.4,TALL=5.66,MIDDLE=5.2,STAFF=-4.45
