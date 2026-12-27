// Parts are authored in barrel space. The rails share one recoil channel
// and leave the centre of the aperture at x = 1 for the flight solver.
const iron='#364753',gunmetal='#172330',ceramic='#8ca1a8',nickel='#657885',brass='#a77a4e'
const quarter=Math.PI/2,turn=Math.PI*2

function fin(d,color,a,w,...path){
  const y=Math.cos(a),z=Math.sin(a)
  const dy=-z*w,dz=y*w
  d.plate(color,[0,dy,dz],...path.map(([x,r])=>[x,r*y-dy*.5,r*z-dz*.5]))
}

function band(d,color,x,length,h,w=h){
  d.plate(color,[length,0,0],[x,h*.61,-w],[x,h,-w*.46],[x,h,w*.46],
    [x,h*.61,w],[x,-h,w*.81],[x,-h,-w*.81])
}

// The upper armor overhangs its bearings, leaving a deep open trough for
// the moving assembly. Mark II adds an armored bridge over the trunnion.
export function mantle(d,gun){
  const side=gun.weapon==='broadside',rack=gun.weapon==='torpedo'
  const w=rack?.252:side?.225:.188
  const back=gun.gauge==='XL'?-.435:-.36
  d.loft(gunmetal,[back,.036,0,.097,w*.73],[-.161,.052,0,.173,w],[.298,.012,0,.119,.124])
  for(const s of [-1,1]){
    const z=s*(w-.051)
    d.plate(s>0?nickel:iron,[0,0,s*.094],[back+.024,.049,z],[-.003,-.054,z],
      [.273,.071,z],[.063,side?.235:.182,z],[back+.114,rack?.291:.248,z])
  }
  if(gun.grade)fin(d,brass,0,.138,[back+.086,.102],[.096,.18],[.002,.258],[back+.157,.311])
}

// Optical saddles use open jaws. The paired crystal mount crosses its two
// cheek plates, while Zenith directs four independent collimators forward.
function projector(d,model){
  if(model==='lark'){
    for(const s of [-1,1])fin(d,ceramic,s*quarter,.079,[.08,.089],[.849,.056],[.945,.106],[.285,.206])
  }else if(model==='sextant'){
    for(const s of [-1,1]){
      fin(d,nickel,s*quarter,.108,[.14,.074],[.426,.152],[.527,.291],[.204,.221])
      fin(d,brass,s*quarter,.067,[.428,.155],[.891,.071],[.941,.112],[.527,.291])
    }
  }else if(model==='prism'){
    for(let i=0;i<3;i++){
      const a=i*turn/3
      fin(d,nickel,a,.121,[.117,.076],[.764,.079],[.492,.261],[.229,.218])
      fin(d,ceramic,a,.061,[.442,.219],[.901,.096],[.856,.19],[.542,.287])
    }
  }else{
    for(let i=0;i<4;i++){
      const a=quarter*(i+.5)
      fin(d,iron,a,.12,[.071,.069],[.739,.141],[.381,.293],[.059,.208])
      fin(d,ceramic,a,.058,[.352,.201],[.927,.089],[.877,.166],[.449,.29])
    }
    band(d,brass,.701,.054,.14)
  }
}

function driver(d,model){
  if(model==='stiletto'){
    for(const a of [0,Math.PI])fin(d,nickel,a,.089,[.13,.052],[.885,.046],[.963,.069],[.355,.145])
    band(d,brass,.364,.051,.157,.092)
  }else if(model==='auger'){
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const a=i*turn/3+j*.58,x=.158+j*.307
      fin(d,j?nickel:brass,a,.105,[x,.04],[x+.344,.076],[x+.449,.18],[x+.111,.211])
    }
  }else{
    for(const s of [-1,1]){
      fin(d,nickel,s*quarter,.186,[.114,.061],[.813,.052],[.932,.126],[.72,.217],[.287,.193])
      fin(d,iron,s*quarter,.245,[.235,.183],[.532,.176],[.584,.243],[.332,.263])
    }
    band(d,brass,.738,.084,.162,.211)
  }
}

function emitter(d,model){
  if(model==='nimbus'){
    for(let i=0;i<3;i++)band(d,i%2?brass:nickel,.318+.168*i,.06,.221-.027*i,.169-.017*i)
  }else if(model==='quasar'){
    for(const a of [0,Math.PI]){
      fin(d,nickel,a,.229,[.178,.076],[.653,.129],[.482,.245],[.229,.186])
      fin(d,brass,a,.152,[.426,.194],[.843,.101],[.909,.214],[.646,.263])
    }
  }else{
    for(const s of [-1,1]){
      const a=s*quarter
      fin(d,nickel,a,.175,[.105,.075],[.377,.146],[.487,.314],[.204,.247])
      fin(d,ceramic,a,.157,[.377,.146],[.855,.195],[.779,.286],[.487,.314])
      fin(d,brass,a,.136,[.803,.186],[.881,.102],[.947,.203],[.778,.285])
    }
    band(d,iron,.483,.088,.175,.131)
  }
}

function silo(d,model){
  if(model==='ember'){
    band(d,nickel,.162,.415,.183,.203)
    band(d,brass,.634,.112,.156)
  }else if(model==='borer'){
    for(let i=0;i<4;i++)fin(d,nickel,i*quarter+.52,.124,[.188,.091],[.887,.103],[.583,.194],[.239,.243])
    band(d,brass,.669,.055,.166)
  }else if(model==='typhon'){
    for(const s of [-1,1]){
      const z=s*.169
      d.loft(iron,[.027,.073,z,.161,.135],[.683,.079,z,.109,.098])
      d.plate(gunmetal,[.035,0,0],[.68,.016,z-.068],[.68,.016,z+.068],[.68,.143,z+.068],[.68,.143,z-.068])
      fin(d,nickel,s*quarter,.123,[.032,.175],[.694,.178],[.547,.272],[.061,.312])
    }
  }else{
    for(let i=0;i<4;i++){
      const a=i*quarter+.26
      fin(d,nickel,a,.157,[.078,.107],[.612,.166],[.76,.304],[.281,.283])
      fin(d,brass,a,.071,[.491,.163],[.927,.107],[.851,.218],[.683,.274])
    }
  }
}

function fins(d,model){
  const pulse=model==='flicker',thin=model==='stratus'
  if(model==='halation'){
    for(let i=0;i<3;i++)band(d,i===1?ceramic:nickel,.227+i*.212,.096,.16+i*.037,.281-i*.049)
  }else if(model==='maelstrom'){
    for(let i=0;i<5;i++)fin(d,nickel,i*turn/5,.141,[.162,.112],[.823,.097],[.667,.236],[.118,.286])
    band(d,brass,.378,.068,.25)
  }else for(const s of [-1,1]){
    const a=quarter*s
    if(model==='gale'){
      fin(d,nickel,a,.178,[.176,.062],[.825,.14],[.727,.232],[.304,.178])
      fin(d,brass,a,.116,[.191,.125],[.616,.203],[.488,.27],[.183,.223])
    }else if(pulse){
      fin(d,nickel,a,.143,[.222,.05],[.931,.077],[.788,.144],[.295,.162])
    }else if(thin){
      fin(d,ceramic,a,.076,[.134,.099],[.522,.074],[.656,.161],[.263,.29])
      fin(d,iron,a,.056,[.47,.128],[.887,.071],[.703,.21],[.263,.29])
    }else{
      fin(d,iron,a,.102,[.173,.132],[.784,.08],[.651,.21],[.239,.228])
      fin(d,ceramic,a,.039,[.063,.284],[.622,.149],[.887,.118],[.318,.302])
    }
  }
}

const frames={beam:projector,rail:driver,pulse:fins,broadside:fins,ion:emitter,torpedo:silo}
export function armature(d,gun,style,bore){
  const {model,weapon}=gun
  d.loft(iron,[.056,0,0,.123,.119],[.955,0,0,bore+.015,bore+.016])
  frames[weapon](d,model)
  // Ceramic feed rails pulse independently from the aperture under recoil.
  gun.feed=d.ends.at(-1)
  const n=gun.grade?2:1
  for(let i=0;i<n;i++){
    const a=quarter*(i===0?.37:-.37)
    const r=weapon==='torpedo'?.158:.115
    fin(d,style.hue,a,.029,[.191,r-.033],[.701,bore+.009],[.68,bore+.027],[.313,r+.018])
  }
}
