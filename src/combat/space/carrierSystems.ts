import {pair} from './swept.js'
import {plating} from './plating.js'
import {lights,strip} from './signalGlass.js'

const voidSteel='#0b131e',coal='#192634',slate='#344452',metal='#536877'
const ridge='#7d919b',brass='#a86c3b',blue='#71bde6',amber='#efaa57',glass='#b1e6f4'

// The flight director looks aft over both launch tracks. The old island
// supports a cantilevered observation gallery with a separate signal mast.
function tower(d,small,guide){
  d.loft(coal,[-4.614,1.708,2.44,.117,.447],[-3.867,1.771,2.578,.279,.674],
    [-3.033,1.612,2.826,.217,.608],[-2.462,1.391,3.012,.042,.244])
  d.loft(metal,[-4.731,1.852,2.436,.032,.513],[-3.861,1.996,2.596,.087,.669],
    [-3.237,1.869,2.781,.073,.593],[-2.596,1.486,3.003,.039,.266])
  lights(d,glass,[-4.617,1.736,2.053],[-4.617,1.736,2.864],[0,.057,0],small?4:9)
  strip(d,amber,[-4.624,1.664,2.111],[-4.624,1.664,2.804],[0,.024,0])
  if(small)return
  const {flank}=plating(d,1)
  flank(slate,2.846,.108,[-3.855,1.914],[-3.552,1.929],[-3.893,2.392],[-3.991,2.415])
  flank(ridge,2.773,.061,[-4.209,1.952],[-4.045,1.986],[-4.191,2.327],[-4.239,2.327])
  strip(d,blue,[-4.639,1.773,2.874],[-3.843,1.897,3.262],[0,.042,0])
  lights(d,amber,[-4.599,1.713,2.903],[-3.852,1.804,3.268],[0,.025,0],6)
  d.lights.panel(amber,-3.929,2.413,2.899,.051,.041,.092)
  guide(2.31)
}

// Wide gantry portals mark the beginning of each catapult. The mechanical
// sleds travel down their rails, short of the separate live fighter exits.
function portals(d,small,s,guide){
  const {flank,deck}=plating(d,s)
  for(const k of pair){
    const z=1.66+.495*k
    flank(coal,z-.075,.15,[-2.995,.27],[-2.109,.249],[-2.324,1.09],[-2.59,1.247])
    flank(metal,z+.082*k,.052*k,[-2.948,.291],[-2.736,.333],[-2.362,1.004],[-2.563,1.154])
    strip(d,blue,[-2.995,.306,z*s],[-2.613,1.183,z*s],[0,0,.074*s])
    guide(s*.4,.91)
  }
  deck(slate,[.8,-.143],.113,[-2.869,1.167],[-2.517,1.021],[-2.182,1.144],
    [-2.129,2.123],[-2.574,2.282],[-2.913,2.131])
  for(const k of pair){
    const outside=1.66+k*.485,inside=1.66+k*.194
    d.plate(slate,[.186,0,0],[-2.722,1.183,s*outside],[-2.722,.821,s*outside],
      [-2.722,1.125,s*inside],[-2.722,1.197,s*inside])
  }
  d.loft(voidSteel,[-2.629,.36,s*1.66,.196,.48],[-2.313,.569,s*1.66,.325,.431])
  strip(d,amber,[-2.631,.523,1.367*s],[-2.631,.523,1.961*s],[0,.028,0])
  lights(d,amber,[-2.907,1.24,1.22*s],[-2.907,1.24,2.116*s],[0,.045,0],small?4:8,guide,s*.4)
  if(small)return
  deck(voidSteel,[.921,-.143],.027,[-2.826,1.341],[-2.27,1.222],[-2.255,1.978],[-2.842,2.062])
  for(let i=0;i<5;i++){
    const z=1.312+i*.14
    deck(i===0?brass:metal,[.947,-.143],.047,[-2.851,z+.072],[-2.269,z],[-2.29,z+.077],[-2.842,z+.165])
  }
}

// Recessed spine and swept armor form a chevron above the main engines.
// The aft gun is above this spine and sees past each armored fairing.
function recovery(d,small,s,guide){
  const {deck,skin}=plating(d,s)
  skin(coal,[-6.437,.189,.244,.157,.109],[-5.749,.457,.36,.158,.184],
    [-4.513,.664,.412,.153,.254],[-3.957,.694,.417,.108,.223])
  deck(voidSteel,[1.507,.174],.046,[-6.236,.023],[-4.323,.023],[-4.182,.215],[-6.146,.21])
  skin(slate,[-6.526,.29,.315,.049,.097],[-5.829,.558,.439,.128,.145],
    [-4.81,.715,.475,.089,.133],[-4.144,.785,.369,.047,.118])
  lights(d,'#5295b7',[-6.221,.482,.082*s],[-4.338,.809,.111*s],[0,.01,.036*s],small?5:15,guide,s*.317)
  deck(coal,[1.506,.155],.05,[-5.449,1.182],[-4.725,.984],[-3.597,2.404],[-4.101,2.621])
  strip(d,amber,[-5.427,.724,1.256*s],[-4.113,.926,2.636*s],[.063,0,0])
  if(small)return
  for(let i=0;i<6;i++){
    const x=-5.209+i*.177,z=1.169+i*.184
    deck(i===1?brass:metal,[1.56,.155],.057,[x-.113,z+.164],[x,z],[x+.293,z+.151],[x+.172,z+.406])
  }
  // The split, dark cap on each primary exposes the heat sink beneath it.
  for(let i=0;i<3;i++){
    const x=-6.581+i*.165
    deck(i===2?ridge:coal,[1.423,.159],.115,[x,.445],[x+.095,.387],[x+.322,1.134],[x+.19,1.12])
  }
}

// The axial operations room sits between the two hangar gates. The aft
// battery swivels on a separate section behind the sloped viewing glass.
function operations(d,small,guide){
  d.loft(voidSteel,[-3.109,.824,0,.142,.439],[-2.793,1.019,0,.204,.509],
    [-2.004,.963,0,.131,.476],[-.926,.806,0,.059,.257])
  d.loft(metal,[-3.075,1.041,0,.031,.432],[-2.728,1.213,0,.076,.536],
    [-2.328,1.172,0,.063,.425],[-1.126,.921,0,.043,.203])
  for(const s of pair){
    const {deck,flank}=plating(d,s)
    lights(d,amber,[-3.112,.917,.028*s],[-3.112,.917,.399*s],[0,.032,0],4)
    strip(d,blue,[-2.759,1.099,.515*s],[-1.964,1.043,.479*s],[0,.043,0])
    flank(slate,[.451,-.026],.107,[-3.193,.822],[-2.578,.841],[-2.276,1.157],[-2.824,1.201])
    if(small)continue
    for(let i=0;i<5;i++){
      const x=-2.911+.196*i,y=1.311-i*.021
      deck(i===3?brass:slate,y,-.132,[x,.032],[x+.154,.027],[x+.32,.318],[x+.186,.355])
    }
    lights(d,glass,[-5.991,.526,.349*s],[-4.478,.792,.408*s],[0,.014,.025*s],7,guide)
    deck(coal,[1.252,.132],-.311,[-4.71,2.571],[-3.63,2.791],[-3.016,3.682],[-3.67,3.579])
    for(let i=0;i<5;i++){
      const x=-4.384+i*.161,z=2.68+i*.164
      deck(i===1?brass:metal,[1.247,.132],.068,[x-.138,z],[x+.413,z+.068],[x+.54,z+.167],[x-.01,z+.102])
    }
    strip(d,blue,[-4.589,.657,2.619*s],[-3.641,.783,3.531*s],[.064,.006,0])
  }
}

export function carrierSystems(d,small,guide){
  operations(d,small,guide)
  tower(d,small,guide)
  for(const s of pair){
    portals(d,small,s,guide)
    recovery(d,small,s,guide)
  }
}
