import {hinges} from './hinges.js'
import {curve,hoop,petal,sweep,tube} from './forms.js'

// Solari. Pale ceramic skins close over dark pressurized sections.
// Bronze is confined to the loaded edges and the ring's internal frame.
const ivory='#b3b0a2',shade='#787a74',mist='#d1cbb9',gold='#987348',bronze='#60492d'
const night='#182431',glass='#152936',iron='#394953',warm='#e6ac64',pale='#b4d7d4'
const both=[-1,1]
function drives(d,small){
  return (x,y,z,r)=>d.nozzle(x,y,z,r,()=>{
    const side=small?8:16
    const at=(u,h)=>[x+r*u,y,z,r*h,r*h]
    tube(d,night,{sides:side},at(0,1.12),at(.8,1.31),at(2.2,1.11))
    if(small)return
    tube(d,bronze,{sides:side},at(.28,1.21),at(.45,1.31))
    tube(d,shade,{sides:side},at(.93,1.38),at(1.39,1.33))
  })
}

// A hollow-section wing. Each station sets the two edges along the keel,
// the span, the height of the camber and the depth of the spar.
function foil(d,color,sign,vertical,steps,...stations){
  const list=steps?curve(stations,steps):stations
  const profile=[[0,0],[.12,.74],[.52,1],[.91,.54],[1,0],[.82,-.73],[.31,-.85]]
  const xyz=([a,b,r,y,h],u,v)=>{
    const x=a+(b-a)*u,c=y+h*v
    return vertical?[x,sign*r,c]:[x,c,sign*r]
  }
  // A thin leading edge can point opposite the averaged normal of its
  // neighbours. Winding follows the span direction even on steep banks.
  const stations3d=list.map(p=>profile.map(([u,v])=>xyz(p,u,v)))
  const vertices=[],flip=vertical?sign<0:sign>0
  function triangle(a,b,c){vertices.push(a,flip?c:b,flip?b:c)}
  for(let i=1;i<stations3d.length;i++){
    const a=stations3d[i-1],b=stations3d[i]
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      triangle(a[j],a[k],b[j])
      triangle(b[j],a[k],b[k])
      if(i===1)triangle(xyz(list[0],.5,0),a[k],a[j])
      if(i===list.length-1)triangle(xyz(list[i],.5,0),b[j],b[k])
    }
  }
  d.facets(color,vertices,null)
}

function heron(d,small){
  const jet=drives(d,small)
  // The chin gun runs under a glass canopy. The flight surfaces first
  // climb away from the engines, then fold back down toward the tips.
  d.loft(night,[-1.95,.01,0,.19,.33],[-1.01,.04,0,.38,.54],[.46,-.04,0,.29,.45],[2.12,-.12,0,.12,.17],[3.49,-.07,0,.035,.041])
  tube(d,ivory,{sides:small?8:14,steps:small?5:12},[-1.76,.14,0,.23,.39],[-.83,.21,0,.26,.45],[.3,.09,0,.19,.38],[1.37,.02,0,.14,.27],[2.82,-.04,0,.06,.085])
  const canopy=curve([[-.89,.36,0,.07,.17],[-.26,.43,0,.24,.247],[.45,.32,0,.21,.23],[1.29,.12,0,.051,.097]],small?5:12)
  tube(d,glass,{sides:small?8:14},...canopy)
  if(!small)for(const [x,y,,r,w] of [canopy[3],canopy[7]]){
    hoop(d,shade,{x,y,r,flat:w/r,long:.024,deep:.014,from:-.62,to:.62,steps:18,sides:4})
  }
  d.loft(gold,[2.22,.02,0,.044,.116],[2.92,-.01,0,.051,.074],[3.49,-.04,0,.023,.036])
  d.loft(iron,[-.39,-.28,0,.115,.23],[1.84,-.23,0,.082,.14],[3.48,-.1,0,.028,.052])
  for(const s of both){
    const sail=(color,...stations)=>foil(d,color,s,false,small?5:13,...stations)
    sail(shade,[-1.52,1.72,.23,.01,.16],[-1.34,.9,.98,.17,.114],[-1.19,.13,1.74,.34,.11],[-1.78,-.75,2.38,.26,.075],[-1.36,-1.02,3.04,-.24,.034])
    sail(ivory,[-1.39,1.61,.27,.12,.14],[-1.26,.78,.97,.25,.115],[-1.14,.11,1.74,.415,.093],[-1.65,-.79,2.38,.32,.068],[-1.29,-1.05,3.03,-.21,.021])
    sail(gold,[1.22,1.43,.44,.17,.044],[.21,.37,1.43,.36,.038],[-.78,-.66,2.31,.33,.027],[-1.16,-1,3.04,-.22,.017])
    foil(d,iron,s,false,small?3:8,[-1.55,-.15,.42,-.07,.121],[-1.94,-.58,1.1,-.03,.095],[-2.65,-1.78,1.75,-.42,.042],[-2.88,-2.62,2.14,-.6,.02])
    d.loft(ivory,[-1.87,-.02,.46*s,.147,.152],[-.88,.15,.49*s,.25,.24],[.31,.14,.51*s,.11,.14],[1.36,.055,.31*s,.041,.046])
    d.loft(iron,[-1.44,.05,1.58*s,.082,.083],[-.87,.39,1.65*s,.13,.115],[.65,.43,1.74*s,.046,.039])
    d.lights.panel(pale,.67,.43,1.74*s,.042,.037,.046)
    jet(-1.85,-.02,.46*s,.105)
    if(small)continue
    foil(d,shade,s,false,9,[-1.61,-.94,.76,.17,.037],[-1.31,-.57,1.35,.37,.056],[-1.22,-.69,1.88,.52,.034],[-1.63,-1.32,2.37,.34,.031])
    foil(d,mist,s,false,7,[-1.47,-1.02,.98,.25,.042],[-1.21,-.78,1.47,.43,.031],[-1.18,-.89,1.74,.55,.027])
    foil(d,bronze,s,false,7,[-1.99,-1.83,1.24,-.11,.03],[-2.34,-2.21,1.55,-.29,.026],[-2.89,-2.72,2.14,-.59,.013])
    for(let i=0;i<5;i++){
      const u=i*.119
      d.panel(i?night:gold,-.98+u,.394,.57*s,.047,.046,.19)
    }
    d.loft(iron,[-1.67,-.11,.35*s,.043,.144],[-.24,-.24,.43*s,.102,.127],[1.61,-.14,.24*s,.026,.046])
    d.lights.panel(warm,-1.28,-.17,2.92*s,.084,.026,.028)
  }
  jet(-2.2,.02,0,.19)
  return d.finish()
}

// The gun opening sits flush with its fairing. The bearing and the
// narrow optical slit follow the same radial axis.
function port(d,small,x,y,z,r,dy,dz){
  const at=(k,h)=>[x+.19*r*k,y+dy*r*k,z+dz*r*k,h*r,h*r]
  sweep(d,bronze,{sides:small?5:10,up:[1,0,0]},at(-.67,1),at(.14,.86),at(.46,.51))
  sweep(d.lights,warm,{sides:small?4:8,up:[1,0,0]},at(.45,.32),at(.49,.29))
}

function solstice(d,small){
  const jet=drives(d,small),{turn,finish}=hinges(d)
  const count=small?8:15
  // The straight firing spine bridges an articulated armillary. The
  // central trunnions carry the gimbals without displacing any port.
  tube(d,night,{sides:small?8:16,steps:count},[-4.5,.04,0,.49,.5],[-3.31,.04,0,.76,.98],[-1.42,.09,0,.57,.72],[1.13,.06,0,.81,.76],[3.16,-.05,0,.46,.39],[5.7,-.15,0,.043,.053])
  d.loft(gold,[-4.23,.57,0,.051,.23],[-1.87,.66,0,.09,.11],[1.53,.81,0,.08,.23],[3.6,.37,0,.052,.11],[5.69,-.12,0,.043,.043])
  for(const s of both){
    const deck=(color,face,...p)=>petal(d,color,{face:s*face,sides:small?4:8,thick:.087,steps:count},...p)
    deck(ivory,.34,[-4.23,.09,.56,.73,.61],[-3.11,.1,.79,1.07,.59],[-1.49,.05,.69,.79,.51],[.27,.1,.88,.92,.72],[1.54,.07,.87,.82,.39],[4.92,-.13,.17,.19,.16])
    deck(shade,.68,[-3.95,.07,.74,.91,.32],[-2.25,.04,.89,.83,.72],[.72,-.01,.92,.91,.56],[1.48,-.01,.81,.79,.47],[3.6,-.21,.38,.31,.23])
    d.loft(iron,[-4.28,.08,.98*s,.27,.25],[-3.45,.16,.95*s,.44,.47],[-1.69,.06,.98*s,.35,.29],[.96,-.01,.71*s,.131,.147])
    d.loft(ivory,[-4.11,.25,1.03*s,.18,.23],[-3.27,.39,1.08*s,.23,.35],[-1.02,.16,.99*s,.19,.224],[.84,.14,.82*s,.042,.071])
    jet(-4.3,.08,.98*s,.24)
    port(d,small,1.9,.7*s,0,.15,s,0)
    port(d,small,.9,.1,.8*s,.14,0,s)
    // The lateral counterweights form a second, reversed crescent.
    const wing=(color,...stations)=>foil(d,color,s,false,small?5:12,...stations)
    wing(iron,[.29,2.1,.56,-.11,.12],[-.16,1.46,1.39,-.23,.16],[-1.26,.27,2.28,-.48,.126],[-3.01,-1.92,2.91,-.57,.087],[-4.42,-4.13,3.11,-.37,.041])
    wing(ivory,[.73,2.16,.65,.02,.15],[.39,1.46,1.4,-.14,.135],[-.79,.27,2.26,-.37,.11],[-2.36,-1.88,2.91,-.45,.074],[-4.27,-4.1,3.1,-.34,.044])
    wing(gold,[2.08,2.34,.7,.07,.04],[1.34,1.65,1.46,-.13,.052],[.01,.25,2.35,-.4,.046],[-2.19,-1.96,2.95,-.47,.05],[-4.39,-4.15,3.14,-.38,.025])
    // Forks on the gimbal stay fixed. Only the shoulders between them roll.
    tube(d,bronze,{sides:small?6:9},[-3.89,.57*s,0,.26,.38],[-3.41,.57*s,0,.37,.45],[-2.55,.57*s,0,.229,.27])
    turn([1,0,0],[0,.57*s,0],.49,.28,0,()=>{
      const sail=(color,...p)=>sweep(d,color,{up:[0,0,1],steps:small?8:16,sides:small?5:9},
        ...p.map(([x,y,z,h,w])=>[x,y*s,z*s,h,w]))
      sail(iron,[-3.55,.49,0,.26,.32],[-3.2,2.37,0,.31,.46],[-1.8,3.67,0,.33,.31],[.59,4.03,0,.25,.23],[2.99,3.27,0,.17,.2],[4.29,1.53,0,.093,.05])
      sail(gold,[-3.82,.81,0,.14,.113],[-3.41,2.61,0,.19,.238],[-1.66,4.08,0,.15,.13],[.61,4.34,0,.101,.1],[3.14,3.47,0,.093,.069],[4.35,1.51,0,.071,.036])
      sail(ivory,[-3.52,.62,0,.31,.23],[-3,2.26,0,.47,.47],[-1.54,3.8,0,.36,.28],[.6,4.16,0,.32,.19],[2.97,3.42,0,.26,.19],[4.31,1.51,0,.084,.051])
      sail(shade,[-3.04,.63,0,.44,.29],[-1.93,2.24,0,.41,.267],[-.16,2.94,0,.29,.16],[1.02,2.88,0,.17,.126],[2.42,2.23,0,.035,.038])
      sail(gold,[-3.12,.64,0,.47,.13],[-2.15,1.84,0,.48,.133],[-.41,2.71,0,.25,.067],[1.86,2.49,0,.092,.03])
      if(small)return
      for(const f of both){
        sail(mist,[-3.24,.77,.24*f,.12,.19],[-2.86,2.16,.412*f,.124,.246],[-1.38,3.65,.32*f,.073,.19],[.48,4.02,.26*f,.06,.09],[2.55,3.42,.21*f,.032,.026])
        sail(bronze,[-2.81,1.32,.42*f,.062,.1],[-1.88,2.23,.43*f,.078,.073],[-.42,2.86,.321*f,.054,.045],[1.42,2.73,.14*f,.037,.023])
      }
      for(let j=0;j<7;j++){
        const x=-2.78+j*.175,y=2.86+j*.142
        d.loft(j%3?bronze:mist,[x,y*s,0,.074,.288],[x+.146,(y+.16)*s,0,.122,.382])
      }
    })
    if(small)continue
    d.loft(night,[-3.61,.2,1.39*s,.085,.061],[-2.69,.2,1.39*s,.125,.095],[-1.68,.17,1.28*s,.09,.171])
    for(let i=0;i<11;i++){
      const x=-3.41+.153*i
      d.panel(i===2?gold:iron,x,.247,1.476*s,.083,.086,.049)
      d.lights.panel(i%4?warm:pale,x,.202,1.49*s,.051,.028,.044)
    }
    const arch=(color,...p)=>sweep(d,color,{up:[0,1,0],sides:6,steps:11},...p.map(([x,y,z,r,w])=>[x,y,z*s,r,w]))
    arch(shade,[-2.91,.1,1.3,.21,.23],[-3.37,-.29,1.9,.111,.14],[-3.18,-.43,2.55,.086,.076],[-2.68,-.46,2.93,.073,.081])
    arch(iron,[.13,-.37,.81,.13,.175],[-.61,-.58,1.49,.11,.08],[-1.68,-.67,2.04,.091,.064],[-3.09,-.53,2.31,.048,.039])
    d.lights.panel(warm,-4.27,-.38,3.11*s,.07,.035,.044)
    for(let j=0;j<9;j++){
      const x=1.28+j*.21
      d.lights.panel(j%3?pale:warm,x,.11,(.761-.19*(x-1.28))*s,.092,.032,.031)
    }
  }
  jet(-4.85,.02,0,.38)
  return {...finish(),decks:1.04,hearths:[[-2.8,.1,0,1.34]]}
}

// A broken orbital dry dock locked to the central pressure vessel at
// four diagonal gates. Behind each gate, a pair of aft-facing heat fins.
function crown(d,small){
  const n=small?8:14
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
      d.lights.panel(j%3?pale:warm,-1.731,.1+4.38*cos,4.38*sin,.033,.039,.037)
    }
    for(const k of both){
      const offset=point(-4,4.71,.1,.24)
      offset[1]-=s*.42*k
      offset[2]+=c*.42*k
      vane(gold,point(-7.8,4.03,.026,.067),offset,point(-1.68,4.67,.134,.09))
    }
  }
}

function aureole(d,small){
  const jet=drives(d,small)
  const fine=small?10:17,span=small?7:17
  tube(d,night,{sides:fine,steps:span},[-7.72,0,0,.91,.98],[-5.66,.08,0,1.54,1.39],[-1.88,.09,0,1.6,1.45],[1.68,.04,0,1.17,1.03],[4.5,-.05,0,.78,.62],[7.12,-.17,0,.32,.34],[9.36,-.24,0,.083,.094])
  crown(d,small)
  // Two long swept shoulders leave a dark shear line down the spine.
  for(const s of both){
    const leaf=(color,face,...p)=>petal(d,color,{face:s*face,sides:small?4:9,steps:span,thick:.11},...p)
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
    for(let i=0;i<18;i++){
      const x=-1.05+i*.409,z=1.79-.136*(x+1.05)
      d.loft(i%4?bronze:gold,[x,-.06,z*s,.11,.14],[x+.25,-.11,(z-.05)*s,.079,.13])
      d.lights.panel(i%5?warm:pale,x,-.081,(z+.142)*s,.138,.027,.02)
    }
    for(let i=0;i<7;i++)d.loft(i%3?iron:gold,[-6.6+i*.32,-.79,1.46*s,.38,.16],[-6.49+i*.32,-.75,1.54*s,.4,.18])
  }
  d.loft(bronze,[-6.6,.65,0,.84,.96],[-3.76,1.09,0,.83,.78],[.35,1.04,0,.48,.56],[5.12,.59,0,.15,.23],[9.42,-.22,0,.083,.087])
  d.loft(ivory,[-6.43,1.39,0,.18,.66],[-4.7,1.71,0,.42,.75],[-1.29,1.76,0,.29,.56],[2.31,1.22,0,.14,.46],[4.93,.67,0,.098,.17])
  d.loft(iron,[-4.58,-1.41,0,.36,.91],[-.79,-1.73,0,.39,.72],[2.33,-1.13,0,.19,.52],[6.97,-.56,0,.087,.26])
  jet(-8.25,-.02,0,.66)
  return {...d.finish(),decks:1.95,hearths:[[-2,.1,0,2.2],[.3,2.4,0,1.1],[-6.9,.1,0,1.7]]}
}

export const solar={heron,solstice,aureole}
