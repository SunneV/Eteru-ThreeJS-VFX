import {curve,hoop,skin,sweep,tube} from './fleets/forms.js'

const keel='#161f2b',jade='#284047',slate='#405159',shell='#606f78'
const bronze='#b97c46',alloy='#7b8b92',visor='#081928'

// Each row is span, camber line, leading and trailing edge, half-depth
// and pitch. The outer wing rolls down and back around the turbine.
const spans=[
  [.218,.054,1.677,-1.207,.143,.014],[.55,.078,1.576,-.593,.141,.029],
  [1.029,.13,1.397,.182,.098,.067],[1.577,.203,1.08,-1.06,.142,.112],
  [1.992,.245,.631,-1.242,.126,.173],[2.43,.166,.15,-1.396,.083,.194],
  [2.876,-.047,-.34,-1.439,.057,.161],[3.175,-.237,-.698,-1.226,.041,.088],
  [3.303,-.359,-1.067,-1.121,.018,.017]
]
const foil=[[0,0],[.137,.71],[.381,1],[.761,.44],[1,0],[.761,-.312],[.381,-.76],[.137,-.475]]
const thin=[[0,0],[.34,1],[.74,.41],[1,0],[.74,-.37],[.34,-.76]]

function wing(d,s,small){
  const sections=curve(spans,small?11:12)
  // Keep the depth normal to the local span. Vertical thickness would
  // fold back onto the lower skin where the wing rolls almost vertical.
  const centers=[],surface=sections.map(([z,y,a,b,h,tilt],i)=>{
    const start=sections[Math.max(i-1,0)],end=sections[Math.min(i+1,sections.length-1)]
    const angle=Math.atan2(end[1]-start[1],end[0]-start[0])
    const point=(u,v)=>[a+(b-a)*u,y+h*v*Math.cos(angle)+(u-.4)*tilt,s*(z-h*v*Math.sin(angle))]
    centers.push(point(.4,0))
    return (small?thin:foil).map(([u,v])=>point(u,v))
  })
  skin(d,jade,surface,centers)
  // A continuous titanium lip turns under the tip. It also picks up
  // the nav lamp without bridging the slot between the pod and fuselage.
  const lip=sections.map(([z,y,a,,h,k])=>[a,y-.4*k,s*z,h*.573,h*.854])
  sweep(d,shell,{sides:4},...lip)
  const brace=(color,rows,steps)=>sweep(d,color,{sides:4,steps},...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  brace(slate,[[-1.43,.041,.217,.078,.254],[-1.24,.088,.737,.049,.159],
    [-.877,.224,1.361,.057,.191],[-.39,.223,1.736,.082,.241]],small?4:6)
  brace(keel,[[-.455,.216,1.875,.061,.142],[-.831,.148,2.211,.064,.186],
    [-1.188,.042,2.479,.036,.106],[-1.602,-.003,2.52,.005,.009]],small?5:7)
  if(small)return
  const ridge=surface.slice(3,12).map((row,i)=>[...row[2],.018,sections[i+3][4]*.657])
  sweep(d,alloy,{sides:4},...ridge)
  sweep(d,bronze,{sides:4},...lip.slice(5,9).map(([x,y,z,h,w])=>[x-.021,y+h*.926,z,.013,w*.37]))
  sweep(d.lights,s>0?'#ab5326':'#75a7b3',{sides:4},...lip.slice(9,12).map(([x,y,z,h,w])=>[x,y+h*.78,z,.014,w*.46]))
  brace(shell,[[-1.201,.08,.914,.036,.093],[-.823,.197,1.231,.047,.145],
    [-.36,.272,1.552,.041,.141],[.094,.313,1.7,.009,.032]],5)
}

// The two deep bomb magazines are faired into the underside of the
// saddle. The straight inner edges are the panel rails of the bay.
function magazine(d,s,small){
  const rail=(color,...rows)=>d.loft(color,...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  rail(slate,[-1.123,-.053,.218,.088,.098],[-.631,-.117,.383,.136,.174],[.172,-.122,.451,.201,.176],
    [.923,-.102,.467,.116,.133],[1.496,-.078,.485,.057,.068])
  rail(keel,[-.525,.134,1.689,.184,.174],[.537,.1,1.463,.113,.124],[1.157,.092,1.293,.068,.071])
  if(small)return
  rail(keel,[-.657,-.24,.453,.062,.105],[.173,-.297,.483,.064,.115],[.883,-.193,.477,.047,.087])
  for(let i=0;i<4;i++){
    const x=-.513+i*.195,y=-.362+Math.abs(x-.104)*.112
    d.plate(i===0?bronze:shell,[0,.037,0],[x,y,s*.364],[x+.031,y,s*.588],[x+.165,y,s*.588],[x+.144,y,s*.364])
  }
}

function saddle(d,small){
  tube(d,slate,{sides:small?7:8,steps:small?6:9},[-2.638,-.075,0,.233,.247],
    [-1.348,-.012,0,.259,.297],[-.438,.016,0,.281,.511],[.623,.027,0,.231,.45],[1.71,.016,0,.041,.098])
  d.loft(jade,[-2.414,.102,0,.093,.149],[-.541,.218,0,.112,.345],[.423,.208,0,.148,.331],[1.577,.061,0,.026,.148])
  const glass=curve([[-.714,.235,0,.035,.086],[-.037,.274,0,.177,.211],[.491,.213,0,.214,.276],
    [1.082,.132,0,.103,.188],[1.432,.091,0,.027,.109]],small?6:10)
  tube(d,visor,{sides:small?6:8},...glass)
  d.loft(shell,[-1.844,.117,0,.024,.062],[-.95,.253,0,.093,.122],[-.206,.356,0,.088,.177],[.052,.357,0,.051,.157])
  if(small)return
  const [x,y,,r,w]=glass[4]
  hoop(d,bronze,{x,y,r,flat:w/r,from:-.56,to:.56,long:.027,deep:.014,steps:10,sides:4})
}

export function manta(d,small){
  const bell=(x,y,z,r)=>tube(d,keel,{sides:small?7:8},[x,y,z,r,r],[x+.135,y,z,r*1.1,r*1.1],[x+.38,y,z,r*1.16,r*1.16])
  saddle(d,small)
  d.nozzle(-2.815,-.075,0,.214,bell)
  for(const s of [-1,1]){
    wing(d,s,small)
    magazine(d,s,small)
    tube(d,slate,{sides:small?6:7},[-1.962,.112,1.704*s,.237,.239],[-.631,.164,1.693*s,.238,.272],
      [.105,.186,1.679*s,.197,.244],[.918,.194,1.542*s,.067,.117])
    d.nozzle(-2.124,.112,1.704*s,.202,bell)
    d.loft(shell,[-1.949,.25,1.7*s,.086,.129],[-.71,.307,1.673*s,.125,.151],
      [.104,.314,1.649*s,.112,.168],[.712,.227,1.547*s,.034,.105])
    if(small)continue
    for(let i=0;i<4;i++){
      const x=-.725+i*.126
      d.plate(i===0?bronze:keel,[0,.032,0],[x,.409,1.584*s],[x+.114,.409,1.769*s],[x+.18,.409,1.769*s],[x+.066,.409,1.584*s])
    }
    sweep(d,shell,{sides:4,steps:6},[-.814,.212,.224*s,.035,.061],[-.034,.292,.217*s,.029,.061],
      [.46,.256,.267*s,.034,.062],[1.396,.101,.092*s,.011,.016])
  }
  return d.finish()
}
