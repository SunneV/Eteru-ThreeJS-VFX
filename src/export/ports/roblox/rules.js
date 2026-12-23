// What the forms and the API need to know before the exporter is loaded.
const drawn=new Set(['phoenix'])
// Roblox reads square flipbooks of 4 × 4 or 8 × 8 pictures, 1024 px at most.
// Four sheets of 4 × 4 in a row show a take twice as sharp as one of 8 × 8. A
// long take gets more sheets of 8 × 8, to show at least 8 pictures a second.
export const SHEET=1024
export const grids=[4,8]
export const tileFor=columns=>SHEET/columns
export const sheetsFor=columns=>seconds=>columns===4?4:Math.min(4,Math.max(1,Math.ceil(seconds*8/64-1e-6)))
// Effects that Roblox draws natively in 3D. All others are a flipbook.
export const isNative=(s,doc=null)=>drawn.has(s.form)&&s.main!==false&&(!doc||doc.level==='effect')
