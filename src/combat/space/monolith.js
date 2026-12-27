import {launchGuides} from './fittings.js'
import {lights,strip} from './signalGlass.js'
import {pair,sweep,yard} from './swept.js'
import {plating} from './plating.js'

const carbon='#111c29',iron='#202d3b',slate='#3c4855',titanium='#657784'
const copper='#945835',brass='#a67f54',ember='#bd6931',ice='#4f91a9'
const tip=8.92,shoulder=tip*.618

// A forked vertical keel puts the aft power lines and the two forward
// batteries on opposite edges of an open arch. The lower spar is shorter.
function spar(d,small,jet,v){
  const k=v===1?1:-.88
  const slab=(color,w,...xy)=>d.plate(color,[0,0,w*2],...xy.map(([x,y])=>[x,y*k,-w]))
  slab(iron,.531,[-3.375,1.31],[-1.222,.58],[-1.149,4.118],[-1.831,5.61],[-2.702,4.743])
  const blade=(color,rows)=>sweep(d,color,rows.map(([x,y,h,w])=>[x,y*k,0,h,w]),
    {sides:small?6:8,roundness:.57,up:[0,0,1]})
  blade(slate,[[-2.071,4.153,.467,.628],[-1.606,5.578,.461,.711],
    [-1.108,7.016,.356,.458],[-.43,8.314,.14,.189],[.018,tip,.021,.027]])
  slab(carbon,.437,[.404,.381],[1.658,.592],[2.665,4.491],[2.278,5.552],[1.416,3.648])
  blade(slate,[[2.184,4.186,.338,.357],[2.367,5.184,.364,.391],
    [1.579,6.414,.24,.498],[.391,8.511,.024,.021]])
  slab(slate,.464,[-2.697,5.069],[-.927,4.974],[2.727,5.4],[2.091,5.841],[-2.398,5.807])
  if(v>0){
    // The aft and fore apertures occupy the physical ends of the gallery.
    d.loft(slate,[-2.676,5.791,0,.165,.29],[-1.437,5.797,0,.35,.517],
      [.717,5.642,0,.239,.458],[2.891,shoulder,0,.097,.192])
    d.lights.loft(ember,[-1.08,6.001,0,.041,.488],[.162,5.829,0,.029,.425],[2.753,5.554,0,.028,.194])
    d.loft(titanium,[-2.515,5.941,0,.048,.246],[-1.279,6.111,0,.102,.456],[1.471,5.699,0,.041,.216])
  }else{
    slab(slate,.273,[-2.504,5.398],[1.95,5.441],[1.077,5.881],[-1.286,6.063])
  }
  jet(-3.701,k*4.931,0,.323)
  d.loft(slate,[-3.524,k*4.927,0,.385,.407],[-3.061,k*5.111,0,.454,.467],
    [-2.114,k*5.406,0,.314,.426])
  for(const s of pair){
    const {skin,flank,lit}=plating(d,s)
    const panel=(color,z,w,...rows)=>flank(color,z,w,...rows.map(([x,y])=>[x,y*k]))
    const strip=(color,z,...rows)=>lit.flank(color,z,.022,...rows.map(([x,y])=>[x,y*k]))
    jet(-4.366,k*3.577,s*.839,.254)
    skin(slate,[-4.214,k*3.562,.839,.303,.299],[-3.433,k*3.86,.914,.432,.391],
      [-2.527,k*4.368,1.023,.464,.353],[-1.548,k*4.912,1.07,.145,.207])
    panel(iron,.363,.746,[-3.178,3.911],[-2.72,3.448],[-1.278,4.872],[-1.314,5.343],[-2.124,5.134])
    panel(titanium,1.063,.335,[-2.451,4.471],[-2.031,4.363],[-1.371,5.191],[-2.055,5.145])
    panel(slate,.407,.316,[.713,.969],[1.741,1.424],[1.945,2.411],[1.425,2.731],[.989,2.036])
    panel(titanium,.362,.165,[1.445,2.403],[1.908,2.372],[2.652,5.147],[2.146,4.782])
    panel(slate,.274,.209,[-2.171,4.724],[-1.219,4.328],[-.553,7.328],[-1.219,6.834])
    panel(titanium,.192,.153,[2.051,5.456],[2.624,5.36],[1.113,7.38],[1.163,6.849])
    strip(ice,.521,[1.814,2.787],[1.914,2.917],[2.338,4.537],[2.247,4.416])
    strip(ember,.481,[-1.48,5.794],[-1.316,5.714],[-.886,7.015],[-1.037,6.879])
    if(small)continue
    panel(carbon,.322,.09,[1.923,5.464],[2.191,5.484],[1.394,6.815],[1.211,6.802])
    strip(ice,.412,[2.003,5.672],[2.067,5.647],[1.469,6.627],[1.423,6.622])
    panel(slate,.358,.094,[-1.263,5.749],[-.86,5.632],[-.641,6.356],[-.884,6.766])
    strip(ember,.464,[-1.013,5.973],[-.879,5.923],[-.806,6.287],[-.902,6.336])
    panel(copper,.504,.047,[-1.652,5.681],[-1.418,5.518],[-1.051,6.956],[-1.208,6.819])
    panel(titanium,.491,.096,[-2.643,1.273],[-2.071,1.016],[-1.378,4.528],[-1.734,4.274])
    panel(iron,.533,.244,[-3.249,1.233],[-2.822,.723],[-2.072,2.901],[-2.392,4.016])
    panel(brass,.531,.079,[1.955,2.922],[2.053,2.956],[2.556,4.881],[2.398,4.617])
    strip(ember,.759,[-3.026,1.322],[-2.94,1.326],[-2.422,3.454],[-2.542,3.166])
    panel(iron,.346,.229,[-2.494,5.209],[-.261,5.229],[1.476,5.564],[-1.493,5.579])
    for(let i=0;i<6;i++){
      const x=-2.164+i*.411,y=5.264+.053*i
      panel(i===2?copper:slate,.548,.079,[x,y],[x+.151,y-.092],[x+.364,y+.107],[x+.206,y+.205])
    }
    for(let i=0;i<4;i++){
      const x=-2.606+.131*i,y=2.495+.373*i
      panel(i===2?copper:slate,.665,.162,[x-.221,y-.108],[x+.123,y+.108],[x+.113,y+.247],[x-.23,y+.024])
    }
    for(let i=0;i<5;i++){
      const x=1.992+.073*i,y=2.89+.337*i
      panel(i===3?brass:slate,.541,.067,[x,y-.137],[x+.228,y+.174],[x+.237,y+.333],[x+.057,y+.16])
    }
    for(let i=0;i<6;i++){
      const x=-4.004+.192*i,y=3.576+.107*i
      panel(i===1?copper:titanium,1.153,.063,[x,y-.072],[x+.117,y-.13],[x+.297,y+.199],[x+.207,y+.347])
    }
  }
}

// A ventilated bearing rather than a solid drum exposes the spaces
// between the four fixed webs as the two races turn above them.
function flywheel(d,small,s){
  const n=small?12:24
  for(let i=0;i<n;i++){
    const p=(u,r,z)=>[-.29+r*Math.cos((i+u)*2*Math.PI/n),r*Math.sin((i+u)*2*Math.PI/n),s*z]
    d.plate(i%3?slate:copper,[0,0,s*.341],p(.013,2.073,1.197),p(.013,2.426,1.197),
      p(.951,2.426,1.197),p(.951,2.073,1.197))
    if(i%(n/4)===0)d.plate(iron,[0,0,s*.691],p(.009,.392,.664),p(.093,2.239,.664),
      p(.675,2.239,.664),p(1.069,.392,.664))
    if(!small)d.plate(iron,[0,0,s*.112],p(.14,2.29,1.508),p(.14,2.463,1.508),
      p(.78,2.463,1.508),p(.78,2.29,1.508))
  }
  const cap=(batch,color,z,h,r,tip)=>sweep(batch,color,[[-.29,0,s*z,r,r],[-.29,0,s*h,tip,tip]],
    {sides:small?6:12,up:[0,1,0]})
  cap(d,carbon,.523,1.487,.853,.619)
  cap(d,iron,1.44,1.876,.671,.53)
  cap(d.lights,ember,1.862,1.912,.41,.357)
  cap(d,carbon,1.869,1.99,.282,.129)
}

// A pair of vertical siphons carry spent plasma out of the side turbines.
// They taper with the aft keel, so both blue sight lines and the glowing
// throat are visible to a chase camera even when the wheels are edge-on.
function siphon(d,small,guide,v){
  const k=v===1?1:-.88
  const p=(u,z,depth=0)=>[-3.728+.192*u-depth,k*u,z]
  const wall=(color,h,...rim)=>d.plate(color,[h,0,0],...rim.map(([y,z,r])=>p(y,z,r)))
  wall(carbon,.29,[1.298,-.254],[1.298,.254],[2.974,.481],[4.613,.122],[4.613,-.122],[2.974,-.481])
  for(const s of pair){
    const at=(u,z,r)=>p(u,s*z,r)
    d.plate(slate,[.339,0,0],at(1.284,.253,.251),at(1.693,.086,.251),
      at(3.017,.257,.251),at(3.042,.541,.251))
    d.plate(iron,[.321,0,0],at(3.017,.257,.251),at(4.431,.079,.251),at(3.042,.541,.251))
    strip(d,'#58bdcc',at(1.604,.003,.021),at(4.24,.047,.021),[0,0,.051*s])
    lights(d,'#66c5d6',at(1.759,.074,.036),at(3.704,.113,.036),[0,0,.089*s],small?4:8,guide,s+.37*v)
    if(small)continue
    for(let i=0;i<5;i++){
      const y=1.745+.309*i,z=.101+i*.033
      d.plate(i===3?brass:iron,[.19,0,0],at(y,z,.348),at(y+.207,z+.02,.348),
        at(y+.278,z+.279,.348),at(y+.145,z+.301,.348))
    }
    for(let i=0;i<4;i++){
      const y=1.779+i*.479
      d.plate(i===1?copper:slate,[.135,0,0],at(y,.173,.446),at(y+.143,.214,.446),
        at(y+.395,.026,.446),at(y+.311,.011,.446))
    }
    strip(d,'#7db5d0',at(3.117,.43,.251),at(4.219,.133,.251),[-.038,.017,0])
    // High altitude markings continue the signal up to the split tips.
    strip(d,ice,[-2.253,5.668*k,.198*s],[-1.458,7.093*k,.248*s],[0,.068,.071*s])
    lights(d,ember,[-2.039,6.105*k,.151*s],[-.823,7.889*k,.101*s],[0,.069,.061*s],7,guide)
    strip(d,ember,[-4.852,1.08*v,.671*s],[-4.084,1.371*v,.548*s],[0,.036,.03*s])
    strip(d,'#7bc1db',[-4.134,k*3.856,s*.86],[-3.129,k*4.452,s*.98],[0,.096*k,.046*s])
    d.plate(carbon,[.331,0,0],[-4.131,k*3.824,s*.613],[-4.279,k*3.713,s*.62],
      [-4.127,k*3.92,s*1.027],[-3.979,k*4.031,s*1.023])
  }
}

export function monolith(d,small){
  const {guide,lamps}=launchGuides(d.lights)
  const {jet}=yard(d,small)
  d.loft(iron,[-5.229,0,0,.574,.561],[-3.716,0,0,.769,1.159],
    [-.334,0,0,.511,.917],[2.645,0,0,.524,.614],[4.542,0,0,.326,.385],[5.694,0,0,.029,.035])
  jet(-5.468,0,0,.462)
  for(const v of pair){
    spar(d,small,jet,v)
    siphon(d,small,guide,v)
    d.loft(slate,[.681,.224*v,0,.255,.631],[2.494,.506*v,0,.32,.61],
      [4.162,.387*v,0,.167,.479],[5.36,.137*v,0,.036,.116])
    d.loft(slate,[-5.041,.691*v,0,.339,.739],[-3.993,.731*v,0,.683,.992],
      [-2.888,.756*v,0,.529,.748],[-1.563,.413*v,0,.171,.42])
    for(const s of pair)jet(-5.178,.804*v,.66*s,.322)
  }
  for(const s of pair){
    const {flank,lit}=plating(d,s)
    flywheel(d,small,s)
    flank(slate,[1.073,-.166],.094,[1.493,-.387],[2.367,-.557],[5.457,-.052],
      [4.292,.398],[1.803,.569])
    flank(copper,[1.156,-.166],.068,[2.291,-.236],[5.319,-.032],[4.807,.064],[2.662,.214])
    lit.flank(ice,[1.228,-.166],.027,[2.757,-.091],[4.986,-.031],[4.613,.024],[2.943,.071])
    if(small)continue
    for(const v of pair){
      d.loft(slate,[-4.933,.962*v,.443*s,.113,.181],[-4.06,1.346*v,.374*s,.164,.264],
        [-3.519,1.428*v,.354*s,.09,.171],[-3.173,1.169*v,.298*s,.071,.089])
      for(let i=0;i<5;i++){
        const x=-4.786+.268*i,y=1.041+.091*i
        flank(i===1?copper:iron,.48,.137,[x,y*v],[x+.113,(y-.038)*v],[x+.083,(y+.146)*v],[x-.017,(y+.194)*v])
      }
      for(let i=0;i<6;i++){
        const x=2.284+.33*i,y=.538-.055*i
        flank(i===5?brass:titanium,[1.151,-.166],.052,[x,y*v],[x+.218,y*v],
          [x+.324,.149*v],[x+.218,.138*v])
      }
      flank(slate,[1.387,.098],.091,[-4.904,.461*v],[-2.325,.173*v],[-2.535,.686*v],[-4.173,1.106*v])
      lit.flank(ember,[1.488,.098],.043,[-4.494,.625*v],[-2.781,.412*v],[-2.713,.477*v],[-4.399,.711*v])
    }
  }
  return {...d.finish({lamps}),decks:3.71,hearths:[[-.291,0,1.519,1.703],[-.291,0,-1.519,1.703],[3.063,.31,.033,.591]]}
}
