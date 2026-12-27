import {curve,hoop,sweep,tube} from './fleets/forms.js'
import {launchGuides} from './fittings.js'
import {lights,strip} from './signalGlass.js'
import {plating} from './plating.js'

const alloy='#798990',carbon='#101b23',steel='#3e5363',visor='#071523'
const shell='#5a6c76',ceramic='#9a4829',copper='#bb8148',running='#608f9b'

// The pilot sits ahead of the long dorsal spine. Both frames follow
// sections of the glass, which narrows into the acceleration chamber.
function cockpit(d,small){
  const stations=curve([[-.76,.126,0,.053,.139],[-.363,.171,0,.159,.178],
    [.023,.171,0,.148,.176],[.519,.109,0,.096,.134],[.91,.042,0,.022,.063]],small?5:10)
  tube(d,visor,{sides:small?6:9},...stations)
  tube(d,steel,{sides:small?5:6},[-2.69,.122,0,.052,.098],[-1.222,.208,0,.08,.155],
    [-.649,.246,0,.058,.137],[-.401,.273,0,.022,.106])
  if(small)return
  for(const i of [3,6]){
    const [x,y,,r,w]=stations[i]
    hoop(d,i===3?steel:copper,{x,y,r,flat:w/r,from:-.56,to:.56,steps:9,sides:4,long:.019,deep:.012})
  }
  d.plate('#294753',[0,.009,0],[.26,.278,-.029],[.26,.278,.029],[.63,.151,.02],[.63,.151,-.02])
}

// A fork, open all the way to the axial muzzle at [2.448, -.084, 0].
// The high-contrast strips sit on the inside faces of the two rails.
function accelerator(d,s,small){
  const {skin,deck,lit}=plating(d,s)
  skin(carbon,[.471,-.036,.114,.103,.119],[1.121,-.077,.104,.082,.08],
    [2.284,-.084,.091,.057,.061],[2.448,-.084,.064,.043,.039])
  deck(alloy,[.021,-.021],.019,[.766,.164],[1.197,.047],[2.405,.045],[2.3,.133],[1.255,.183])
  lit.deck(running,[.021,-.021],.013,[1.119,.034],[2.37,.028],[2.371,.053],[1.122,.066])
  skin(steel,[-.428,-.109,.285,.081,.088],[.616,-.123,.32,.061,.084],[1.866,-.131,.286,.024,.029])
  if(small)return
  deck(steel,[.027,-.021],.027,[1.075,.18],[1.427,.063],[1.939,.066],[1.778,.14])
  for(let i=0;i<4;i++){
    const x=1.154+i*.095
    deck(i===3?copper:carbon,[.038,-.021],.034,[x,.166],[x+.059,.063],[x+.101,.063],[x+.042,.166])
  }
}

// The pair of spars leaves a through-slot between the engine and the
// blade. The high outboard elbow also carries the player's vector lights.
function talon(d,s,small){
  const {skin,lit}=plating(d,s)
  const rib=(color,...rows)=>sweep(d,color,{sides:small?4:6},...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  rib(steel,[.42,.022,.329,.073,.107],[.046,.071,.633,.096,.218],[-.453,.165,.986,.082,.219],
    [-1.024,.298,1.362,.045,.143],[-1.655,.421,1.584,.04,.063])
  rib(carbon,[-1.429,.04,.449,.076,.172],[-1.284,.146,.871,.079,.139],
    [-1.425,.276,1.316,.064,.133],[-1.697,.397,1.567,.043,.073])
  skin(shell,[-1.989,.316,1.346,.031,.067],[-1.67,.43,1.576,.088,.123],
    [-1.201,.449,1.604,.065,.132],[-.334,.331,1.518,.039,.096],[.615,.127,1.205,.009,.014])
  lit.flank(s>0?'#ab4224':running,[1.542,-.145],.026,[-1.215,.43],[-.493,.35],[-.606,.384],[-1.269,.465])
  const vane=(color,z,w,...points)=>d.plate(color,[0,0,s*w],...points.map(([x,y])=>[x,y,s*(z+.61*y)]))
  vane(steel,.413,.041,[-1.948,.075],[-2.516,.532],[-2.305,.555],[-.941,.089])
  if(small)return
  vane(ceramic,.447,.016,[-2.487,.511],[-2.419,.459],[-2.171,.499],[-2.306,.548])
  rib(shell,[.25,.079,.412,.035,.069],[-.402,.24,1.004,.033,.116],
    [-1.023,.35,1.376,.024,.069],[-1.433,.409,1.519,.01,.027])
  rib(copper,[-.283,.228,.891,.012,.024],[-.453,.274,1.006,.013,.028],[-.873,.329,1.284,.006,.009])
  rib(steel,[.091,.028,.413,.023,.042],[-.312,.097,.754,.04,.113],[-.774,.197,.982,.026,.057])
  rib(steel,[-1.766,.105,.502,.041,.087],[-1.579,.211,1.072,.053,.129],[-1.655,.391,1.555,.041,.068])
  skin(carbon,[-1.871,.387,1.436,.043,.077],[-1.626,.421,1.564,.064,.109],[-.295,.335,1.492,.019,.042])
  skin(ceramic,[-1.77,.452,1.522,.023,.052],[-1.593,.52,1.589,.012,.09],[-1.242,.496,1.629,.017,.041])
}

// The root casing sits behind the pilot. Segmented ablator tiles and
// their thermal probes leave the entire circular jet throat clear.
function collar(d,small,guide){
  const n=small?6:9,step=2*Math.PI/n
  const p=(a,r,x)=>[x,r*Math.sin(a),r*Math.cos(a)]
  for(let i=0;i<n;i++){
    const a=step*(i+.034),b=step*(i+.957)
    d.plate(i%3===1?steel:shell,[.134,0,0],p(a,.206,-2.945),p(b,.206,-2.945),
      p(b,.248,-2.945),p(a,.248,-2.945))
    const start=p(a+.113,.219,-2.947),end=p(b-.117,.219,-2.947)
    const mid=(a+b)*.5
    strip(d,i%3===1?copper:running,start,end,[0,.014*Math.sin(mid),.014*Math.cos(mid)])
    guide(i*.77)
  }
}

function fairing(d,s,small){
  const {deck,flank}=plating(d,s)
  deck(steel,[.354,.049],-.127,[-2.755,.019],[-1.222,.041],[-1.73,.205],[-2.54,.168])
  deck(carbon,[.36,.049],-.094,[-2.641,.044],[-1.474,.062],[-1.801,.163],[-2.497,.146])
  deck(shell,[.383,.059],-.133,[-2.707,.173],[-1.661,.179],[-1.426,.292],[-1.97,.309])
  strip(d,running,[-2.574,.235,.164*s],[-1.725,.285,.188*s],[0,0,.019*s])
  // A stiff, dark lamination along each canted rudder.
  const panel=(color,z,w,...points)=>d.plate(color,[0,0,s*w],
    ...points.map(([x,y])=>[x,y,s*(z+.61*y)]))
  panel(shell,.399,.069,[-2.405,.469],[-2.296,.518],[-1.306,.137],[-1.763,.137])
  panel(carbon,.389,.081,[-2.346,.466],[-2.267,.484],[-1.534,.173],[-1.802,.174])
  if(small)return
  // Canted herringbone vanes bracket the dorsal intercooler.
  for(let i=0;i<6;i++){
    const x=-2.544+.139*i
    deck(i===1?ceramic:shell,[.383,.049],-.041,[x,.04],[x+.073,.049],[x+.156,.158],[x+.087,.154])
  }
  flank(steel,.061,.042,[-1.633,.239],[-1.321,.217],[-.61,.274],[-.94,.326])
  deck(carbon,.169,-.087,[-2.212,.347],[-1.533,.332],[-1.659,.609],[-2.166,.578])
  for(let i=0;i<4;i++){
    const z=.367+i*.053
    deck(steel,[.345,.077],-.039,[-2.124,z],[-1.656,z+.012],[-1.664,z+.039],[-2.098,z+.036])
  }
  strip(d,copper,[-2.218,.111,.392*s],[-2.218,.111,.531*s],[0,.028,0])
  flank(alloy,[.652,.18],.036,[-2.594,.137],[-2.093,.138],[-1.954,.247],[-2.313,.215])
  flank(carbon,[.686,.18],.017,[-2.474,.154],[-2.173,.154],[-2.059,.224],[-2.323,.201])
  flank(ceramic,[.691,.18],.014,[-2.451,.159],[-2.413,.155],[-2.275,.206],[-2.322,.207])
  deck(shell,[.497,.157],-.084,[-1.736,.65],[-1.287,.747],[-1.516,1.123],[-1.697,.986])
  deck(carbon,[.506,.157],-.042,[-1.681,.697],[-1.367,.757],[-1.523,1.052],[-1.654,.952])
  lights(d,running,[-1.673,.251,.741*s],[-1.62,.259,.97*s],[.141,.022,0],4)
}

export function interceptor(d,small){
  const bell=(x,y,z,r)=>tube(d,carbon,{sides:small?6:9},[x,y,z,r,r],[x+.084,y,z,r*1.14,r*1.14],[x+.278,y,z,r,r])
  tube(d,carbon,{sides:small?6:10,steps:small?5:9},[-2.779,0,0,.184,.194],[-1.33,.007,0,.204,.299],
    [-.413,.011,0,.184,.331],[.434,-.007,0,.145,.242],[1.151,-.068,0,.086,.129])
  d.nozzle(-2.961,0,0,.192,bell)
  const {guide,lamps}=launchGuides(d.lights)
  cockpit(d,small)
  collar(d,small,guide)
  for(const s of [-1,1]){
    const {skin,deck,lit}=plating(d,s)
    skin(steel,[-2.186,0,.464,.147,.152],[-1.132,.011,.429,.169,.207],
      [.047,.013,.399,.113,.171],[.733,.023,.434,.049,.051])
    skin(shell,[-1.783,.077,.326,.044,.095],[-.726,.093,.239,.088,.17],
      [.25,.12,.171,.071,.09],[1.222,-.011,.133,.029,.056])
    d.nozzle(-2.329,0,s*.464,.124,bell)
    accelerator(d,s,small)
    talon(d,s,small)
    fairing(d,s,small)
    if(small)continue
    for(let i=0;i<5;i++){
      const x=-1.515+i*.118
      deck(i===3?copper:carbon,.154,.034,[x,.335],[x+.048,.335],[x+.104,.522],[x+.041,.522])
    }
    lit.skin(running,[-.244,.211,.167,.011,.019],[.24,.185,.176,.012,.016],[.781,.073,.113,.009,.017])
  }
  return d.finish({lamps})
}
