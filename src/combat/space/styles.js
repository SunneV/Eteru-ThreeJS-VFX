// A style is everything the ships of one yard share. A hull names its style
// and code reads the row, never the name of a ship.
//   name    of the yard, translated as fleet_<key>
//   paint   color of the style in the interface
//   jet     color of the drive, `flame` its kind
//   finish  surface shader: a key of `finishes`, or a skin the hulls bring along
//   bare    guns are openings of the hull itself, without a carriage
//   glow    gain of the running lights, unrest of their light, core of a nozzle
//   cabin   color and share of the lit windows on the flanks
//   livery  new colors for hulls drawn in bare metal, see `dress`
export const styles={
  steel:{name:'Vanguard',paint:'#6d9fe8',jet:'#5c9dff',flame:'ion',finish:'lacquer',
    glow:{gain:3.3,unrest:0,core:[.75,.92,1]},cabin:{color:'#ffe2ae',share:.5},
    livery:{void:'#0b1530',dark:'#1a3266',mid:'#b9c5d3',light:'#e4e9ec',warm:'#c81f2c',cold:'#2b63c9'}},
  solar:{name:'Solari',paint:'#ecd29a',jet:'#8fc4ff',flame:'halo',finish:'porcelain',bare:true,
    glow:{gain:3,unrest:0,core:[.8,.9,1]},cabin:{color:'#ffc36b',share:.62}},
  forge:{name:'Ironclad',paint:'#e0762a',jet:'#ff7a1f',flame:'furnace',finish:'iron',
    glow:{gain:3.1,unrest:1,core:[1,.72,.38]},cabin:{color:'#ff9a3c',share:.3}},
  living:{name:'Brood',paint:'#c65bd8',jet:'#c65bd8',flame:'spore',finish:'living',bare:true,
    glow:{gain:2.35,unrest:0,core:[.75,.92,1]}},
  prism:{name:'Prism',paint:'#8fd8ff',jet:'#8fd8ff',flame:'ribbon',finish:'prism',bare:true,
    glow:{gain:2.35,unrest:0,core:[.75,.92,1]}}
}

// Bare hulls are drawn in greys with a few warm and cold accents. Their
// lightness decides which part of the livery a plate belongs to.
export function dress(livery){
  const seen=new Map()
  return hex=>{
    if(seen.has(hex))return seen.get(hex)
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    const high=Math.max(r,g,b),low=Math.min(r,g,b),light=(high+low)/2,rich=(high-low)/high
    const key=rich>.38&&r>b*1.18?'warm':rich>.38&&high>.3&&(g>r*1.4||r>g*1.12)?'cold':
      light<.13?'void':light<.255?'dark':light<.29?'mid':'light'
    seen.set(hex,livery[key])
    return livery[key]
  }
}
