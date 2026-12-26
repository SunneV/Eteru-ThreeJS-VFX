import {aside,hoop,pipe,sweep,tube} from './forms.js'

// Ironclad. Foundries that learned to fly: black castings, warning paint,
// fires that nobody bothered to cover, and no two sides alike.
const cast='#1f1e21',iron='#313034',scale='#4b484a',worn='#6d6863',hazard='#e8741c',paint='#cb5f1b',rust='#5d2c18',pit='#0d0d10'
const fire='#ff6a14',hot='#ffb04a',signal='#ff3a1c'

// A box by its centre and full size. \`rake\` slides the upper face aft.
function crate(d,color,x,y,z,l,h,w,rake=0){
  const a=x-l/2,b=x+l/2
  d.plate(color,[-rake,h,0],[a,y-h/2,z-w/2],[b,y-h/2,z-w/2],[b,y-h/2,z+w/2],[a,y-h/2,z+w/2])
}
const barrel=(d,color,z,y,r,...rows)=>tube(d,color,{sides:12,smooth:true},...rows.map(([x,k])=>[x,y,z,r*k,r*k]))

function cowl(d,small){
  return (x,y,z,r)=>{
    const sides=small?8:12
    tube(d,cast,{sides,smooth:false,turn:.5},[x,y,z,r,r],[x+r*.25,y,z,r*1.3,r*1.3],[x+r*1.7,y,z,r*1.42,r*1.42],[x+r*2.3,y,z,r*1.1,r*1.1])
    hoop(d,hazard,{x:x+r*.5,y,z,r:r*1.36,long:r*.13,deep:r*.09,steps:sides,sides:4,smooth:false})
    if(small)return
    for(let i=0;i<sides;i+=2){
      const a=i/sides*2*Math.PI
      crate(d,scale,x+r*1.05,y+r*1.42*Math.cos(a),z+r*1.42*Math.sin(a),r*1.1,r*.2,r*.2)
    }
  }
}

// Ribs around an open fire. The light is a solid core between them.
function furnace(d,small,x,y,z,l,h,w,ribs){
  crate(d.lights,fire,x,y,z,l,h*.74,w*.74)
  const n=small?Math.ceil(ribs/2):ribs
  for(let i=0;i<=n;i++){
    const at=x-l/2+l*i/n,t=l/n*.36
    crate(d,cast,at,y+h*.46,z,t,h*.18,w*1.08)
    crate(d,cast,at,y-h*.46,z,t,h*.18,w*1.08)
    for(const s of [-1,1])crate(d,i%3?iron:rust,at,y,z+s*w*.46,t,h,w*.18)
  }
}

function stack(d,small,x,y,z,r,top,lean){
  const sides=small?6:10
  sweep(d,iron,{sides,up:[0,0,1]},[x,y,z,r*1.25,r*1.25],[x-lean*.3,y+(top-y)*.3,z,r,r],[x-lean,top,z,r*.86,r*.86])
  sweep(d,hazard,{sides,up:[0,0,1]},[x-lean*.86,y+(top-y)*.86,z,r*1.16,r*1.16],[x-lean*.97,y+(top-y)*.97,z,r*1.12,r*1.12])
  sweep(d.lights,fire,{sides:6,up:[0,0,1]},[x-lean*.99,y+(top-y)*.99,z,r*.62,r*.62],[x-lean*1.02,y+(top-y)*1.015,z,r*.6,r*.6])
}

function rivet(dock,small){
  // The gun lies near the keel, so the rest of the ship hangs off to port.
  const d=aside(dock,-.66)
  const nozzle=(...a)=>d.nozzle(...a,cowl(d,small)),{loft,lights}=d,round=small?8:14
  // A furnace drum, a slab of a cabin to port, one absurd gun to starboard.
  tube(d,cast,{sides:round,smooth:false},[-1.62,0,0,.5,.5],[-1.4,0,0,.7,.7],[-.42,0,0,.7,.7],[-.12,0,0,.5,.52])
  for(let i=0;i<4;i++){
    hoop(d,i%2?iron:rust,{x:-1.32+i*.27,r:.73,long:.062,deep:.07,steps:round,sides:4,smooth:false})
    if(i<3)hoop(d.lights,fire,{x:-1.185+i*.27,r:.69,long:.045,deep:.03,steps:round,sides:4,smooth:false})
  }
  loft(iron,[-.4,.02,-.12,.46,.62],[.55,0,-.14,.44,.6],[1.12,-.07,-.16,.3,.42],[1.4,-.1,-.16,.16,.26])
  crate(d,paint,.16,.5,-.12,1.02,.1,.94,.14)
  crate(d,cast,.05,-.5,-.1,1.3,.14,.6)
  loft(cast,[-.2,.22,-.86,.3,.26],[.62,.2,-.88,.29,.27],[1.08,.08,-.86,.15,.2])
  crate(d,scale,.12,.55,-.88,.62,.08,.5,.1)
  crate(d.lights,hot,.83,.27,-.87,.34,.075,.47)
  crate(d,paint,-.75,-.04,-.98,.95,.86,.1,.2)
  crate(d,iron,-.72,-.04,-1.1,.62,.52,.14,.14)
  // The gun is longer than the ship.
  barrel(d,cast,.98,-.06,.36,[-1.1,.7],[-.95,1.05],[-.05,1.05],[.1,.75])
  barrel(d,worn,.98,-.06,.19,[.05,1],[2.2,.84])
  barrel(d,iron,.98,-.06,.27,[2.05,.7],[2.12,1],[2.72,1],[2.8,.74])
  barrel(d,hazard,.98,-.06,.25,[1.2,1],[1.55,1])
  barrel(d.lights,fire,.98,-.06,.13,[2.79,1],[2.83,1])
  crate(d,iron,-.3,.02,.62,.8,.4,.5)
  crate(d,rust,-.5,.36,.98,.62,.18,.4,.1)
  for(const [x,z,top] of [[-1.05,.34,1.16],[-.72,.42,.98]])stack(d,small,x,.5,z,.095,top,.42)
  if(!small){
    pipe(d,worn,.045,[[-1.3,.42,-.62],[-.5,.62,-.62],[.2,.42,-.6],[.7,.3,-.52]])
    pipe(d,rust,.04,[[-1.2,-.5,.6],[-.3,-.52,.7],[.6,-.3,.82],[1.1,-.18,.9]])
    for(let i=0;i<5;i++)crate(d,i%2?scale:iron,-1.0+i*.15,-.05,-1.19,.06,.5,.06,.06)
    for(let i=0;i<4;i++)crate(d,worn,-.14+i*.24,.57,-.12,.07,.05,.8,.02)
    crate(d,worn,.3,.62,-.95,.03,.42,.03)
    crate(d.lights,signal,.3,.85,-.95,.06,.06,.06)
  }
  nozzle(-2.12,0,0,.41)
  nozzle(-1.5,-.08,.98,.17)
  return {...d.finish(),hearths:[[-1,0,-.66,.72]]}
}

function anvil(d,small){
  const nozzle=(...a)=>d.nozzle(...a,cowl(d,small)),{loft,lights}=d
  // Hammer head with a horn drawn out to port.
  loft(cast,[1.55,.05,0,.62,1.35],[2.05,.05,0,.98,2.2],[3.5,.12,0,.94,2.34],[4.15,.16,0,.5,1.9])
  loft(iron,[1.9,.72,0,.24,1.9],[3.3,.86,0,.26,2.05],[3.85,.7,0,.12,1.7])
  sweep(d,scale,{sides:small?8:14,steps:small?4:10},[2.75,.18,-2.1,.7,.72],[2.9,.24,-2.75,.52,.56],[3.25,.3,-3.35,.26,.3],[3.75,.33,-3.75,.03,.04])
  crate(d,paint,2.75,1.16,.35,1.15,.1,2.6,.1)
  crate(d,hazard,3.98,.12,1.05,.14,.62,1.5,.05)
  crate(d.lights,hot,4.14,.12,-.7,.1,.12,1.1)
  // The waist is one open furnace between two girders.
  furnace(d,small,.42,.05,0,2.5,1.05,1.25,9)
  crate(d,cast,.3,.78,0,3.1,.24,.7)
  crate(d,cast,.3,-.72,0,3.1,.3,.9)
  loft(iron,[-1.2,.05,-1.05,.26,.2],[1.8,.05,-1.15,.26,.2])
  // Engine block in steps, never the same on both sides.
  loft(cast,[-4,0,0,.85,1.35],[-3.7,0,0,1.18,1.7],[-1.5,.05,0,1.2,1.66],[-.85,.05,0,.75,1.2])
  crate(d,iron,-2.55,1.28,-.35,1.9,.5,1.7,.18)
  crate(d,paint,-2.5,1.58,-.42,1.35,.12,1.3,.1)
  crate(d,scale,-2.7,-1.2,.1,2.1,.36,2.2)
  crate(d,paint,-2.75,.12,-1.78,1.5,1.2,.12,.26)
  crate(d,rust,-2.9,.2,1.78,1.3,1,.16)
  loft(cast,[-2.1,1.85,-.75,.32,.34],[-1.55,1.9,-.75,.36,.4],[-1.2,1.75,-.75,.18,.3])
  crate(d.lights,hot,-1.36,1.94,-.75,.3,.1,.74)
  for(const [x,z,top] of [[-3.45,.62,2.75],[-2.95,.95,2.42],[-2.45,.66,2.9],[-1.95,.98,2.1]])stack(d,small,x,1.05,z,.17,top,.55)
  // The gun hangs below the starboard shoulder and passes the bow.
  const z=2.02,y=-.62
  barrel(d,cast,z,y,.62,[-2.2,.72],[-1.95,1],[-.2,1],[.1,.74])
  barrel(d,worn,z,y,.34,[0,1],[4.1,.82])
  barrel(d,iron,z,y,.46,[4,.7],[4.12,1],[4.85,1],[4.95,.74])
  barrel(d,hazard,z,y,.43,[1.35,1],[1.95,1])
  barrel(d,hazard,z,y,.67,[-1.5,1],[-1.15,1])
  barrel(d.lights,fire,z,y,.22,[4.94,1],[5,1])
  crate(d,iron,-1.1,-.35,1.45,1.3,.6,.7)
  crate(d,iron,2.6,-.42,1.8,.7,.6,.7)
  // A crane reaches forward over the port side.
  const arm=(color,t,...p)=>sweep(d,color,{sides:4,turn:.5,smooth:false,up:[0,0,1]},...p.map(q=>[...q,t,t]))
  arm(hazard,.15,[-1,1.2,-1.05],[-.55,2.6,-1.2])
  arm(hazard,.12,[-.95,2.42,-1.2],[2.35,2.95,-1.55])
  arm(iron,.05,[-.75,2.05,-1.18],[1.4,2.72,-1.45])
  arm(iron,.03,[2.2,2.9,-1.54],[2.2,1.55,-1.54])
  crate(d,scale,-1.15,2.42,-1.2,.5,.42,.42)
  crate(d,cast,2.2,1.5,-1.54,.24,.24,.24)
  lights.panel(signal,2.36,3.05,-1.55,.09,.09,.09)
  nozzle(-4.55,-.05,-.78,.56)
  nozzle(-4.55,-.05,.78,.56)
  nozzle(-3.6,1.2,-.7,.26)
  if(!small){
    for(let i=0;i<4;i++)pipe(d,[worn,rust,scale,rust][i],.07,[[-3.4,.72-.36*i,1.74],[-1.6,.66-.3*i,1.86-.05*i],[-.2,.5-.24*i,1.05],[1.7,.42-.22*i,1.3]])
    pipe(d,worn,.09,[[-3.2,1.3,-1.4],[-1.3,1.05,-1.55],[.4,.62,-1.3],[2,.95,-1.3]])
    for(let i=0;i<8;i++){
      crate(d,i%3?scale:iron,-3.55+i*.24,.1,-1.88,.1,1.05,.1,.22)
      crate(d,i%2?iron:scale,-3.5+i*.26,-1.44,.1,.12,.16,1.9)
    }
    for(let i=0;i<6;i++){
      crate(d,iron,2.02+i*.27,-.1,2.38,.13,1.1,.12)
      crate(d,i%2?worn:scale,2.1+i*.25,1.12,-1.2,.14,.16,1.1)
      crate(d.lights,i%2?fire:hot,-2.2+i*.2,.62,-1.73,.08,.1,.05)
      crate(d,worn,-.7+i*.55,2.6+i*.09,-1.24-i*.06,.05,.32,.05)
    }
    for(let i=0;i<5;i++)barrel(d,i%2?iron:rust,z,y,.41,[.32+i*.2,.92],[.42+i*.2,.92])
  }
  return {...d.finish(),decks:2.1,hearths:[[.42,.05,0,1.9],[-3.2,2.4,.8,1.1],[4.4,-.6,2,.9]]}
}

const life={decks:3.05,hearths:[[-.35,2.6,0,3.4],[-3.3,-.35,0,2.4],[-5.5,4.2,.8,1.8]]}
function crucible(d,small){
  const nozzle=(...a)=>d.nozzle(...a,cowl(d,small)),{loft,lights}=d,round=small?12:26
  const cx=-.35,bowl=(color,batch,...rows)=>sweep(batch,color,{sides:round,up:[1,0,0],smooth:true},...rows.map(([y,r])=>[cx,y,0,r,r]))
  // The crucible itself: a cauldron of melt, open to the stars.
  bowl(cast,d,[-2.75,1.1],[-2.5,1.75],[-1.5,2.35],[.4,2.68],[1.55,2.72])
  bowl(hazard,d,[1.42,2.86],[1.5,2.94],[1.84,2.94],[1.92,2.86])
  bowl(iron,d,[-.62,2.62],[-.5,2.74],[-.22,2.78],[-.1,2.7])
  bowl(hot,lights,[1.9,2.66],[1.97,2.62])
  const staves=small?10:20
  for(let i=0;i<staves;i++){
    const a=i/staves*2*Math.PI,c=Math.cos(a),s=Math.sin(a),at=(y,r)=>[cx+r*c,y,r*s]
    sweep(d,i%2?iron:rust,{sides:4,turn:.5,smooth:false,up:[c,0,s]},[...at(-1.7,2.32),.11,.13],[...at(1.4,2.8),.1,.13])
    if(i%2)continue
    sweep(lights,fire,{sides:4,turn:.5,smooth:false,up:[-s,0,c]},[...at(-1.25,2.44),.07,.05],[...at(-.75,2.62),.07,.05])
    sweep(lights,hot,{sides:4,turn:.5,smooth:false,up:[-s,0,c]},[...at(.15,2.69),.06,.05],[...at(1.05,2.74),.06,.05])
  }
  // Two girders carry it. The port side is freight, the starboard a gun.
  for(const y of [-1.05,.35])loft(iron,[-6.2,y,-3.1,.24,.26],[5.2,y,-2.75,.24,.26])
  for(let i=0;i<(small?6:12);i++){
    const x=-5.6+i*(small?1.8:.9),z=-3.08+.03*(x+6)
    crate(d,i%3?cast:rust,x,-.35,z,.16,1.5,.3,i%2?.5:-.5)
  }
  const load=[[-4.9,paint],[-3.75,scale],[-2.6,rust],[-1.45,paint],[-.3,iron],[.85,scale],[2,rust]]
  load.forEach(([x,color],i)=>{
    crate(d,color,x,.98,-3.05+.03*(x+6),1.04,.76,.86)
    if(i%2===0)crate(d,load[(i+3)%7][1],x+.1,1.74,-3.02+.03*(x+6),1,.7,.8)
  })
  const z=3.3,y=.25
  barrel(d,cast,z,y,1.08,[-5.4,.6],[-5.1,1],[-2.4,1],[-2,.72])
  barrel(d,worn,z,y,.6,[-2.2,1],[6.8,.8])
  barrel(d,iron,z,y,.78,[6.55,.7],[6.75,1],[8,1],[8.2,.76])
  barrel(d,hazard,z,y,.72,[2.3,1],[3.3,1])
  barrel(d,hazard,z,y,1.13,[-4.4,1],[-3.8,1])
  barrel(lights,fire,z,y,.44,[8.18,1],[8.26,1])
  for(let i=0;i<(small?3:8);i++)barrel(d,i%2?iron:rust,z,y,.74,[-1.6+i*.46,.94],[-1.38+i*.46,.94])
  for(const x of [-3.7,-.4,3.9]){
    crate(d,cast,x,-.45,2.75,.9,.9,1.2)
    crate(d,iron,x,-.72,1.6,.6,.5,2.2)
  }
  // A ram, not a bow.
  loft(cast,[2.2,-.55,-.35,.85,1.7],[3.6,-.5,-.35,1.35,2.35],[5.6,-.45,-.35,1.45,2.3],[6.9,-.5,-.35,.95,1.7],[7.35,-.55,-.35,.55,1.3])
  loft(iron,[3.2,.75,-.35,.32,1.9],[5.3,.95,-.35,.35,1.95],[6.4,.6,-.35,.2,1.5])
  crate(d,paint,4.4,1.36,-.6,1.7,.14,2.7,.15)
  for(let i=0;i<5;i++)loft(i%2?hazard:worn,[6.2,-.5,-1.75+i*.72,.72,.26],[7.4,-.55,-1.7+i*.69,.5,.21],[8.15,-.62,-1.62+i*.65,.06,.05])
  // Stern: the drive house, its chimneys and a tower for those in charge.
  loft(cast,[-7.3,-.2,0,1.3,2.2],[-6.8,-.15,0,1.85,2.7],[-4.2,-.1,0,1.8,2.6],[-3.2,-.2,0,1.1,1.9])
  furnace(d,small,-3.3,-.35,0,1.5,1.9,2.9,6)
  crate(d,iron,-5.6,1.98,.35,2.5,.66,3.3,.25)
  crate(d,scale,-5.5,2.5,.7,1.9,.42,2,.2)
  crate(d,paint,-5.6,-.1,-2.74,2.2,2,.16,.4)
  crate(d,paint,-5.5,-.4,2.74,2,1.6,.16,.4)
  for(const [x,k,top,r] of [[-6.7,.55,4.3,.24],[-6.1,1.15,4.75,.27],[-5.4,.6,4.45,.25],[-4.75,1.2,3.9,.22],[-6.5,-.1,3.7,.2],[-4.2,.7,3.5,.2]])stack(d,small,x,2.2,k,r,top,.7)
  crate(d,cast,-5.3,2.9,-1.35,1.1,1.8,1)
  crate(d,iron,-5.2,3.75,-1.35,1.5,.5,1.4,.08)
  crate(lights,hot,-5.12,3.72,-1.35,1.38,.13,1.42,.02)
  crate(d,worn,-5.5,4.4,-1.6,.05,.9,.05)
  crate(d.lights,signal,-5.5,4.88,-1.6,.1,.1,.1)
  // The gantry walks over the melt with its ladle.
  const beam=(color,t,...p)=>sweep(d,color,{sides:4,turn:.5,smooth:false,up:[1,0,0]},...p.map(q=>[...q,t,t]))
  for(const x of [-1.15,.45]){
    beam(hazard,.2,[x,.5,-2.95],[x,4.15,-2.55])
    beam(hazard,.17,[x,-.2,2.75],[x,4.15,2.35])
    beam(iron,.09,[x,2.9,-2.7],[x,4.1,-1.4])
    beam(iron,.09,[x,2.9,2.5],[x,4.1,1.2])
  }
  beam(iron,.24,[-1.15,4.2,-2.95],[-1.15,4.2,2.75])
  beam(iron,.24,[.45,4.2,-2.95],[.45,4.2,2.75])
  crate(d,hazard,-.35,4.52,.7,2.1,.42,.9)
  for(const k of [.4,1])beam(worn,.035,[-.35,4.3,k],[-.35,3.2,k])
  sweep(d,cast,{sides:10,up:[1,0,0]},[-.35,2.55,.7,.3,.3],[-.35,2.75,.7,.48,.48],[-.35,3.25,.7,.56,.56])
  sweep(lights,hot,{sides:10,up:[1,0,0]},[-.35,3.24,.7,.44,.44],[-.35,3.29,.7,.42,.42])
  for(const k of [-1.35,0,1.35])nozzle(-8.2,-.75,k,.62)
  nozzle(-7.8,.95,-.8,.42)
  nozzle(-7.8,.95,.8,.42)
  nozzle(-6.1,.25,3.3,.4)
  if(small)return {...d.finish(),...life}
  for(let i=0;i<6;i++){
    pipe(d,[worn,rust,scale,rust,worn,scale][i],.1,[[-5,1.7-.1*i,-1.9+.62*i],[-3.4,2-.12*i,-1.6+.55*i],[-2.6,.9-.3*i,-1.3+.5*i],[-2.2,-.2-.3*i,-1.1+.4*i]])
    pipe(d,[rust,worn,scale][i%3],.085,[[1.7,-.2-.22*i,1.9-.1*i],[2.6,.3-.2*i,1.95-.12*i],[4,.6-.24*i,2-.05*i],[5.6,.3-.2*i,1.8]])
  }
  for(let i=0;i<14;i++){
    crate(d,i%3?iron:scale,-6.5+i*.17,2.36,.35,.08,.1,3.1)
    crate(d,i%2?scale:worn,3.5+i*.2,-.45,-2.72,.09,1.9,.12,.2)
    crate(d,i%4?iron:rust,3.5+i*.2,-.45,2,.09,1.9,.12,.2)
    crate(d,i%2?scale:iron,-6.5+i*.18,-2,0,.1,.22,3.6)
    crate(d.lights,i%3?hot:fire,-6.6+i*.18,1.28,-2.62,.08,.11,.05)
    crate(d.lights,i%4?hot:signal,3.4+i*.17,.42,-2.62,.07,.09,.05)
  }
  for(let i=0;i<9;i++){
    crate(d,worn,-5.6+.12*i,3.3,-1.87,.05,.9,.06)
    crate(d,i%2?scale:worn,3.7+i*.18,1.5,.2,.1,.16,.8)
    crate(d,i%2?iron:scale,cx-1+i*.26,-2.75,0,.12,.3,2.2)
  }
  return {...d.finish(),...life}
}

export const forge={rivet,anvil,crucible}
