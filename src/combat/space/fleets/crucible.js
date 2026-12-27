import {hinges} from './hinges.js'
import {plating} from '../plating.js'
import {sweep} from './forms.js'
import {sides,pit,cast,steel,ash,oxide,red,brass,ember,hot,white,gunmetal,drive,driver,slab} from './ironYard.js'

// The furnace has no casing above or below the equator. Its lower
// radiator comes to a single forward point and the upper one forks aft.
export function crucible(d,small){
  const jet=drive(d,small),{turn,guide,finish}=hinges(d)
  const long=(c,...p)=>sweep(d,c,{up:[0,0,1],steps:small?6:9,sides:small?4:5},...p)
  const flank=(c,...p)=>sweep(d,c,{up:[0,1,0],steps:small?5:9,sides:small?4:5},...p)
  // Two independent gun decks. Nothing but induction gear bridges the
  // space between them, the recoil rail is well outboard of the rotor.
  d.loft(pit,[-7.54,-.54,-.17,1.14,1.74],[-6.3,-.24,-.26,1.77,2.1],[-4.86,-.14,-.38,1.74,2.03],[-3.61,.12,-.36,1.17,1.11],[-2.15,.36,-.17,.54,.64])
  d.loft(steel,[-7.36,.74,-.99,.53,.9],[-6.56,1.16,-1.21,.56,1.02],[-5.34,1.29,-1.16,.65,.82],[-3.17,.46,-.44,.32,.49])
  // Level the rear gun seat on the sloping aft shoulder.
  d.loft(cast,[-7.299,1.433,-1.481,.097,.283],[-6.755,1.52,-1.463,.221,.51],
    [-6.233,1.569,-1.473,.177,.513],[-5.617,1.482,-1.537,.054,.336])
  slab(d,steel,-6.609,1.691,-1.5,.788,.119,.761,.046)
  slab(d.lights,ember,-6.533,1.653,-1.939,.451,.059,.079)
  d.loft(cast,[-7.11,-1.31,-.23,.37,1.39],[-5.29,-1.68,-.08,.51,1.46],[-4.74,-1.44,.03,.69,.97],[-2.47,-.37,.17,.35,.59])
  d.loft(cast,[1.95,.21,-.46,.63,.94],[3.57,.14,-.58,1.31,1.58],[4.86,-.25,-.42,1.64,1.51],[6.68,-.04,-.43,.82,1.13],[8.49,-.29,-.87,.08,.37])
  for(const s of sides){
    const z=-.48+.85*s
    d.loft(steel,[2.76,.73,z,.26,.56],[4.21,.99,z,.52,.73],[5.06,1.09,z,.35,.56],[6.86,.51,z,.21,.33],[8.18,-.08,z,.06,.12])
    d.loft(ash,[3.17,-.71,z,.43,.45],[4.59,-1.38,z,.48,.58],[5.33,-1.23,z,.41,.61],[7.54,-.58,z,.19,.3],[8.34,-.53,z,.057,.127])
    d.lights.panel(hot,7.17,.18,z,.21,.05,.083)
  }
  d.loft(oxide,[1.93,.12,-.18,.19,.17],[3.45,.22,.93,.49,.79],[4.58,-.06,1.28,.53,.56],[7.38,.05,.74,.121,.26])
  const {flank:prow,lit}=plating(d,1)
  prow(gunmetal,[2.591,-.218],-.326,[3.269,.197],[4.178,-.167],[7.346,.162],[4.652,.427])
  lit.flank(ember,[2.597,-.218],.043,[3.728,.156],[4.73,.064],[6.461,.164],[4.653,.229])
  guide(0,1.611)
  if(!small)for(let i=0;i<5;i++){
    const x=3.494+i*.361
    prow(i===1?red:steel,[2.659,-.218],-.181,[x,-.021],[x+.174,-.113],[x+.457,.328],[x+.391,.482])
  }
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

  hearth(d,small,turn,guide)
  vanes(d,small,turn,guide)
  if(!small)stack(d)
  return {...finish(),decks:2.33,hearths:[[-.29,.11,-.04,1.97],[-3.73,.14,3.6,.79],[-4.82,1.77,-.1,.81]]}
}

// The slow wheel drives the eight induction scoops. A faster governor
// runs on the opposite face. Its three counterweights take turns
// covering and revealing the stationary white-hot throat.
function hearth(d,small,turn,guide){
  const at=(r,t,z)=>[-.29+r*Math.cos(t),.11+r*Math.sin(t),z]
  const segments=small?14:22,step=2*Math.PI/segments
  function race(batch,color,r,z,w,h){
    const points=Array.from({length:segments},(_,i)=>[...at(r,i*step,z),w,h])
    sweep(batch,color,{up:[0,0,1],closed:true,sides:4},...points)
  }
  race(d,cast,2.41,-.49,.62,.22)
  race(d,brass,2.25,.04,.18,.12)
  race(d.lights,ember,2.31,.154,.059,.038)
  race(d,steel,.74,-.31,.76,.237)
  race(d.lights,hot,.51,.239,.138,.152)
  const seat=(x,y,r)=>[-.29+x,.11+y,-.28,.062,r]
  d.loft(gunmetal,seat(-.621,0,.323),seat(.621,0,.323))
  const bright=(z,r)=>[-.29,.11,z,r,r]
  sweep(d.lights,ember,{up:[1,0,0],sides:small?7:13},bright(-.47,.592),bright(.137,.553))
  sweep(d.lights,hot,{up:[1,0,0],sides:small?6:10},bright(.136,.432),bright(.226,.376))
  sweep(d.lights,white,{up:[1,0,0],sides:small?5:10},bright(.226,.158),bright(.284,.197))
  guide(0,1.618)
  for(const s of sides){
    d.loft(cast,[-.39+2.01*s,.13,-.37,.68,.54],[-.29+2.99*s,.14,-.38,1.04,.89],[-.24+3.32*s,.05,-.36,.41,.69])
  }
  const rotor=(t,x,b,z,h,r,R,c,batch=d)=>{
    batch.plate(c,[0,0,h],at(r,t,z),at(R,t+x,z),at(R,t+x+b,z),at(r,t+b*.65,z))
  }
  turn([0,0,1],[-.29,.11,0],.656,0,0,()=>{
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25
      rotor(a,.3,.291,-.14,.28,.776,2.31,i%2?cast:oxide)
      rotor(a+.07,.289,.106,.129,.034,1.33,2.117,i%2?hot:ember,d.lights)
      guide(i*Math.PI*.25)
      if(!small){
        rotor(a+.159,.308,.094,.139,.069,.907,2.23,ash)
        rotor(a+.42,.043,.19,.075,.103,1.79,2.18,brass)
      }
    }
  })
  turn([0,0,1],[-.29,.11,0],-1.11,0,.24,()=>{
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3
      rotor(a,-.42,.649,.268,.181,.384,1.124,cast)
      rotor(a+.022,-.421,.441,.442,.073,.421,1.104,i===1?red:ash)
      rotor(a+.427,-.451,.145,.439,.052,.553,1.026,hot,d.lights)
      guide(2.094*i)
    }
  })
  if(!small){
    race(d,steel,2.43,.057,.091,.065)
    race(d,cast,.933,-.345,.141,.081)
    race(d,ash,.794,.221,.147,.089)
    race(d.lights,ember,1.99,-.06,.04,.037)
    for(let j=0;j<segments;j++){
      const a=j*step
      rotor(a,.07,.131,.074,.19,2.39,2.67,j%4?steel:oxide)
      const [x,y,z]=at(2.48,a+.131,.26)
      slab(d.lights,j%5?ember:white,x,y,z,.041,.046,.039)
    }
  }
}

// Insulated backbones fork around the induction aperture. Alternating
// louvres open out of the furnace hood, leaving the aft turret clear.
function vanes(d,small,turn,guide){
  for(const s of sides){
    const {flank,lit}=plating(d,s)
    const z=.446-.612*s
    flank(cast,z,-.429,[-5.626,1.197],[-4.312,1.521],[-1.773,5.626],[-2.413,5.351])
    flank(steel,z+.071,-.201,[-5.417,1.491],[-4.742,1.672],[-2.214,5.091],[-2.63,4.846])
    flank(gunmetal,z+.09,-.077,[-4.589,2.185],[-4.36,2.19],[-2.261,5.067],[-2.809,4.514])
    lit.flank(ember,z+.1,.036,[-4.408,2.349],[-4.285,2.335],[-2.517,4.712],[-2.856,4.389])
    guide(0,1.91)
    flank(cast,z,-.231,[-4.006,-1.899],[-2.38,-2.889],[1.84,-5.474],[-2.336,-3.598])
    flank(steel,z+.056,-.173,[-3.724,-2.305],[-2.414,-2.983],[1.877,-5.496],[-1.683,-3.806])
    lit.flank(hot,z+.068,.034,[-2.854,-2.864],[-2.237,-3.131],[.773,-4.899],[-.317,-4.368])
    guide(1.37,-2.24)
    turn([1,0,0],[0,2.413,-.612+.378*s],.777,.263*s,Math.PI,()=>{
      flank(cast,z+.193,-.516,[-4.338,1.651],[-3.519,1.869],[-1.922,4.289],[-3.85,3.019])
      flank(steel,z+.287,-.193,[-4.218,1.877],[-3.603,2.113],[-2.714,3.491],[-3.936,2.812])
      for(let j=0;j<(small?3:6);j++){
        const x=-4.571+j*.27,y=2.173+j*.169
        flank(j===2?oxide:ash,z+.353,-.347,[x+.231,y-.293],[x+.377,y-.147],[x-.411,y+1.53],[x-.472,y+1.262])
        lit.flank(j===2?hot:ember,z+.359,.036,[x-.207,y+.745],[x+.106,y+.262],[x-.162,y+.877],[x-.316,y+1.068])
        guide(j*.836)
      }
    })
  }
  const {deck,lit}=plating(d,1)
  deck(cast,[.811,-.087],-.348,[-4.991,3.757],[-3.668,2.541],[.367,3.039],[6.615,3.547],[-.34,4.156])
  deck(gunmetal,[.849,-.091],-.119,[-3.537,3.632],[-1.022,3.444],[6.196,3.593],[-.767,4.027])
  lit.deck(ember,[.854,-.091],.042,[-2.512,3.661],[-1.041,3.54],[5.491,3.604],[.815,3.759])
  guide(0,1.731)
  if(small)return
  for(let i=0;i<9;i++){
    const x=-3.412+i*.671,z=3.423+.014*i
    deck(i===3?red:steel,[.89,-.091],-.214,[x,z],[x+.214,z+.043],[x+.814,z+.471],[x+.563,z+.527])
    deck(gunmetal,[.903,-.091],-.075,[x+.169,z+.111],[x+.215,z+.083],[x+.651,z+.462],[x+.532,z+.454])
  }
}

function stack(d){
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
  d.loft(cast,[2.946,-.879,.567,.341,.322],[3.892,-1.082,.797,.418,.257],[5.977,-.971,.863,.225,.124])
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
