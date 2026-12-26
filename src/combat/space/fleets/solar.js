import {hoop,petal,pipe,sweep,tube} from './forms.js'

// Solari. Porcelain shells over a gilded frame, sails swept like feathers
// and a halo that stands behind the bridge.
const ivory='#ebdfc8',shade='#c6bba6',gold='#cf9330',night='#141d30',glass='#101c33'
const warm='#ffb14f',pale='#ffe2b0'
const both=[-1,1]

function bell(d,small){
  const sides=small?10:20
  return (x,y,z,r)=>{
    tube(d,gold,{sides,steps:small?3:7},[x,y,z,r*1.16,r*1.16],[x+r*.5,y,z,r*1.2,r*1.2],[x+r*1.5,y,z,r*.92,r*.92],[x+r*2.3,y,z,r*.66,r*.66])
    hoop(d,ivory,{x:x+r*.72,y,z,r:r*1.22,long:r*.12,deep:r*.1,steps:sides,sides:5})
  }
}

// A sail and the gilded edge it cuts the light with.
function sail(d,small,up,color,...path){
  const steps=small?5:13
  sweep(d,color,{sides:small?6:10,steps,up},...path)
  sweep(d,gold,{sides:4,steps,up},...path.map(([x,y,z,h,w])=>[x+w*.93,y,z,h*.72,w*.13+.006]))
}

// A porcelain leaf over a slightly wider gilded one.
function shell(d,small,face,thick,rows){
  const form={face,sides:small?4:8,steps:small?6:12,thick}
  petal(d,ivory,form,...rows)
  petal(d,gold,{...form,sides:4},...rows.map(([x,y,h,w,a])=>[x+.1,y,h-.6*thick,w-.6*thick,a?a+.04:.004]))
}

// Solari guns are gilded calyxes with a pearl of light, no carriage.
function calyx(d,small,x,y,z,r,dy,dz){
  const at=(k,h,w=h)=>[x+k*.35*r,y+k*dy*r,z+k*dz*r,h*r,w*r]
  sweep(d,gold,{sides:small?6:10,steps:small?2:5,up:[1,0,0]},at(-.6,.75),at(.1,1),at(.75,.62))
  sweep(d.lights,pale,{sides:small?5:8,up:[1,0,0]},at(.7,.46),at(1.02,.3))
}

function heron(d,small){
  const fine=small?8:16,steps=small?6:15,nozzle=(...a)=>d.nozzle(...a,bell(d,small))
  tube(d,ivory,{sides:fine,steps},[-2.02,.02,0,.16,.18],[-1.2,.05,0,.33,.37],[0,.03,0,.32,.33],[1.25,-.04,0,.17,.19],[2.1,-.09,0,.085,.1])
  tube(d,gold,{sides:8,steps:small?3:7},[1.98,-.09,0,.1,.115],[2.3,-.11,0,.07,.075],[3.55,-.17,0,.008,.008])
  tube(d,glass,{sides:fine,steps},[-.62,.27,0,.05,.09],[-.12,.36,0,.15,.17],[.42,.27,0,.12,.15],[1.05,.1,0,.03,.07])
  tube(d,gold,{sides:8,steps},[-1.7,.29,0,.03,.05],[-1,.41,0,.05,.09],[-.55,.38,0,.03,.12])
  hoop(d,gold,{x:-1.02,y:.1,r:.92,long:.055,deep:.05,steps:small?20:44,sides:small?4:7})
  hoop(d.lights,pale,{x:-.985,y:.1,r:.855,long:.018,deep:.02,steps:small?20:44,sides:4})
  for(const s of both){
    // Three feathers a side. The first leads far out and curls down again.
    sail(d,small,[0,1,0],ivory,[.32,.04,.2*s,.075,.5],[.12,.42,1.02*s,.06,.45],[-.62,.6,2.02*s,.042,.31],[-2.02,.3,2.92*s,.012,.035])
    sail(d,small,[0,1,0],shade,[-.52,.02,.24*s,.06,.34],[-.86,.24,.98*s,.045,.29],[-1.6,.3,1.72*s,.03,.18],[-2.72,.04,2.22*s,.01,.022])
    sail(d,small,[0,.8,.6*s],ivory,[-.92,-.12,.2*s,.05,.3],[-1.3,-.5,.46*s,.04,.24],[-1.95,-.9,.66*s,.026,.14],[-2.75,-1.14,.74*s,.008,.02])
    tube(d,ivory,{sides:small?6:12,steps:small?4:9},[-1.72,-.02,.46*s,.1,.1],[-1.2,0,.47*s,.15,.14],[-.35,.02,.42*s,.1,.09],[.35,.01,.3*s,.02,.02])
    nozzle(-1.85,-.02,.46*s,.105)
    if(small)continue
    sweep(d,gold,{sides:5,steps:6,up:[1,0,0]},[-1.02,.12,.3*s,.03,.02],[-1.02,.4,.62*s,.024,.016],[-1.02,.62,.76*s,.02,.014])
    sweep(d.lights,warm,{sides:4,steps:9},[-.02,.29,.62*s,.012,.02],[-.32,.55,1.22*s,.012,.02],[-1.02,.58,1.98*s,.01,.018])
    tube(d,gold,{sides:6},[.5,-.09,.2*s,.05,.03],[1.5,-.11,.16*s,.026,.018],[2.05,-.13,.14*s,.018,.014])
  }
  nozzle(-2.2,.02,0,.19)
  return d.finish()
}

function solstice(d,small){
  const fine=small?10:22,steps=small?8:26,nozzle=(...a)=>d.nozzle(...a,bell(d,small))
  tube(d,night,{sides:fine,steps},[-4.45,.02,0,.32,.36],[-3,.06,0,.66,.62],[-.6,.1,0,.8,.7],[1.9,.02,0,.52,.46],[4.1,-.08,0,.17,.16])
  tube(d,gold,{sides:8,steps:small?3:8},[3.7,-.07,0,.23,.21],[4.3,-.1,0,.12,.12],[5.75,-.17,0,.01,.01])
  tube(d,shade,{sides:fine,steps:small?4:10},[-2.1,1.02,0,.14,.17],[-1.35,1.24,0,.29,.25],[-.5,1.13,0,.2,.23],[.35,.79,0,.05,.12])
  tube(d.lights,warm,{sides:small?6:14,steps:small?3:8},[-1.72,1.31,0,.05,.26],[-1.3,1.36,0,.05,.285],[-.74,1.27,0,.045,.265],[-.42,1.18,0,.03,.22])
  // Long shells close over the frame like the leaves of a bud.
  const leaf=[[-3.95,.05,.62,.6,.4],[-2.6,.08,.83,.78,.66],[-.7,.1,.93,.83,.68],[1.4,.04,.72,.65,.5],[3.75,-.07,.31,.28,0]]
  for(let i=0;i<4;i++)shell(d,small,.5*i,.05,leaf)
  hoop(d,gold,{x:-2.35,y:.1,r:1.86,long:.11,deep:.075,steps:small?26:64,sides:small?5:9})
  hoop(d.lights,pale,{x:-2.27,y:.1,r:1.755,long:.03,deep:.028,steps:small?26:64,sides:4})
  for(let i=0;i<3;i++)hoop(d,ivory,{x:-2.38,y:.1,r:2.06,long:.17,deep:.06,from:i*2/3+.05,to:(i+1)*2/3-.05,steps:small?8:20,sides:small?4:7})
  const rays=small?12:36
  for(let i=0;i<rays;i++){
    const a=i/rays*2*Math.PI,c=Math.cos(a),k=Math.sin(a),long=i%3?.24:.46
    sweep(d,gold,{sides:4,up:[1,0,0]},[-2.38,.1+2.11*c,2.11*k,.05,.034],[-2.42,.1+(2.13+long)*c,(2.13+long)*k,.006,.005])
  }
  // Dorsal and ventral sails stand in the plane of the keel.
  const keel=[0,0,1]
  sail(d,small,keel,ivory,[-.95,.85,0,.1,.7],[-1.65,2.1,0,.075,.68],[-3,2.98,0,.05,.42],[-4.95,3.36,0,.012,.03])
  sail(d,small,keel,shade,[-3.05,.75,0,.075,.42],[-3.65,1.5,0,.055,.36],[-4.75,2.05,0,.035,.2],[-5.9,2.2,0,.01,.02])
  sail(d,small,keel,ivory,[-.35,-.75,0,.085,.6],[-1.2,-1.75,0,.065,.5],[-2.65,-2.62,0,.042,.3],[-4.7,-3.05,0,.01,.024])
  for(const s of both){
    sail(d,small,[0,1,0],ivory,[.15,-.02,.72*s,.1,.78],[-.75,-.26,1.95*s,.07,.62],[-2.25,-.46,2.88*s,.045,.36],[-4.45,-.5,3.3*s,.012,.028])
    sail(d,small,[0,1,0],shade,[-2.4,.02,.72*s,.07,.4],[-3.05,-.1,1.5*s,.05,.34],[-4.1,-.2,2.1*s,.03,.18],[-5.4,-.22,2.3*s,.01,.02])
    tube(d,ivory,{sides:small?8:14,steps:small?4:10},[-4.05,.08,.98*s,.24,.23],[-3.2,.1,s,.32,.29],[-2,.1,.95*s,.22,.2],[-.9,.09,.86*s,.03,.03])
    nozzle(-4.3,.08,.98*s,.24)
    if(small)continue
    pipe(d,gold,.02,[[3.3,.02,.33*s],[1.2,.13,.72*s],[-.9,.18,.87*s],[-3.2,.14,.8*s]])
    for(let i=0;i<9;i++)tube(d.lights,warm,{sides:5},[1.9-i*.44,-.17-.012*i,(.6+.035*i)*s,.016,.016],[1.98-i*.44,-.17-.012*i,(.59+.035*i)*s,.016,.016])
    for(let i=0;i<4;i++){
      const a=(.25+.5*i)*Math.PI,c=Math.cos(a),k=Math.sin(a)*s
      if(k*s>0)sweep(d,gold,{sides:5,steps:5,up:[1,0,0]},[-2.1,.1+.8*c,.72*k,.05,.03],[-2.2,.1+1.3*c,1.28*k,.03,.02],[-2.35,.1+1.8*c,1.8*k,.045,.03])
    }
  }
  nozzle(-4.85,.02,0,.38)
  for(const s of both){
    calyx(d,small,1.9,.66*s,0,.13,s,0)
    calyx(d,small,.9,.1,.76*s,.13,0,s)
  }
  return {...d.finish(),decks:1.12,hearths:[[-2.2,.1,0,1.5]]}
}

function aureole(d,small){
  const fine=small?12:28,steps=small?10:34,nozzle=(...a)=>d.nozzle(...a,bell(d,small))
  tube(d,night,{sides:fine,steps},[-7.5,0,0,.72,.76],[-5.4,.1,0,1.13,1.1],[-1.5,.16,0,1.3,1.18],[2.4,.05,0,.95,.86],[6,-.1,0,.4,.38],[7.4,-.15,0,.17,.17])
  tube(d,gold,{sides:10,steps:small?4:12},[6.7,-.12,0,.34,.33],[7.3,-.15,0,.2,.2],[9.6,-.27,0,.012,.012])
  // Three whorls of a porcelain bud, each leaf edged with gold.
  const whorls=[
    [0,[-7.3,.02,.95,.95,.4],[-5.8,.08,1.38,1.32,.5],[-3.6,.13,1.56,1.46,.5],[-1.6,.15,1.52,1.4,0]],
    [1,[-4.1,.13,1.62,1.5,.34],[-2.4,.16,1.74,1.58,.5],[.3,.13,1.58,1.42,.48],[3,.03,1.06,.96,.36],[5,-.05,.68,.62,0]],
    [0,[.6,.12,1.32,1.18,.36],[2.4,.06,1.16,1.04,.5],[4.7,-.04,.79,.72,.44],[7.1,-.14,.34,.33,0]]]
  for(const [turn,...rows] of whorls)for(let i=0;i<6;i++)shell(d,small,(i+turn*.5)/3,.07,rows)
  // The wheel is wider than the ship is tall: a gilded felloe, a ring of
  // light and a broken porcelain rim that carries the crown.
  const x=-2.2,y=.1,round=small?36:88
  hoop(d,gold,{x,y,r:4.42,long:.17,deep:.085,steps:round,sides:small?5:8})
  hoop(d,gold,{x:x+.05,y,r:3.7,long:.05,deep:.04,steps:round,sides:small?4:6})
  hoop(d.lights,pale,{x:x+.1,y,r:4.27,long:.04,deep:.034,steps:round,sides:4})
  hoop(d.lights,warm,{x:x-.16,y,r:4.57,long:.03,deep:.028,steps:round,sides:4})
  for(let i=0;i<8;i++)hoop(d,ivory,{x:x-.05,y,r:4.76,long:.36,deep:.09,from:i/4+.016,to:(i+1)/4-.016,steps:small?6:14,sides:small?4:7})
  const rays=small?32:96
  for(let i=0;i<rays;i++){
    const a=i/rays*2*Math.PI,c=Math.cos(a),k=Math.sin(a),long=i%12===6?.62:i%4===2?.4:.17
    sweep(d,gold,{sides:4,up:[1,0,0]},[x-.05,y+4.82*c,4.82*k,.06,i%4===2?.05:.026],[x-.12,y+(4.85+long)*c,(4.85+long)*k,.008,.006])
  }
  for(let i=0;i<8;i++){
    const a=i/4*Math.PI,c=Math.cos(a),k=Math.sin(a),up=[0,c,k]
    const at=(px,r,h,w)=>[px,y+r*c,r*k,h,w]
    // Vanes of the crown sweep far aft and close towards the wake.
    const vane=(color,batch,grow,thick)=>sweep(batch,color,{sides:small?4:8,steps:small?6:15,up},
      at(x+1.5,4.55,.01,.02),at(x+.5,4.86,.06*thick,.26+grow),at(x-1.6,5.02,.07*thick,.44+grow),at(x-4.6,4.5,.05*thick,.31+grow),at(x-7.5,3.3-.2*(i%2),.008,.015))
    vane(ivory,d,0,1)
    vane(gold,d,.045,.5)
    // Two spokes a vane, bowed like the ribs of a dome.
    for(const m of [-.16,.16]){
      const c2=Math.cos(a+m),k2=Math.sin(a+m)
      sweep(d,m<0?gold:ivory,{sides:small?4:6,steps:small?3:9,up:[1,0,0]},[x+2,y+1.45*c,1.34*k,.17,.06],[x+1.05,y+2.4*c2,2.34*k2,.08,.032],[x+.2,y+3.68*c2,3.68*k2,.06,.03],[x,y+4.36*c2,4.36*k2,.1,.045])
    }
  }
  // Gilded bands and a lower row of lit galleries give the stern its scale.
  for(const [px,h,w] of small?[[-5.75,1.4,1.34]]:[[-3.35,1.61,1.51],[-4.6,1.52,1.44],[-5.75,1.4,1.34],[-6.7,1.16,1.13]])
    hoop(d,gold,{x:px,y:.1,r:h+.02,flat:w/h,long:.05,deep:.035,steps:small?16:44,sides:small?4:6})
  // Short sails steady the long stern inside the crown.
  for(let i=0;i<4;i++){
    const a=(.25+.5*i)*Math.PI,c=Math.cos(a),k=Math.sin(a),up=[0,-k,c]
    const at=(px,r,h,w)=>[px,y+r*c,r*k,h,w]
    sail(d,small,up,shade,at(-5.2,1.25,.1,.72),at(-6.3,2.1,.065,.58),at(-7.9,2.65,.04,.3),at(-9.6,2.8,.01,.02))
  }
  // The bridge is a curved blade with lit galleries, small against the hull.
  sweep(d,ivory,{sides:small?8:14,steps:small?5:12,up:[0,0,1]},[.75,1.25,0,.34,.82],[.5,2.02,0,.25,.6],[.02,2.72,0,.2,.46],[-.62,3.26,0,.05,.1])
  sweep(d,gold,{sides:small?6:12,up:[0,0,1]},[.36,2.24,0,.31,.66],[.31,2.31,0,.31,.66])
  sweep(d.lights,warm,{sides:small?6:12,up:[0,0,1]},[.28,2.36,0,.25,.57],[.22,2.45,0,.24,.56])
  sweep(d.lights,warm,{sides:small?6:12,up:[0,0,1]},[.05,2.68,0,.215,.485],[0,2.74,0,.21,.475])
  for(const s of both){
    tube(d,ivory,{sides:small?8:16,steps:small?4:12},[-7.2,.05,1.62*s,.36,.34],[-6.2,.08,1.7*s,.5,.44],[-4.7,.1,1.58*s,.36,.3],[-3.2,.12,1.4*s,.05,.05])
    nozzle(-7.5,.05,1.62*s,.36)
    nozzle(-7.75,.62,.52*s,.3)
    if(small)continue
    pipe(d,gold,.026,[[5.2,.12,.62*s],[2.8,.42,1*s],[.2,.56,1.42*s],[-2.6,.6,1.6*s],[-6,.5,1.36*s]],{steps:22})
    for(let i=0;i<22;i++){
      const u=i/21,px=4.4-10.2*u,w=.8+.86*Math.sin(Math.min(1,u*1.35)*1.5)
      tube(d.lights,i%4?warm:pale,{sides:4},[px,-.42,w*s*.98,.017,.02],[px+.1,-.42,w*s*.98,.017,.02])
    }
    for(let i=0;i<5;i++){
      const px=1.7-i*.52
      sweep(d,gold,{sides:5,steps:4,up:[1,0,0]},[px,1.3+.07*i,.62*s,.035,.02],[px-.05,1.62+.07*i,.74*s,.025,.016],[px-.16,1.92+.07*i,.7*s,.006,.006])
      tube(d.lights,pale,{sides:5},[px-.19,1.94+.07*i,.7*s,.022,.022],[px-.14,1.94+.07*i,.7*s,.022,.022])
    }
  }
  nozzle(-8.25,-.02,0,.66)
  for(const s of both){
    calyx(d,small,3.3,.06+1.02*s,0,.16,s,0)
    calyx(d,small,2.4,.05,1.02*s,.16,0,s)
    calyx(d,small,0,.1,1.43*s,.18,0,s)
    for(const k of both)calyx(d,small,-1.95,.1+3.12*k,3.12*s,.24,.2*k,.2*s)
  }
  return {...d.finish(),decks:1.95,hearths:[[-2,.1,0,2.2],[.3,2.4,0,1.1],[-6.9,.1,0,1.7]]}
}

export const solar={heron,solstice,aureole}
