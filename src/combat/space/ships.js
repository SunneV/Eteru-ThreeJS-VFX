import * as T from 'three'
import {drydock} from './drydock.js'
import {plating} from './plating.js'
import {classes} from './classes.js'
import {living} from './fleets/living.js'
import {prism} from './fleets/prism.js'
import {foundry} from './foundry.js'
import {carrier} from './carrier.js'
import {eclipse} from './eclipse.js'
import {capital} from './capital.js'
import {exhaust} from './engines.js'
import {dress,styles} from './styles.js'
import {solar} from './fleets/solar.js'
import {forge} from './fleets/forge.js'

const iron='#252e39',coal='#101720',steel='#455365',bone='#727f89'
const cyan='#2798bb',red='#6b3533',brass='#96694d',amber='#ce6423'
const builders={shrike:interceptor,caldera:frigate,...foundry,...capital,...carrier,eclipse,...solar,...forge,...living,...prism}

// Shrike. A swept interceptor with a hollow rail running under the bridge.
function interceptor(d,small){
  const {loft,lights,nozzle}=d
  const glass='#153748',teal='#225365'
  loft(coal,[-1.95,-.01,0,.24,.43],[-1.22,-.015,0,.37,.67],[.42,.01,0,.246,.43],[1.82,0,0,.081,.093])
  loft(bone,[-1.78,.11,0,.17,.4],[-1.09,.255,0,.192,.45],[.26,.209,0,.152,.34],[1.88,.071,0,.03,.075])
  loft(iron,[-1.36,.326,0,.11,.24],[-.68,.431,0,.179,.31],[.05,.358,0,.185,.32],[.91,.191,0,.048,.155])
  loft(glass,[-.88,.49,0,.08,.23],[-.494,.506,0,.172,.291],[.078,.425,0,.177,.3],[.761,.248,0,.033,.188])
  loft(coal,[-.813,.459,0,.159,.261],[-.75,.481,0,.157,.266])
  loft(iron,[1.22,0,0,.109,.13],[2.39,0,0,.05,.056])
  lights.panel(cyan,2.426,0,0,.081,.086,.084)
  nozzle(-2.13,-.01,0,.277)
  for(const s of [-1,1]){
    const {skin,flank,deck,lit}=plating(d,s)
    // The wing changes sweep at the engine. A second trailing blade
    // leaves a dark slot between the tip and the canted stabilizer.
    deck(iron,-.044,.116,[-2.08,1.96],[-1.28,.6],[.98,.37],[-1.48,1.955])
    deck(bone,.044,.061,[-2.023,1.915],[-1.04,.55],[.786,.41],[-1.433,1.864])
    deck(teal,.097,.022,[-1.923,1.861],[-.973,.879],[.274,.624],[-1.46,1.747])
    deck(coal,-.056,.094,[-1.986,1.165],[-1.413,.655],[-.566,.744],[-1.749,1.288])
    lit.deck(cyan,.042,.044,[-2.091,1.931],[-1.535,1.917],[-1.608,1.98],[-2.085,1.987])
    skin(iron,[-1.93,.038,.761,.224,.254],[-.95,.069,.705,.263,.293],[.47,.012,.563,.161,.191],[1.38,.004,.39,.043,.053])
    skin(bone,[-1.67,.147,.745,.123,.241],[-1.01,.213,.723,.133,.252],[.43,.107,.562,.101,.166],[1.326,.048,.389,.036,.051])
    flank(iron,[.52,-.217],.076,[-2.11,.96],[-1.91,.274],[-.582,.197],[-1.512,.94])
    flank(bone,[.578,-.217],.029,[-2.088,.945],[-1.915,.521],[-.738,.274],[-1.585,.946])
    flank(teal,[.604,-.217],.01,[-2.051,.927],[-1.956,.617],[-1.505,.566],[-1.698,.927])
    lit.flank(cyan,[.519,-.217],.091,[-2.105,.937],[-1.514,.928],[-1.552,.972],[-2.106,.986])
    // Split muzzle housings flank a recessed axial cannon.
    skin(steel,[.292,.014,.29,.161,.166],[1.059,0,.254,.123,.125],[2.458,-.007,.142,.041,.045])
    skin(bone,[.5,.117,.291,.082,.147],[.93,.117,.285,.087,.116],[2.227,.04,.16,.031,.053])
    lit.flank(cyan,[.502,-.134],.019,[.726,.05],[2.456,-.017],[2.457,.019],[.734,.084])
    lit.flank(cyan,[.304,-.057],.021,[-.664,.481],[.659,.26],[.597,.303],[-.404,.512])
    nozzle(-2.04,.047,.76*s,.195)
    if(small)continue
    skin(iron,[-1.28,-.256,.429,.113,.14],[-.537,-.248,.402,.101,.117],[.697,-.121,.262,.064,.071])
    flank(brass,[.53,-.115],.022,[-.466,-.242],[1.26,-.097],[1.376,-.049],[-.666,-.139])
    deck(coal,[.253,-.093],.044,[-1.174,.424],[-.355,.459],[-.637,.857],[-1.343,.882])
    for(let i=0;i<6;i++){
      const x=-1.24+.12*i
      deck(i===0?steel:iron,[.292,-.093],.03,[x,.838],[x+.144,.477],[x+.222,.477],[x+.062,.836])
      if(i<3)lit.flank(cyan,[.922,-.04],.012,[x,.013],[x+.056,.013],[x+.093,.151],[x+.039,.151])
    }
    for(let i=0;i<3;i++){
      const x=-1.457+i*.121
      deck(bone,.108,.023,[x,1.407],[x+.355,1.046],[x+.404,1.05],[x+.049,1.402])
    }
    deck(iron,.087,.03,[-1.713,1.682],[-1.558,1.571],[-1.248,1.58],[-1.414,1.686])
    skin(coal,[-1.81,.006,1.613,.049,.077],[-1.34,.008,1.622,.089,.129],[-1.085,.025,1.614,.033,.047])
    lit.skin(cyan,[-1.835,.006,1.619,.035,.057],[-1.804,.006,1.616,.034,.059])
    deck(teal,[.177,-.058],.016,[1.094,.3],[1.994,.147],[1.966,.186],[1.126,.336])
    flank(steel,[.62,-.217],.01,[-1.943,.594],[-1.762,.59],[-1.646,.81],[-1.734,.81])
  }
  return d.finish()
}

// Caldera. A broad, stepped frigate with counter-swept fins, a dark armored
// brow, split radiators and two rows of recessed windows on the command deck.
function frigate(d,small){
  const {loft,lights,nozzle}=d
  loft(iron,[-2.11,-.019,0,.32,.57],[-1.28,-.022,0,.54,.79],[.61,-.028,0,.53,.76],[1.84,.02,0,.285,.379],[2.12,.025,0,.2,.26])
  loft(coal,[-1.98,.16,0,.21,.54],[-1.22,.34,0,.31,.78],[.91,.37,0,.28,.7],[1.82,.11,0,.21,.466])
  loft(steel,[-1.86,.481,0,.116,.441],[-.826,.643,0,.217,.557],[.167,.572,0,.157,.45],[1.77,.346,0,.053,.29])
  loft(iron,[-1.527,.776,0,.16,.366],[-.919,.937,0,.149,.463],[-.109,.704,0,.068,.36])
  loft(coal,[-1.54,.901,0,.059,.399],[-.862,.958,0,.071,.491],[-.158,.822,0,.041,.378])
  loft(red,[-1.623,.996,0,.039,.398],[-.946,1.069,0,.078,.515],[-.116,.893,0,.031,.405])
  const mast=plating(d,1)
  mast.flank(steel,-.075,.15,[-1.551,1.417],[-1.431,1.004],[-.83,1.04],[-1.248,1.387])
  mast.flank(iron,-.024,.048,[-1.476,1.608],[-1.47,1.278],[-1.319,1.278],[-1.435,1.608])
  lights.panel(amber,-1.45,1.621,0,.041,.037,.039)
  lights.panel(amber,2.14,.005,0,.054,.079,.347)
  for(const s of [-1,1]){
    const {skin,flank,deck,lit}=plating(d,s)
    // An open notch separates the overhanging bridge and the two
    // counter-swept armored radiator booms.
    deck(iron,-.186,.322,[-1.877,.5],[-1.423,1.387],[.821,1.562],[1.553,.549])
    deck(steel,.077,.139,[-1.531,.52],[-.777,1.449],[.611,1.539],[.07,.556])
    skin(coal,[-1.85,.047,1.262,.283,.273],[-.766,.022,1.397,.354,.38],[.466,.034,1.582,.29,.327],[1.849,.148,1.633,.128,.145])
    skin(iron,[-1.743,.093,1.256,.246,.285],[-.631,.135,1.417,.277,.389],[.59,.18,1.576,.217,.343],[1.883,.211,1.641,.083,.162])
    skin(red,[.197,.242,1.534,.174,.276],[.832,.286,1.643,.173,.341],[1.967,.28,1.706,.062,.157])
    flank(steel,[1.403,.111],.121,[-1.154,-.076],[.963,-.963],[1.367,-.935],[.821,-.121])
    flank(iron,[1.489,.111],.069,[-1.346,-.082],[1.049,-1.056],[1.371,-.967],[.472,-.141])
    flank(red,[1.552,.111],.032,[.183,-.675],[1.097,-1.045],[1.347,-.961],[.828,-.737])
    lit.flank(amber,[1.989,-.077],.015,[.644,.179],[1.899,.214],[1.934,.259],[.691,.223])
    skin(steel,[.372,.039,.548,.428,.351],[1.124,.061,.581,.443,.316],[2.057,.145,.466,.157,.179])
    skin(iron,[.649,.192,.552,.323,.334],[1.228,.215,.576,.275,.326],[2.088,.239,.458,.101,.162])
    skin(coal,[.77,.455,.554,.061,.147],[.942,.519,.554,.061,.179],[1.235,.476,.554,.079,.166])
    skin(coal,[.269,-.333,.56,.117,.169],[.591,-.399,.56,.122,.177],[.974,-.341,.54,.099,.156])
    lit.flank(amber,[.438,.064],.019,[-1.361,.925],[-.926,.948],[-.876,.979],[-1.329,.955])
    lit.flank(amber,[.343,-.162],.018,[-.792,.948],[-.24,.84],[-.223,.873],[-.762,.981])
    nozzle(-2.28,.045,1.265*s,.25)
    nozzle(-2.38,-.01,.306*s,.275)
    if(small)continue
    // A hollow heat sink with unequal louvers, set between two bevels.
    deck(coal,[.361,.069],.082,[-1.421,1.058],[-1.049,1.669],[.251,1.819],[-.033,1.193])
    for(let i=0;i<8;i++){
      const x=-1.342+i*.156,z=1.095+i*.014
      deck(i%3?iron:steel,[.417,.069],.064,[x,z],[x+.339,z+.554],[x+.442,z+.57],[x+.086,z])
      lit.deck(amber,[.438,.069],.016,[x+.243,z+.224],[x+.327,z+.35],[x+.345,z+.35],[x+.26,z+.224])
    }
    flank(coal,[1.861,.119],.044,[-1.043,.044],[-.849,-.212],[.346,-.143],[.28,.09])
    for(let i=0;i<6;i++){
      const x=-.913+i*.19
      flank(i<2?red:steel,[1.871,.119],.058,[x,.077],[x+.126,-.192],[x+.206,-.172],[x+.11,.091])
      lit.flank(amber,[1.902,.119],.015,[x+.104,-.046],[x+.171,-.046],[x+.177,-.018],[x+.115,-.018])
    }
    deck(brass,[.536,-.107],.026,[.653,1.516],[1.821,1.683],[1.78,1.723],[.546,1.579])
    deck(coal,[.531,.031],.053,[-1.717,.281],[-.94,.681],[.119,.618],[-.589,.352])
    flank(steel,[.491,.082],.052,[-1.568,1.014],[-1.224,1.071],[-1.075,1.293],[-1.528,1.229])
    flank(iron,[.513,.082],.035,[-1.522,1.21],[-1.189,1.246],[-1.104,1.29],[-1.526,1.247])
    for(let i=0;i<4;i++){
      const x=-.794+i*.237
      deck(i===3?red:iron,.557,.092,[x,.341],[x+.177,.636],[x+.33,.63],[x+.162,.347])
      lit.flank(amber,.712,.088,[x,.331],[x+.126,.306],[x+.118,.348],[x,.361])
    }
    flank(brass,[.962,-.166],.034,[1.449,.229],[1.877,.212],[1.99,.244],[1.51,.293])
    flank(coal,[.818,-.091],.061,[-1.571,-.218],[-.445,-.554],[.371,-.392],[.283,-.071])
    for(let i=0;i<5;i++){
      const x=-1.234+i*.223
      flank(steel,[.851,-.091],.053,[x,-.154],[x+.193,-.438],[x+.338,-.45],[x+.106,-.112])
    }
  }
  return d.finish()
}

// A yard paints whatever its plans call for in its own livery.
function liveried(dock,livery){
  if(!livery)return dock
  const paint=dress(livery),out={...dock}
  for(const key of ['loft','plate','panel'])out[key]=(color,...rest)=>dock[key](paint(color),...rest)
  return out
}

export function buildShip(parent,key,compact){
  const group=new T.Group()
  group.name=classes[key].name
  parent.add(group)
  const {scale,style,mass,radii}=classes[key],{jet,flame,livery}=styles[style]
  const dock=drydock(group,group.name,jet,scale,style)
  const {hearths=[],decks=99,...body}=builders[key](liveried(dock,livery),compact)
  if(body.trim){
    const {hullSize,decks:reach,cabin,hearths:fires}=body.trim
    hullSize.value.set(...radii)
    reach.value=decks*scale
    if(mass<1.3)cabin.value.w=0
    hearths.forEach((row,i)=>fires.value[i].fromArray(row).multiplyScalar(scale))
  }
  return {...body,group,thrust:exhaust(jet,flame)}
}
