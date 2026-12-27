import {hoop,sweep,tube} from './forms.js'
import {hinges} from './hinges.js'
import {classes} from '../classes.js'

// Ironclad hulls expose the breech and radiator, but keep the crew and
// magazines behind long, overlapping slopes of carburized steel.
const pit='#0e151d',cast='#232931',steel='#3e4850',ash='#646861',nickel='#92928a'
const oxide='#633829',red='#8e4026',brass='#a67c49'
const ember='#b44015',hot='#ed9653',white='#c5d7d4'
const sides=[-1,1]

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
function driver(d,small,x,y,z,length,r){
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
    for(let i=0;i<5;i++){
      const u=.47+.042*i
      slab(d,i===0?brass:cast,start+length*u,y,z+s*(.82-.44*(u-.47))*r,.021*length,1.38*r,.16*r,.19*r)
    }
  }
}

function rivet(d,small){
  const jet=drive(d,small),{turn,finish}=hinges(d,classes.rivet.scale)
  // The pilot sits to port of a fixed accelerator. A split gyroscope
  // surrounds its muzzle, clear of the slot along the firing axis.
  d.loft(cast,[-1.88,.01,-.63,.43,.48],[-1.29,.04,-.52,.49,.59],[.17,.03,-.33,.38,.54],[1.84,-.05,-.13,.089,.17])
  d.loft(steel,[-1.93,.29,-.65,.13,.31],[-1.04,.4,-.54,.21,.34],[.24,.27,-.32,.19,.32],[1.57,.02,-.16,.061,.16])
  d.loft(steel,[-1.47,-.08,.32,.21,.23],[-.81,.06,.29,.32,.44],[.28,.01,.14,.26,.32])
  tube(d,pit,{sides:small?6:8,steps:small?4:7},[-1.43,.34,-.53,.1,.23],[-.62,.49,-.46,.21,.243],[.29,.38,-.31,.154,.181],[.76,.18,-.26,.033,.075])
  driver(d,small,2.8,0,0,3.54,.31)
  hoop(d,brass,{x:.82,r:.472,long:.047,deep:.038,steps:small?9:13,sides:4})
  for(const s of sides){
    const rib=(c,...p)=>sweep(d,c,{up:[0,1,0],sides:4,steps:small?4:7},...p.map(([x,y,z,h,w])=>[x,y,z*s,h,w]))
    // A continuous swept spar tips once on the way out and again on
    // the return. The exposed trailing edge doubles as a heat sink.
    rib(cast,[1.09,-.07,.27,.12,.19],[-.03,.04,1.08,.12,.17],[-1.08,.18,1.87,.071,.11],[-1.75,.41,1.42,.061,.084],[-1.58,.81,.82,.025,.048])
    rib(steel,[.96,.03,.24,.135,.17],[-.12,.11,.99,.094,.22],[-1.13,.251,1.79,.084,.11],[-1.84,.49,1.51,.061,.081],[-1.63,.843,.84,.023,.04])
    rib(oxide,[.77,-.06,.51,.069,.092],[-.16,.091,1.34,.056,.073],[-1.11,.16,1.97,.048,.045],[-1.84,.49,1.61,.019,.032])
    // Swept ventral stabilizers give the airframe its split tail.
    d.loft(steel,[-1.84,-1.23,.38*s,.046,.048],[-1.41,-.73,.52*s,.137,.072],[-.88,-.23,.43*s,.24,.089],[.34,-.19,.24*s,.073,.046])
    d.loft(oxide,[-1.82,-1.19,.41*s,.041,.046],[-1.36,-.67,.57*s,.098,.047],[-1.09,-.21,.52*s,.08,.019])
    d.lights.panel(s>0?hot:white,-1.07,.19,1.934*s,.105,.034,.028)
    if(small)continue
    rib(pit,[.74,-.08,.23,.073,.11],[-.13,-.09,.86,.066,.094],[-.92,.1,1.41,.03,.067],[-1.55,.47,1.51,.03,.046])
    for(let i=0;i<4;i++){
      const x=-1.18+i*.102
      slab(d,i===0?red:ash,x,.17,(1.632-.08*i)*s,.043,.11,.32,.034)
    }
    d.lights.panel(ember,.36,0,.24*s,.53,.038,.045)
  }
  d.loft(steel,[-2.17,1.16,.03,.04,.032],[-1.48,.58,.04,.22,.069],[-.68,.37,.09,.19,.071],[-.12,.22,.15,.062,.047])
  d.loft(red,[-2.14,1.15,.025,.048,.037],[-1.58,.786,.092,.057,.032],[-.84,.49,.121,.046,.023])
  d.loft(steel,[-1.82,.38,-.71,.051,.056],[-.92,.583,-.66,.041,.052],[.44,.36,-.49,.03,.024])
  turn([1,0,0],[0,0,0],.49,0,0,()=>{
    for(const s of sides){
      const a=s>0?0:1
      hoop(d,steel,{x:.879,r:.544,long:.23,deep:.071,from:a-.283,to:a+.337,steps:small?4:8,sides:4,lean:.19})
      hoop(d,red,{x:.934,r:.598,long:.144,deep:.042,from:a-.235,to:a+.147,steps:small?3:6,sides:4,lean:.19})
    }
  })
  if(!small){
    for(let i=0;i<4;i++){
      slab(d,i===0?brass:cast,-1.32+.204*i,.311,.34,.094,.064,.42,.058)
      slab(d.lights,ember,-1.32+.204*i,.27,.556,.071,.03,.04)
    }
    d.loft(ash,[-1.92,.13,-1.01,.058,.081],[-1.03,.24,-1.02,.067,.117],[.51,.03,-.72,.039,.037])
    d.loft(steel,[-1.79,-.08,.62,.047,.116],[-1.19,.01,.69,.096,.076],[.44,-.06,.51,.037,.039])
  }
  jet(-2.12,0,-.66,.41)
  jet(-1.5,-.08,.32,.17)
  return {...finish(),hearths:[[-1.7,-.02,-.64,.32]]}
}

function anvil(d,small){
  const jet=drive(d,small),{turn,finish}=hinges(d)
  // Two armoured saddles flank an open bridge. The stern is high, the
  // forward deck drops almost to the plane of the lateral torpedo rail.
  d.loft(pit,[-4.18,-.05,0,.62,1.04],[-3.23,.02,0,1.38,1.17],[-2.24,.11,-.13,1.41,.94],[-.74,.19,-.25,.68,.44],[1.56,.23,-.24,.45,.52],[2.99,.16,-.03,.96,1.01],[4.29,-.16,-.08,.23,.47])
  d.loft(steel,[-3.91,.54,-.58,.29,.57],[-2.77,1.16,-.39,.53,.74],[-1.88,1.23,-.33,.291,.54],[.28,.6,-.27,.09,.19])
  d.loft(steel,[-3.76,-.78,.09,.32,.82],[-2.6,-1.09,.21,.33,.74],[-1.62,-.69,.13,.22,.46],[.82,-.21,.06,.076,.26])
  d.loft(ash,[.86,.34,.05,.22,.45],[2.43,.79,.38,.43,.98],[3.23,.72,.44,.49,.79],[4.61,.14,.12,.064,.24])
  d.loft(cast,[.17,-.18,-.38,.09,.26],[1.83,-.19,-.46,.46,.74],[2.71,-.48,-.5,.41,.83],[4.36,-.23,-.15,.096,.27])
  d.loft(red,[1.59,.48,-.49,.14,.23],[2.33,.64,-.57,.23,.26],[3.31,.53,-.42,.21,.16],[4.58,.06,-.06,.08,.15])
  // Slotted mantles pivot on the shoulders of the hammer. Their broad
  // outer edges taper to fine return paths behind the drive cluster.
  for(const s of sides){
    const p=(x,y,z,h,w)=>[x,y,z*s,h,w]
    const beam=(c,...rows)=>sweep(d,c,{up:[0,1,0],steps:small?5:8,sides:small?4:5},...rows)
    d.loft(cast,p(-4.29,-.06,.78,.62,.59),p(-3.55,-.03,.95,.77,.71),p(-2.01,.16,1.16,.41,.54),p(-.22,.39,1.57,.21,.13))
    beam(steel,p(-3.6,.01,.37,.45,.48),p(-1.11,.26,1.14,.33,.45),p(.41,.44,1.52,.24,.31),p(2.17,.54,1.35,.22,.53),p(3.76,.25,.42,.18,.46))
    beam(oxide,p(-2.44,.52,.76,.19,.24),p(-.89,.71,.99,.14,.18),p(.84,.72,1.46,.104,.09),p(3.17,.66,1.04,.08,.16))
    beam(cast,p(3.46,.09,.22,.36,.33),p(2.82,.18,1.76,.38,.43),p(1.84,.16,2.77,.31,.39),p(.1,.06,3.98,.16,.22),p(-1.43,.08,4.19,.13,.16))
    beam(ash,p(3.87,.02,.31,.213,.26),p(3.16,.12,1.79,.31,.23),p(2.05,.14,2.85,.29,.19),p(.3,.08,4.01,.14,.21),p(-1.56,.09,4.29,.061,.071))
    d.loft(steel,p(-3.13,.14,1.04,.41,.46),p(-2.39,.36,1.43,.29,.29),p(-1.11,.43,1.88,.169,.16))
    turn([1,0,0],[0,.12,s*1.65],.58,.178*s,.72,()=>{
      beam(steel,p(2.35,.22,1.24,.27,.25),p(1.21,.46,2.63,.32,.54),p(-.51,.74,3.51,.21,.58),p(-2.78,.48,3.26,.19,.36),p(-4.68,.04,2.41,.066,.102))
      beam(cast,p(2.13,.32,1.85,.25,.13),p(.48,.62,2.29,.18,.31),p(-1.21,.79,2.49,.18,.27),p(-3.8,.34,2.71,.19,.21),p(-4.77,.06,2.4,.046,.09))
      beam(oxide,p(1.43,.71,2.64,.1,.143),p(-.68,.9,3.74,.13,.23),p(-2.67,.66,3.53,.1,.21),p(-4.67,.07,2.49,.048,.077))
      if(small)return
      beam(nickel,p(1.91,.41,2.27,.073,.06),p(.14,.81,3.83,.083,.15),p(-1.9,.81,3.79,.089,.092),p(-3.9,.29,3.03,.048,.046))
      for(let j=0;j<5;j++){
        const x=-2.51+.578*j,z=(3.31+.15*Math.sin(j*.5))*s
        slab(d,j===0?red:ash,x,.82,z,.117,.086,.36,-.11)
      }
    })
    d.lights.panel(hot,-1.4,.097,4.25*s,.195,.041,.039)
    if(small)continue
    for(let i=0;i<8;i++){
      const x=-1.24+.307*i
      const y=.42+.061*i,z=(1.03+.048*i)*s
      slab(d,steel,x,y-.16,z,.11,.44,.24,.076)
      slab(d.lights,i%4?hot:ember,x,y,z+.12*s,.13,.036,.048)
    }
    beam(steel,p(-1.64,.4,1.71,.13,.21),p(-1.93,.48,2.21,.16,.14),p(-1.77,.53,2.59,.12,.16))
    d.loft(oxide,p(-4.26,.42,.93,.118,.24),p(-3.33,.68,1.19,.24,.19),p(-1.74,.49,1.21,.07,.07))
    for(let j=0;j<6;j++){
      const x=-3.83+j*.26
      slab(d,j===2?brass:steel,x,.04,1.387*s,.118,.72,.112,.23)
    }
    d.lights.panel(ember,3.11,.31,1.67*s,.314,.048,.066)
  }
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
