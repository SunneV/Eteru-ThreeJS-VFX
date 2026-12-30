import {berries,circle,spiral,sprig,step,stock,twig} from './habit.js'

function groundFan(g,node,a,reach,high,wide,pitch,shade,flex){
  // Flatten the fan against the soil, including the vertical reach of its tilt.
  const y=node[1],tilt=Math.min(pitch,.582*y/reach)
  if(g.refined){
    // Leave daylight beneath the younger fans and preserve the radial
    // direction of each runner even in the middle of the thicket.
    const tip=y>.152,fan=tip?.82:.97
    const dye=tip&&tilt>.29&&shade>.121?'#267053':undefined
    g.cloud(node,[reach*(tip?1.12:.94),Math.min(high*fan,.69*y),wide*fan],
      {form:'scale',turn:-a,tilt,shade:shade+(tip?.048:-.033),flex,color:dye,openCore:true})
  }else g.cloud(node,[reach,Math.min(high,.79*y),wide],{form:'scale',turn:-a,tilt,shade,flex})
}

// The oldest runners rest on the soil. Their younger side fans turn upwards.
export function juniper(g){
  const {stage,between,spread}=g
  const runners=g.count(5,6)+2*stage,phase=between(0,circle),broad=between(.86,1.18)
  const base=stock(g,.052+.012*stage,.077,'dark')
  g.cloud(step(base,phase,.03,.089),[.47,.144,.45],{form:'scale',shade:-.19,flex:.37})
  for(let i=0;i<runners;i++){
    const a=phase+i*circle/runners+spread(.32),bend=spread(.42)
    const length=between(.71,1.12)*broad*(.92+.1*stage+.17*Math.cos(2*(a-phase)))
    const bow=g.refined?.16+.104*Math.cos(a*2.7)+.143*Math.max(0,Math.sin(3*a+phase)):0
    const lift=between(.224,.377)-.019*stage+bow
    const heel=step(base,a+bend,length*.24,between(.01,.13))
    const elbow=step(heel,a-bend*1.3,length*.32,between(.09,.15)-heel[1]+(g.refined?.042:0))
    const wrist=step(elbow,a+bend,length*.25,lift*(g.refined?.89:.76)-elbow[1])
    const spill=g.refined?Math.max(0,Math.sin(1.86*a-phase+.53)):0
    const toe=step(wrist,a-bend,length*(.19+.129*spill),between(-.044,.077)+bow*.26-lift*.48*spill)
    g.branch([base,heel,elbow,wrist,toe],between(.021,.036)+stage*.004,.007,{flex:.26})
    // Secondary runners run across the spokes of the old wood.
    const crossing=a+between(.83,1.36)
    const hip=step(heel,crossing,.262,between(.03,.086))
    const fan=step(hip,crossing-.3,between(.17,.33),between(-.031,.057))
    g.branch([heel,hip,fan],.018,.006,{flex:.34})
    groundFan(g,hip,crossing,.346,.131,.205,.157,spread(.126),.43)
    groundFan(g,fan,crossing,.225,.109,.137,.231,.034,.51)
    sprig(g,fan,crossing-.15,.19,between(.085,.18),.144,{form:'scale',count:11})
    const shoulder=twig(g,hip,a-.96,between(.13,.239),between(.068,.211),.012,.471,'dark')
    groundFan(g,shoulder,a-.96,.266,.144,.159,.452,between(.042,.169),.61)
    sprig(g,shoulder,a-1.17,.179,between(.093,.156),.149,{form:'needle',count:12,shade:.164})
    groundFan(g,wrist,a,length*.34,.118,.185,.14+bow*.49,spread(.14),.47+bow*.46)
    sprig(g,toe,a-bend,length*.19,between(.023,.132),.113,{form:'scale',count:10})
    const hand=i%2?1:-1
    if(g.refined){
      // A runner can turn back up to find daylight over the neighbouring
      // fan. Its short inner spur catches a cooler pool of light.
      const turn=crossing-.61*hand,open=.5+.5*Math.sin(2.61*i+phase)
      const reach=.14+.127*open,dy=.188+.248*open
      const crook=step(hip,turn,reach*.23,dy*.58)
      const peak=step(crook,turn-.51*hand,reach*.77,dy*.42)
      g.branch([hip,crook,peak],.014,.0038,{bark:'dark',flex:.54})
      groundFan(g,crook,turn,reach*.82,.115,.091,.78,-.079,.54)
      groundFan(g,peak,turn-.51*hand,reach,.094,.127,.53,.072+.043*open,.69)
      // A few staggered blue cones sit in the fork under a green point.
      if(open>.41){
        const spur=step(peak,turn+.99*hand,.106,.017+.039*open)
        const bud=step(spur,turn-.46,.041,.045)
        g.branch([peak,spur,bud],.006,.002,{flex:.61})
        g.accent(spur,.024,{form:'fruit',color:'#45528a',aspect:.97,flex:.71})
        g.accent(bud,.028,{form:'fruit',color:'#7689bf',aspect:.98,flex:.71})
      }
      const lip=step(peak,turn,.118,.123,.064*hand)
      g.spray([crook,peak,lip],.117,{form:'scale',count:9,shade:.199,flex:.729})
    }
    for(const [j,node] of [heel,elbow,wrist,toe].entries()){
      const dir=a+hand*(j%2?1:-1)*between(.48,1.18)
      const reach=between(.19,.31)*(1.12-.092*j)
      const mid=step(node,dir,reach*.52,between(.019,.065))
      const tip=step(mid,dir+bend,reach*.48,between(.017,.095))
      g.branch([node,mid,tip],.012,.003,{bark:'dark',flex:.46})
      groundFan(g,mid,dir,reach*.99,between(.096,.14),.148,between(.06,.33),spread(.12)+.02*j,.5)
      for(const s of [-1,1])sprig(g,tip,dir+s*.512,between(.119,.241),between(.021,.161),.141,
        {form:g.pick(['needle','scale']),count:9,shade:.064,flex:.67})
      const lateral=twig(g,mid,dir+1.12,between(.084,.171),between(.032,.118),.006,.64,'green')
      sprig(g,lateral,dir+.895,.147,between(.023,.126),.116,{form:'scale',count:8,flex:.743})
      if(j===2&&g.random()<.77)berries(g,tip,dir,2,.022,['#455892','#7785b7'],.62)
    }
  }
}

function yewBough(g,node,a,reach,rise,girth){
  const {between,spread}=g
  if(g.refined){
    const stroke=Math.sin(a*2.77+node[1]*3.18)
    reach*=.93+.26*stroke
    rise+=reach*(.14-.21*stroke)
    a+=.16*Math.sin(5.34*node[1])
  }
  const shoulder=step(node,a,reach*.38,rise*.23,spread(.108))
  const elbow=step(shoulder,a,reach*.358,rise*.316,spread(.091))
  const tip=step(elbow,a,reach*.257,rise*.454+.071,spread(.085))
  g.branch([node,shoulder,elbow,tip],girth,.0058,{flex:between(.268,.428)})
  const tilt=Math.atan2(rise,reach)
  g.cloud(elbow,[.268+reach*.217,.209,.269],
    {turn:-a,tilt,form:'needle',shade:spread(.112),flex:.479})
  const hand=g.pick([1,-1])
  for(const [j,base] of [shoulder,elbow,tip].entries()){
    const b=a+hand*(j===1?1:-1)*between(.584,1.077)
    const length=between(.188,.337)-.032*j
    const end=twig(g,base,b,length,between(-.053,.168),girth*(.53-.137*j),.511)
    g.cloud(end,[.147+length*.379,between(.105,.175),.177],
      {turn:-b,tilt:between(-.247,.567),form:'needle',shade:j*.091-.079,flex:.586})
    for(const s of [-1,1])sprig(g,end,b+s*.525,between(.169,.267),between(-.038,.171),
      between(.143,.208),{form:'needle',count:12,shade:.104,flex:.681})
    if(j===2||j===1&&g.random()<.54)berries(g,end,b,g.count(1,2),.027,['#e42719','#ff5933'],-1.7)
  }
  sprig(g,tip,a,.154,.213,.186,{form:'needle',shade:.093,count:14,flex:.675})
}

// An upright trunk competes with side leaders from the lower forks.
// Each leader carries staggered shelves with younger, upturned tips.
export function yew(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,h=between(1.913,2.214),wide=between(.942,1.163)+stage*.083
  const radius=.093+.028*stage,base=stock(g,radius,.179)
  const spine=[base]
  for(let i=0;i<6;i++)spine.push(step(spine[i],phase+i*spiral,between(.068,.131),h/6,spread(.097)))
  g.branch(spine,radius*.861,.017,{flex:.216})
  for(let i=1;i<=6;i++){
    const joint=spine[i],t=i/6,span=wide*(1.029-.789*t*t)*(g.refined&&i===5?.77:1)
    const a=phase+spiral*i+spread(.437)
    if(g.refined&&i===1){
      for(const side of [-1,1]){
        const end=twig(g,base,a+side*1.03,.49,.21,.019,.41)
        g.cloud(end,[.294,.126,.184],{form:'needle',tilt:.25,turn:-a-side*1.03,shade:-.135,openCore:true})
        sprig(g,end,a+side*1.16,.19,.09,.13,{form:'needle',count:11})
      }
    }
    g.cloud(joint,[span*.441+.146,.312,.313],{form:'needle',shade:-.135,flex:.422,turn:-a,tilt:.409})
    for(const s of [0,1]){
      const dir=a+s*Math.PI+spread(.351)
      yewBough(g,joint,dir,span*between(.724,1.117),between(.007,.236)+.106*t,.043-.024*t)
    }
  }
  for(let i=0;i<=stage;i++){
    const a=phase+i*spiral+.746,foot=spine[i===2?2:1]
    const shoulder=step(foot,a,wide*between(.373,.57),between(.234,.47),spread(.149))
    const elbow=step(shoulder,a,.138,between(.392,.613),spread(.098))
    const head=step(elbow,a,spread(.13),between(.311,.689),spread(.111))
    g.branch([foot,shoulder,elbow,head],.057,.011,{flex:.291})
    g.cloud(elbow,[.318,.448,.275],{form:'needle',shade:-.071,turn:-a,tilt:-.241,flex:.476})
    yewBough(g,shoulder,a+.611,.571,between(.167,.344),.033)
    yewBough(g,head,a-.563,.315,between(.241,.459),.016)
  }
}

function hollySpur(g,from,a,high,fruit){
  const {between}=g
  const elbow=step(from,a,.118,high*.422)
  const end=step(elbow,a,g.refined?.168:.13,high*.542)
  g.branch([from,elbow,end],.009,.0032,{bark:'green',flex:.51})
  g.cloud(elbow,g.refined?[.218,.108,.122]:[.243,.133,.146],{form:'leaf',turn:-a,tilt:.55,shade:.11,flex:.523})
  for(const s of [-1,1])sprig(g,end,a+s*.78,between(.119,.176),between(-.064,.122),g.refined?.181:.128,
    {form:'leaf',count:4,shade:between(-.023,.144),flex:.626})
  if(fruit)berries(g,end,a,g.count(3,4),g.refined?.036:.031,['#c9191b','#fc3522','#ff5730'],-1.124)
}

export function holly(g){
  const {stage,between,spread}=g
  const height=between(1.838,2.284),phase=between(0,circle),width=between(.751,.905)+.065*stage
  const radius=.072+.019*stage,base=stock(g,radius,.163,'silver')
  const spine=[base]
  for(let i=0;i<7;i++)spine.push(step(spine[i],phase+i*2.7,between(.039,.144),height/7))
  g.branch(spine,radius*.76,.013,{bark:'silver',flex:.21})
  for(let i=1;i<=7;i++){
    const joint=spine[i],t=i/7,reach=width*(1.184-1.026*t),a=phase+i*spiral
    g.cloud(joint,[reach*.414+.089,.312,reach*.396+.097],{form:'leaf',shade:-.163,turn:-a,tilt:spread(.422),flex:.39})
    const forks=i<2+stage?3:2
    for(let j=0;j<forks;j++){
      const dir=a+j*circle/forks+spread(.441),length=reach*between(.717,1.134)
      const shoulder=step(joint,dir,length*.372,between(-.061,.166),spread(.086))
      const hand=step(shoulder,dir,length*.417,between(.088,.279),spread(.078))
      const tip=step(hand,dir,length*.211,between(.153,.32))
      g.branch([joint,shoulder,hand,tip],.034*(1.3-t),.0046,{bark:'silver',flex:.349})
      g.cloud(hand,[.246+.251*length,.203,.219+.109*length],
        {form:'leaf',turn:-dir,tilt:between(.386,.874),shade:spread(.142),flex:.45})
      sprig(g,tip,dir,between(.045,.157),between(.116,.219),g.refined?.19:.149,{form:'leaf',shade:.169,count:5,flex:.583})
      const b=dir+between(.53,1.184)
      const fork=twig(g,shoulder,b,between(.139,.294),between(.114,.242),.014,.436,'silver')
      hollySpur(g,fork,b+.331,between(.034,.144),i<6&&g.random()<.493)
      hollySpur(g,hand,dir-between(.82,1.387),between(.068,.202),i<7)
      hollySpur(g,tip,b-.831,between(.033,.17),false)
    }
  }
}

// A long-lived scaffold branches below the shell of tiny, opposite leaves.
function boxFan(g,node,a,reach,rise,shade){
  const {between,spread}=g
  const knee=step(node,a,reach*.46,rise*.43,spread(.049))
  const end=step(knee,a,reach*.54,rise*.57)
  g.branch([node,knee,end],.018,.004,{flex:.267})
  const opening=g.refined?Math.sin(4*a+node[1]*9.7):0
  const turn=-a,tilt=Math.atan2(rise,reach)*.43+opening*.118
  if(g.refined){
    // Cool mature leaves line the shallow gullies between the sunny
    // clusters. Taper pairs on opposite sides to avoid a single flat lid.
    const tint=opening<-.16?{color:'#2d752b'}:{}
    g.cloud(knee,[.234,.163,.203],{form:'round',turn,tilt,shade:shade-.093,density:1.16,flex:.33,...tint})
    g.cloud(end,[.219+.023*opening,.139,.174-.024*opening],{form:'round',
      turn,tilt:tilt-.172,shade:shade+.068*opening,flex:.399,openCore:true,...tint})
  }else{
    g.cloud(knee,[.261,.187,.219],{form:'round',turn,tilt,shade:shade-.047,density:1.123,flex:.33})
    g.cloud(end,[.239,.158,.218],{form:'round',turn,tilt:tilt-.226,shade,flex:.399})
  }
  for(const s of [-1,1]){
    const b=a+s*between(.59,1.11)
    const lift=g.refined?.037+.049*s*opening:0
    const tip=twig(g,end,b,.076+lift,between(.024,.116)+lift,.006,.41+lift*3,'green')
    const fresh=g.refined&&lift>.058?{color:'#549123',openCore:true}:{}
    g.cloud(tip,[.134,.084,.093],{form:'round',turn:-b,tilt:between(.22,.747),shade:between(.031,.153)-lift*.87,flex:.463+lift*3.6,...fresh})
    sprig(g,tip,b,.077,between(.048,.107),.078,{form:'leaf',count:5,shade:.174,flex:.547})
  }
}

export function boxwood(g){
  const {stage,between,spread}=g
  const width=between(.426,.539)+stage*.043,high=between(.907,1.15),phase=between(0,circle)
  const base=stock(g,.064+.022*stage,.097)
  const knee=step(base,phase+.736,.041,high*.113)
  const fork=step(knee,phase-.83,.071,high*.229)
  const crown=step(fork,phase,.029,high*.252)
  g.branch([base,knee,fork,crown],.051+.015*stage,.017,{flex:.163})
  g.cloud(crown,[width*.711,high*.391,width*.789],{form:'round',flex:.25,shade:-.131,density:1.15})
  const n=6+stage
  for(let i=0;i<n;i++){
    const a=phase+i*circle/n+spread(.21),d=width*between(.418,.587)
    const root=i%3===0?fork:knee
    const elbow=step(root,a,d*.601,between(.052,.126),spread(.067))
    const knot=step(elbow,a,d*.399,between(.133,.216),spread(.037))
    g.branch([root,elbow,knot],between(.023,.037),.011,{flex:.219})
    const h=high*(.928+.057*Math.cos(a-phase)+(g.refined?.079*Math.sin(3*a)+.048*Math.sin(5.1*a):0))
    if(g.refined&&i%2===0){
      const baseFan=twig(g,knee,a+.61,width*.46,-knee[1]*.19,.019,.28)
      g.cloud(baseFan,[.187,.127,.148],{form:'round',turn:-a-.61,tilt:-.14,shade:-.173,flex:.23})
      sprig(g,baseFan,a+.48,.19,.037,.106,{count:5,shade:-.09})
    }
    boxFan(g,elbow,a-.492,width*.636,.053,-.093)
    boxFan(g,knot,a+.257,width*.684,h*.733-knot[1],.025)
    boxFan(g,knot,a+1.228,width*.422,h-knot[1],.081)
    if(!g.refined||i%3!==0)boxFan(g,crown,a,width*.382,h*1.173-crown[1],.137)
  }
}
