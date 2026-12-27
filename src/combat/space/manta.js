import {curve,hoop,skin,sweep,tube} from './fleets/forms.js'

// The front crescent and the shorter rear vanes part at the nacelles.
// Rows are span, camber line, leading and trailing edge, depth and pitch.
const keel='#101f2a',jade='#234149',slate='#3b525e',shell='#5b7079'
const bronze='#b97c46',alloy='#7b8b92',visor='#081928'
const spans=[
  [.148,.032,1.643,-.302,.104,.015],[.518,.055,1.463,.222,.081,.013],
  [.986,.084,1.174,.669,.059,.026],[1.488,.127,1.037,-.245,.108,.067],
  [1.971,.179,.922,-.641,.087,.113],[2.537,.125,.655,-.19,.068,.127],
  [3.022,-.011,.209,-.317,.05,.083],[3.386,-.109,-.241,-.627,.026,.037],
  [3.559,-.174,-.849,-.876,.009,.006]
]
const foil=[[0,0],[.137,.71],[.382,1],[.761,.44],[1,0],[.761,-.312],[.382,-.76],[.137,-.475]]
const thin=[[0,0],[.34,1],[.74,.41],[1,0],[.74,-.37],[.34,-.76]]

function wing(d,s,small){
  const sections=curve(spans,small?8:14)
  // Run thickness normal to the local span even where the foil curls
  // under the tip. End each inlay before the last razor-thin section.
  const centers=[],surface=sections.map(([z,y,a,b,h,tilt],i)=>{
    const start=sections[Math.max(i-1,0)],end=sections[Math.min(i+1,sections.length-1)]
    const angle=Math.atan2(end[1]-start[1],end[0]-start[0])
    const point=(u,v)=>[a+(b-a)*u,y+h*v*Math.cos(angle)+(u-.382)*tilt,s*(z-h*v*Math.sin(angle))]
    centers.push(point(.382,0))
    return (small?thin:foil).map(([u,v])=>point(u,v))
  })
  skin(d,jade,surface,centers)
  const lip=sections.map(([z,y,a,,h,k])=>[a,y-.382*k,s*z,h*.53,h*.76])
  sweep(d,shell,{sides:4},...lip)
  const brace=(color,rows,steps)=>sweep(d,color,{sides:4,steps},...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  brace(slate,[[-1.385,.039,.155,.069,.187],[-1.064,.097,.642,.059,.136],
    [-.422,.183,1.258,.052,.109],[.041,.194,1.683,.079,.161]],small?4:6)
  // The aft spur carries the steering light and tapers well clear of
  // the wingtip. It forms an open crescent in both levels of detail.
  brace(slate,[[.158,.205,1.693,.072,.16],[-.182,.256,1.988,.079,.214],
    [-.654,.238,2.284,.066,.213],[-1.041,.113,2.691,.043,.125],[-1.368,-.111,3.126,.008,.012]],small?5:8)
  if(small)return
  const ridge=surface.slice(3,13).map((row,i)=>[...row[2],.013,sections[i+3][4]*.557])
  sweep(d,alloy,{sides:4},...ridge)
  sweep(d,bronze,{sides:4},...lip.slice(6,10).map(([x,y,z,h,w])=>[x-.021,y+h*.926,z,.013,w*.37]))
  sweep(d.lights,s>0?'#ab5326':'#75a7b3',{sides:4},...lip.slice(10,14).map(([x,y,z,h,w])=>[x,y+h*.78,z,.014,w*.46]))
  brace(keel,[[.098,.213,1.798,.027,.072],[-.516,.289,2.172,.043,.143],
    [-.856,.194,2.571,.033,.079],[-1.232,-.014,2.947,.008,.021]],5)
}

// Low torpedo panniers sit to either side of the keel. The ends of the
// outboard rails carry the two front emitters above the leading edge.
function magazine(d,s,small){
  const rail=(color,...rows)=>tube(d,color,{sides:5},...rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w]))
  rail(slate,[-.828,-.047,.204,.059,.071],[-.307,-.091,.342,.083,.115],
    [.471,-.075,.469,.118,.123],[1.496,-.078,.485,.033,.043])
  rail(keel,[-.498,.123,1.689,.112,.128],[.537,.112,1.463,.071,.114],[1.157,.092,1.293,.043,.049])
  if(small)return
  rail(keel,[-.314,-.135,.338,.036,.073],[.398,-.178,.461,.044,.094],[1.287,-.109,.483,.024,.044])
  for(let i=0;i<4;i++){
    const x=.162+i*.154,y=-.231+Math.abs(x-.299)*.062
    d.plate(i===0?bronze:shell,[0,.037,0],[x,y,s*.367],[x+.037,y,s*.546],[x+.124,y,s*.546],[x+.098,y,s*.367])
  }
}

function saddle(d,small){
  tube(d,slate,{sides:small?6:8,steps:small?5:8},[-2.638,-.049,0,.151,.172],
    [-1.348,-.012,0,.175,.213],[-.438,.016,0,.184,.333],[.623,.027,0,.156,.318],[1.71,.016,0,.041,.067])
  d.loft(jade,[-2.221,.067,0,.049,.107],[-.541,.133,0,.084,.257],[.423,.151,0,.082,.231],[1.577,.047,0,.023,.099])
  const glass=curve([[-.714,.157,0,.027,.075],[-.037,.186,0,.124,.141],[.491,.149,0,.143,.206],
    [1.082,.101,0,.068,.143],[1.432,.058,0,.024,.077]],small?5:8)
  tube(d,visor,{sides:small?6:8},...glass)
  d.loft(shell,[-1.918,.107,0,.033,.056],[-1.53,.174,0,.046,.078],[-.233,.23,0,.059,.122],[.052,.239,0,.037,.103])
  if(small)return
  const [x,y,,r,w]=glass[4]
  hoop(d,bronze,{x,y,r,flat:w/r,from:-.56,to:.56,long:.021,deep:.014,steps:7,sides:4})
}

export function manta(d,small){
  const bell=(x,y,z,r)=>tube(d,keel,{sides:small?6:8},[x,y,z,r,r],[x+.099,y,z,r*1.12,r*1.12],[x+.27,y,z,r,r])
  saddle(d,small)
  d.nozzle(-2.872,-.049,0,.143,bell)
  for(const s of [-1,1]){
    wing(d,s,small)
    magazine(d,s,small)
    tube(d,slate,{sides:small?6:7},[-1.962,.112,1.704*s,.153,.151],[-.631,.164,1.693*s,.167,.195],
      [.105,.186,1.679*s,.117,.161],[.918,.144,1.542*s,.047,.087])
    d.nozzle(-2.124,.112,1.704*s,.143,bell)
    d.loft(shell,[-1.967,.199,1.7*s,.056,.079],[-.71,.262,1.673*s,.079,.114],
      [.104,.246,1.649*s,.081,.112],[.712,.179,1.547*s,.026,.068])
    if(small)continue
    for(let i=0;i<4;i++){
      const x=-.785+i*.126
      d.plate(i===0?bronze:keel,[0,.026,0],[x,.329,1.59*s],[x+.079,.329,1.755*s],[x+.144,.329,1.755*s],[x+.065,.329,1.59*s])
    }
    sweep(d,shell,{sides:4,steps:5},[-.814,.136,.146*s,.028,.049],[-.034,.201,.147*s,.028,.043],
      [.46,.167,.183*s,.023,.046],[1.396,.061,.092*s,.009,.013])
  }
  return d.finish()
}
