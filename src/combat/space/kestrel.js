import {hoop,sweep,tube} from './fleets/forms.js'
import {pair} from './swept.js'
import {plating} from './plating.js'

const obsidian='#101820',steel='#3a4b59',slate='#53616b',glass='#081927'
const gold='#976739',lamp='#388b91'

// A lightly cambered spine continues past the canopy into a needle nose.
function dart(d,small){
  tube(d,steel,{sides:small?6:9,steps:small?5:8},[-2.881,-.033,0,.187,.178],[-1.533,-.024,0,.207,.249],
    [-.461,.012,0,.18,.299],[.692,.019,0,.145,.222],[1.524,.043,0,.083,.127],[2.43,.034,0,.039,.049])
  tube(d,glass,{sides:small?6:8,steps:small?4:7},[-1.051,.138,0,.05,.101],[-.524,.159,0,.15,.167],
    [.031,.158,0,.136,.181],[.707,.119,0,.074,.142],[1.573,.089,0,.011,.036])
  tube(d,slate,{sides:5},[-2.667,.117,0,.029,.064],[-1.315,.17,0,.076,.121],[-.588,.247,0,.057,.142])
  if(small)return
  hoop(d,gold,{x:-.202,y:.154,r:.159,flat:1.168,from:-.58,to:.58,steps:7,sides:4,long:.022,deep:.012})
  d.plate(slate,[0,.023,0],[.809,.155,-.077],[.809,.155,.077],[2.368,.062,.025],[2.368,.062,-.025])
}

// The upper foil twists up to carry the vector lights. Its short lower
// partner stays in shadow, leaving the trailing edge open around each jet.
function wing(d,s,small){
  const blade=(color,...rows)=>sweep(d,color,{sides:small?4:6},...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  blade(steel,[1.812,.043,.065,.016,.034],[.783,.077,.456,.067,.221],[-.018,.134,.828,.087,.216],
    [-.817,.342,1.123,.059,.237],[-1.266,.492,1.349,.051,.157],[-1.788,.571,1.476,.026,.097],
    [-2.513,.531,1.519,.007,.015])
  blade(obsidian,[.537,-.021,.118,.043,.063],[-.476,-.048,.766,.079,.215],
    [-1.093,-.126,1.098,.041,.203],[-1.742,-.204,1.367,.012,.019])
  const {skin,lit}=plating(d,s)
  skin(slate,[-1.943,.567,1.481,.016,.029],[-1.291,.543,1.447,.127,.164],
    [-.636,.331,1.233,.051,.131],[.82,.09,.86,.036,.053])
  lit.skin(lamp,[-1.189,.636,1.415,.009,.023],[-.866,.493,1.314,.018,.028],[-.319,.309,1.143,.007,.016])
  if(small)return
  blade(slate,[-.818,-.053,.599,.033,.112],[-1.433,.072,1.027,.023,.127],[-1.693,.559,1.463,.012,.033])
  d.plate(gold,[0,.015,0],[-.43,.018,s*.773],[-.622,-.02,s*.962],[-1.324,-.159,s*1.169])
}

// The twin booms taper both ways. A short inboard strake couples each
// engine to the spine, enclosing a small slot behind the main foil.
export function kestrel(d,small){
  const bell=(x,y,z,r)=>tube(d,obsidian,{sides:small?5:8},[x,y,z,r,r],
    [x+.066,y,z,r*1.16,r*1.16],[x+.267,y,z,r,r])
  dart(d,small)
  d.nozzle(-3.013,-.033,0,.176,bell)
  for(const s of pair){
    const {skin,deck,lit}=plating(d,s)
    skin(obsidian,[-2.144,-.083,.618,.132,.136],[-.952,-.052,.634,.149,.149],
      [.349,.058,.761,.092,.107],[.82,.09,.86,.069,.096],[2.12,-.066,.67,.023,.027])
    deck(steel,[.053,.072],-.075,[-2.033,.135],[-1.768,.105],[-.783,.636],[-1.382,.704])
    d.nozzle(-2.223,-.083,.618*s,.123,bell)
    wing(d,s,small)
    if(small)continue
    skin(slate,[-1.974,.012,.619,.034,.052],[-.677,.063,.668,.067,.112],[.438,.134,.805,.025,.073])
    lit.skin(lamp,[-1.848,.044,.612,.009,.017],[-.836,.131,.663,.014,.026],[-.179,.143,.737,.006,.014])
    for(let i=0;i<4;i++){
      const x=-1.783+.125*i
      deck(i===3?gold:steel,[.195,.078],.017,[x,.528],[x+.069,.534],[x+.137,.702],[x+.073,.697])
    }
  }
  return d.finish()
}
