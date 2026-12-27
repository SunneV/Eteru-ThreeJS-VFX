import {yard,pair} from './swept.js'
import {launchGuides} from './fittings.js'
import {deckLamp,lights,strip} from './signalGlass.js'
import {plating} from './plating.js'

const keel='#101925',deck='#263846',steel='#4b6273',pearl='#8d999a'
const bronze='#956044',glass='#112432',ice='#56acbf',amber='#ce884d'

export const scanner=[-1.842,.728,.343]

// The sapphire beacon lies on the vertical slew axis. The drive spindle
// fits in the narrow gap between the two independent optical tracks.
function lens(d,guide){
  const [x,y]=scanner
  const rim=(height,r)=>Array.from({length:8},(_,i)=>[
    x+r*Math.sin(i*Math.PI/4),y+height,r*Math.cos(i*Math.PI/4)
  ])
  d.plate(steel,[0,1.055,0],[x-.014,.189,-.014],[x+.014,.189,-.014],
    [x+.014,.189,.014],[x-.014,.189,.014])
  for(const s of pair){
    d.plate(deck,[0,s*.044,0],...rim(.075*s,.108))
    d.plate(bronze,[0,s*.031,0],...rim(.121*s,.061))
  }
  d.lights.plate(ice,[0,.15,0],...rim(-.075,.093))
  guide(1.34)
  d.plate(steel,[0,.037,0],...rim(-.014,.102))
}

// A pair of forked uprights frame the moving optics from the helm.
// Their shared backing is the rangefinder's climate-controlled dark bay.
function fork(d,s,small,guide){
  const {flank,deck:plate}=plating(d,s)
  const arm=[.083,-.066]
  flank(deck,arm,.088,[-2.973,.168],[-2.49,.198],[-2.332,.912],[-2.441,.849])
  flank(steel,arm,.085,[-2.441,.849],[-2.332,.912],[-1.827,1.238],[-1.992,1.227])
  const p=(x,y)=>[x,y,s*(.092-.066*x)]
  lights(d,amber,p(-2.906,.263),p(-2.464,.832),[0,0,.044*s],9,guide)
  // Narrow upper clevis closes around the fixed bearing, well above the rings.
  flank(bronze,.01,.309,[-2.139,1.192],[-1.84,1.144],[-1.624,1.26],[-1.942,1.331])
  flank(keel,.039,.249,[-2.131,1.203],[-1.979,1.218],[-1.919,1.301],[-2.004,1.302])
  lights(d,ice,[-2.106,1.229,.042*s],[-2.106,1.229,.276*s],[.051,.039,0],5)
  flank(steel,.04,.259,[-2.044,1.297],[-1.77,1.24],[-1.568,1.31],[-1.943,1.37])
  plate(steel,[.894,.182],-.122,[-3.208,.024],[-2.532,.057],[-2.694,.356],[-3.125,.312])
  plate(glass,[.899,.182],-.056,[-3.122,.053],[-2.611,.069],[-2.738,.299],[-3.084,.271])
  if(small)return
  flank(steel,[.153,-.066],.038,[-2.873,.261],[-2.61,.232],[-2.362,.701],[-2.425,.789])
  flank(bronze,[.168,-.066],.046,[-2.774,.304],[-2.699,.316],[-2.441,.681],[-2.515,.668])
  for(let i=0;i<4;i++){
    const x=-3.124+.097*i
    plate(i===0?bronze:keel,[.931,.182],-.048,[x,.096],[x+.039,.077],[x+.102,.244],[x+.049,.234])
  }
}

// A hollow dorsal rangefinder. Its leading edge carries the sensor,
// while the swept return closes around an unobstructed line of sight.
function observatory(d,b,small){
  const arch=[[-2.151,1.369,0,.018,.023],[-1.692,1.297,0,.079,.087],
    [-1.187,.99,0,.117,.127],[-.562,.529,0,.154,.212],[.372,.198,0,.089,.224],[.857,.158,0,.034,.1]]
  b.body(steel,arch,8,2,.76)
  b.body(pearl,arch.slice(0,5).map(([x,y,z,h,w])=>[x,y+h*.78,z,h*.39,w*.8]),6,1)
  b.body(glass,[[-1.748,.19,0,.066,.132],[-1.271,.351,0,.112,.29],
    [-.827,.388,0,.125,.301],[.049,.276,0,.101,.224],[.48,.2,0,.035,.15]],9,1,.6)
  if(small)return
  b.body(steel,[[-1.484,.329,0,.021,.194],[-1.21,.467,0,.047,.319],
    [-.678,.483,0,.033,.246],[-.205,.34,0,.031,.13]],8,1,.64)
  for(const s of pair){
    lights(d,ice,[-1.402,.348,s*.328],[-.65,.373,s*.309],[0,.032,0],7)
  }
}

// Long perforated spurs spread each engine's thrust into the outer hoop.
// The underside stays clear of the belly gun and its aft depression arc.
function spur(d,s,small){
  const {deck:plate,flank}=plating(d,s)
  plate(steel,[.603,.198],-.078,[-2.871,1.049],[-2.565,.833],[-1.687,1.46],[-2.218,1.394])
  plate(keel,[.617,.198],-.068,[-2.817,1.039],[-2.53,.929],[-1.905,1.374],[-2.282,1.303])
  plate(deck,[.05,.02],-.137,[-2.448,1.312],[-1.767,1.116],[-.637,1.721],[-1.547,1.672])
  plate(steel,[.056,.02],-.054,[-2.362,1.289],[-1.821,1.16],[-1.083,1.578],[-1.652,1.543])
  flank(steel,[.356,-.312],.097,[-2.907,-.213],[-2.115,-.224],[-2.316,.023],[-2.788,.016])
  strip(d,ice,[-2.849,-.169,s*1.345],[-2.285,-.168,s*1.169],[.047,.042,-s*.014])
  if(small)return
  // A staggered double row of turbine louvers straddles the curved elbow.
  for(let i=0;i<4;i++){
    const x=-2.708+.139*i,z=1.049+.062*i
    plate(i===0?bronze:steel,[.65,.198],-.05,[x,z],[x+.035,z-.033],[x+.173,z+.089],[x+.118,z+.117])
  }
  flank(keel,[.409,-.312],.082,[-2.874,-.111],[-2.123,-.144],[-2.352,.011],[-2.74,.01])
  lights(d,amber,[-2.768,-.077,s*1.357],[-2.286,-.089,s*1.207],[.009,.029,0],5)
  plate(bronze,[-.06,.049],-.086,[-2.69,.359],[-2.485,.29],[-1.986,1.283],[-2.157,1.276])
  plate(deck,[-.039,.049],-.053,[-2.618,.382],[-2.504,.375],[-2.089,1.202],[-2.144,1.152])
  lights(d,ice,[-2.539,-.155,s*.408],[-2.14,-.132,s*1.093],[-.032,0,s*.029],8)
}

function outrigger(d,b,small,s){
  const row=(...path)=>path.map(([x,y,z,h,w])=>[x,y,z*s,h,w])
  // A curving load path around the drive inlet meets the gun at the
  // broadest point of the bow, 0.618 of the distance from the stern.
  const spar=row([-2.811,-.214,1.072,.176,.193],[-2.361,-.167,1.209,.208,.228],
    [-1.447,-.234,1.655,.153,.178],[-.505,-.184,1.811,.093,.131],
    [.294,-.093,1.581,.085,.133],[.952,.061,1.04,.119,.136],[1.389,.118,.537,.056,.091])
  b.body(deck,spar,7,2,.64)
  b.body(steel,spar.map(([x,y,z,h,w])=>[x,y+h*.87,z,h*.391,w*.83]),6,1,.7)
  b.body(keel,row([-2.561,.067,.164,.151,.117],[-2.321,-.079,.716,.11,.123],
    [-2.129,-.208,1.303,.092,.166]),7)
  b.jet(-2.983,-.217,1.074*s,.174)
  // The barrel races share a forged shoulder. The inner aperture stays
  // open all the way from the axial emitter to the two knife tips.
  b.body(steel,row([-.486,.019,.212,.118,.105],[.134,.003,.417,.235,.205],
    [.652,.015,.554,.355,.235],[1.066,.054,.554,.322,.182],
    [1.617,.046,.483,.162,.148],[2.614,.018,.316,.073,.093],[3.327,.011,.208,.025,.026]),10,1,.68)
  b.seat(1.01,.57,.554*s,.172)
  b.seat(.61,-.51,.56*s,.16,-1)
  b.body(pearl,row([-2.461,-.137,1.363,.022,.039],[-1.674,-.102,1.716,.044,.057],
    [-.686,-.127,1.929,.041,.045],[.059,-.11,1.832,.011,.017]),6,1)
  // The aft shroud folds below the drive instead of covering the inlet.
  b.body(steel,row([-2.38,-.178,1.197,.039,.079],[-1.806,-.369,1.425,.084,.093],
    [-1.343,-.672,1.436,.081,.082],[-.459,-.855,1.233,.013,.024]),6,1,.8)
  if(small)return
  const {deck:plate,flank}=plating(d,s)
  // Two sets of folded radiators separate the drive collar from the spar.
  flank(steel,1.161,.11,[-2.771,-.145],[-2.235,-.219],[-1.758,.186],[-2.317,.123])
  flank(bronze,1.253,.043,[-2.612,-.068],[-2.201,-.16],[-1.884,.123],[-2.286,.069])
  for(let i=0;i<4;i++){
    const x=-2.849+i*.159
    plate(i===0?bronze:steel,[.249,.011],.049,[x,.098],[x+.098,.102],[x+.217,.402],[x+.104,.388])
    deckLamp(d,s,i?ice:amber,[.319,.011],[x+.112,.237],[x+.147,.241],[x+.202,.367],[x+.143,.365])
  }
  b.body(bronze,row([1.338,.193,.624,.026,.065],[1.763,.184,.539,.038,.061],
    [2.41,.1,.381,.017,.041],[2.89,.054,.287,.012,.014]),6)
  b.line(ice,row([1.487,.051,.618,.013,.024],[2.014,.06,.561,.017,.021],[2.664,.041,.397,.012,.013]))
  strip(d,ice,[-1.472,-.199,s*1.823],[-.624,-.18,s*1.949],[0,.032,0])
  strip(d,ice,[-.624,-.18,s*1.949],[.076,-.131,s*1.827],[0,.032,0])
  for(let i=0;i<5;i++){
    const x=-1.81+i*.139,z=1.401+i*.039
    plate(i===0?bronze:keel,[-.11,-.026],.032,[x,z],[x+.072,z+.01],[x+.265,z+.212],[x+.153,z+.188])
  }
  deckLamp(d,s,amber,-.026,[-2.378,1.049],[-2.054,1.214],[-2.14,1.239],[-2.441,1.112])
}

export function frigate(d,small){
  const b=yard(d,small),{guide,lamps}=launchGuides(d.lights)
  const spine=[[-3.187,.024,0,.201,.412],[-2.602,.062,0,.221,.436],
    [-1.441,.062,0,.171,.29],[-.739,.025,0,.212,.38],[.19,-.009,0,.272,.495],
    [.807,-.03,0,.231,.425],[1.766,-.057,0,.124,.198],[2.586,-.067,0,.048,.077]]
  b.body(keel,spine,9,1,.72)
  b.body(deck,spine.slice(0,7).map(([x,y,z,h,w])=>[x,y+h*.63,z,h*.66,w*.94]),8,1,.65)
  b.body(steel,[[-1.629,-.025,0,.039,.171],[-.372,-.226,0,.083,.32],
    [.728,-.307,0,.055,.249],[2.085,-.146,0,.019,.076]],7)
  d.lights.panel(ice,2.582,-.067,0,.026,.058,.103)
  observatory(d,b,small)
  lens(d,guide)
  for(const s of pair){
    b.jet(-3.341,.021,.221*s,.205)
    fork(d,s,small,guide)
    spur(d,s,small)
    outrigger(d,b,small,s)
    if(small)continue
    const {flank,deck:plate}=plating(d,s)
    plate(steel,[.234,.01],-.056,[-3.021,.075],[-1.924,.124],[-2.426,.365],[-2.971,.379])
    for(let i=0;i<5;i++){
      const x=-2.847+i*.144
      flank(i===1?bronze:steel,[.094,-.105],.041,[x,-.03],[x+.062,-.064],[x+.17,.128],[x+.08,.173])
    }
  }
  return {...d.finish({lamps}),decks:.391}
}
