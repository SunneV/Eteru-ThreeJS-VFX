import {pair,yard} from './swept.js'
import {launchGuides} from './fittings.js'
import {deckLamp,lights,strip} from './signalGlass.js'
import {plating} from './plating.js'

const carbon='#0b151e',blue='#1e3c4d',steel='#3e5565',pearl='#607483'
const nickel='#78838b',bronze='#966d46',cold='#4b9bac',honey='#c68948'

// One raked conning tower above a long ventral keel. The rear emitter
// emerges through the back of the lantern at x = -2.25.
function lantern(d,b,small){
  b.body(blue,[[-3.861,.172,0,.098,.184],[-2.45,.511,0,.219,.298],
    [-1.537,.849,0,.285,.351],[-.614,.655,0,.207,.257],[.33,.429,0,.045,.176]],9,1,.81)
  b.body(carbon,[[-2.485,1.252,0,.042,.113],[-2.184,1.282,0,.128,.371],
    [-1.748,1.249,0,.136,.401],[-1.137,.94,0,.153,.283],[-.372,.533,0,.098,.14]],9,2,.65)
  b.body(pearl,[[-2.973,1.623,0,.016,.047],[-2.193,1.388,0,.069,.358],
    [-1.723,1.373,0,.085,.418],[-.985,.998,0,.068,.228],[-.076,.563,0,.046,.169]],8,2,.58)
  for(const s of pair){
    const {flank}=plating(d,s)
    flank(steel,.142,.093,[-3.371,.337],[-1.425,.576],[-1.49,.875],[-2.718,.763])
    if(small)continue
    lights(d,cold,[-2.223,1.241,s*.388],[-1.533,1.206,s*.392],[.013,.051,0],7)
    flank(bronze,.22,.038,[-3.065,.522],[-1.981,.581],[-2.297,.702],[-2.781,.684])
  }
}

function broadside(d,b,small,s,guide){
  const row=(...path)=>path.map(([x,y,z,h,w])=>[x,y,z*s,h,w])
  // A low swept outrigger connects the five breeches. The armoured return
  // passes below the gun line so the whole lateral firing fan stays clear.
  b.body(blue,row([-4.121,-.011,1.461,.241,.247],[-3.528,.014,1.547,.351,.31],
    [-2.317,-.014,1.56,.227,.221],[-.848,.009,1.42,.206,.198],
    [.867,.011,1.23,.171,.179],[1.721,.087,.981,.108,.122],[2.718,.046,.338,.064,.143]),9,1,.65)
  b.jet(-4.312,-.03,s*1.452,.299)
  b.body(steel,row([-4.29,-.018,.359,.231,.209],[-3.651,-.089,.935,.21,.349],
    [-3.18,-.118,1.511,.233,.31],[-2.854,-.118,1.855,.085,.111]),8,1,.7)
  const sail=row([-2.48,-.423,3.012,.013,.028],[-1.618,-.392,2.973,.054,.148],
    [-.478,-.33,2.646,.146,.338],[.61,-.284,2.153,.191,.341],
    [1.507,-.166,1.405,.137,.261],[2.796,.018,.5,.068,.188],[3.38,.011,.201,.014,.063])
  b.body(steel,sail,7,2,.72)
  b.body(blue,sail.slice(1,6).map(([x,y,z,h,w])=>[x+.041,y-h*.51,z-w*s*.46,h*.79,w*.72]),6,1,.58)
  // Two separate roots, with daylight between the core and magazines.
  b.body(carbon,row([-1.621,-.393,2.873,.056,.073],[-.725,-.328,2.059,.101,.144],
    [-.664,-.113,1.417,.141,.201],[-.907,-.107,.369,.126,.23]),7)
  const {deck,flank}=plating(d,s)
  deck(nickel,[-.193,.104],-.09,[-2.274,2.989],[-.258,2.532],[.268,2.701])
  deck(pearl,[-.193,.104],-.09,[-.258,2.532],[1.621,1.232],[.268,2.701])
  deckLamp(d,s,cold,[-.158,.104],[-1.769,2.925],[.195,2.542],[-.024,2.645],[-1.39,2.913])
  // The moving shutters need a continuous hinge, even with the smaller
  // casting where the individual service covers have been removed.
  deck(steel,[-.209,.104],.102,[-1.097,2.658],[.329,2.148],[.515,2.329],[-.943,2.819])
  for(let i=0;i<5;i++){
    const x=-2.21+i*.73,z=1.55-i*.072
    b.seat(x,.35,s*z,.269)
    if(small)continue
    flank(i%2?steel:pearl,z+.132,.139,[x-.292,.017],[x-.048,-.273],[x+.211,-.186],[x+.244,.029])
    strip(d,honey,[x-.238,-.041,s*(z+.274)],[x-.101,-.201,s*(z+.274)],[.047,.015,0])
  }
  lights(d,honey,[-.969,-.211,s*2.714],[.27,-.081,s*2.277],[.047,.008,.127*s],8,guide)
  if(small)return
  b.body(nickel,row([-4.053,.212,1.448,.064,.18],[-3.611,.311,1.565,.067,.228],
    [-3.056,.283,1.554,.027,.154],[-2.267,.154,1.571,.012,.062]),5)
  deck(carbon,[-.171,.104],.044,[-1.237,2.845],[.678,2.127],[.272,2.565],[-.844,2.843])
  for(let i=0;i<6;i++){
    const x=-.841+.209*i,z=2.76-.069*i
    deck(i===4?bronze:steel,[-.107,.104],-.089,[x-.113,z-.169],[x+.037,z-.194],
      [x+.223,z+.017],[x+.1,z+.031])
  }
}

// The rear thrust frame and paired heat returns carry the bridge over
// the four bells, leaving two open windows between the tower and nacelles.
function coupler(d,s,small,guide){
  const {flank,deck}=plating(d,s)
  const rail=[-.433,-.483]
  const point=(x,y)=>[x,y,s*(rail[0]+rail[1]*x+.031)]
  flank(steel,rail,.131,[-3.663,.164],[-3.498,.061],[-1.674,1.051],[-2.046,1.178])
  flank(carbon,rail,.088,[-3.768,.251],[-3.194,.47],[-1.992,1.145],[-2.145,1.184])
  lights(d,cold,point(-3.709,.289),point(-2.191,1.163),[0,0,.044*s],11,guide,1.92)
  // Angled aft glass sits just under the rear emitter, outside its field.
  d.plate(blue,[.231,0,0],[-2.344,1.081,0],[-2.185,1.081,.408*s],
    [-2.185,1.228,.408*s],[-2.344,1.228,0])
  lights(d,honey,[-2.35,1.131,.011*s],[-2.193,1.131,.399*s],[0,.043,0],4)
  flank(blue,.047,.083,[-4.628,.271],[-3.374,.283],[-3.439,.545],[-4.221,.616])
  lights(d,honey,[-4.592,.365,.059*s],[-4.324,.596,.059*s],[0,0,.066*s],4)
  // Each outboard nacelle has a stabilizer with a raked copper tip.
  flank(blue,1.53,.129,[-4.119,.174],[-3.001,.145],[-3.224,.387],[-3.897,.839])
  flank(steel,1.585,.067,[-4.005,.277],[-3.205,.263],[-3.449,.437],[-3.903,.731])
  strip(d,cold,[-4.095,.272,1.572*s],[-3.907,.823,1.572*s],[0,0,.042*s])
  if(small)return
  flank(bronze,1.505,.202,[-3.915,.74],[-3.812,.667],[-3.65,.747],[-3.905,.932])
  flank(steel,[-.48,-.483],.045,[-3.713,.318],[-3.549,.154],[-2.107,1.047],[-2.341,1.069])
  flank(pearl,[-.351,-.483],.043,[-3.69,.301],[-3.54,.166],[-3.248,.377],[-3.392,.426])
  flank(steel,.244,.056,[-4.447,.321],[-3.005,.287],[-3.571,.496],[-4.069,.538])
  flank(carbon,.154,.064,[-4.275,.301],[-3.029,.199],[-3.461,.487],[-4.132,.456])
  for(let i=0;i<4;i++){
    const x=-4.337+i*.161
    deck(i===3?bronze:steel,[.919,.089],-.102,[x,.077],[x+.038,.07],[x+.144,.256],[x+.08,.269])
  }
  deck(steel,[1.128,.137],-.084,[-4.514,.281],[-3.657,.344],[-3.575,.556],[-4.34,.604])
  deck(blue,[1.138,.137],-.044,[-4.462,.328],[-3.734,.372],[-3.654,.51],[-4.316,.556])
  flank(nickel,1.67,.074,[-4.064,.079],[-3.309,.111],[-3.637,.366],[-3.943,.424])
  flank(blue,1.73,.049,[-4.001,.115],[-3.406,.144],[-3.688,.311],[-3.944,.368])
  lights(d,honey,[-3.973,.142,s*1.781],[-3.534,.167,s*1.781],[.021,.042,0],4)
}

export function vesper(d,small){
  const b=yard(d,small),{guide,lamps}=launchGuides(d.lights)
  const spine=[[-4.438,.021,0,.362,.747],[-3.087,.041,0,.317,.502],[-1.203,.049,0,.37,.398],
    [.142,.069,0,.477,.438],[1.462,.061,0,.397,.418],[2.871,.044,0,.19,.316],[4.963,.021,0,.031,.053]]
  b.body(steel,spine,9,1,.64)
  b.body(carbon,[[-3.563,-.112,0,.144,.358],[-1.917,-.344,0,.194,.285],
    [-.318,-.419,0,.093,.239],[1.984,-.268,0,.088,.196],[4.251,-.018,0,.011,.061]],8,1,.57)
  lantern(d,b,small)
  for(const s of pair){
    b.jet(-4.764,.01,s*.409,.388)
    broadside(d,b,small,s,guide)
    coupler(d,s,small,guide)
    const {skin,deck}=plating(d,s)
    // The pair of long chines converge in a single bayonet prow.
    skin(nickel,[.973,.231,.28,.053,.141],[1.743,.194,.457,.089,.161],
      [2.717,.163,.479,.054,.103],[4.122,.094,.181,.04,.063],[4.906,.039,.024,.014,.021])
    deckLamp(d,s,cold,[.298,-.049],[1.912,.455],[4.399,.117],[2.893,.411],[2.162,.491])
    if(small)continue
    deck(blue,[.474,-.088],-.129,[2.059,.026],[3.472,.137],[2.498,.307],[1.576,.406])
    for(let i=0;i<5;i++){
      const x=-4.342+i*.202
      deck(i===1?bronze:blue,[.231,-.028],-.144,[x,.163],[x+.164,.119],[x+.241,.664],[x+.098,.571])
    }
  }
  for(const x of [.37,1.49]){
    b.seat(x,.72-x*.074,0,.354)
    b.seat(x,-.56+x*.074,0,.309,-1)
  }
  d.lights.panel(cold,4.959,.02,0,.042,.042,.079)
  return {...d.finish({lamps}),decks:1.946,hearths:[[-1.641,1.42,.01,.91],[1.202,.258,.043,.48]]}
}
