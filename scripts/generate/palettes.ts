// Elemental palettes + perceptual OKLab distance helpers for the Step 9 generator.
export const ELEMENT_PALETTES={
  Fire:[
    ['#2b0908','#ff5c14','#fff2aa'],
    ['#3d0c06','#ff8822','#fff8cf'],
    ['#1e0a10','#ff3d1f','#ffd27d'],
    ['#330e04','#e84b18','#ffe89a']
  ],
  Ice:[
    ['#0b1d3a','#3ac8ff','#eefbff'],
    ['#102a46','#6fe2ff','#ffffff'],
    ['#0c1632','#2b96f0','#d4f6ff'],
    ['#142448','#80e0ff','#f2fcff']
  ],
  Arcane:[
    ['#190c36','#7d4dff','#f5d6ff'],
    ['#120e3a','#45b4ff','#ffebff'],
    ['#240c3c','#ba52ff','#fff0d2'],
    ['#161242','#6c7eff','#e8f4ff']
  ],
  Nature:[
    ['#09261b','#2ce084','#efffb8'],
    ['#0c2a1e','#52d66b','#fff2c2'],
    ['#122416','#85d942','#f6ffd4'],
    ['#072924','#24c89a','#d8fff0']
  ],
  Light:[
    ['#2c2008','#ffd24c','#ffffff'],
    ['#241c10','#ffe27a','#fffef2'],
    ['#1c2234','#ffdf80','#ffffff'],
    ['#30240c','#f7be38','#fff7d6']
  ],
  Shadow:[
    ['#12081e','#7c2ae8','#f2c4ff'],
    ['#0c0816','#9e2458','#ffd0e6'],
    ['#0a0a18','#5a36c8','#d6c8ff'],
    ['#180614','#c82848','#ffc2d4']
  ],
  Earth:[
    ['#24160c','#cc6d24','#ffe09e'],
    ['#1c1812','#b08a42','#fff0c4'],
    ['#22120a','#e65218','#ffcf88']
  ],
  Air:[
    ['#10282c','#4ae8d8','#efffff'],
    ['#142434','#78d6ff','#f2fbff'],
    ['#0e2624','#66f2c8','#f0fff8']
  ],
  Storm:[
    ['#161238','#5288ff','#eef8ff'],
    ['#1c0c38','#9e50ff','#f6ecff'],
    ['#0e1d3a','#2cc2ff','#ffffff']
  ],
  Water:[
    ['#08203e','#28a6ff','#e8fbff'],
    ['#0a2838','#28d2d8','#ebffff'],
    ['#0e1d44','#468eff','#e6f7ff']
  ]
}
export const ELEMENTS=Object.keys(ELEMENT_PALETTES)

function hexToRgb(hex):[number,number,number]{
  const m=/^#?([0-9a-f]{6})$/i.exec(String(hex||''))
  if(!m)return [0.5,0.5,0.5]
  const n=parseInt(m[1],16)
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]
}
const linearize=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4

export function rgbToOklab([r,g,b]){
  const R=linearize(r),G=linearize(g),B=linearize(b)
  const l=Math.cbrt(0.4122214708*R+0.5363325363*G+0.0514459929*B)
  const m=Math.cbrt(0.2119034982*R+0.6806995451*G+0.1073969566*B)
  const s=Math.cbrt(0.0883024619*R+0.2817188376*G+0.6299787005*B)
  return [
    0.2104542553*l+0.7936177850*m-0.0040720468*s,
    1.9779984951*l-2.4285922050*m+0.4505937099*s,
    0.0259040371*l+0.7827717662*m-0.8086757660*s
  ]
}

export function hexToOklab(hex){
  return rgbToOklab(hexToRgb(hex))
}

export function paletteDistance(a,b){
  if(!Array.isArray(a)||!Array.isArray(b))return 1
  let sum=0
  for(let i=0;i<3;i++){
    const la=hexToOklab(a[i]||'#888888'),lb=hexToOklab(b[i]||'#888888')
    const w=i===1?1.3:0.85
    const d=Math.hypot(la[0]-lb[0],la[1]-lb[1],la[2]-lb[2])
    sum+=d*w
  }
  return sum/3
}

export function pickPalette(element,rng){
  const list=ELEMENT_PALETTES[element]||ELEMENT_PALETTES.Arcane
  return [...list[Math.floor(rng()*list.length)]]
}
