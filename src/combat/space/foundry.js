import {yard,pair} from './swept.js'
import {launchGuides} from './fittings.js'
import {deckLamp,lights,strip} from './signalGlass.js'
import {plating} from './plating.js'

const iron='#1b2835',nickel='#728493',alloy='#425565'
const bronze='#95643d',seam='#0b131e',ice='#56a2c6',warm='#c38b52'

// A pair of recurved springs around the accelerator. The thickest part
// of each limb is on the aft 0.382 station. The return is an open fork.
function limb(d,b,small,s){
  const blade=(color,points,n,steps=1)=>b.body(color,points.map(([x,y,h,w])=>[x,y*s,0,h,w]),n,steps,.65)
  blade(iron,[[-2.997,1.101,.191,.187],[-2.546,1.125,.201,.212],[-1.687,1.204,.102,.164],
    [-1.017,1.016,.179,.231],[-.647,.472,.149,.246],[-.398,.115,.097,.236]],8)
  b.jet(-3.149,1.101*s,0,.219)
  blade(alloy,[[-2.125,2.025,.012,.026],[-1.621,1.788,.089,.115],[-1.096,1.411,.142,.163],
    [-.619,.766,.168,.222],[-.163,.321,.131,.163],[.968,.13,.034,.099]],7,1)
  blade(nickel,[[-1.912,1.932,.012,.016],[-1.045,1.495,.069,.118],[-.521,.801,.081,.168],
    [-.127,.41,.068,.136],[.734,.176,.018,.062]],6)
  // Canted braces leave a clear triangular sight behind the bow.
  for(const z of pair){
    const {flank}=plating(d,z)
    const plate=(part,color,w,h,...xy)=>part(color,w,h,...xy.map(([x,y])=>[x,y*s]))
    plate(flank,alloy,.104,.067,[-2.631,.985],[-2.397,.982],[-1.175,.166],[-1.551,.194])
    strip(d,ice,[-2.491,.94*s,.179*z],[-1.445,.267*s,.179*z],[.068,.011*s,0])
    if(small)continue
    plate(flank,alloy,[.322,.11],.026,[-1.171,1.31],[-.906,1.384],[-.548,.802],[-.723,.798])
    strip(d,ice,[-.981,1.226*s,.248*z],[-.704,.882*s,.279*z],[.052,.012*s,.006*z])
    plate(flank,bronze,.146,.039,[-1.303,1.268],[-1.105,1.381],[-.908,1.113],[-1.112,1.028])
    for(let i=0;i<3;i++){
      const x=-2.849+i*.163
      plate(flank,i===1?bronze:alloy,.129,.069,[x,1.011],[x+.138,1.028],[x+.233,1.32],[x+.126,1.308])
    }
  }
}

function rail(d,b,small,s){
  const row=(...path)=>path.map(([x,y,z,h,w])=>[x,y,z*s,h,w])
  // The tapered shoe supports both trunnions. Leave a channel between
  // the two rails for the axial muzzle and its magnetic sleeve.
  b.body(iron,row([-1.438,.021,.206,.124,.082],[-.768,.038,.679,.136,.154],
    [-.177,.039,.792,.174,.201],[.506,.036,.661,.253,.227],
    [1.102,.034,.479,.173,.181],[2.538,.022,.286,.112,.083],[3.971,.024,.397,.033,.049]),9,1,.59)
  b.body(alloy,row([-.736,.113,.64,.063,.071],[-.079,.12,.824,.122,.152],
    [.438,.092,.693,.136,.194],[1.461,.09,.416,.082,.135],
    [3.225,.059,.334,.079,.077],[3.876,.05,.401,.038,.034]),7,1,.6)
  b.seat(.51,.425,.661*s,.188)
  b.seat(.51,-.338,.661*s,.182,-1)
  b.line(ice,row([1.252,.039,.296,.019,.017],[2.563,.043,.202,.014,.014],[3.884,.036,.353,.014,.013]),4)
  if(small)return
  b.body(bronze,row([.939,.043,.531,.161,.191],[1.061,.049,.52,.174,.195],[1.19,.042,.505,.127,.144]),6)
  const {deck}=plating(d,s)
  for(let i=0;i<6;i++){
    const x=1.454+i*.32,z=.504-i*.029
    deck(i===0?bronze:alloy,[.241,-.028],-.129,[x,z-.156],[x+.121,z-.167],[x+.254,z-.012],[x+.063,z+.002])
    deckLamp(d,s,i===0?warm:ice,[.253,-.028],[x+.07,z-.119],[x+.109,z-.119],[x+.169,z-.049],[x+.113,z-.043])
  }
}

// The pulsed accelerator loads all three engine blocks. Four canted
// outriggers transfer recoil from the split rail back to the central bell.
// Their slotted inner edges leave a clear fan for the astern emitter.
function yoke(d,s,small,guide){
  const {deck,flank}=plating(d,s)
  for(const u of pair){
    const p=(x,y,z)=>[x-.523*(z-.79),y*u,z*s]
    d.plate(iron,[.364,-.073*u,-.011*s],p(-3.149,.194,.142),p(-3.149,.723,1.083),
      p(-3.149,.574,1.039),p(-3.149,-.021,.151))
    d.plate(alloy,[.067,0,0],p(-3.194,.186,.174),p(-3.194,.672,1.028),
      p(-3.194,.578,1.001),p(-3.194,.052,.203))
    lights(d,ice,p(-3.198,.209,.312),p(-3.198,.616,.969),[0,.039*u,0],7,guide)
    // An angled return to the outer bell makes a service cavity under the tendon.
    d.plate(alloy,[.133,.014*u,0],p(-2.893,.629,1.011),p(-2.893,.493,.885),
      p(-2.893,1.027,.158),p(-2.893,1.136,.186))
    strip(d,warm,p(-2.897,.597,.882),p(-2.897,1.04,.232),[0,.034*u,0])
    if(small)continue
    d.plate(bronze,[.252,.012*u,0],p(-3.096,.797,.918),p(-3.096,.561,1.002),
      p(-3.096,.505,.866),p(-3.096,.692,.781))
    d.plate(iron,[.268,.012*u,0],p(-3.099,.747,.91),p(-3.099,.585,.965),
      p(-3.099,.54,.886),p(-3.099,.692,.822))
    d.plate(alloy,[.147,0,0],p(-2.989,1.312,.067),p(-2.989,1.124,.197),
      p(-2.989,1.119,.32),p(-2.989,1.431,.133))
  }
  deck(iron,[.641,.099],-.153,[-3.716,.04],[-3.093,.096],[-3.204,.249],[-3.662,.214])
  lights(d,warm,[-3.672,.284,.067*s],[-3.151,.336,.119*s],[.004,0,.063*s],6)
  if(small)return
  deck(alloy,[.641,.101],-.067,[-3.542,.137],[-2.81,.128],[-3.244,.236],[-3.502,.218])
  flank(nickel,.197,.041,[-3.517,.043],[-2.535,.195],[-2.503,.356],[-3.198,.221])
  lights(d,warm,[-2.751,.161,s*.259],[-2.052,.161,s*.259],[.008,.037,0],6)
}

export function arbalest(d,small){
  const b=yard(d,small),{guide,lamps}=launchGuides(d.lights)
  b.body(seam,[[-3.759,0,0,.261,.254],[-2.657,.045,0,.27,.249],[-1.189,.028,0,.186,.223],
    [-.078,.017,0,.201,.169],[.841,.039,0,.134,.401],[1.147,.03,0,.115,.222],
    [2.745,.022,0,.048,.077]],8,1,.68)
  b.body(alloy,[[-3.612,.13,0,.129,.16],[-2.668,.249,0,.112,.281],
    [-2.114,.221,0,.103,.253],[-1.237,.159,0,.081,.168],[-.741,.15,0,.061,.125]],8,1,.65)
  b.jet(-3.889,0,0,.273)
  b.line(ice,[[2.524,.022,0,.065,.112],[2.786,.021,0,.053,.081]])
  for(const sign of pair){
    limb(d,b,small,sign)
    rail(d,b,small,sign)
    yoke(d,sign,small,guide)
  }
  return {...d.finish({lamps}),decks:.29}
}
