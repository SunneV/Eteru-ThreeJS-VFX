import {curve,hoop,sweep,tube} from './fleets/forms.js'

const alloy='#93928c',carbon='#111b24',steel='#415462',visor='#071623'
const shell='#627482',ceramic='#8c4931',trim='#aa7447',running='#619aa9'

// The long canopy has a deep shadow under the brow. Two hoops follow
// actual sections of the glass, leaving the forward sight line clear.
function cockpit(d,small){
  const stations=curve([[-.59,.182,0,.074,.14],[-.17,.23,0,.191,.216],[.25,.214,0,.174,.196],
    [.699,.161,0,.097,.159],[1.11,.073,0,.032,.087]],small?5:12)
  tube(d,visor,{sides:small?6:10},...stations)
  d.loft(steel,[-1.88,.183,0,.051,.098],[-.81,.264,0,.083,.194],[-.33,.293,0,.101,.173],[-.16,.279,0,.053,.138])
  if(small)return
  for(const i of [3,7]){
    const [x,y,,r,w]=stations[i]
    hoop(d,i===3?steel:alloy,{x,y,r,flat:w/r,from:-.57,to:.57,steps:10,sides:4,long:.021,deep:.014})
  }
  tube(d,'#465662',{sides:6},[-.157,.403,0,.022,.035],[-.052,.395,0,.058,.079],[.012,.394,0,.024,.044])
  d.lights.plate('#80401b',[0,.009,0],[-.034,.444,-.056],[-.034,.444,.056],[.01,.421,.042],[.01,.421,-.042])
  d.plate('#294753',[0,.006,0],[.28,.383,-.041],[.28,.383,.041],[.625,.281,.026],[.625,.281,-.026])
}

// Two independently curved spars close on a sharp forward point. The
// empty window in the upper wing exposes the lower claw when banking.
function talons(d,small,s){
  const side=rows=>rows.map(([x,y,z,h,w])=>[x,y,s*z,h,w])
  const upper=side([[-.71,.045,.503,.133,.361],[-1.246,.143,1.08,.111,.319],
    [-1.471,.407,1.525,.101,.243],[-1.104,.734,1.91,.083,.182],
    [-.321,.846,2.127,.059,.175],[.524,.728,2.194,.036,.088],[1.366,.438,2.171,.005,.006]])
  const lower=side([[-1.44,.023,.55,.09,.242],[-1.025,-.235,.969,.102,.315],
    [-.508,-.548,1.352,.083,.225],[.067,-.742,1.551,.063,.149],
    [.661,-.764,1.642,.037,.082],[1.148,-.621,1.635,.004,.006]])
  sweep(d,shell,{steps:small?9:14,sides:small?6:8},...upper)
  sweep(d,steel,{steps:small?6:10,sides:small?4:6},...lower)
  sweep(d,carbon,{steps:small?5:8,sides:4},...side([[.105,.077,.464,.067,.196],[-.163,.188,1.136,.064,.125],
    [-.483,.467,1.643,.05,.101],[-.587,.802,2.085,.024,.076]]))
  if(small)return
  // The crest rides the wing from the hinge over the knuckle.
  sweep(d,carbon,{steps:10,sides:4},...upper.slice(0,6).map(([x,y,z,h,w])=>[x,y+h*.94,z,.014,w*.34]))
  sweep(d,ceramic,{steps:6,sides:4},...lower.slice(2).map(([x,y,z,h,w])=>[x,y+h*.97,z,.014,w*.43]))
  sweep(d,alloy,{steps:6,sides:4},...side([[-1.477,.368,1.459,.034,.077],[-1.377,.597,1.765,.057,.127],
    [-.826,.774,2.013,.028,.074],[-.14,.821,2.16,.009,.017]]))
  d.lights.plate(s>0?'#ab4224':running,[0,.037,0],[-.17,.868,s*2.111],[.087,.835,s*2.14],
    [.087,.835,s*2.177],[-.17,.868,s*2.148])
}

function struts(d,s,small){
  // A raked rudder on the outboard casing and a recessed lower oleo.
  const plate=(b,color,z,w,points)=>b.plate(color,[0,0,s*w],...points.map(([x,y])=>[x,y,s*(z+.42*y)]))
  plate(d,steel,.49,.063,[[-1.824,.14],[-2.325,.891],[-2.091,.867],[-.71,.082]])
  plate(d,carbon,.505,.031,[[-1.828,.16],[-2.33,.886],[-2.424,.944],[-2.077,.219]])
  if(small)return
  plate(d,ceramic,.551,.014,[[-2.295,.849],[-2.241,.771],[-1.97,.794],[-2.071,.85]])
  plate(d.lights,running,.527,.02,[[-2.324,.893],[-2.286,.866],[-2.111,.852],[-2.124,.875]])
  for(const [x,z,r] of [[-.31,.29,.047],[.337,.302,.027]]){
    sweep(d,alloy,{sides:5,up:[0,0,1]},[x,-.137,s*z,r,r],[.068,-.298,s*.36,r*.69,r*.69])
  }
  d.loft(carbon,[-.264,-.253,s*.37,.03,.044],[.054,-.306,s*.355,.047,.049],[.386,-.21,s*.321,.014,.028])
  for(let i=0;i<4;i++){
    const x=-1.372+i*.117
    d.plate(i===3?trim:carbon,[0,.023,0],[x,.211,s*.495],[x+.102,.176,s*.703],
      [x+.161,.176,s*.703],[x+.059,.211,s*.495])
  }
}

export function interceptor(d,small){
  const bell=(x,y,z,r)=>tube(d,carbon,{sides:small?7:9},[x,y,z,r,r],[x+.12,y,z,r*1.16,r*1.16],[x+.3,y,z,r*1.07,r*1.07])
  tube(d,carbon,{sides:small?7:10,steps:small?6:10},[-2.063,0,0,.186,.203],[-1.33,.007,0,.256,.374],
    [-.413,.011,0,.24,.392],[.63,-.007,0,.173,.266],[1.7,-.071,0,.077,.14],[2.448,-.084,0,.034,.047])
  d.nozzle(-2.223,0,0,.196,bell)
  cockpit(d,small)
  for(const s of [-1,1]){
    const rail=(color,...rows)=>d.loft(color,...rows.map(([x,y,z,h,w])=>[x,y,z*s,h,w]))
    rail(steel,[-1.741,0,.582,.183,.182],[-1.132,.011,.527,.214,.251],[.047,.013,.411,.167,.217],[.733,.023,.434,.062,.054])
    rail(shell,[-1.738,.108,.45,.053,.101],[-1.046,.137,.343,.112,.206],[-.073,.155,.243,.101,.127],
      [.692,.093,.173,.058,.099],[2.39,-.07,.041,.025,.054])
    rail(carbon,[-.228,-.157,.388,.058,.123],[.775,-.113,.328,.072,.089],[1.866,-.131,.286,.043,.049])
    d.nozzle(-1.899,0,s*.582,.157,bell)
    talons(d,small,s)
    struts(d,s,small)
    if(small)continue
    rail(alloy,[.284,-.15,.366,.036,.117],[1.33,-.134,.304,.041,.074],[1.835,-.131,.286,.028,.054])
    rail(steel,[.234,.053,.479,.106,.133],[.58,.043,.462,.071,.093],[.727,.023,.434,.05,.063])
    rail(steel,[-.31,.27,.198,.032,.038],[.299,.204,.196,.035,.041],[1.008,.076,.085,.014,.035])
    rail(trim,[-.19,.281,.209,.017,.024],[.377,.208,.202,.012,.014])
    d.lights.plate(running,[0,.013,0],[.448,.187,s*.199],[.77,.135,s*.119],[.77,.135,s*.135],[.448,.187,s*.22])
  }
  return d.finish()
}
