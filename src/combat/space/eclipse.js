import {plating} from './plating.js'
import {launchGuides} from './fittings.js'
import {yard} from './swept.js'

// The screen takes off through the two open doors in the aft crossmember.
export const eclipseRail=[-1.85,0,1.2]
export const eclipseSeats=[[2.83,.61,5.44],[.02,.72,6.97],[-1.88,.79,3.73],[1.53,-.49,6.91]]
const graphite='#101823',iron='#283441',slate='#414e5b',silver='#606e77'
const copper='#624633',gold='#bd7635',ice='#5b91a3'
const sides=[-1,1]

function keel(d,small,guide){
  const {loft,panel,lights}=d
  const {jet}=yard(d,small)
  loft(graphite,[-4.593,0,0,.71,1.271],[-3.63,.02,0,1.07,2.38],[-2.25,0,0,.89,2.53],
    [-1.88,-.08,0,.72,2.11])
  loft(iron,[-3.69,.13,0,1.11,.8],[-1.95,.08,0,.97,.72],[-.65,.21,0,.39,.55],[.35,.043,0,.226,.503],
    [2.26,-.039,0,.263,.479],[4.764,-.108,0,.192,.33],[5.214,-.089,0,.113,.089])
  loft(slate,[-3.46,.92,0,.47,.74],[-2.54,1.22,0,.56,.58],[-1.04,.74,0,.13,.22])
  loft(graphite,[-3.17,1.5,0,.3,.76],[-2.42,1.69,0,.24,.71],[-1.77,1.28,0,.09,.43])
  loft(silver,[-3.22,1.69,0,.126,.82],[-2.37,1.84,0,.106,.76],[-1.66,1.32,0,.044,.48])
  lights.loft(ice,[-3.2,1.52,0,.041,.777],[-2.41,1.67,0,.055,.756],[-1.71,1.27,0,.029,.452])
  const [bay,h,z]=eclipseRail
  for(const s of sides){
    const edge=s*z
    panel(graphite,bay-.036,h,edge,.076,.95,1.19)
    for(const k of sides){
      panel(iron,bay+.09,h+k*.55,edge,.83,.21,1.48)
      panel(slate,bay+.23,h,edge+k*.64,.77,1.15,.16)
      lights.panel(ice,bay+.34,h+k*.38,edge,.07,.041,1.03)
      guide(.53*s)
      lights.panel(gold,bay+.635,h,edge+k*.59,.043,.66,.056)
      guide(.53*s+.58)
    }
    jet(-4.993,.09,s*.665,.467)
    jet(-4.282,-.09,s*1.93,.321)
    if(small)continue
    for(let i=0;i<6;i++)lights.panel(ice,bay+.22,h-.417,edge+(i-2.5)*.167,.17,.028,.063)
  }
  jet(-4.631,-.619,0,.281)
}

// Each rib joins the outside edge to the lip of the open launch corridor.
// The last sections split into two separate horns with daylight between them.
const sections=[
  [-3.67,1.88,-1.62,1.73],
  [-3.63,4.27,-1.21,3.03],
  [-2.628,6.513,.418,3.471],
  [-1.657,8.015,1.663,3.71],
  [.924,8.271,2.532,3.845],
  [2.244,8.012,3.113,3.424],
  [3.34,7.236,3.768,3.188],
  [4.012,5.931,4.276,2.477],
  [4.94,3.314,4.732,1.891]
]
const mix=(a,b,t)=>a+(b-a)*t
function outline(i){
  function point(u,v){
    const edge=(row,col)=>mix(row[col+2],row[col],v)
    const at=k=>mix(edge(sections[i],k),edge(sections[i+1],k),u)
    return [at(0),at(1)]
  }
  return (a,b,inner,outer)=>[point(a,inner),point(b,inner),point(b,outer),point(a,outer)]
}

function crescent(d,s,small,guide){
  const {deck,lit}=plating(d,s)
  for(let i=0;i<sections.length-1;i++){
    const strip=outline(i)
    const split=i>=4
    const tip=i>5
    const scale=tip?.46:i>3?.72:1
    const h=(.38+.065*Math.sin(i*1.4))*scale
    const slot=split?.443:1
    deck(graphite,-.34*scale,.52*scale,...strip(0,1,0,slot))
    if(split)deck(iron,-.29*scale,.47*scale,...strip(0,1,.718,.916))
    deck(iron,-.17*scale,h+.17*scale,...strip(.017,.985,.025,slot-.038))
    deck(slate,h,.063*scale,...strip(.044,.956,.16,slot*.85))
    if(!small)deck(i%3===1?copper:graphite,h+.059*scale,.052*scale,...strip(.057,.92,.19,slot*.75))
    if(!small)deck(slate,-.338*scale,-.054*scale,...strip(.03,.91,.11,slot*.94))
    deck(silver,h-.095*scale,.16*scale,...strip(0,.965,.026,.097))
    lit.deck(ice,h+.013*scale,.046*scale,...strip(.045,.94,.107,.142))
    guide(.53*s+.72+i*.67)
    if(!small){
      lit.deck(ice,-.352*scale,-.037*scale,...strip(.024,.964,.041,.092))
      guide(.53*s+.72+i*.67)
    }
    if(split){
      deck(slate,.165*scale,.102*scale,...strip(.022,.94,.741,.929))
      deck(graphite,.26*scale,.063*scale,...strip(.045,.9,.767,.903))
      lit.deck(gold,.251*scale,.044*scale,...strip(.119,.81,.706,.748))
    }else{
      deck(copper,.13,.22,...strip(.039,.968,.888,.967))
      lit.deck(gold,.34,.037,...strip(.08,.84,.922,.942))
    }
    if(i===3||i===5||i===6){
      deck(iron,-.081,.19,...strip(.341,.533,.361,.83))
      lit.deck(ice,.111,.024,...strip(.445,.474,.517,.681))
    }
    if(small)continue
    for(let j=0;j<2;j++){
      const u=.125+j*.19
      const inner=slot*(.34+.09*(j%2))
      deck(j?slate:iron,h+.104*scale,.055*scale,...strip(u,u+.14,inner,slot*.725))
      deck(j%2?graphite:slate,-.396*scale,-.04*scale,...strip(u,u+.096,.247,slot*.82))
      if(!j)lit.deck(i%3?ice:gold,h+.152*scale,.029*scale,...strip(u+.043,u+.093,inner+.013,inner+.066))
    }
    // Thin control vanes above and beneath the outer rail leave a shadow
    // line along its length, apart from the two docking joints.
    if(split){
      deck(slate,.244*scale,.147*scale,...strip(.107,.817,.806,.937))
      deck(iron,-.226*scale,-.214*scale,...strip(.093,.767,.716,.815))
      deck(graphite,-.437*scale,-.074*scale,...strip(.157,.674,.722,.796))
    }
  }
}

function nacelles(d,s,small){
  const {skin,flank,deck,lit}=plating(d,s)
  skin(graphite,[-3.29,-.06,4.02,.52,.62],[-2.59,.04,4.42,.68,.87],[-1.28,.07,4.66,.47,.56],[-.14,.11,5.47,.15,.23])
  skin(slate,[-3.24,.23,4.12,.28,.46],[-2.58,.4,4.32,.41,.69],[-1.06,.28,4.82,.18,.39])
  skin(graphite,[-2.14,-.02,6.19,.41,.49],[-1.44,.02,6.36,.61,.754],[.27,.23,7.52,.23,.47])
  skin(iron,[-2.17,.23,6.22,.19,.41],[-1.3,.51,6.51,.3,.43],[.06,.31,7.27,.17,.22])
  const {jet}=yard(d,small)
  jet(-3.921,-.02,s*4.06,.383)
  jet(-2.811,-.07,s*6.19,.28)
  // Hardpoint pedestals meet the gun pivots on the top and the keel.
  for(const [x,y,z] of eclipseSeats){
    const k=Math.sign(y)
    const ring=(color,h,th,r)=>deck(color,h,th,[x-r,z-r*.45],[x-r*.36,z-r],[x+r*.86,z-r*.608],[x+r*.93,z+r*.72],[x-r*.61,z+r*.882])
    ring(iron,k*.021,y*.91,.38)
    ring(slate,y-k*.146,k*.124,.315)
    ring(graphite,y-k*.054,k*.07,.269)
  }
  // The aft and forward turrets sit on cross-members between two spars.
  deck(iron,-.119,.309,[-.365,7.936],[-.551,6.279],[.326,5.494],[.368,7.118])
  deck(iron,-.216,.267,[1.09,7.994],[1.24,5.96],[1.887,5.303],[1.769,7.972])
  // An offset observation tower balances a field of low radiator vanes.
  if(s>0){
    skin(iron,[-2.94,.76,4.68,.22,.33],[-2.14,.88,4.98,.49,.51],[-1.28,.44,5.37,.19,.42])
    skin(graphite,[-2.51,1.18,4.96,.21,.53],[-1.88,1.37,5.07,.23,.48],[-1.54,1.1,5.22,.18,.44])
    lit.skin(ice,[-2.55,1.19,4.96,.038,.54],[-1.87,1.38,5.07,.042,.493],[-1.53,1.1,5.22,.037,.45])
    d.panel(slate,-2.16,1.83,4.87,.083,.9,.071)
    d.lights.panel(gold,-2.16,2.29,4.87,.079,.087,.07)
  }else{
    for(let i=0;i<4;i++){
      const x=-2.7+i*.36
      flank(i===2?silver:iron,5.04+.133*i,.21,[x,.42],[x+.43,.5],[x+.29,1.01-.063*i],[x-.15,1.26-.083*i])
    }
  }
  if(small)return
  for(let i=0;i<8;i++){
    const x=-3.03+.179*i,z=4.67+.067*i
    deck(i%2?slate:iron,.53,.2,[x,z-.32],[x+.114,z-.27],[x+.12,z+.19],[x,z+.17])
    d.lights.panel(i%2?gold:ice,x+.06,.74,z*s,.068,.025,.113)
  }
}

// The forward bays remain open through the full depth of both wings.
// Armor wraps below the deck, leaving an uninterrupted catapult above it.
function runway(d,s,small,guide){
  const {skin,flank,deck,lit}=plating(d,s)
  deck(iron,-.601,.216,[-1.992,.409],[4.864,.918],[4.756,1.647],[3.102,2.61],[-1.822,3.175])
  deck(graphite,-.417,.075,[-1.687,.651],[4.744,.877],[4.606,1.674],[-1.768,1.879])
  skin(slate,[-1.933,-.141,2.011,.388,.327],[.049,-.066,2.472,.421,.595],
    [2.301,-.051,2.563,.487,.674],[4.412,-.138,2.247,.201,.397],[4.911,-.223,2.074,.108,.174])
  skin(iron,[-.072,-.037,.421,.151,.208],[2.109,-.065,.522,.279,.24],[4.826,-.136,.439,.158,.121])
  deck(silver,[.412,-.051],-.172,[-.117,2.164],[3.012,1.949],[4.806,2.051],[3.575,2.816],[.312,3.503])
  for(const z of [.799,1.593]){
    lit.deck(ice,-.349,.037,[-1.424,z],[4.341,z],[4.416,z+.063],[-1.519,z+.063])
    guide(.28*s,.87)
  }
  deck(iron,[.677,.063],-.28,[-4.53,.145],[-3.527,.398],[-2.313,2.715],[-3.46,2.99],[-4.097,1.631])
  if(small)return
  for(let i=0;i<8;i++){
    const x=-1.372+i*.725
    deck(iron,-.359,.047,[x,.878],[x+.129,.924],[x+.211,1.484],[x+.089,1.512])
    lit.deck(gold,-.323,.023,[x,1.073],[x+.293,1.211],[x+.093,1.385])
    guide(.28*s,.87)
  }
  for(let i=0;i<5;i++){
    const x=.491+.555*i
    deck(i===3?copper:iron,[.436,-.051],.122,[x,2.172],[x+.162,2.107],[x+.592,2.839],[x+.226,2.977])
    flank(iron,1.783,.192,[x,-.402],[x+.461,-.408],[x+.603,.153],[x+.266,.177])
    lit.flank(ice,1.763,.032,[x+.252,-.213],[x+.362,-.219],[x+.449,.017],[x+.36,.073])
    guide(.55*s,.69)
  }
}

export function eclipse(d,small){
  const {guide,lamps}=launchGuides(d.lights)
  keel(d,small,guide)
  for(const side of sides){
    runway(d,side,small,guide)
    crescent(d,side,small,guide)
    nacelles(d,side,small)
  }
  return d.finish({lamps})
}
