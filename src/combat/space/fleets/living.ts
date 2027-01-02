import {scute} from '../forms.js'
import {livingSkin} from './livingSkin.js'
import {baleen,reservoir,sickles} from './livingAnatomy.js'

// Brood. Nothing here is built: a spine grows, shells overlap on its back,
// ribs hang below it. Coordinates are [x,y,z,half-height,half-width] along
// each limb, from its root to its tip, so the sway always starts at zero.
const shell='#354149',plum='#493530',teal='#304248',hide='#241817',flesh='#612d1d',ink='#0f0808'
const horn='#88785f',tusk='#b8a483',rose='#d85423',mint='#7fe7cb'
const {sin,cos,PI}=Math
const both=[-1,1],shellLook={light:-1,belly:.62}

// The outline of a body between its sections: middle height and both radii.
function outline(rows){
  return x=>{
    let i=1
    while(i<rows.length-1&&rows[i][0]<x)i++
    const a=rows[i-1],b=rows[i],u=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))),s=u*u*(3-2*u)
    return [1,3,4].map(n=>a[n]+(b[n]-a[n])*s)
  }
}

// Shells lie over one another from the head to the tail. Each starts under
// the one before it and flares at its free edge, where a dark gap opens.
function carapace(d,at,{from,to,count,reach=1.75,wall=.1,flare=.2,sides=8,spike=0,colors=[shell,teal,plum]}){
  const step=(from-to)/count,rim=scute(sides,reach,wall)
  for(let i=0;i<count;i++){
    const x=from-step*i,end=x-step*1.42
    const row=(q,grow,lift)=>{const [y,h,w]=at(q);return [q,y+lift*h,0,h*grow,w*grow]}
    d.tube(colors[i%colors.length],{...shellLook,rim,steps:2,light:-2,sway:step*.32,stiff:1.55,seed:i*1.7},
      row(x,.83,-.06),row(x-step*.42,.97,0),row(x-step*1.05,1.02+flare*.39,.04),row(end,1.04+flare,.08))
    if(!spike)continue
    const [y,h]=at(x-step),top=y+h*(1.04+flare*.4)
    d.tube(horn,{...shellLook,sides:5,steps:2},[x-step*.72,top-h*.1,0,spike*.3,spike*.2],
      [x-step*1.2,top+spike*.5,0,spike*.16,spike*.1],[x-step*1.9,top+spike*1.1,0,0,0])
  }
}

// A fleshy funnel around a drive. The light sits inside its rim.
function siphon(d,x,y,z,r,color=flesh){
  d.tube(color,{sides:8,steps:2,seed:x},[x+r*4.2,y*.86,z*.7,r*.4,r*.35],[x+r*2,y*.97,z*.95,r*1.22,r*1.1],
    [x+r*.6,y,z,r*1.02,r*.98],[x,y,z,r*1.3,r*1.26])
  d.vent(rose,x-.012,y,z,r*.66)
}

const bulb=(d,color,x,y,z,r,options?)=>d.tube(color,{sides:6,steps:2,light:1,...options},
  [x-r,y,z,0,0],[x-r*.55,y,z,r*.82,r*.82],[x+r*.45,y,z,r*.86,r*.86],[x+r,y,z,0,0])

// Lamprey. A hooked mouth on a bent spine, two sickles swept forward.
function lamprey(d,small){
  const steps=small?2:3,sides=small?6:9
  const body=[[-1.7,.02,0,.13,.12],[-.95,.05,0,.3,.29],[0,.16,0,.46,.42],[.8,.2,0,.43,.42],[1.5,.08,0,.3,.33],[2.02,0,0,.25,.28]]
  const at=outline(body)
  d.tube(hide,{sides,steps},...body)
  carapace(d,at,{from:1.72,to:-1.35,count:small?4:6,sides:small?4:6,spike:small?0:.25,reach:1.731,flare:.33})
  d.tube(plum,{sides:small?6:8,steps,sway:.5,seed:2},[-1.5,.03,0,.17,.14],[-2.3,.16,0,.11,.08],[-3,.52,0,.12,.035],[-3.5,1.02,0,.07,.015],[-3.6,1.32,0,0,0])
  // The mouth: a hot throat behind four hooks that spread before a bite.
  d.tube(ink,{sides:10,steps:1},[1.95,0,0,.3,.32],[2.13,0,0,.33,.35])
  bulb(d,rose,2.13,0,0,.26,{sides:8,light:1.74})
  for(let i=0;i<4;i++){
    const a=PI*(.25+.5*i),y=cos(a),z=sin(a)
    d.tube(i%2?teal:horn,{sides:6,steps,gape:.34,light:-1,up:[0,y,z],seed:i},
      [1.67,.24*y,.26*z,.154,.172],[2.251,.655*y,.621*z,.142,.137],
      [2.827,.816*y,.749*z,.087,.119],[3.321,.633*y,.644*z,.046,.054],[3.891,.139*y,.091*z,0,0])
    // Hooks follow the gape at the attachment point, even when the
    // mouth snaps shut. The lumen remains clear for the pulse emitter.
    for(let j=0;j<(small?1:3);j++){
      const u=j*.178
      d.tube(tusk,{sides:4,steps:1,light:-4,seed:.155+.026*j,up:[1,0,0]},
        [2.538+u,(.724+.013*j)*y,(.691+.009*j)*z,.068,.054],
        [2.46+u,(.397+.061*j)*y,(.371+.044*j)*z,0,0])
    }
  }
  d.tube(teal,{sides:small?6:8,steps,sway:.13,light:-1},[.64,.52,0,.31,.11],[-.21,.85,0,.14,.064],[-1.26,.98,0,.11,.029],[-2.363,1.008,0,0,0])
  for(const s of both){
    siphon(d,-1.12,.02,.5*s,.21)
    // Thin along the flow, broad across it: a sickle, not a wing.
    d.tube(plum,{sides:small?8:10,steps:steps+1,sway:.2,stiff:2.2,seed:s},[.1,.2,.25*s,.193,.37],[-.719,.136,1.266*s,.091,.307],
      [-.23,.54,2.21*s,.066,.379],[.98,.37,2.98*s,.046,.2],[3.33,-.461,2.123*s,0,0])
    d.tube(shell,{sides:6,steps,light:-1,sway:.13,stiff:2.2,seed:s},[1.21,.22,.33*s,.143,.151],[.534,.141,1.13*s,.074,.1],[.028,.462,1.99*s,.143,.069],[.53,.47,2.71*s,.042,.041])
    d.tube(flesh,{sides:6,steps,sway:.18,seed:4},[-.5,-.16,.25*s,.07,.2],[-1,-.5,.7*s,.045,.17],[-1.75,-.74,1.12*s,0,0])
    // Barbed vanes bridge the two long bones at the outer elbow.
    d.tube(horn,{sides:5,steps:2,light:-1,sway:.11,seed:s},[-.23,.49,2.13*s,.066,.16],
      [.86,.43,2.82*s,.071,.104],[2.276,.091,2.496*s,.05,.058],[3.33,-.461,2.123*s,0,0])
    // The aft filaments split around the tail. Fine bones over the
    // elbow fan apart, leaving a hollow between the two forearms.
    d.tube(teal,{sides:5,steps:2,light:-1,sway:.32,seed:s},[-1.28,.17,.1*s,.071,.1],
      [-2.32,.19,.53*s,.054,.072],[-3.29,.34,.81*s,.028,.04],[-3.924,.624,1.027*s,0,0])
    for(let i=0;i<(small?3:6);i++){
      const u=i/(small?2:5),z=.81+1.24*u
      d.tube(i%2?horn:tusk,{sides:4,steps:1,light:-3,sway:.078,seed:i},[-.559+.216*u,.199+.263*u,z*s,.041,.054],
        [.07-.26*u,.02+.3*u,(z-.23)*s,.032,.042],[1.08-.94*u,.15+.17*u,(z-.34)*s,.021,.027])
    }
    bulb(d,mint,1.36,.24,.27*s,.091)
    if(small)continue
    for(let i=0;i<5;i++){
      const x=-.23+.36*i,z=2.28+.172*i-.013*i*i
      d.tube(i%2?teal:horn,{sides:5,steps:2,light:-1},[x,.46-.04*i,z*s,.11,.09],
        [x-.29,.38-.05*i,(z+.34)*s,.065,.05],[x-.59,.33-.082*i,(z+.53)*s,0,0])
    }
    for(let i=0;i<5;i++){
      const a=i/4,z=2.782-.421*a
      d.tube(horn,{sides:4,steps:1,light:-1,sway:.08,seed:s},[1.16+1.52*a,.386-.455*a,z*s,.079,.049],
        [1.32+1.52*a,.221-.49*a,(z-.37+.19*a)*s,0,0])
    }
    bulb(d,mint,1.1,.26,.36*s,.045,{sides:5,steps:1})
    // Paired gills flush in sequence along the back of each sickle.
    for(let i=0;i<3;i++){
      const x=-.268+.251*i,z=2.105+.212*i
      d.tube(mint,{sides:4,steps:1,light:1.021,seed:i*.61,up:[0,0,1]},
        [x,.488,z*s,.013,.024],[x+.072,.591,(z+.142)*s,.041,.046],
        [x+.106,.565,(z+.179)*s,.008,.013])
    }
    for(let i=0;i<2;i++)d.tube(flesh,{sides:5,steps,sway:.62,seed:i*2+s},[-1.1,-.2,(.12+.2*i)*s,.05,.05],
      [-2.05,-.42-.12*i,(.3+.25*i)*s,.032,.032],[-3.2,-.35-.3*i,(.38+.4*i)*s,0,0])
    for(let i=0;i<3;i++)bulb(d,rose,.75-.5*i,-.06-.02*i,(.381-.011*i)*s,.063)
  }
  sickles(d,small)
  return d.finish({skin:()=>livingSkin(3.21,.82,3.07/(small?4:6)*.8,'#6aecde')})
}

// Thresher. A flat armoured head with pincers, an open cage of ribs around
// its brood and a scythe of a tail, half as tall as the ship is long.
function thresher(d,small){
  const steps=small?2:3,sides=small?10:14
  const body=[[-3.7,.28,0,.24,.2],[-2.7,.3,0,.5,.55],[-1.2,.5,0,.55,.8],[.4,.6,0,.56,.88],[1.7,.42,0,.52,.95],[2.8,.12,0,.42,.92],[3.5,0,0,.26,.62]]
  const at=outline(body)
  d.tube(hide,{sides,steps},...body)
  carapace(d,at,{from:3.3,to:-3.1,count:small?6:9,sides:small?6:9,spike:small?0:.4,reach:1.5,flare:.17})
  // A forked, armoured tail curls over the spine. The tall outer blade
  // is a single cutting edge. A hanging barbed stinger fills the gap.
  d.tube(plum,{sides:small?8:10,steps,sway:.32,stiff:2.4},[-3.4,.3,0,.3,.2],[-4.4,.62,0,.46,.13],[-5.15,1.55,0,.5,.08],
    [-5.05,2.58,0,.38,.072],[-4.21,3.55,0,.32,.067],[-2.63,4.24,0,.26,.053],[-.64,4.66,0,.14,.037],[1.24,4.19,0,0,0])
  d.tube(teal,{sides:6,steps,light:-1,sway:.39,stiff:2.4},[-3.6,.5,0,.2,.16],[-4.35,1,0,.15,.12],[-4.61,1.75,0,.12,.1],
    [-4.02,2.87,0,.17,.13],[-2.51,3.51,0,.17,.15],[-1.06,3.79,0,.32,.23],[.21,3.33,0,.19,.13],[.82,2.63,0,0,0])
  bulb(d,rose,-.62,3.58,0,.22,{sides:7,steps:1,light:1.55,sway:.24,base:1})
  const barbs=small?5:9
  for(let i=0;i<barbs;i++){
    const u=i/(barbs-1),x=-3.96+3.81*u,y=3.55+1.14*sin(u*1.72)
    d.tube(i%2?horn:tusk,{sides:5,steps:small?1:2,light:-1,sway:.22},[x,y,0,.064,.083],
      [x+.18,y-.35,0,.052,.062],[x+.49,y-.78-.22*u*u,0,0,0])
    if(!small)bulb(d,mint,x,y,.07,.058,{steps:1,sides:4,sway:.1,base:1})
  }
  d.tube(plum,{sides:8,steps,sway:.3},[-3.5,.2,0,.24,.15],[-4.3,-.25,0,.24,.07],[-5,-1.05,0,.12,.03],[-5.25,-1.6,0,0,0])
  d.tube(ink,{sides:10,steps:1},[3.4,-.02,0,.27,.62],[3.62,-.02,0,.2,.5])
  bulb(d,rose,3.6,-.02,0,.32,{sides:8,light:1.74})
  // The brood: four sacs that hang behind the ribs.
  for(let i=0;i<4;i++)bulb(d,rose,1.35-.78*i,-.36-.05*sin(i*2),.06*sin(i*5),.46-.03*Math.abs(i-1),{sides:small?6:10,steps:small?2:4,light:.62,seed:i})
  for(const s of both){
    siphon(d,-2.85,.42,.72*s,.3)
    siphon(d,-2.75,-.22,.36*s,.23)
    // Pincers with teeth on the inner edge.
    d.tube(shell,{sides:small?7:10,steps:steps+1,gape:.52,light:-1},[2.55,.02,.72*s,.26,.3],[3.26,.13,1.33*s,.33,.32],[4.5,-.05,1.55*s,.24,.25],[5.55,-.19,1.56*s,.16,.12],[6.79,-.56,.86*s,0,0])
    for(let i=0;i<(small?2:4);i++){
      const x=3.68+.54*i,y=.087-.082*i,z=1.41+.11*sin(.75*i)
      d.tube(tusk,{sides:5,steps:1,light:-4,seed:.184+.059*i,up:[1,0,0]},
        [x,y,z*s,.12,.12],[x+.22,y,(z-.57)*s,0,0])
    }
    // A lower pair folds back towards the teeth, leaving open cheek slots.
    d.tube(horn,{sides:6,steps:2,light:-1,gape:.37},[2.6,.24,.57*s,.21,.23],
      [3.53,-.66,1.04*s,.14,.17],[4.64,-1.06,1.27*s,.14,.092],[6.02,-.24,1.34*s,0,0])
    const ribs=small?4:7
    for(let i=0;i<ribs;i++){
      const x=1.75-3.3*i/(ribs-1),big=1-.3*Math.abs(i/(ribs-1)-.4)
      d.tube(i%2?horn:tusk,{sides:small?5:6,steps,light:-3,sway:.26,stiff:1.3,seed:i,up:[1,0,0]},[x,.36,.62*s,.13,.09],[x-.08,-.14,1.08*big*s,.12,.07],
        [x-.2,-1.21*big,1.35*big*s,.1,.055],[x-.67,-1.89*big,.46*big*s,0,0])
    }
    // Two pairs of rays. The rear pair is short and droops.
    d.tube(plum,{sides:small?8:12,steps:steps+1,sway:.42,stiff:2,seed:1+s},[.82,.5,.6*s,.21,.97],[.35,.74,1.79*s,.19,.81],[-.25,.84,2.61*s,.14,.57],[-1.61,1.15,3.57*s,.1,.37],[-3.61,1.81,3.73*s,0,0])
    d.tube(shell,{sides:6,steps,light:-1,sway:.3,stiff:2,seed:1+s},[1.45,.55,.7*s,.17,.2],[1.12,.76,1.7*s,.12,.13],[.3,.76,2.7*s,.08,.09],[-.8,.5,3.55*s,0,0])
    d.tube(flesh,{sides:8,steps,sway:.3,seed:3+s},[-1.7,.3,.5*s,.11,.46],[-2.2,.18,1.3*s,.07,.36],[-3,-.18,2*s,.035,.16],[-3.75,-.55,2.3*s,0,0])
    for(let i=0;i<3;i++)bulb(d,mint,2.95-.24*i,.24+.06*i,(.68+.05*i)*s,.075-.012*i,{steps:1})
    if(small)continue
    for(let i=0;i<6;i++){
      const x=2.37-i*.73,w=at(x)[2]
      d.tube(horn,{sides:4,steps:1,light:-1,sway:.15,seed:i},
        [-.18-.35*i,.76+.14*i,(2.25+.26*i)*s,.137,.097],
        [-.51-.43*i,.79+.14*i,(2.61+.28*i)*s,.071,.058],
        [-.83-.51*i,.82+.14*i,(2.91+.2*i)*s,0,0])
      d.tube(i%2?plum:teal,{sides:6,steps:2,seed:s,light:-1},[x,.55,w*.81*s,.094,.22],
        [x-.39,.86,(w+.29)*s,.12,.18],[x-1.12,1.08,(w+.47)*s,0,0])
    }
    for(let i=0;i<9;i++)bulb(d,i%3?mint:rose,1.75-.42*i,.44-.02*i,(.93-.012*i*i*.8)*s,.045,{sides:5,steps:1})
    for(let i=0;i<3;i++)d.tube(flesh,{sides:5,steps,sway:.95,seed:i*2.1+s},[-2.3+.35*i,-.1,(.2+.12*i)*s,.07,.07],
      [-3.4+.2*i,-.62-.16*i,(.36+.2*i)*s,.05,.05],[-4.4,-1.05-.35*i,(.45+.34*i)*s,.03,.03],[-5.2+.2*i,-1.1-.5*i,(.4+.4*i)*s,0,0])
    for(let i=0;i<4;i++){
      const x=.56-.42*i,z=1.6+.43*i
      d.tube(i%2?plum:teal,{sides:6,steps:3,sway:.21,seed:s},[x,.67+.09*i,z*s,.15,.26],
        [x-.51,.48+.11*i,(z+.36)*s,.11,.19],[x-1.6,.18+.14*i,(z+.58)*s,0,0])
    }
    // Ridges between the fingers of the great ray.
    for(let i=0;i<3;i++)d.tube(teal,{sides:4,steps:2,light:-1,sway:.2+.05*i,stiff:2,seed:1+s},[.25-.3*i,.62,.8*s,.09,.05],[-.05-.45*i,.8,(1.6+.2*i)*s,.05,.04],[-.75-.6*i,.7,(2.5+.35*i)*s,0,0])
  }
  reservoir(d,small)
  return d.finish({skin:()=>livingSkin(2.42,.51,6.4/(small?6:9),'#d0ec8b')})
}

// Leviathan. A calm, enormous back. Everything small hangs from it: a cage
// of ribs with the brood inside, a curtain of feelers, a crown of sails.
function leviathan(d,small){
  const steps=small?2:3,sides=small?12:22
  const body=[[-6.9,.75,0,.3,.28],[-5.4,.62,0,.72,.7],[-3.4,.95,0,1.25,1.35],[-.8,1.3,0,1.72,2.05],[1.8,1.12,0,1.66,2.1],[3.9,.5,0,1.2,1.65],[5.3,.08,0,.74,1.05]]
  const at=outline(body)
  d.tube(hide,{sides,steps:steps+1},...body)
  carapace(d,at,{from:5,to:-5.6,count:small?7:10,sides:small?7:14,reach:1.42,flare:.13,wall:.06,colors:[shell,plum,shell,teal]})
  // Upper beak, a split lower jaw and four tusks around the throat.
  d.tube(shell,{sides:small?8:12,steps,light:-1},[4.3,.6,0,.62,1.05],[5.6,.45,0,.46,.86],[6.9,.22,0,.27,.5],[7.9,-.12,0,.12,.2],[9.55,-.56,0,0,0])
  d.tube(ink,{sides:12,steps:2},[5,-.12,0,.55,.86],[5.8,-.2,0,.42,.7],[6.15,-.22,0,.3,.5])
  bulb(d,rose,6.1,-.2,0,.59,{sides:10,steps:3,light:1.74})
  const tail=(z,y,s,seed)=>d.tube(plum,{sides:small?8:12,steps,sway:.75,stiff:2.2,seed},[-6.2,.72,z*.12,.17,.55],[-7.3,.82+y*.3,z*.45,.1,.62],[-8.3,.9+y*.8,z*.95,.05,.42],[-9.1,.95+y*1.3,z*1.5,0,0])
  for(const s of both){
    tail(1.6*s,.35,s,1)
    d.tube(horn,{sides:small?6:9,steps:steps+1,gape:.75,light:-1},[4.7,-.42,.72*s,.34,.32],[5.8,-.98,1.12*s,.28,.28],[7,-1.79,1.14*s,.19,.19],[8.5,-1.46,.63*s,.12,.12],[9.67,-.59,.22*s,0,0])
    d.tube(tusk,{sides:small?6:8,steps:steps+1,gape:.5,light:-1},[4.6,.2,1.25*s,.3,.28],[5.7,.15,1.85*s,.25,.24],[7,.47,1.91*s,.18,.18],[8.84,-.37,.91*s,0,0])
    siphon(d,-5.35,.62,1.02*s,.52)
    siphon(d,-4.9,-.28,.72*s,.42)
    siphon(d,-4.5,1.72,.6*s,.34)
    // The cage. Ribs lean forward, so the brood shows from the front.
    const ribs=small?5:9
    for(let i=0;i<ribs;i++){
      const u=i/(ribs-1),x=3.5-6.4*u,big=.72+.28*sin(PI*(u*.9+.1)),w=at(x)[2]
      d.tube(i%2?horn:tusk,{sides:small?5:7,steps,light:-3,sway:.49,stiff:1.3,seed:i,up:[1,0,0]},[x,.42,w*.86*s,.24,.16],[x+.1,-.92*big,(w+1.12)*s*big*1.04,.22,.13],
        [x+.43,-2.73*big,(w+.51)*s*big,.2,.11],[x+1.02,-4.28*big,w*.61*s*big,.1,.071],[x+1.93,-4.53*big,w*.32*s*big,0,0])
    }
    // The low hook and its procession of gill needles reach forward
    // under the throat. The gaps between them stay open on a broadside.
    d.tube(teal,{sides:small?6:9,steps,light:-1,sway:.28,seed:s},[3.71,.19,1.57*s,.39,.39],
      [4.67,-.85,2.14*s,.33,.23],[5.16,-2.46,2.37*s,.25,.16],[6.68,-3.53,1.6*s,.14,.12],[8.26,-3.22,.72*s,0,0])
    if(!small)for(let i=0;i<8;i++){
      const u=i/7,x=4.72+1.95*u,y=-1.24-2.05*u-.5*sin(PI*u),z=2.16-.58*u+.41*sin(PI*u)
      d.tube(i%2?tusk:horn,{sides:5,steps:2,light:-3,sway:.18,seed:i},[x,y,z*s,.11,.08],
        [x+.42,y+.17,(z-.23)*s,.079,.053],[x+1.23,y+.75,(z-.64)*s,0,0])
      bulb(d,i%3?rose:mint,x,y,(z+.13)*s,.067,{sides:4,steps:1})
    }
    // Two pairs of paddles, veined and slow.
    d.tube(plum,{sides:small?10:16,steps:steps+2,sway:.62,stiff:2,seed:s},[2.1,.55,1.6*s,.41,1.14],[1.42,.05,3.1*s,.32,.96],[-.12,-.57,4.55*s,.26,.61],[-1.92,-.9,5.44*s,.17,.44],[-4.47,-1.37,5.99*s,0,0])
    d.tube(shell,{sides:small?6:8,steps:steps+1,light:-1,sway:.48,stiff:2,seed:s},[3.35,.69,1.7*s,.42,.49],[3.09,.75,3.41*s,.32,.39],[1.62,.21,4.75*s,.25,.27],[-1.82,-.86,5.44*s,.1,.12])
    d.tube(flesh,{sides:small?8:12,steps,sway:.5,seed:2+s},[-3,.4,1.1*s,.2,.72],[-3.7,.1,2.3*s,.12,.6],[-4.8,-.45,3.3*s,.06,.3],[-6,-1,3.8*s,0,0])
    d.tube(teal,{sides:6,steps:2,sway:.16,light:-1},[3.07,.65,3.19*s,.25,.29],
      [2.83,.46,4.13*s,.24,.17],[2.19,-.06,5.58*s,.19,.12],[.73,-1.51,6.57*s,0,0])
    // Filter vanes divide the wide paddles into overlapping fingers.
    if(!small)for(let i=0;i<6;i++){
      const u=i/5,z=2.19+3.03*u,x=1.79-2.95*u*u
      d.tube(i%2?teal:plum,{sides:6,steps:3,sway:.23,seed:s},[x,.37-1.11*u,z*s,.14,.29],
        [x-1.42,.02-1.13*u,(z+.17)*s,.09,.26],[x-3.1,-.71-1.34*u,(z+.28)*s,0,0])
    }
    // A row of eyes behind the beak, the first one by far the largest.
    for(let i=0;i<(small?2:4);i++)bulb(d,mint,4.95-.5*i,.52+.05*i,(1.03+.2*i)*s,.17-.036*i,{light:1.3,steps:1})
    if(small)continue
    // Cells of light in uneven rows give the size away.
    for(let i=0;i<32;i++){
      const x=4.3-.28*i,[y,h,w]=at(x),row=i%3,a=1.5+.17*row+.05*sin(i*7)
      bulb(d,i%7===3?rose:mint,x,y+h*1.02*cos(a),w*1.03*sin(a)*s,.034+.016*Number(i%4===0),{sides:4,steps:1})
    }
    for(let i=0;i<8;i++)d.tube(horn,{sides:4,steps:1,light:-1},[3.9-1.05*i,at(3.9-1.05*i)[0]+.42,at(3.9-1.05*i)[2]*1.08*s,.09,.09],[3.2-1.05*i,at(3.9-1.05*i)[0]+.5,at(3.9-1.05*i)[2]*1.27*s,0,0])
  }
  for(let i=0;i<5;i++)bulb(d,rose,2.6-1.32*i,-1.43+.12*sin(i*2.4),.22*sin(i*4),1.06-.065*Math.abs(i-1.5),{sides:small?7:12,steps:small?2:4,light:.69,seed:i})
  // A crown of sails, tallest above the heart, with a horn along each.
  const sails=small?5:8
  for(let i=0;i<sails;i++){
    const u=i/(sails-1),x=3.3-7*u,tall=.75+2.35*sin(PI*(.16+.8*u))**1.4,[y,h]=at(x),top=y+h*1.02
    d.tube(i%2?plum:flesh,{sides:small?8:10,steps,sway:.16*tall,stiff:2.2,seed:1,light:-1.25},[x,top-.25,0,.72,.09],[x-.38,top+tall*.4,0,.55,.055],[x-1,top+tall*.8,0,.26,.03],[x-1.55,top+tall,0,0,0])
    d.tube(horn,{sides:5,steps,light:-1,sway:.16*tall,stiff:2.2,seed:1},[x+.62,top-.2,0,.15,.12],[x+.13,top+tall*.42,0,.09,.075],[x-.7,top+tall*.86,0,.05,.045],[x-1.5,top+tall*1.1,0,0,0])
  }
  // Splayed secondary crown with a deliberate cavity above the spine.
  for(const s of both){
    const leaves=small?2:5
    for(let i=0;i<leaves;i++){
      const u=i/(leaves-1),x=2.62-5.06*u,[y,h,w]=at(x),top=y+.73*h
      const height=2.58+.52*sin(PI*u)-1.12*u,spread=2.32-.76*u
      const stem=[x,top,w*.68*s,.33,.41],a=[x-.35,top+.84,(w+.53)*s,.26,.38]
      const b=[x-1.32,top+height*.86,(w+spread)*s,.19,.22],tip=[x-2.31,top+height,(w+spread+.5)*s,0,0]
      d.tube(i%2?shell:teal,{sides:small?5:7,steps:small?2:3,sway:.48,seed:s+u,light:-1.25},stem,a,b,tip)
      if(!small){
        d.tube(horn,{sides:5,steps:2,sway:.48,seed:s+u,light:-1},
          [x+.42,top,w*.67*s,.14,.17],[x+.07,top+1.37,(w+.43)*s,.09,.11],
          [x-1.11,top+height,(w+spread-.62)*s,.06,.07],tip)
        const node={sides:4,steps:1,sway:.37,seed:s+u,base:1}
        bulb(d,mint,b[0],b[1],b[2],.113,node)
        bulb(d,rose,a[0],a[1],a[2],.137,{...node,sway:.15})
      }
    }
  }
  const feelers=small?6:15
  for(let i=0;i<feelers;i++){
    const u=i/(feelers-1),x=2.8-6.4*u,z=1.15*sin(i*2.4),long=.75+.35*sin(i*1.9+1)
    const path=[[x,-.5,z,.13,.13],[x-.7*long,-2.2*long,z*1.25,.1,.1],[x-1.9*long,-3.9*long,z*1.4,.06,.06],[x-3.2*long,-4.75*long,z*1.35,.018,.018]]
    const options={sway:1.15,seed:i*1.3}
    d.tube(i%3?flesh:plum,{...options,sides:small?5:6,steps},...path)
    const [tx,ty,tz]=path[3]
    bulb(d,i%3?mint:rose,tx,ty,tz,.075,{...options,base:1,steps:1})
  }
  baleen(d,small)
  return d.finish({skin:()=>livingSkin(1.74,.35,10.6/(small?7:10),'#72bdff')})
}

export const living={lamprey,thresher,leviathan}
