import {yard,pair} from './swept.js'
import {plating} from './plating.js'

const keel='#101925',deck='#263846',steel='#4b6273',pearl='#8d999a'
const bronze='#956044',glass='#112432',ice='#56acbf',amber='#ce884d'

export const scanner=[-1.842,.728,.358]

// The stationary lens hangs between two counter-rotating tracks.
function lens(d){
  const [x,y,r]=scanner
  const p=(a,r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
  for(let i=0;i<3;i++){
    const a=2*Math.PI*i/3+.443
    d.plate(bronze,[0,0,.089],p(a,.058,-.044),p(a+.384,r+.017,-.044),
      p(a+.471,r+.017,-.044),p(a+.521,.058,-.044))
  }
  d.plate(keel,[0,0,.284],...Array.from({length:8},(_,i)=>p(i*Math.PI/4,.124,-.142)))
  d.lights.plate(ice,[0,0,.317],...Array.from({length:8},(_,i)=>p(i*Math.PI/4,.074,-.159)))
}

// A hollow dorsal rangefinder. Its leading edge carries the sensor,
// while the swept return closes around an unobstructed line of sight.
function observatory(d,b,small){
  b.body(deck,[[-2.81,.162,0,.069,.156],[-2.58,.512,0,.102,.127],[-2.11,1.053,0,.1,.082],
    [-1.76,1.261,0,.073,.049],[-1.53,1.281,0,.026,.025]],8,2,.75)
  const arch=[[-2.151,1.369,0,.018,.023],[-1.692,1.297,0,.079,.087],
    [-1.187,.99,0,.117,.127],[-.562,.529,0,.154,.212],[.372,.198,0,.089,.224],[.857,.158,0,.034,.1]]
  b.body(steel,arch,10,2,.76)
  b.body(pearl,arch.slice(0,5).map(([x,y,z,h,w])=>[x,y+h*.78,z,h*.39,w*.8]),7,2)
  b.body(glass,[[-1.748,.19,0,.066,.132],[-1.271,.351,0,.112,.29],
    [-.827,.388,0,.125,.301],[.049,.276,0,.101,.224],[.48,.2,0,.035,.15]],9,1,.6)
  if(small)return
  b.body(steel,[[-1.648,.344,0,.021,.194],[-1.21,.467,0,.047,.319],
    [-.678,.483,0,.033,.246],[-.205,.34,0,.031,.13]],8,1,.64)
  for(const s of pair){
    const {lit,flank}=plating(d,s)
    flank(bronze,.039,.061,[-2.13,1.191],[-1.748,1.018],[-1.303,1.081],[-1.784,1.31])
    lit.flank(ice,.1,.011,[-2.031,1.194],[-1.774,1.101],[-1.54,1.136],[-1.75,1.19])
    for(let i=0;i<6;i++){
      const x=-1.396+i*.126
      lit.flank(i===0?amber:ice,[.282,-.023],.018,[x,.348],[x+.075,.353],[x+.07,.382],[x-.01,.378])
    }
  }
}

function outrigger(d,b,small,s){
  const row=(...path)=>path.map(([x,y,z,h,w])=>[x,y,z*s,h,w])
  // A curving load path around the drive inlet meets the gun at the
  // broadest point of the bow, 0.618 of the distance from the stern.
  const spar=row([-2.811,-.214,1.072,.176,.193],[-2.361,-.167,1.209,.208,.228],
    [-1.447,-.234,1.655,.153,.178],[-.505,-.184,1.811,.093,.131],
    [.294,-.093,1.581,.085,.133],[.952,.061,1.04,.119,.136],[1.389,.118,.537,.056,.091])
  b.body(deck,spar,8,2,.64)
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
    [-1.343,-.672,1.436,.081,.082],[-.459,-.855,1.233,.013,.024]),7,2,.8)
  if(small)return
  const {deck:plate,flank,lit}=plating(d,s)
  // Two sets of folded radiators separate the drive collar from the spar.
  flank(steel,1.161,.11,[-2.771,-.145],[-2.235,-.219],[-1.758,.186],[-2.317,.123])
  flank(bronze,1.253,.043,[-2.612,-.068],[-2.201,-.16],[-1.884,.123],[-2.286,.069])
  for(let i=0;i<4;i++){
    const x=-2.849+i*.159
    plate(i===0?bronze:steel,[.249,.011],.049,[x,.098],[x+.098,.102],[x+.217,.402],[x+.104,.388])
    lit.deck(i?ice:amber,[.306,.011],.013,[x+.112,.237],[x+.147,.241],[x+.202,.367],[x+.143,.365])
  }
  b.body(bronze,row([1.338,.193,.624,.026,.065],[1.763,.184,.539,.038,.061],
    [2.41,.1,.381,.017,.041],[2.89,.054,.287,.012,.014]),6)
  b.line(ice,row([1.487,.051,.618,.013,.024],[2.014,.06,.561,.017,.021],[2.664,.041,.397,.012,.013]))
  b.line(ice,row([-1.472,-.199,1.823,.014,.017],[-.624,-.18,1.949,.019,.021],
    [.076,-.131,1.827,.012,.01]),5,2)
  for(let i=0;i<5;i++){
    const x=-1.81+i*.139,z=1.401+i*.039
    plate(i===0?bronze:keel,[-.11,-.026],.032,[x,z],[x+.072,z+.01],[x+.265,z+.212],[x+.153,z+.188])
  }
  lit.deck(amber,-.048,.022,[-2.378,1.049],[-2.054,1.214],[-2.14,1.239],[-2.441,1.112])
}

export function frigate(d,small){
  const b=yard(d,small)
  const spine=[[-3.187,.024,0,.201,.412],[-2.602,.062,0,.221,.436],
    [-1.441,.062,0,.171,.29],[-.739,.025,0,.212,.38],[.19,-.009,0,.272,.495],
    [.807,-.03,0,.231,.425],[1.766,-.057,0,.124,.198],[2.586,-.067,0,.048,.077]]
  b.body(keel,spine,11,2,.72)
  b.body(deck,spine.slice(0,7).map(([x,y,z,h,w])=>[x,y+h*.63,z,h*.66,w*.94]),8,1,.65)
  b.body(steel,[[-1.629,-.025,0,.039,.171],[-.372,-.226,0,.083,.32],
    [.728,-.307,0,.055,.249],[2.085,-.146,0,.019,.076]],7)
  d.lights.panel(ice,2.582,-.067,0,.026,.058,.103)
  observatory(d,b,small)
  lens(d)
  for(const s of pair){
    b.jet(-3.341,.021,.221*s,.205)
    outrigger(d,b,small,s)
    if(small)continue
    const {flank,deck:plate}=plating(d,s)
    plate(steel,[.234,.01],-.056,[-3.021,.075],[-1.924,.124],[-2.426,.365],[-2.971,.379])
    for(let i=0;i<5;i++){
      const x=-2.847+i*.144
      flank(i===1?bronze:steel,[.094,-.105],.041,[x,-.03],[x+.062,-.064],[x+.17,.128],[x+.08,.173])
    }
  }
  return {...d.finish(),decks:.391}
}
