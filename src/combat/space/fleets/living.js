import {scute} from '../forms.js'
import {livingSkin} from './livingSkin.js'

// Brood. Nothing here is built: a spine grows, shells overlap on its back,
// ribs hang below it. Coordinates are [x,y,z,half-height,half-width] along
// each limb, from its root to its tip, so the sway always starts at zero.
const shell='#1a0c33',plum='#2d1145',teal='#082a33',hide='#1d0d25',flesh='#3b1036',ink='#0b0512'
const horn='#6c5c84',tusk='#a892ab',rose='#ff2d8c',mint='#36ffa8'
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
    d.tube(colors[i%colors.length],{...shellLook,rim,steps:3,seed:i*1.7},
      row(x,.97,0),row(x-step*.5,1.05,.01),row(x-step*1.05,1.05+flare*.45,.02),row(end,1.05+flare,.035))
    if(!spike)continue
    const [y,h]=at(x-step),top=y+h*(1.04+flare*.4)
    d.tube(horn,{...shellLook,sides:5,steps:2},[x-step*.72,top-h*.1,0,spike*.3,spike*.2],
      [x-step*1.2,top+spike*.5,0,spike*.16,spike*.1],[x-step*1.9,top+spike*1.1,0,0,0])
  }
}

// A fleshy funnel around a drive. The light sits inside its rim.
function siphon(d,x,y,z,r,color=flesh){
  d.tube(color,{sides:10,steps:3,seed:x},[x+r*4.2,y*.86,z*.7,r*.4,r*.35],[x+r*2,y*.97,z*.95,r*1.22,r*1.1],
    [x+r*.6,y,z,r*1.02,r*.98],[x,y,z,r*1.3,r*1.26])
  d.vent(rose,x-.012,y,z,r*.66)
}

const bulb=(d,color,x,y,z,r,options)=>d.tube(color,{sides:6,steps:2,light:1,...options},
  [x-r,y,z,0,0],[x-r*.55,y,z,r*.82,r*.82],[x+r*.45,y,z,r*.86,r*.86],[x+r,y,z,0,0])

// Lamprey. A hooked mouth on a bent spine, two sickles swept forward.
function lamprey(d,small){
  const steps=small?2:4,sides=small?8:12
  const body=[[-1.7,.02,0,.13,.12],[-.95,.05,0,.3,.29],[0,.16,0,.46,.42],[.8,.2,0,.43,.42],[1.5,.08,0,.3,.33],[2.02,0,0,.25,.28]]
  const at=outline(body)
  d.tube(hide,{sides,steps},...body)
  carapace(d,at,{from:1.72,to:-1.35,count:small?4:6,sides:small?6:8,spike:small?0:.26,reach:1.62})
  d.tube(plum,{sides:small?6:8,steps,sway:.5,seed:2},[-1.5,.03,0,.17,.14],[-2.3,.16,0,.11,.08],[-3,.52,0,.12,.035],[-3.5,1.02,0,.07,.015],[-3.6,1.32,0,0,0])
  // The mouth: a hot throat behind four hooks that spread before a bite.
  d.tube(ink,{sides:10,steps:1},[1.95,0,0,.3,.32],[2.13,0,0,.33,.35])
  bulb(d,rose,2.13,0,0,.2,{sides:8})
  for(let i=0;i<4;i++){
    const a=PI*(.25+.5*i),y=cos(a),z=sin(a)
    d.tube(i%2?horn:tusk,{sides:6,steps,gape:.34,light:-1,up:[0,y,z],seed:i},[1.72,.27*y,.29*z,.12,.15],
      [2.28,.47*y,.49*z,.12,.12],[2.8,.44*y,.46*z,.07,.07],[3.18,.17*y,.19*z,0,0])
  }
  d.tube(teal,{sides:small?6:8,steps,sway:.13,light:-1},[.35,.5,0,.36,.09],[-.2,.95,0,.27,.05],[-.95,1.27,0,.14,.025],[-1.55,1.35,0,0,0])
  for(const s of both){
    siphon(d,-1.12,.02,.5*s,.21)
    // Thin along the flow, broad across it: a sickle, not a wing.
    d.tube(plum,{sides:small?8:10,steps:steps+1,sway:.2,stiff:2.2,seed:s},[.05,.2,.25*s,.13,.5],[-.12,.3,1.1*s,.085,.44],
      [.2,.27,2.05*s,.055,.3],[1.05,.1,2.8*s,.03,.16],[2.05,-.08,2.98*s,0,0])
    d.tube(shell,{sides:6,steps,light:-1,sway:.13,stiff:2.2,seed:s},[.42,.24,.3*s,.14,.13],[.32,.33,1.15*s,.1,.1],[.55,.29,2*s,.06,.07],[1.2,.13,2.64*s,.0,.0])
    d.tube(flesh,{sides:6,steps,sway:.18,seed:4},[-.5,-.16,.25*s,.07,.2],[-1,-.5,.7*s,.045,.17],[-1.75,-.74,1.12*s,0,0])
    bulb(d,mint,1.36,.24,.27*s,.065)
    if(small)continue
    bulb(d,mint,1.1,.26,.36*s,.045)
    for(let i=0;i<2;i++)d.tube(flesh,{sides:5,steps,sway:.62,seed:i*2+s},[-1.1,-.2,(.12+.2*i)*s,.05,.05],
      [-2.05,-.42-.12*i,(.3+.25*i)*s,.032,.032],[-3.2,-.35-.3*i,(.38+.4*i)*s,0,0])
    for(let i=0;i<3;i++)bulb(d,rose,.75-.5*i,-.06-.02*i,(.43-.02*i)*s,.05)
  }
  return d.finish({skin:livingSkin})
}

// Thresher. A flat armoured head with pincers, an open cage of ribs around
// its brood and a scythe of a tail, half as tall as the ship is long.
function thresher(d,small){
  const steps=small?2:4,sides=small?10:14
  const body=[[-3.7,.28,0,.24,.2],[-2.7,.3,0,.5,.55],[-1.2,.5,0,.55,.8],[.4,.6,0,.56,.88],[1.7,.42,0,.52,.95],[2.8,.12,0,.42,.92],[3.5,0,0,.26,.62]]
  const at=outline(body)
  d.tube(hide,{sides,steps},...body)
  carapace(d,at,{from:3.3,to:-3.1,count:small?6:9,sides:small?7:10,spike:small?0:.4,reach:1.5,flare:.17})
  // Tail: the long upper blade and a short keel below it.
  d.tube(plum,{sides:small?8:10,steps:steps+1,sway:.42,stiff:2.4},[-3.4,.3,0,.3,.2],[-4.4,.62,0,.46,.13],[-5.15,1.55,0,.5,.08],
    [-5.2,2.7,0,.36,.05],[-4.6,3.6,0,.18,.03],[-3.75,4.05,0,0,0])
  d.tube(teal,{sides:6,steps,light:-1,sway:.3,stiff:2.4},[-3.6,.5,0,.2,.16],[-4.35,1,0,.15,.12],[-4.75,1.75,0,.12,.1],[-4.68,2.6,0,.07,.07],[-4.2,3.3,0,0,0])
  d.tube(plum,{sides:8,steps,sway:.3},[-3.5,.2,0,.24,.15],[-4.3,-.25,0,.24,.07],[-5,-1.05,0,.12,.03],[-5.25,-1.6,0,0,0])
  d.tube(ink,{sides:10,steps:1},[3.4,-.02,0,.27,.62],[3.62,-.02,0,.2,.5])
  bulb(d,rose,3.6,-.02,0,.21,{sides:8})
  // The brood: four sacs that hang behind the ribs.
  for(let i=0;i<4;i++)bulb(d,rose,1.35-.78*i,-.36-.05*sin(i*2),.06*sin(i*5),.46-.03*Math.abs(i-1),{sides:small?6:10,steps:small?2:4,light:.62,seed:i})
  for(const s of both){
    siphon(d,-2.85,.42,.72*s,.3)
    siphon(d,-2.75,-.22,.36*s,.23)
    // Pincers with teeth on the inner edge.
    d.tube(shell,{sides:small?7:10,steps:steps+1,gape:.52,light:-1},[2.55,.02,.72*s,.26,.3],[3.4,0,1.35*s,.24,.27],[4.4,-.03,1.42*s,.16,.2],[5.15,-.04,.95*s,.09,.11],[5.6,-.04,.34*s,0,0])
    for(let i=0;i<(small?2:4);i++)d.tube(tusk,{sides:5,steps:1,light:-1,gape:.4,up:[1,0,0]},[3.7+.4*i,-.02,(1.27-.08*i*i*.5)*s,.09,.09],[3.86+.4*i,-.02,(.86-.09*i*i*.5)*s,0,0])
    const ribs=small?4:7
    for(let i=0;i<ribs;i++){
      const x=1.75-3.3*i/(ribs-1),big=1-.3*Math.abs(i/(ribs-1)-.4)
      d.tube(i%2?horn:tusk,{sides:small?5:6,steps,light:-1,up:[1,0,0]},[x,.36,.62*s,.13,.09],[x-.08,-.14,1.08*big*s,.12,.07],
        [x-.2,-.78*big,.92*big*s,.1,.055],[x-.38,-1.22*big,.36*big*s,0,0])
    }
    // Two pairs of rays. The rear pair is short and droops.
    d.tube(plum,{sides:small?8:12,steps:steps+1,sway:.42,stiff:2,seed:1+s},[.75,.5,.6*s,.17,.95],[.45,.72,1.7*s,.11,.8],[-.3,.72,2.8*s,.07,.52],[-1.35,.42,3.75*s,.035,.22],[-2.5,0,4.2*s,0,0])
    d.tube(shell,{sides:6,steps,light:-1,sway:.3,stiff:2,seed:1+s},[1.45,.55,.7*s,.17,.2],[1.12,.76,1.7*s,.12,.13],[.3,.76,2.7*s,.08,.09],[-.8,.5,3.55*s,0,0])
    d.tube(flesh,{sides:8,steps,sway:.3,seed:3+s},[-1.7,.3,.5*s,.11,.46],[-2.2,.18,1.3*s,.07,.36],[-3,-.18,2*s,.035,.16],[-3.75,-.55,2.3*s,0,0])
    for(let i=0;i<3;i++)bulb(d,mint,2.95-.24*i,.24+.06*i,(.68+.05*i)*s,.075-.012*i)
    if(small)continue
    for(let i=0;i<9;i++)bulb(d,i%3?mint:rose,1.75-.42*i,.44-.02*i,(.93-.012*i*i*.8)*s,.045,{sides:5,steps:1})
    for(let i=0;i<3;i++)d.tube(flesh,{sides:5,steps,sway:.95,seed:i*2.1+s},[-2.3+.35*i,-.1,(.2+.12*i)*s,.07,.07],
      [-3.4+.2*i,-.62-.16*i,(.36+.2*i)*s,.05,.05],[-4.4,-1.05-.35*i,(.45+.34*i)*s,.03,.03],[-5.2+.2*i,-1.1-.5*i,(.4+.4*i)*s,0,0])
    // Ridges between the fingers of the great ray.
    for(let i=0;i<3;i++)d.tube(teal,{sides:4,steps:2,light:-1,sway:.2+.05*i,stiff:2,seed:1+s},[.25-.3*i,.62,.8*s,.09,.05],[-.05-.45*i,.8,(1.6+.2*i)*s,.05,.04],[-.75-.6*i,.7,(2.5+.35*i)*s,0,0])
  }
  return d.finish({skin:livingSkin})
}

// Leviathan. A calm, enormous back. Everything small hangs from it: a cage
// of ribs with the brood inside, a curtain of feelers, a crown of sails.
function leviathan(d,small){
  const steps=small?2:4,sides=small?12:22
  const body=[[-6.9,.75,0,.3,.28],[-5.4,.62,0,.72,.7],[-3.4,.95,0,1.25,1.35],[-.8,1.3,0,1.72,2.05],[1.8,1.12,0,1.66,2.1],[3.9,.5,0,1.2,1.65],[5.3,.08,0,.74,1.05]]
  const at=outline(body)
  d.tube(hide,{sides,steps:steps+1},...body)
  carapace(d,at,{from:5,to:-5.6,count:small?7:10,sides:small?8:16,reach:1.42,flare:.13,wall:.06,colors:[shell,plum,shell,teal]})
  // Upper beak, a split lower jaw and four tusks around the throat.
  d.tube(shell,{sides:small?8:12,steps,light:-1},[4.3,.6,0,.62,1.05],[5.6,.45,0,.46,.86],[6.9,.22,0,.27,.5],[7.9,-.12,0,.12,.2],[8.35,-.42,0,0,0])
  d.tube(ink,{sides:12,steps:2},[5,-.12,0,.55,.86],[5.8,-.2,0,.42,.7],[6.15,-.22,0,.3,.5])
  bulb(d,rose,6.1,-.2,0,.4,{sides:10,steps:3,light:1.2})
  const tail=(z,y,s,seed)=>d.tube(plum,{sides:small?8:12,steps,sway:.75,stiff:2.2,seed},[-6.2,.72,z*.12,.17,.55],[-7.3,.82+y*.3,z*.45,.1,.62],[-8.3,.9+y*.8,z*.95,.05,.42],[-9.1,.95+y*1.3,z*1.5,0,0])
  for(const s of both){
    tail(1.6*s,.35,s,1)
    d.tube(horn,{sides:small?6:9,steps:steps+1,gape:.75,light:-1},[4.7,-.42,.72*s,.34,.32],[5.8,-.98,1.12*s,.28,.28],[7,-1.02,.98*s,.19,.19],[8,-.62,.5*s,.09,.09],[8.4,-.32,.22*s,0,0])
    d.tube(tusk,{sides:small?6:8,steps:steps+1,gape:.5,light:-1},[4.6,.2,1.25*s,.3,.28],[5.7,.15,1.85*s,.25,.24],[7,.1,1.72*s,.15,.15],[7.95,.12,1.05*s,0,0])
    siphon(d,-5.35,.62,1.02*s,.52)
    siphon(d,-4.9,-.28,.72*s,.42)
    siphon(d,-4.5,1.72,.6*s,.34)
    // The cage. Ribs lean forward, so the brood shows from the front.
    const ribs=small?5:9
    for(let i=0;i<ribs;i++){
      const u=i/(ribs-1),x=3.5-6.4*u,big=.72+.28*sin(PI*(u*.9+.1)),w=at(x)[2]
      d.tube(i%2?horn:tusk,{sides:small?5:7,steps,light:-1,up:[1,0,0]},[x,.42,w*.86*s,.24,.16],[x+.1,-.75*big,(w+.5)*s*big*1.04,.22,.13],
        [x+.3,-2*big,(w+.12)*s*big,.17,.1],[x+.62,-3*big,w*.42*s*big,.06,.05],[x+.8,-3.2*big,w*.2*s*big,0,0])
    }
    // Two pairs of paddles, veined and slow.
    d.tube(plum,{sides:small?10:16,steps:steps+2,sway:.62,stiff:2,seed:s},[2.1,.55,1.6*s,.34,1.25],[1.7,.3,3.1*s,.23,1.12],[.7,-.15,4.6*s,.13,.8],[-.8,-.72,5.7*s,.06,.38],[-2.4,-1.3,6.2*s,0,0])
    d.tube(shell,{sides:small?6:8,steps:steps+1,light:-1,sway:.48,stiff:2,seed:s},[3.1,.62,1.7*s,.36,.3],[2.7,.36,3.15*s,.25,.22],[1.6,-.08,4.55*s,.15,.14],[.1,-.62,5.5*s,0,0])
    d.tube(flesh,{sides:small?8:12,steps,sway:.5,seed:2+s},[-3,.4,1.1*s,.2,.72],[-3.7,.1,2.3*s,.12,.6],[-4.8,-.45,3.3*s,.06,.3],[-6,-1,3.8*s,0,0])
    // A row of eyes behind the beak, the first one by far the largest.
    for(let i=0;i<(small?2:4);i++)bulb(d,mint,4.95-.5*i,.52+.05*i,(1.03+.2*i)*s,.17-.036*i,{light:1.3,steps:1})
    if(small)continue
    // Cells of light in uneven rows give the size away.
    for(let i=0;i<32;i++){
      const x=4.3-.28*i,[y,h,w]=at(x),row=i%3,a=1.5+.17*row+.05*sin(i*7)
      bulb(d,i%7===3?rose:mint,x,y+h*1.02*cos(a),w*1.03*sin(a)*s,.034+.016*(i%4===0),{sides:4,steps:1})
    }
    for(let i=0;i<8;i++)d.tube(horn,{sides:4,steps:1,light:-1},[3.9-1.05*i,at(3.9-1.05*i)[0]+.42,at(3.9-1.05*i)[2]*1.08*s,.09,.09],[3.2-1.05*i,at(3.9-1.05*i)[0]+.5,at(3.9-1.05*i)[2]*1.27*s,0,0])
  }
  for(let i=0;i<5;i++)bulb(d,rose,2.6-1.32*i,-.82+.12*sin(i*2.4),.22*sin(i*4),.84-.09*Math.abs(i-1.5),{sides:small?7:12,steps:small?2:4,light:.5,seed:i})
  // A crown of sails, tallest above the heart, with a horn along each.
  const sails=small?5:8
  for(let i=0;i<sails;i++){
    const u=i/(sails-1),x=3.3-7*u,tall=.75+2.35*sin(PI*(.16+.8*u))**1.4,[y,h]=at(x),top=y+h*1.02
    d.tube(i%2?plum:flesh,{sides:small?8:10,steps,sway:.16*tall,stiff:2.2,seed:1},[x,top-.25,0,.72,.09],[x-.38,top+tall*.4,0,.55,.055],[x-1,top+tall*.8,0,.26,.03],[x-1.55,top+tall,0,0,0])
    d.tube(horn,{sides:5,steps,light:-1,sway:.16*tall,stiff:2.2,seed:1},[x+.62,top-.2,0,.15,.12],[x+.13,top+tall*.42,0,.09,.075],[x-.7,top+tall*.86,0,.05,.045],[x-1.5,top+tall*1.1,0,0,0])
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
  return d.finish({skin:livingSkin})
}

export const living={lamprey,thresher,leviathan}
