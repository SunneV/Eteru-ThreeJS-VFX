import {plating} from '../plating.js'
import {hoop,sweep,tube} from './forms.js'
import {hinges} from './hinges.js'
import {classes} from '../classes.js'

// Ironclad hulls expose the breech and radiator, but keep the crew and
// magazines behind long, overlapping slopes of carburized steel.
const pit='#0e151d',cast='#232931',steel='#3e4850',ash='#646861',nickel='#92928a'
const oxide='#633829',red='#8e4026',brass='#a67c49'
const ember='#b44015',hot='#ed9653',white='#c5d7d4'
const sides=[-1,1]
const gunmetal='#080e13'

// A shear along the keel leaves a raked cut at either end of a plate.
function slab(d,color,x,y,z,l,h,w,rake=0){
  const a=x-l/2,b=x+l/2
  d.plate(color,[-rake,h,0],[a,y-h/2,z-w/2],[b,y-h/2,z-w/2],[b,y-h/2,z+w/2],[a,y-h/2,z+w/2])
}
function drive(d,small){
  return (x,y,z,r)=>d.nozzle(x,y,z,r,()=>{
    const shape={sides:small?6:10,smooth:false,turn:.5}
    const at=(u,k)=>[x+r*u,y,z,r*k,r*k]
    tube(d,pit,shape,at(0,1.15),at(.68,1.31),at(1.86,1.22))
    if(small)return
    tube(d,steel,shape,at(.18,1.24),at(.35,1.33))
    tube(d,oxide,shape,at(.72,1.33),at(1.12,1.39))
  })
}

// Independent upper and lower rails expose a narrow acceleration slot.
function driver(d,small,x,y,z,length,r,fins=5){
  const start=x-length
  const p=(u,v,h,w)=>[start+length*u,y+v*r,z,h*r,w*r]
  d.loft(cast,p(0,0,.62,.65),p(.08,0,1,1.15),p(.31,0,.98,1.08),p(.44,0,.5,.75))
  d.loft(pit,p(.32,0,.63,.74),p(.85,0,.42,.49),p(.983,0,.32,.38))
  for(const s of sides){
    d.loft(steel,p(.24,s*.81,.24,.89),p(.47,s*.58,.22,.75),p(.92,s*.4,.15,.6),p(1,s*.31,.11,.44))
    slab(d,red,start+.328*length,y+s*.84*r,z,.155*length,.115*r,1.55*r)
    slab(d.lights,ember,start+.91*length,y,z+s*.46*r,.16*length,.066*r,.064*r)
  }
  slab(d.lights,hot,x-.006*length,y,z,.014*length,.19*r,.41*r)
  if(small)return
  for(const s of sides){
    slab(d,nickel,x-.19*length,y,z+s*.51*r,.33*length,.13*r,.07*r)
    for(let i=0;i<fins;i++){
      const u=.47+.042*i
      slab(d,i===0?brass:cast,start+length*u,y,z+s*(.82-.44*(u-.47))*r,.021*length,1.38*r,.16*r,.19*r)
    }
  }
}

// A sliding breech sits on an open truss. Two return spars spread the
// recoil into the offset nacelles without closing the inlets.
function fork(d,small,s){
  const row=(...path)=>path.map(([x,y,z,h,w])=>[x,y,s*z,h,w])
  const rib=(c,...p)=>sweep(d,c,{sides:small?4:5,steps:small?4:6,turn:.5},...row(...p))
  const {deck,flank,lit}=plating(d,s)
  rib(cast,[.914,-.071,.192,.117,.137],[.637,-.101,.796,.189,.162],
    [-.028,-.176,1.479,.115,.213],[-.673,-.109,1.841,.08,.105],
    [-1.485,.227,1.873,.011,.021])
  rib(steel,[.903,.004,.191,.062,.141],[.558,.037,.834,.108,.166],
    [-.119,-.048,1.504,.061,.159],[-.762,-.042,1.88,.047,.094],
    [-1.523,.251,1.86,.009,.024])
  rib(pit,[-1.264,-.143,.281,.119,.162],[-1.116,-.198,.847,.083,.101],
    [-.676,-.178,1.43,.061,.089],[-.801,-.047,1.829,.077,.081])
  // A pair of narrow, forged keels shields the exposed turbine cluster.
  flank(steel,.304,.117,[-1.834,-1.214],[-.691,-.641],[.227,-.038],[-.987,-.196])
  flank(oxide,.409,.04,[-1.813,-1.202],[-.896,-.63],[-.292,-.239],[-1.173,-.687])
  deck(gunmetal,[-.051,.091],-.064,[-.814,1.613],[.476,.798],[-.172,1.612],[-.721,1.846])
  lit.deck(hot,[-.049,.091],.011,[-.732,1.694],[-.216,1.426],[-.289,1.52],[-.62,1.679])
  // Brace the root without covering the exposed cooling channel.
  deck(gunmetal,[.041,.103],-.157,[.188,1.346],[.461,.789],[.602,.893],[.439,1.331])
  deck(ash,[.056,.103],-.079,[.237,1.293],[.42,.952],[.475,.99],[.343,1.264])
  if(small)return
  deck(gunmetal,[.032,.069],-.148,[-1.17,.679],[-1.06,.589],[-.186,1.362],[-.299,1.433])
  deck(gunmetal,[.018,.069],-.12,[-.985,1.199],[-.966,1.078],[-.289,.142],[-.249,.188])
  deck(red,[.046,.069],-.067,[-.842,.839],[-.718,.762],[-.572,.942],[-.697,1.035])
  rib(ash,[-1.514,.231,1.862,.012,.024],[-.84,.016,1.917,.017,.041],
    [-.221,.009,1.694,.025,.071],[.601,.061,.821,.016,.034])
  for(let i=0;i<4;i++){
    const x=-.624+i*.143,z=1.729-i*.093
    deck(i===3?red:gunmetal,[.054,.031],-.191,[x-.051,z-.196],[x+.105,z-.268],
      [x+.159,z+.031],[x+.065,z+.062])
  }
  flank(pit,.415,.018,[-1.327,-.795],[-.894,-.611],[-.351,-.21],[-.904,-.374])
  lit.flank(ember,.432,.012,[-1.148,-.643],[-.879,-.548],[-.633,-.383],[-.876,-.472])
}

function rivet(d,small){
  const jet=drive(d,small),{turn,finish}=hinges(d,classes.rivet.scale)
  // The left pod tapers to a single blade beside the magazine. Its
  // recessed cockpit has a bronze eyebrow and a segmented heat shield.
  d.loft(cast,[-1.896,0,-.66,.431,.461],[-1.374,.042,-.627,.391,.458],
    [-.26,.051,-.519,.23,.297],[.581,-.054,-.346,.115,.165],[1.84,-.05,-.13,.027,.049])
  tube(d,pit,{sides:small?6:9,steps:small?4:8},[-1.869,.149,-.653,.123,.281],[-1.217,.343,-.634,.185,.294],
    [-.67,.334,-.562,.191,.203],[.619,.042,-.346,.041,.092])
  d.loft(steel,[-1.412,-.071,.322,.198,.203],[-.947,.017,.271,.232,.286],
    [.084,.047,.186,.166,.223],[1.099,-.064,.273,.022,.035])
  driver(d,small,2.8,0,0,3.54,.236,3)
  for(const s of sides)fork(d,small,s)
  d.loft(cast,[-2.273,1.204,-.127,.018,.019],[-1.388,.574,-.082,.159,.059],
    [-.92,.337,.021,.107,.079],[-.261,.138,.081,.056,.075])
  d.loft(oxide,[-2.269,1.21,-.117,.021,.024],[-1.495,.753,-.063,.079,.063],
    [-.603,.312,.061,.055,.038],[-.267,.183,.098,.02,.031])
  // Keep the entire rotating race ahead of the fork roots.
  hoop(d,brass,{x:1.324,r:.263,long:.061,deep:.051,steps:small?9:14,sides:4})
  turn([1,0,0],[0,0,0],.786,0,0,()=>{
    for(const a of [0,1]){
      hoop(d,steel,{x:1.312,r:.322,long:.174,deep:.051,from:a-.257,to:a+.45,steps:small?4:7,sides:4,lean:.21})
      hoop(d,red,{x:1.337,r:.365,long:.086,deep:.026,from:a-.204,to:a+.217,steps:small?3:5,sides:4,lean:.21})
    }
  })
  if(!small){
    const {deck,flank,lit}=plating(d,-1)
    deck(brass,[.271,-.208],-.046,[-1.421,.562],[-.952,.416],[.334,.41],[-.696,.539])
    flank(steel,[.696,-.244],-.192,[-1.781,.104],[-.671,-.148],[.644,-.113],[-.869,.242])
    lit.flank(ember,[.699,-.244],.013,[-1.741,.121],[-.917,.006],[-.677,.036],[-1.357,.156])
    for(let i=0;i<6;i++){
      const x=-1.636+.133*i
      deck(i===1?red:steel,[.312,-.133],-.142,[x,.687],[x+.1,.67],[x+.254,.932],[x+.134,.986])
    }
    for(let i=0;i<4;i++){
      const x=-1.173+i*.131
      slab(d,cast,x,.193,.368,.079,.115,.209,.043)
      slab(d.lights,i?ember:hot,x,.204,.469,.056,.018,.041)
    }
    // Three bolted shoes span the exposed heat rail.
    for(let i=0;i<3;i++){
      const x=1.571+.397*i
      slab(d,gunmetal,x,0,0,.078,.469-x*.096,.416-x*.056,.056)
    }
    for(const s of sides){
      const {flank,lit}=plating(d,s)
      flank(gunmetal,[.291,-.042],-.062,[1.507,-.047],[2.537,-.071],[2.621,.033],[1.658,.105])
      flank(steel,[.308,-.042],-.073,[1.639,.005],[2.579,-.022],[2.618,.034],[1.689,.071])
      flank(nickel,[.229,-.049],.037,[1.507,-.009],[2.65,-.033],[2.61,.011],[1.651,.054])
      lit.flank(ember,[.304,-.042],.011,[1.53,.014],[2.514,-.021],[2.155,.011],[1.742,.028])
    }
  }
  jet(-2.12,0,-.66,.41)
  jet(-1.5,-.08,.32,.17)
  return {...finish(),hearths:[[-1.7,-.02,-.64,.32]]}
}

// The stationary crash rail takes the thrust. A narrow, articulated
// upper blade hinges at the stern and reaches past the rail to the bow.
function mantle(d,small,turn,s){
  const p=(x,y,z,h,w)=>[x,y,z*s,h,w]
  const {deck,flank,lit}=plating(d,s)
  const rail=(c,...rows)=>sweep(d,c,{up:[0,1,0],steps:small?5:7,sides:small?4:6,turn:.5},...rows)
  d.loft(cast,p(-4.29,-.06,.78,.62,.59),p(-3.55,-.03,.95,.71,.64),
    p(-2.01,.16,1.16,.41,.54),p(-.22,.39,1.57,.14,.12))
  rail(steel,p(-3.6,.01,.37,.45,.48),p(-1.11,.26,1.14,.28,.29),
    p(.41,.44,1.52,.177,.231),p(2.17,.54,1.35,.17,.381),p(3.76,.25,.42,.074,.183))
  rail(gunmetal,p(-2.44,.52,.76,.19,.24),p(-.89,.71,.99,.14,.18),
    p(.84,.72,1.46,.104,.09),p(3.17,.66,1.04,.08,.16))
  const spar=[p(3.832,.207,.421,.247,.233),p(2.948,.224,1.656,.296,.394),
    p(1.816,.113,2.699,.173,.343),p(.351,-.071,3.994,.147,.268),
    p(-1.247,-.13,4.331,.087,.113),p(-2.184,-.146,4.173,.017,.031)]
  rail(cast,...spar)
  rail(ash,...spar.map(([x,y,z,h,w])=>[x-.021,y+h*.717,z+w*.33*s,h*.47,w*.692]))
  // The siege barrel on the right and the cooling cabinet on the left
  // both pass under this bridge rather than through a moving panel.
  d.loft(steel,p(-3.189,.137,.984,.361,.407),p(-2.39,.306,1.613,.292,.294),
    p(-1.363,.42,2.061,.138,.187))
  deck(gunmetal,[.091,.127],-.186,[-1.996,4.124],[-.424,3.799],[.034,4.115])
  deck(gunmetal,[.091,.127],-.186,[-.424,3.799],[2.617,1.543],[.034,4.115])
  lit.deck(hot,[.094,.127],.017,[-1.573,4.119],[-.478,3.966],[-.635,4.031],[-1.447,4.134])
  turn([1,0,0],[0,.12,s*1.65],.588,.149*s,.72,()=>{
    rail(steel,p(-3.331,.132,1.034,.261,.254),p(-2.419,.216,2.793,.217,.364),
      p(-.822,.477,3.538,.184,.441),p(1.517,.715,3.336,.106,.287),
      p(3.719,.986,2.829,.022,.062))
    rail(gunmetal,p(-2.804,.203,1.291,.171,.187),p(-1.913,.526,2.248,.178,.245),
      p(-.014,.637,2.536,.113,.149),p(1.329,.759,2.967,.097,.096),
      p(3.611,.984,2.834,.019,.036))
    deck(oxide,[.69,.122],-.216,[-2.546,2.829],[-.799,2.987],[1.359,3.273],
      [.089,3.732],[-1.237,3.778])
    deck(steel,[.716,.122],-.097,[-2.208,2.971],[.732,3.249],[-.643,3.731],[-1.167,3.673])
    if(small)return
    deck(ash,[.774,.102],-.09,[-.926,3.728],[1.32,3.272],[3.484,2.861],[.735,3.624])
    for(let i=0;i<6;i++){
      const x=-1.639+.294*i,z=3.118+.083*i
      deck(i===1?red:gunmetal,[.795,.122],-.134,[x,z-.063],[x+.196,z-.124],
        [x+.418,3.611],[x+.192,3.653])
    }
    deck(nickel,[.687,.091],-.138,[-1.992,2.229],[-.956,2.163],[.732,2.764],[-.469,2.592])
    deck(gunmetal,[.756,.101],-.116,[.642,3.105],[2.748,2.96],[2.237,3.256],[1.144,3.535])
    for(let i=0;i<4;i++){
      const x=.826+i*.331,z=3.132-.03*i
      deck(i===0?red:steel,[.783,.101],-.091,[x,z],[x+.129,z-.034],
        [x+.489,z+.197],[x+.309,z+.218])
    }
  })
  if(small)return
  deck(steel,[-.113,.159],-.105,[-1.792,4.136],[.216,3.813],[.014,4.264],[-1.17,4.346])
  for(let i=0;i<6;i++){
    const x=-1.24+.387*i
    const y=.42+.061*i,z=(1.03+.048*i)*s
    slab(d,i===4?red:steel,x,y-.16,z,.11,.44,.24,.076)
    slab(d.lights,i%4?hot:ember,x,y,z+.12*s,.13,.036,.048)
  }
  d.loft(oxide,p(-4.26,.42,.93,.118,.24),p(-3.33,.68,1.19,.24,.19),p(-1.74,.49,1.21,.07,.07))
  for(let j=0;j<6;j++){
    const x=-3.83+j*.26
    slab(d,j===2?brass:steel,x,.04,1.387*s,.118,.72,.112,.23)
  }
  flank(gunmetal,1.433,.113,[-3.449,-.132],[-1.892,.078],[-2.126,.428],[-3.631,.36])
  lit.flank(ember,1.542,.014,[-3.462,.063],[-2.318,.116],[-2.382,.171],[-3.41,.138])
}

function anvil(d,small){
  const jet=drive(d,small),{turn,finish}=hinges(d)
  // Two armoured saddles flank an open bridge. The stern is high, the
  // forward deck drops almost to the plane of the lateral torpedo rail.
  d.loft(pit,[-4.18,-.05,0,.62,1.04],[-3.23,.02,0,1.38,1.17],[-2.24,.11,-.13,1.41,.94],[-.74,.19,-.25,.68,.44],[1.56,.23,-.24,.45,.52],[2.99,.16,-.03,.757,.861],[4.224,-.097,-.08,.119,.322],[4.883,.062,.032,.064,.157])
  d.loft(steel,[-3.91,.54,-.58,.29,.57],[-2.77,1.331,-.39,.367,.651],[-1.88,1.21,-.33,.241,.439],[.71,.523,-.209,.041,.127])
  d.loft(steel,[-3.76,-.78,.09,.32,.82],[-2.6,-1.09,.21,.33,.74],[-1.62,-.69,.13,.22,.46],[.82,-.21,.06,.076,.26])
  d.loft(steel,[.86,.34,.05,.22,.45],[2.32,.89,.421,.276,.719],[2.97,.94,.523,.304,.666],
    [3.331,.867,.466,.316,.569],[4.939,.077,.142,.041,.087])
  d.loft(cast,[.17,-.18,-.38,.09,.26],[1.83,-.19,-.46,.46,.74],[2.71,-.48,-.5,.41,.83],[4.36,-.23,-.15,.096,.27])
  d.loft(red,[1.59,.48,-.49,.14,.23],[2.33,.64,-.57,.23,.26],[3.31,.53,-.42,.21,.16],[4.58,.06,-.06,.08,.15])
  for(const s of sides)mantle(d,small,turn,s)
  driver(d,small,4.97,-.7,2.02,7.53,.52)
  d.loft(cast,[-2.89,-.29,1.17,.17,.14],[-1.92,-.45,1.63,.42,.48],[-.77,-.16,1.52,.38,.41])
  d.loft(steel,[.9,-.47,1.66,.19,.33],[1.94,-.21,1.88,.43,.39],[2.84,.17,1.69,.21,.31])
  // The opposite boom is a magazine with a ventral heat sink.
  d.loft(steel,[-3.02,.04,-1.23,.18,.34],[-1.71,-.34,-1.84,.31,.46],[.83,-.48,-2.16,.41,.44],[2.32,-.05,-1.97,.28,.46],[4.11,-.34,-1.19,.06,.089])
  d.loft(oxide,[-.84,-.64,-2.23,.13,.143],[.79,-.77,-2.42,.24,.26],[1.82,-.46,-2.23,.16,.16],[3.37,-.31,-1.72,.05,.061])
  jet(-4.55,-.05,-.78,.56)
  jet(-4.55,-.05,.78,.56)
  jet(-3.6,1.2,-.7,.26)
  if(!small){
    // The enlarged iron driver has its own raised rail and transverse
    // locking plates, with a luminous seam deep inside the casing.
    for(const s of sides){
      const {flank,lit}=plating(d,s)
      const guide=(f,color,z,w,...outline)=>f(color,[z+2.02*s,-.035],w,...outline)
      guide(flank,gunmetal,.448,-.084,[2.146,-.811],[4.613,-.789],[4.134,-.569],[2.322,-.493])
      guide(lit.flank,ember,.451,.017,[2.488,-.697],[4.194,-.72],[3.746,-.663],[2.644,-.635])
    }
    for(let i=0;i<4;i++){
      const x=2.354+i*.472
      slab(d,i===0?oxide:gunmetal,x,-.671,2.02,.16,.778-.087*i,.824-.028*i,.109)
    }
    for(let j=0;j<7;j++){
      const x=-1.67+j*.428
      slab(d,j%4?cast:brass,x,-.44,-2.31,.142,.53,.199,-.087)
      slab(d.lights,ember,x,-.46,-2.421,.089,.111,.032)
    }
    d.loft(ash,[-3.44,1.19,.31,.11,.21],[-2.72,1.46,.4,.21,.23],[-1.11,.91,.14,.081,.121])
    for(let j=0;j<4;j++)slab(d.lights,hot,-3.19+j*.21,1.45,.58,.108,.043,.036)
  }
  return {...finish(),decks:1.55,hearths:[[.34,.16,0,1.18],[-2,-.41,1.8,.66]]}
}

// The furnace has no casing above or below the equator. Its lower
// radiator comes to a single forward point and the upper one forks aft.
function crucible(d,small){
  const jet=drive(d,small),{turn,finish}=hinges(d)
  const long=(c,...p)=>sweep(d,c,{up:[0,0,1],steps:small?6:11,sides:small?4:6},...p)
  const flank=(c,...p)=>sweep(d,c,{up:[0,1,0],steps:small?5:11,sides:small?4:5},...p)
  // Two independent gun decks. Nothing but induction gear bridges the
  // space between them, the recoil rail is well outboard of the rotor.
  d.loft(pit,[-7.54,-.54,-.17,1.14,1.74],[-6.3,-.24,-.26,1.77,2.1],[-4.86,-.14,-.38,1.74,2.03],[-3.61,.12,-.36,1.17,1.11],[-2.15,.36,-.17,.54,.64])
  d.loft(steel,[-7.36,.74,-.99,.53,.9],[-6.56,1.16,-1.21,.56,1.02],[-5.34,1.29,-1.16,.65,.82],[-3.17,.46,-.44,.32,.49])
  d.loft(cast,[-7.11,-1.31,-.23,.37,1.39],[-5.29,-1.68,-.08,.51,1.46],[-4.74,-1.44,.03,.69,.97],[-2.47,-.37,.17,.35,.59])
  d.loft(cast,[1.95,.21,-.46,.63,.94],[3.57,.14,-.58,1.31,1.58],[4.86,-.25,-.42,1.64,1.51],[6.68,-.04,-.43,.82,1.13],[8.49,-.29,-.87,.08,.37])
  for(const s of sides){
    const z=-.48+.85*s
    d.loft(steel,[2.76,.73,z,.26,.56],[4.21,.99,z,.52,.73],[5.06,1.09,z,.35,.56],[6.86,.51,z,.21,.33],[8.18,-.08,z,.06,.12])
    d.loft(ash,[3.17,-.71,z,.43,.45],[4.59,-1.38,z,.48,.58],[5.33,-1.23,z,.41,.61],[7.54,-.58,z,.19,.3],[8.34,-.53,z,.057,.127])
    d.lights.panel(hot,7.17,.18,z,.21,.05,.083)
  }
  d.loft(oxide,[1.93,.12,-.18,.19,.17],[3.45,.22,.93,.49,.79],[4.58,-.06,1.28,.53,.56],[7.38,.05,.74,.121,.26])
  // Three converging layers of the dorsal mast, separated by open
  // trusses. The upper blade leans back, its trailing rail runs to bow.
  long(cast,[-5.93,.93,-.62,.68,.59],[-4,2.84,-.63,.69,.69],[-2.57,4.52,-.65,.43,.51],[-2.06,5.63,-.61,.21,.25],[-2.59,5.94,-.66,.08,.069])
  long(steel,[-4.6,1.31,-.61,.75,.49],[-3.08,2.84,-.63,.71,.64],[-1.27,3.98,-.62,.43,.48],[1.27,3.11,-.56,.31,.39],[4.28,.99,-.48,.57,.45])
  long(oxide,[-2.05,5.49,-.61,.253,.22],[-1.08,5.26,-.59,.281,.277],[1.77,3.77,-.53,.18,.19],[4.96,1.07,-.41,.147,.13])
  long(ash,[-4.71,1.4,-.14,.28,.45],[-2.99,3.27,-.11,.26,.38],[-1.23,4.29,-.28,.22,.29],[.07,4.03,-.33,.23,.157],[2.43,2.34,-.35,.17,.141])
  long(steel,[-2.78,1.1,-.55,.29,.46],[-2.23,2.12,-.63,.25,.19],[-1.04,3.14,-.79,.16,.17],[1.86,2.63,-.68,.22,.21],[3.31,1.03,-.66,.38,.35])
  // The deep forward counterweight curves under the induction aperture.
  long(cast,[-5.26,-1.17,-.33,.68,.44],[-2.16,-2.84,-.57,.43,.54],[.84,-3.54,-.83,.39,.69],[3.65,-2.38,-.69,.67,.56],[5.22,-.91,-.44,.63,.53])
  long(steel,[-2.85,-2.57,-.61,.3,.22],[-.38,-3.49,-.86,.43,.29],[1.15,-4.29,-.82,.36,.39],[1.74,-5.27,-.92,.17,.25],[2.19,-5.57,-.91,.083,.061])
  long(oxide,[-4.48,-1.85,-.37,.25,.13],[-2.61,-3.43,-.53,.2,.26],[.4,-4.79,-.67,.31,.17],[1.97,-5.42,-.86,.067,.12])
  long(ash,[1.98,-5.37,-.92,.12,.17],[2.24,-4.21,-.83,.251,.28],[3.63,-2.51,-.61,.32,.27],[4.21,-1.66,-.41,.33,.41])
  flank(cast,[-6.81,-.03,-1.32,.42,.71],[-4.26,.17,-3.44,.81,.94],[-.19,.47,-4.67,.53,.69],[4.45,.19,-3.73,.51,.73],[7.61,-.27,-1.51,.21,.35])
  flank(steel,[-4.72,.55,-2.27,.41,.74],[-2.51,.91,-3.5,.52,.67],[1.27,1.09,-4.29,.34,.51],[4.89,.38,-3.69,.29,.51],[7.27,-.11,-1.76,.094,.27])
  flank(oxide,[-5.11,.39,-2.51,.19,.26],[-1.98,.14,-5.11,.37,.31],[1.51,.28,-5.52,.23,.31],[5.14,.31,-4.39,.14,.16],[8.12,-.33,-1.24,.104,.11])
  driver(d,small,8.24,.13,3.3,13.69,.79)
  flank(steel,[-6.49,-.18,1.16,.53,.62],[-4.65,.21,2.74,.81,.83],[-3.58,.26,3.59,.55,.49],[-2.39,.25,3.7,.31,.41])
  flank(cast,[2.81,.18,.69,.41,.29],[3.72,.16,2.03,.59,.63],[4.13,.14,3.15,.47,.42],[6.11,.03,3.31,.28,.34])
  d.loft(cast,[-6.12,.25,3.3,.46,.51],[-4.99,.19,3.31,.77,.77],[-3.47,.07,3.07,.42,.69],[-2.31,.04,3.09,.27,.39])
  flank(oxide,[-5.76,.16,3.43,.32,.19],[-3.84,.49,4.38,.32,.36],[-1.42,.19,4.72,.16,.21],[2.02,.16,4.45,.121,.17],[5.93,.14,3.61,.064,.11])
  for(const k of [-1.35,0,1.35])jet(-8.2,-.75,k,.62)
  jet(-7.8,.95,-.8,.42)
  jet(-7.8,.95,.8,.42)
  jet(-6.1,.25,3.3,.4)

  // A slow flywheel between two annular bearings. The cage rotates
  // around a stationary hot throat, visible through the gaps in the vanes.
  const at=(r,t,z)=>[-.29+r*Math.cos(t),.11+r*Math.sin(t),z]
  const segments=small?16:28,step=2*Math.PI/segments
  function race(batch,color,r,z,w,h){
    const points=Array.from({length:segments},(_,i)=>[...at(r,i*step,z),w,h])
    sweep(batch,color,{up:[0,0,1],closed:true,sides:4},...points)
  }
  race(d,cast,2.41,-.49,.62,.22)
  race(d,brass,2.25,.04,.18,.12)
  race(d.lights,ember,2.31,.154,.059,.038)
  race(d,steel,.74,-.31,.67,.23)
  race(d.lights,hot,.54,.217,.074,.097)
  for(const s of sides){
    d.loft(cast,[-.39+2.01*s,.13,-.37,.68,.54],[-.29+2.99*s,.14,-.38,1.04,.89],[-.24+3.32*s,.05,-.36,.41,.69])
  }
  const rotor=(t,x,b,z,h,r,R,c)=>{
    d.plate(c,[0,0,h],at(r,t,z),at(R,t+x,z),at(R,t+x+b,z),at(r,t+b*.65,z))
  }
  turn([0,0,1],[-.29,.11,0],.209,0,0,()=>{
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25
      rotor(a,.3,.28,-.14,.28,.84,2.26,i%2?steel:oxide)
      if(!small){
        rotor(a+.058,.29,.111,.139,.069,.94,2.23,ash)
        rotor(a+.42,.043,.19,.075,.103,1.79,2.18,brass)
      }
    }
  })
  if(!small){
    race(d,steel,2.43,.057,.091,.065)
    race(d,cast,1.09,-.26,.103,.071)
    race(d,ash,.84,.285,.13,.06)
    race(d.lights,ember,1.99,-.06,.04,.037)
    for(let j=0;j<segments;j++){
      const a=j*step
      rotor(a,.07,.131,.074,.19,2.39,2.67,j%4?steel:oxide)
      const [x,y,z]=at(2.48,a+.131,.26)
      slab(d.lights,j%5?ember:white,x,y,z,.041,.046,.039)
    }
    for(let i=0;i<7;i++){
      const x=-1.98+.414*i,y=4.88-.21*i
      d.loft(i===0?red:ash,[x,y-.39,-.52,.194,.29],[x+.211,y+.34,-.53,.61,.151],[x+.38,y+.61,-.54,.18,.12])
      slab(d.lights,i%3?hot:ember,x+.129,y-.26,-.32,.069,.121,.023)
    }
    for(let j=0;j<5;j++){
      const x=-5.62+j*.489
      d.loft(j===0?brass:steel,[x,1.26,.1,.38,.56],[x+.25,2.13+j*.22,.08,.28,.25],[x+.36,2.8+j*.312,.04,.126,.069])
      slab(d.lights,hot,x+.324,2.17+j*.22,.29,.055,.051,.041)
    }
    for(let j=0;j<9;j++){
      const x=-3.28+j*.883,z=-5.1+.043*x*x
      d.loft(j%3?steel:oxide,[x-.35,.27,z,.3,.46],[x-.14,.78,z,.491,.41],[x+.26,.91,z,.29,.24])
      slab(d.lights,hot,x+.03,.73,z-.401,.24,.062,.032)
      slab(d,ash,x-.034,1.148,z,.23,.1,.46,.05)
    }
    for(let i=0;i<8;i++){
      const x=-4.53+.681*i
      slab(d,cast,x,.25,3.98,.16,.78,.34,.184)
      slab(d.lights,i%3?ember:hot,x,.59,4.14,.069,.12,.021)
    }
    for(let j=0;j<8;j++){
      const x=3.51+.317*j
      slab(d,j%4?ash:brass,x,-1.25,1.03,.115,.96,.16,.27)
      slab(d.lights,hot,x,-1.08,1.118,.082,.062,.032)
      slab(d,steel,-6.91+j*.29,.21,1.87,.17,1.67,.24,.264)
    }
    for(let j=0;j<5;j++){
      const a=-2.73+.39*j
      const b=-3.03-.35*j
      d.loft(ash,[a,b,-.56,.19,.15],[a+.15,b+.27,-.53,.29,.118],[a+.39,b+.77,-.49,.18,.081])
      slab(d.lights,ember,a+.08,b+.28,-.47,.049,.103,.058)
    }
  }
  return {...finish(),decks:2.33,hearths:[[-.29,.11,-.04,1.97],[-3.73,.14,3.6,.79],[-4.82,1.77,-.1,.81]]}
}

export const forge={rivet,anvil,crucible}
