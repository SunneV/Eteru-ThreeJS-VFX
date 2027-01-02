// A battery keeps its optical tooling when its ordnance is borrowed from
// the pool. The alternate colour is the armor-cutting half of a tandem.
function forge(ink,hue,width,spread,scale,impulse,variant=1,second=null){
  return {ink,hue,width,spread,scale,impulse,variant,second}
}

// Impact vectors use the studio's spin, return, normal thrust and warp.
// Flight times, launch points and the actual number of impacts are not
// properties of the finish. They come from the gun and the combat clock.
const styles={
  flicker:forge(0x224890,0x68edff,1.35,1.24,.98,[1.6,.32,.6,.11],1,0xffa45c),
  lark:forge(0x057369,0x70ffe3,1.25,1.6,.95,[-.34,0,-1.34,.04]),
  stiletto:forge(0x286295,0xa4e4ff,1.43,.77,1.05,[0,0,-2.36,.018]),
  nimbus:forge(0x4325ad,0xb99aff,1.4,1.09,1.03,[-2.8,.87,.21,.23]),
  ember:forge(0x91100b,0xff7131,1.21,.84,.99,[.54,.02,1.43,.25]),

  sextant:forge(0x084f95,0x53dcff,1.38,.83,.97,[2.1,.24,.89,.09],1,0xffbd76),
  auger:forge(0xa63614,0xffb358,1,.87,1.07,[3.2,.19,-1.77,.16]),
  stratus:forge(0x124fa3,0x62d7ff,1,.86,.92,[1.98,.83,.47,.128]),
  gale:forge(0x2353a3,0x78edff,1.35,1.09,1,[.42,0,1.36,.27]),
  borer:forge(0xb3340f,0xffaf54,1.08,.71,1,[.13,0,-2.31,.07]),

  quasar:forge(0x046979,0x4effd8,1.06,1.06,1,[-1.88,.8,.42,.18]),
  typhon:forge(0x92280c,0xff9641,1.03,.82,.96,[.55,0,-1.87,.14]),
  prism:forge(0x601dbc,0xc799ff,1.33,1.16,.94,[-1.31,.54,.74,.15],2,0xff76ad),
  fault:forge(0x982718,0xff8549,1.52,1,1.08,[.21,.08,1.77,.32],2),
  scythe:forge(0x2f7021,0xc2ff75,1,.88,.92,[-.46,.14,-1.09,.21],2),

  magnetar:forge(0x4814a7,0xb172ff,1.07,.91,.94,[3.08,.96,-.73,.14],2),
  halation:forge(0x126b6f,0x75ffed,1.03,.92,.99,[-2.27,.91,.38,.06],1,0xff8395),
  zenith:forge(0xcc580a,0xffd996,1.24,.91,1,[2.4,.1,-2.34,.08]),
  calyx:forge(0x9b1641,0xff634e,1.29,.83,1.12,[1.95,.11,-2.42,.19],2),
  maelstrom:forge(0x0d7880,0x41ffd1,1.17,.87,.94,[-2.97,.28,1.48,.28],2)
}

export const fireStyle=model=>styles[model]
