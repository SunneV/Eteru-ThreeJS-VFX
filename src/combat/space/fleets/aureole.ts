import {plating} from '../plating.js'
import {hinges} from './hinges.js'
import {hoop,petal,sweep,tube} from './forms.js'
import {both,ivory,shade,mist,gold,bronze,night,iron,warm,pale,porcelain,drives,foil,port} from './solarYard.js'

// A broken orbital dry dock locked to the central pressure vessel at
// four diagonal gates. Behind each gate, a pair of aft-facing heat fins.
function crown(d,small){
  const n=small?7:12
  const rim=(batch,color,x,r,long,deep,from,to,steps,sides)=>hoop(batch,color,{x,y:.1,r,long,deep,from,to,steps,sides,smooth:false})
  rim(d,iron,-2.16,4.41,.43,.16,0,2,n*4,small?5:7)
  rim(d,gold,-1.82,4.4,.15,.13,0,2,n*4,small?4:5)
  rim(d,bronze,-1.89,5.095,.128,.096,0,2,n*4,4)
  rim(d,iron,-.553,3.464,.109,.081,0,2,n*4,4)
  for(let i=0;i<4;i++){
    const a=i*.5
    rim(d,ivory,-2.13,4.73,.63,.29,a-.19,a+.19,n,small?6:10)
    rim(d,shade,-2.61,4.54,.34,.23,a-.17,a+.17,n,small?5:8)
    rim(d.lights,warm,-1.96,4.21,.037,.021,a-.205,a+.205,n,4)

    const angle=Math.PI*(a+.25),c=Math.cos(angle),s=Math.sin(angle)
    const point=(x,r,h,w)=>[x,.1+c*r,r*s,h,w]
    const spine=(color,...rows)=>sweep(d,color,{up:[1,0,0],sides:small?5:7,steps:small?4:10,smooth:false},...rows)
    spine(bronze,point(.21,1.3,1.24,.39),point(-.61,2.52,.47,.23),point(-1.43,3.8,.29,.27),point(-2.04,4.8,.35,.47))
    spine(iron,point(-4.42,1.23,.83,.43),point(-3.17,2.63,.43,.26),point(-2.52,4.16,.41,.29))
    spine(gold,point(-2.27,3.98,.28,.38),point(-2.09,4.44,.44,.49),point(-2.13,4.99,.28,.28))
    // Each rotating race rests against a stationary guide, supported
    // from the diagonal spine rather than passing through a gun socket.
    sweep(d,gold,{up:[0,c,s],sides:small?5:8},point(-1.56,3.67,.17,.22),point(-.81,3.54,.114,.21),point(-.52,3.45,.103,.31))
    sweep(d,bronze,{up:[1,0,0],sides:small?5:8},point(-2.18,4.84,.165,.22),point(-1.9,5.09,.22,.21))
    const vane=(color,...rows)=>sweep(d,color,{up:[0,c,s],sides:small?6:11,steps:small?6:12,smooth:false},...rows)
    vane(shade,point(-8.99,3.54,.043,.15),point(-6.31,4.83,.14,.56),point(-3.9,5.08,.24,.68),point(-2.24,4.74,.32,.49),point(-1.13,4.67,.08,.28))
    vane(ivory,point(-8.92,3.67,.046,.09),point(-6.41,4.99,.142,.47),point(-3.8,5.2,.25,.51),point(-2.33,4.96,.21,.37),point(-1.11,4.74,.03,.19))
    vane(iron,point(-7.12,2.49,.059,.12),point(-5.3,3.16,.13,.31),point(-3.6,3.74,.16,.34),point(-2.02,4.63,.17,.27))
    if(small)continue
    for(let j=0;j<9;j++){
      const b=angle+(j-4)*.03,cos=Math.cos(b),sin=Math.sin(b)
      const spot=(r,x,h,w)=>[x,.1+cos*r,sin*r,h,w]
      sweep(d,j%4?gold:shade,{sides:5,up:[1,0,0]},spot(4.27,-1.88,.18,.05),spot(4.72,-2.01,.22,.04),spot(4.89,-2.23,.13,.03))
      const y=.1+4.38*cos,z=4.38*sin
      d.lights.plate(j%3?pale:warm,[.032,0,0],[-1.747,y-.018,z-.018],[-1.747,y-.018,z+.018],
        [-1.747,y+.018,z+.018],[-1.747,y+.018,z-.018])
    }
    for(const k of both){
      const offset=point(-4,4.71,.1,.24)
      offset[1]-=s*.42*k
      offset[2]+=c*.42*k
      vane(gold,point(-7.8,4.03,.026,.067),offset,point(-1.68,4.67,.134,.09))
    }
  }
}

// The upper pair of torches sits just above the main chamber. The
// flattened upper lip keeps all five nozzles clear of one another.
function throat(d,small){
  d.nozzle(-8.25,-.02,0,.66,()=>{
    const side={sides:small?8:16}
    tube(d,night,side,[-8.26,-.02,0,.649,.677],[-7.699,-.063,0,.632,.663],
      [-7.091,-.177,0,.771,.837],[-6.527,-.109,0,.801,.884])
    if(small)return
    tube(d,gold,side,[-8.139,-.047,0,.661,.682],[-8.039,-.056,0,.671,.691])
    tube(d,iron,side,[-7.547,-.179,0,.789,.746],[-7.166,-.163,0,.862,.923])
  })
}

// An exposed solar crucible above the axial battery. The six shutters
// orbit on two end bearings, with a bright ribbon tracing every other
// gap. Recessing the lower hemisphere protects it from the weapon arc.
function collector(d,small,turn,guide){
  const height=1.636
  const at=(x,r)=>[x,height,0,r,r]
  const skin={sides:small?8:16}
  tube(d,night,skin,at(-.31,.473),at(.102,.824),at(.349,.762))
  tube(d,night,skin,at(1.957,.647),at(2.222,.729),at(2.476,.119))
  tube(d.lights,'#bf511f',skin,at(.233,.362),at(.583,.594),at(1.111,.721),at(1.694,.586),at(2.035,.311))
  guide(0,1.103)
  tube(d.lights,'#ec9c49',skin,at(.733,.646),at(.992,.746),at(1.19,.751),at(1.481,.681))
  tube(d.lights,'#ffdc8a',skin,at(.932,.731),at(1.117,.768),at(1.271,.735))
  guide(1.78,1.349)
  for(const [x,r] of [[.159,.796],[2.074,.744]]){
    hoop(d,gold,{x,y:height,r,long:.128,deep:.065,steps:small?10:18,sides:4,smooth:false})
    if(!small)hoop(d.lights,warm,{x,y:height,r:r+.04,long:.033,deep:.044,steps:18,sides:4})
  }
  turn([1,0,0],[0,height,0],.769,0,0,()=>{
    for(let i=0;i<6;i++){
      const face=i/3
      const shell=(batch,c,r,w,sides)=>petal(batch,c,{face,sides,thick:Math.min(.051,w),smooth:false},
        [.151,height,r-.102,r-.102,.64*w],[.604,height,r+.013,r+.013,.91*w],
        [1.207,height,r+.044,r+.044,w],[1.845,height,r-.079,r-.079,.771*w],[2.082,height,r-.156,r-.156,.472*w])
      shell(d,i%2?night:bronze,.819,i%2?.262:.347,small?3:5)
      if(i%2===0){
        shell(d.lights,'#74baca',small?.838:.878,.037,3)
        guide(i,2.1)
      }
      if(!small)shell(d,i%2?shade:mist,.859,i%2?.091:.164,4)
    }
  })
}

// Two hard ridges carry the collector's load from the trailing spine
// to either side of the lance. The centre remains open to the sky.
function shoulder(d,small,s,guide){
  const {skin,flank,deck,lit}=plating(d,s)
  skin(night,[-1.303,1.627,.388,.183,.212],[-.12,1.647,.936,.448,.278],
    [1.476,1.254,.934,.357,.313],[2.561,1.324,.596,.492,.275],[5.78,.555,.284,.064,.043])
  skin(iron,[1.172,1.314,.943,.098,.116],[2.097,1.686,.832,.253,.255],
    [2.361,1.921,.421,.387,.254],[2.799,1.567,.342,.245,.147],[4.867,.713,.172,.037,.047])
  skin(ivory,[1.172,1.46,1.022,.057,.037],[2.049,1.937,.866,.132,.153],
    [2.317,2.127,.534,.28,.189],[2.709,1.673,.471,.168,.143],[4.767,.771,.326,.047,.061])
  if(!small)skin(gold,[2.046,1.988,.836,.037,.117],[2.287,2.288,.506,.122,.135],
    [2.743,1.866,.419,.068,.071],[4.014,1.124,.244,.042,.049])
  skin(porcelain,[-2.747,1.703,.582,.153,.187],[-.366,2.071,.778,.116,.221],
    [.246,1.943,.911,.158,.147],[1.449,1.421,1.067,.073,.068],[2.83,1.304,.799,.034,.038])
  // The command gallery tapers into the inner muzzle guide.
  flank(night,[1.423,-.198],-.321,[2.094,1.439],[3.214,.689],[5.922,.573],[3.897,1.193])
  lit.flank('#638f9b',[1.441,-.198],.022,[2.66,1.224],[3.472,.872],[5.314,.645],[4.126,.947])
  guide(1.42,1.83)
  deck(mist,[2.372,-.329],-.173,[2.172,.442],[2.441,.232],[5.653,.229],[4.176,.73])
  if(small)return
  for(let i=0;i<5;i++){
    const x=2.626+.284*i,y=1.274-i*.077
    flank(i===1?gold:shade,[1.462,-.198],-.054,[x,y-.403],[x+.126,y-.398],[x+.491,y+.054],[x+.28,y+.089])
  }
  skin(gold,[-5.65,1.493,.531,.036,.034],[-4.076,1.872,.838,.065,.112],
    [-1.416,1.934,.673,.121,.137],[.148,2.021,.858,.057,.109],[.979,1.718,1.006,.021,.041])
  const base=[1.54,-.076]
  deck(iron,base,-.174,[-6.337,.346],[-4.302,.548],[-1.193,.654],[-3.404,.904],[-5.276,.874])
  for(let i=0;i<8;i++){
    const x=-5.813+.292*i
    deck(i===3?bronze:porcelain,[1.66,-.076],-.224,[x,.294],[x+.164,.292],[x+.272,.803],[x+.069,.831])
    lit.deck(i%3?warm:pale,[1.681,-.076],.016,[x+.041,.389],[x+.121,.374],[x+.171,.69],[x+.093,.691])
    guide(i*.612)
  }
}

function gallery(d,small,s,guide){
  const {skin,flank,lit}=plating(d,s)
  skin(night,[-1.658,.429,1.617,.183,.106],[.293,.635,1.725,.328,.277],
    [3.586,.414,1.207,.263,.19],[6.746,.164,.644,.178,.117],[8.741,-.139,.258,.066,.059])
  skin(ivory,[-1.067,.659,1.632,.109,.106],[.416,.916,1.673,.194,.234],
    [3.821,.623,1.18,.136,.128],[7.221,.139,.537,.104,.096],[8.83,-.116,.236,.024,.016])
  flank(iron,[2.171,-.211],-.293,[.043,.362],[6.075,.154],[7.604,.181],[1.16,.896])
  lit.flank('#5ba2b2',[2.19,-.211],.019,[.293,.547],[5.981,.236],[6.676,.214],[1.603,.639])
  guide(1.141,1.61)
  if(small)return
  skin(iron,[-4.232,-.304,2.029,.064,.113],[-2.293,-.487,1.683,.187,.246],[.583,-.366,1.721,.093,.173],
    [5.82,-.207,.831,.071,.104],[7.434,-.228,.471,.038,.043])
  for(let i=0;i<9;i++){
    const x=.234+.61*i,y=.691-.047*x
    flank(i%3?porcelain:gold,[2.232,-.211],-.261,[x,y-.283],[x+.128,y-.287],[x+.431,y+.139],[x+.269,y+.126])
    flank(night,[2.245,-.211],-.071,[x+.025,y-.297],[x+.083,y-.303],[x+.311,y+.062],[x+.217,y+.029])
  }
}

export function aureole(d,small){
  const jet=drives(d,small,14),{turn,guide,finish}=hinges(d)
  const fine=small?10:16,span=small?7:15
  tube(d,night,{sides:fine,steps:span},[-7.72,0,0,.91,.98],[-5.66,.08,0,1.54,1.39],[-1.88,.09,0,1.6,1.45],[1.68,.04,0,1.17,1.03],[4.5,-.05,0,.78,.62],[7.12,-.17,0,.32,.34],[9.36,-.24,0,.083,.094])
  crown(d,small)
  // Two long swept shoulders leave a dark shear line down the spine.
  for(const s of both){
    const leaf=(color,face,...p)=>petal(d,color,{face:s*face,sides:small?4:8,steps:span,thick:.11},...p)
    shoulder(d,small,s,guide)
    gallery(d,small,s,guide)
    leaf(shade,.46,[-7.15,.08,1.08,1.49,.74],[-5.41,.17,1.64,1.91,.91],[-3.73,.15,1.86,1.78,.78],[-2.25,.04,1.76,1.51,.35])
    leaf(ivory,.32,[-2.49,.15,1.75,1.68,.64],[-.51,.15,1.81,1.68,.86],[2.25,.07,1.39,1.27,.89],[4.85,-.06,.99,.84,.83],[8.66,-.19,.25,.29,.33])
    leaf(shade,.72,[-3.53,.16,1.82,1.61,.62],[-.18,.08,1.75,1.61,.83],[3.69,-.02,1.08,1.17,.71],[5.49,-.05,.85,.77,.52],[7.4,-.17,.37,.45,.12])
    d.loft(gold,[-.84,.01,s*1.6,.097,.11],[2.29,.05,s*1.21,.095,.11],[5.73,-.12,s*.73,.064,.08],[8.9,-.24,s*.21,.074,.061])
    d.loft(iron,[-7.39,.05,1.62*s,.44,.47],[-6.2,.08,1.7*s,.58,.57],[-4.7,.1,1.58*s,.46,.39],[-3.2,.12,1.4*s,.25,.26])
    foil(d,ivory,s,false,small?5:13,[-7.61,-4.32,.81,.62,.31],[-6.94,-4.56,1.84,.49,.25],[-7.72,-5.51,2.44,.09,.16],[-8.55,-7.24,3.12,-.31,.088])
    jet(-7.5,.05,1.62*s,.36)
    jet(-7.75,.62,.52*s,.3)
    port(d,small,3.3,.06+1.02*s,0,.16,s,0)
    port(d,small,2.4,.05,1.02*s,.16,0,s)
    port(d,small,0,.1,1.43*s,.18,0,s)
    for(const k of both)port(d,small,-1.95,.1+3.12*k,3.12*s,.24,.7*k,.7*s)
    if(small)continue
    leaf(mist,.28,[-.87,.21,1.87,1.79,.21],[1.01,.14,1.68,1.51,.37],[3.24,.04,1.29,1.12,.42],[6.68,-.08,.65,.59,.22],[8.53,-.18,.28,.33,.06])
    leaf(iron,.66,[-7.42,.09,.91,1.17,.71],[-6,.01,1.46,1.9,.46],[-4.6,-.13,1.88,1.72,.38],[-3.4,-.22,1.91,1.42,.21])
    const {flank,lit}=plating(d,s)
    for(let i=0;i<18;i++){
      const x=-1.05+i*.409,z=1.79-.136*(x+1.05)
      flank(i%4?bronze:gold,[z+.14+.136*x,-.136],-.298,[x,-.17],[x+.251,-.187],[x+.184,-.019],[x,.049])
      lit.flank(i%5?warm:pale,[z+.14+.136*x,-.136],.017,[x+.029,-.094],[x+.167,-.094],[x+.141,-.068],[x+.022,-.068])
      guide(i*.318)
    }
    for(let i=0;i<7;i++){
      const x=-6.6+i*.32
      flank(i%3?iron:gold,1.72,-.417,[x,-1.17],[x+.117,-1.15],[x+.184,-.351],[x+.042,-.438])
    }
  }
  d.loft(bronze,[-6.6,.65,0,.84,.96],[-3.76,1.09,0,.83,.78],[.35,1.04,0,.48,.56],[5.12,.59,0,.15,.23],[9.42,-.22,0,.083,.087])
  d.loft(ivory,[-6.43,1.39,0,.18,.66],[-4.7,1.71,0,.42,.75],[-1.29,1.76,0,.29,.56],[2.31,1.22,0,.14,.46],[4.93,.67,0,.098,.17])
  d.loft(iron,[-4.58,-1.41,0,.36,.91],[-.79,-1.73,0,.39,.72],[2.33,-1.13,0,.19,.52],[6.97,-.56,0,.087,.26])
  collector(d,small,turn,guide)
  throat(d,small)
  return {...finish(),decks:1.95,hearths:[[-2,.1,0,2.2],[1.236,2.4,0,1.32],[-6.9,.1,0,1.7]]}
}
