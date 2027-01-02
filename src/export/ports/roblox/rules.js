// What the forms and the API need to know before the exporter is loaded.
const drawn=new Set(['phoenix'])
// Use a stable 1024 px texture budget per emitter. OneShot spreads all
// cells over the particle's lifetime, so long takes need more sheets.
export const SHEET=1024
export const grids=[2,4,8]
export const tileFor=columns=>SHEET/columns
export const defaultGrid=seconds=>seconds<=2?2:seconds<=24?4:8

// The 2 × 2 and 4 × 4 options spend at most 64 MiB on uncompressed
// sheet pixels. The compact option can cover a long cut in 96 MiB.
// At most two particles overlap, during the handoff only.
export const sheetsFor=columns=>seconds=>{
  const count=rate=>Math.ceil(seconds*rate/(columns*columns)-1e-6)
  if(columns===2)return Math.min(16,Math.max(1,count(24)))
  if(columns===4)return Math.min(16,Math.max(4,count(20)))
  if(columns===8)return Math.min(24,Math.max(1,count(8)))
  throw Error('Unsupported Roblox flipbook grid')
}
// The legacy API path keeps the hand-authored Luau player for a full Phoenix take.
export const isNative=(s,doc=null)=>drawn.has(s.form)&&s.main!==false&&(!doc||doc.level==='effect')
