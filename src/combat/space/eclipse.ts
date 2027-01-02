import {deckLamp,lights as lampsAt,strip} from './signalGlass.js'
import {plating} from './plating.js'
import {launchGuides} from './fittings.js'
import {sweep,yard} from './swept.js'

// The screen takes off through the two open doors in the aft crossmember.
export const eclipseRail=[-1.85,0,1.2]
export const eclipseSeats=[[2.83,.61,5.44],[.02,.72,6.97],[-1.88,.79,3.73],[1.53,-.49,6.91]]
const graphite='#101823',iron='#283441',slate='#414e5b',silver='#606e77'
const copper='#624633',gold='#bd7635',ice='#5b91a3'
const sides=[-1,1]

function keel(d,small,guide){
  const {loft,panel,lights}=d
  const {jet}=yard(d,small)
  loft(graphite,[-4.593,0,0,.59,1.083],[-3.63,.02,0,.697,2.183],[-2.25,0,0,.624,2.211],
    [-1.88,-.08,0,.454,1.817])
  loft(iron,[-4.088,.102,0,.782,.512],[-3.509,.343,0,.747,.673],[-1.855,.09,0,.651,.497],
    [.35,.031,0,.251,.342],[2.701,-.036,0,.195,.19],[5.297,-.093,0,.041,.035])
  loft(slate,[-3.91,.854,0,.264,.51],[-2.98,.986,0,.437,.476],[-.859,.473,0,.086,.165])
  loft(graphite,[-3.946,1.102,0,.079,.297],[-3.033,1.352,0,.176,.83],[-1.177,.723,0,.046,.149])
  loft(silver,[-4.017,1.177,0,.053,.29],[-3.037,1.476,0,.078,.874],[-1.124,.735,0,.027,.161])
  lights.loft(ice,[-4.009,1.112,0,.024,.313],[-3.012,1.395,0,.027,.886],[-1.181,.717,0,.025,.17])
  const [bay,h,z]=eclipseRail
  for(const s of sides){
    const edge=s*z
    panel(graphite,bay-.036,h,edge,.076,.95,1.19)
    for(const k of sides){
      panel(iron,bay+.09,h+k*.55,edge,.83,.21,1.48)
      panel(slate,bay+.23,h,edge+k*.64,.77,1.15,.16)
      strip(d,ice,[bay+.376,h+k*.38,edge-.51],[bay+.376,h+k*.38,edge+.51],[0,.041,0])
      guide(.53*s)
      strip(d,gold,[bay+.659,h-.33,edge+k*.59],[bay+.659,h+.33,edge+k*.59],[0,0,-.055*k])
      guide(.53*s+.58)
    }
    jet(-5.112,.042,s*.582,.394)
    jet(-4.282,-.09,s*1.93,.321)
    if(small)continue
    const {deck}=plating(d,s)
    for(let i=0;i<6;i++){
      const lateral=z+(i-2.5)*.167
      deckLamp(d,s,ice,h-.4,[bay+.121,lateral],[bay+.269,lateral],[bay+.314,lateral+.044],[bay+.173,lateral+.059])
    }
    deck(silver,.66,.056,[-3.933,.382],[-3.11,.672],[-2.694,1.606],[-3.374,1.865],[-3.744,1.472])
    for(let i=0;i<5;i++){
      const x=-3.749+i*.173
      deck(i===1?copper:iron,.694,.082,[x,.867],[x+.103,.951],[x+.294,1.526],[x+.167,1.498])
    }
    deck(slate,[.322,-.047],-.113,[-.108,.188],[.357,.153],[4.252,.344],[1.281,.479])
  }
  jet(-4.631,-.619,0,.281)
}

// Each rib joins the inner rim to its outer leading edge. Following the
// arc, the two edges pull apart around the artillery before meeting again.
const sections=[
  [-3.642,1.921,-1.912,1.792],
  [-3.671,4.311,-1.94,3.271],
  [-2.023,6.817,-.482,5.183],
  [-1.411,8.981,.523,5.871],
  [.44,9.413,1.708,5.428],
  [1.874,8.823,2.294,5.106],
  [3.036,7.752,2.772,4.82],
  [3.818,6.373,3.353,4.476],
  [4.507,4.891,4.106,3.821],
  [4.988,3.29,4.867,3.124]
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
  const {deck}=plating(d,s)
  // A continuous rolled chine softens the transition between the individual
  // armor panels. Its section contracts to a fine edge at the wing tips.
  const rail=sections.map(([x,z],i)=>{
    const width=i===sections.length-1?.018:i<5?.109:.068
    return [x,width*.92,s*z,width,width*.74]
  })
  sweep(d,silver,rail.slice(2),{sides:5,steps:small?1:2,roundness:.74})
  for(let i=0;i<sections.length-1;i++){
    const strip=outline(i)
    const split=i>=2
    const scale=i>6?.41:i>4?.67:1
    const h=(.236+.054*Math.sin(i*1.22))*scale
    const slot=split?.304:1
    deck(graphite,-.226*scale,.383*scale,...strip(0,1,0,slot))
    deck(iron,-.098*scale,h+.098*scale,...strip(.017,.985,.025,slot-.02))
    deck(silver,h,.052*scale,...strip(.034,.931,.066,.132))
    deckLamp(d,s,ice,h+.045*scale,...strip(.045,.94,.037,.054))
    guide(.53*s+.72+i*.67)
    if(split){
      deck(iron,-.206*scale,.368*scale,...strip(0,1,.783,1))
      deck(slate,.158*scale,.077*scale,...strip(.022,.94,.81,.974))
      deckLamp(d,s,i<4?ice:gold,.243*scale,...strip(.119,.81,.874,.898))
    }
    if(i===2||i===4||i===6||i===8){
      deck(iron,-.108,.182,...strip(.313,.468,.206,.948))
      deckLamp(d,s,ice,.087,...strip(.387,.422,.393,.691))
    }
    if(small)continue
    deck(slate,h,.063*scale,...strip(.054,.99,.148,slot*.962))
    deck(i%3===1?copper:graphite,h+.059*scale,.038*scale,...strip(.076,.976,.167,slot*.839))
    deck(slate,-.22*scale,-.054*scale,...strip(.03,.91,.11,slot*.94))
    deckLamp(d,s,ice,-.272*scale,...strip(.024,.964,.041,.092))
    guide(.53*s+.72+i*.67)
    for(let j=0;j<2;j++){
      const u=.125+j*.17
      deck(j?slate:iron,h+.093*scale,.057*scale,...strip(u,u+.082,.177,slot*.965))
      if(!j)deckLamp(d,s,i%3?ice:gold,h+.163*scale,...strip(u+.043,u+.067,.189,.246))
    }
    if(split){
      deck(silver,.221*scale,.067*scale,...strip(.107,.817,.923,.947))
      deck(iron,-.192*scale,-.131*scale,...strip(.093,.767,.829,.931))
      deck(graphite,-.322*scale,-.038*scale,...strip(.157,.674,.841,.91))
      deck(i===3?copper:slate,.041,.107,...strip(.031,.094,.267,.817))
    }
  }
}

// Turrets grow out of the web between the two rims. The third pair sits
// on the engine pylon and the last pair on the underside of the crescent.
function nacelles(d,s,small){
  const {skin,flank,deck,lit}=plating(d,s)
  skin(graphite,[-3.452,-.06,4.049,.366,.385],[-2.78,.042,4.166,.516,.477],
    [-1.284,.021,4.549,.331,.564],[-.317,.086,5.207,.11,.256])
  skin(slate,[-3.491,.217,4.141,.186,.307],[-2.58,.317,4.368,.29,.427],[-1.064,.214,4.824,.149,.303])
  skin(graphite,[-2.497,.016,6.186,.269,.261],[-1.449,.062,6.364,.426,.448],[.267,.219,7.154,.091,.216])
  skin(iron,[-2.317,.161,6.219,.125,.246],[-1.293,.331,6.47,.226,.307],[.1,.284,7.216,.099,.149])
  const {jet,seat}=yard(d,small)
  jet(-3.921,-.023,s*4.06,.327)
  jet(-2.811,-.071,s*6.19,.233)
  deck(iron,-.101,.291,[-.426,8.739],[-.524,6.242],[.242,5.441],[.239,8.327])
  deck(iron,-.196,.243,[1.09,8.946],[1.24,5.96],[1.83,5.287],[1.749,8.61])
  deck(slate,-.063,.226,[2.589,6.521],[2.637,5.206],[3.32,4.677],[2.975,6.273])
  deck(slate,.18,.193,[-2.484,4.131],[-2.579,3.389],[-1.426,2.911],[-1.541,4.289])
  for(const [x,y,z] of eclipseSeats){
    const k=Math.sign(y)
    deck(iron,k*.03,y*.79,[x-.41,z-.146],[x-.171,z-.309],[x+.306,z-.183],[x+.34,z+.134],[x-.231,z+.273])
    seat(x,y,z*s,.249,k)
  }
  // An offset control cabin faces the outboard launch lane.
  if(s>0){
    skin(iron,[-2.967,.461,4.533,.139,.256],[-2.151,.714,4.866,.377,.349],[-1.184,.441,5.31,.131,.289])
    skin(graphite,[-2.55,.909,4.794,.113,.311],[-1.882,1.094,4.931,.192,.355],[-1.16,.779,5.271,.071,.202])
    lit.skin(ice,[-2.552,.916,4.788,.027,.33],[-1.87,1.102,4.94,.035,.375],[-1.195,.801,5.283,.017,.23])
    flank(silver,4.865,.064,[-2.344,.965],[-1.979,1.017],[-2.203,1.829])
    d.lights.panel(gold,-2.203,1.839,4.899,.051,.056,.055)
  }else{
    for(let i=0;i<4;i++){
      const x=-2.704+i*.286
      flank(i===2?silver:iron,4.778+.154*i,.101,[x,.242],[x+.321,.269],[x+.237,.779-.057*i],[x-.19,.991-.049*i])
    }
  }
  deck(graphite,-.196,.294,[-2.362,2.369],[-1.765,2.54],[-1.233,4.361],[-2.022,4.093])
  deck(slate,.086,.084,[-2.114,2.553],[-1.849,2.73],[-1.396,4.027],[-1.864,4.057])
  if(small)return
  for(let i=0;i<7;i++){
    const x=-3.127+.181*i,z=4.217+.066*i
    deck(i%2?slate:iron,.391,.172,[x,z-.242],[x+.102,z-.227],[x+.136,z+.132],[x+.03,z+.148])
    deckLamp(d,s,i%2?gold:ice,.572,[x+.02,z-.122],[x+.069,z-.115],[x+.124,z+.027],[x+.051,z+.028])
  }
}

// The launch rails peel away from the keel in a shallow V. A pair of
// narrow trench lights is animated along the full length of each deck.
function runway(d,s,small,guide){
  const {skin,deck}=plating(d,s)
  deck(iron,-.487,.132,[-1.991,.49],[3.58,.854],[4.219,1.267],[2.653,1.839],[-1.712,2.107])
  deck(graphite,-.374,.064,[-1.679,.69],[3.856,1.001],[3.731,1.47],[-1.751,1.766])
  skin(slate,[-1.933,-.124,2.011,.347,.317],[-.212,-.111,2.235,.285,.293],
    [2.019,-.098,2.081,.213,.185],[4.264,-.161,1.802,.032,.069])
  skin(iron,[-.471,-.052,.417,.153,.151],[1.773,-.063,.522,.163,.15],[4.041,-.133,.419,.038,.057])
  deck(silver,[.239,-.067],-.108,[-.526,2.011],[3.863,1.774],[3.168,2.016],[-.316,2.472])
  for(const z of [.799,1.593]){
    deckLamp(d,s,ice,-.291,[-1.424,z],[3.204,z*.712+.315],[3.327,z*.712+.348],[-1.519,z+.057])
    guide(.28*s,.87)
  }
  deck(iron,[.677,.063],-.28,[-4.53,.145],[-3.527,.398],[-2.313,2.715],[-3.46,2.99],[-4.097,1.631])
  if(small)return
  for(let i=0;i<8;i++){
    const x=-1.372+i*.564
    deck(iron,-.329,.039,[x,.899],[x+.129,.924],[x+.211,1.432],[x+.089,1.447])
    deckLamp(d,s,gold,-.278,[x,1.083],[x+.207,1.211],[x+.093,1.314])
    guide(.28*s,.87)
  }
  for(let i=0;i<5;i++){
    const x=-.096+.423*i,z=2.074-.033*i
    deck(i===3?copper:iron,[.216,-.067],.079,[x,z],[x+.127,z-.041],[x+.296,z+.253],[x+.086,z+.292])
    deckLamp(d,s,ice,[.307,-.067],[x+.01,z+.049],[x+.094,z+.053],[x+.192,z+.233],[x+.064,z+.227])
    guide(.55*s,.69)
  }
}
// The rear wing is a suspension arch. Outboard signal blades sweep
// upward past the recovery jets while leaving the crescent hollow.
function suspension(d,small,s,guide){
  const {skin,flank,deck}=plating(d,s)
  const span=[[-3.61,.474,.418,.168,.201],[-3.856,.994,.917,.108,.147],
    [-3.724,1.235,1.581,.119,.122],[-3.586,.933,2.218,.084,.144],[-3.212,.209,2.896,.185,.18]]
  const arch=span.map(([x,y,z,h,w])=>[x,y,z*s,h,w])
  sweep(d,iron,arch,{sides:small?5:7,steps:2,roundness:.67})
  sweep(d,slate,arch.map(([x,y,z,h,w])=>[x+.172,y+.101,z,h*.46,w*.69]),{sides:5})
  strip(d,'#80cbd3',[-4.016,1.015,.918*s],[-3.895,1.261,1.573*s],[0,.044,0])
  strip(d,'#80cbd3',[-3.895,1.261,1.573*s],[-3.743,.973,2.182*s],[0,.041,0])
  lampsAt(d,'#ffc177',[-3.682,.836,.709*s],[-3.617,.825,2.136*s],[0,.038,0],small?5:12,guide,s)
  deck(iron,.497,.151,[-4.162,.289],[-3.664,.347],[-3.329,2.276],[-3.874,1.769])
  flank(iron,6.182,.174,[-2.626,.155],[-1.533,.242],[-1.619,.501],[-2.978,1.391],[-2.796,.598])
  flank(silver,6.348,.104,[-2.419,.242],[-1.861,.328],[-2.412,.752],[-2.884,1.242])
  strip(d,ice,[-2.818,.608,6.173*s],[-2.989,1.394,6.173*s],[0,0,.101*s])
  guide(.37*s)
  skin(graphite,[-3.477,.229,3.911,.146,.36],[-3.135,.24,4.282,.246,.316],
    [-2.792,.357,5.9,.068,.084])
  strip(d,'#92613b',[-3.482,.366,4.212*s],[-2.798,.446,5.844*s],[0,.037,.014*s])
  if(small)return
  for(let i=0;i<4;i++){
    const z=2.089+.374*i
    deck(i===1?copper:slate,.287,.097,[-3.667,z],[-3.391,z-.163],[-2.817,z+.086],[-3.327,z+.284])
    lampsAt(d,'#7ed6dd',[-3.66,.362,z*s],[-3.391,.362,(z-.142)*s],[0,.038,0],3,guide,.38*i)
  }
  for(let i=0;i<3;i++){
    const z=1.008+.298*i
    skin(silver,[-3.8,.698,z,.112,.08],[-3.617,1.211-.087*i,z,.056,.104])
  }
  strip(d,gold,[-2.841,1.139,6.462*s],[-1.939,.394,6.462*s],[.064,.021,0])
  skin(iron,[-4.041,.146,2.331,.119,.242],[-3.811,.152,3.374,.086,.173],
    [-3.491,.155,3.827,.064,.108])
  lampsAt(d,'#ffc177',[-4.068,.171,2.16*s],[-3.885,.188,3.383*s],[0,.047,0],7)
  const roof=[2.618,.343]
  deck(iron,roof,-.11,[-4.067,.096],[-3.223,.048],[-2.806,.331],[-2.993,.573],[-3.623,.389])
  deck(silver,roof,.041,[-3.882,.131],[-3.364,.16],[-3.181,.327],[-3.574,.31])
  strip(d,ice,[-3.951,1.269,.081*s],[-3.262,1.505,.417*s],[0,.024,.048*s])
}

export function eclipse(d,small){
  const {guide,lamps}=launchGuides(d.lights)
  keel(d,small,guide)
  for(const side of sides){
    runway(d,side,small,guide)
    crescent(d,side,small,guide)
    nacelles(d,side,small)
    suspension(d,small,side,guide)
  }
  return d.finish({lamps})
}
