// A style is everything the ships of one yard share. A hull names its style
// and code reads the row, never the name of a ship.
//   name    of the yard, translated as fleet_<key>
//   paint   color of the style in the interface
//   jet     color of the drive, `flame` its kind
//   finish  surface shader: a key of `finishes`, or a skin the hulls bring along
//   bare    guns are openings of the hull itself, without a carriage
//   glow    gain of the running lights, unrest of their light, core of a nozzle
//   cabin   color and share of the lit windows on the flanks
export const styles={
  steel:{name:'Vanguard',paint:'#7795b1',jet:'#69b8ff',flame:'ion',finish:'titanium',
    glow:{gain:2.08,unrest:0,core:[.75,.92,1]},cabin:{color:'#ffdb9a',share:.36}},
  solar:{name:'Solari',paint:'#ecd29a',jet:'#8fc4ff',flame:'halo',finish:'porcelain',bare:true,
    glow:{gain:3,unrest:0,core:[.8,.9,1]},cabin:{color:'#ffc36b',share:.62}},
  forge:{name:'Ironclad',paint:'#e0762a',jet:'#ff7a1f',flame:'furnace',finish:'iron',
    glow:{gain:3.1,unrest:1,core:[1,.72,.38]},cabin:{color:'#ff9a3c',share:.3}},
  living:{name:'Brood',paint:'#b57954',jet:'#dc9358',flame:'spore',finish:'living',bare:true,
    glow:{gain:2.35,unrest:0,core:[1,.71,.37]}},
  prism:{name:'Prism',paint:'#8fd8ff',jet:'#8fd8ff',flame:'ribbon',finish:'prism',bare:true,
    glow:{gain:2.35,unrest:0,core:[.75,.92,1]}}
}
