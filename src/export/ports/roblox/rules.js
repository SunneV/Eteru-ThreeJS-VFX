// What the forms and the API need to know before the exporter is loaded.
const drawn=new Set(['phoenix'])
// Roblox reads square flipbooks of 4 × 4 or 8 × 8 pictures, 1024 px at most.
export const SHEET=1024
export const grids=[4,8]
export const tileFor=columns=>SHEET/columns
// Effects that Roblox draws natively in 3D. All others are a flipbook.
export const isNative=(s,doc=null)=>drawn.has(s.form)&&s.main!==false&&(!doc||doc.level==='effect')
