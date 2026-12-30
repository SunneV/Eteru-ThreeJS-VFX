import {circle,offsetStock,spiral,sprig,step,stock,tangent,twig} from './habit.js'

const mopheads=[
  ['#6684d9','#93b3fd','#a3ccff','#beceff'],
  ['#bc638e','#f495b0','#ffb5c5','#ffd4d7'],
  ['#8462c3','#a689e1','#bbafff','#dbceff']
]

// The ray florets form a cap. A few have only begun turning from green.
function mophead(g,tip,a,size,inks,young){
  const r=size*(young?.71:1),color=young?'#b8d78a':g.pick(inks.slice(0,2))
  const flex=g.between(.56,.73)
  g.cloud(tip,[r,r*.834,r*.951],{form:'bloom',turn:-a,tilt:g.spread(.216),color,flex,density:1.32})
  for(let i=0;i<3;i++){
    const b=a+circle*i/3+g.spread(.241),h=g.between(.214,.474)
    const p=step(tip,b,r*.463,r*h)
    const ink=young?'#d2e89b':g.pick(inks.slice(1))
    g.branch([tip,p],.004,.002,{bark:'green',flex})
    g.cloud(p,[r*.551,r*.533,r*.653],{form:'bloom',turn:-b,tilt:.264,color:ink,flex,density:1.258})
    if(g.refined){
      // A branching cyme lifts the four-sepalled flowers above the
      // smaller central florets. Green trusses are still half closed.
      for(let j=0;j<4;j++){
        const az=b+(j-1.5)*.81+g.spread(.23)
        const up=j===0?.97:g.between(.11,.80)
        const radial=Math.sqrt(1-up*up)
        const foot=step(p,az,r*.50*radial,r*.431*up)
        g.branch([p,foot],.0024,.0011,{bark:'green',flex})
        const pale=j===2?color:ink
        g.accent(foot,r*g.between(.201,.289),{form:'flower',axis:step([0,0,0],az,radial,up),color:pale,flex})
      }
      continue
    }
    for(const s of [-1,1]){
      const az=b+s*.805,up=g.between(.23,.897),radial=Math.sqrt(1-up*up)
      const petal=step(p,az,r*.298*radial,r*.284*up)
      g.accent(petal,r*g.between(.137,.196),{form:'flower',axis:step([0,0,0],az,radial,up),color:ink,flex})
    }
  }
}

export function hydrangea(g){
  const {stage,between,spread}=g
  const n=g.count(8,10)+3*stage,phase=between(0,circle)
  const width=between(.684,.91)+.089*stage,high=between(1.11,1.393),palette=g.pick(mopheads)
  const base=stock(g,.055+.017*stage,.065)
  for(let i=0;i<n;i++){
    const t=(i+.19)/n,a=phase+i*spiral+spread(.191)
    const reach=width*Math.sqrt(t)*between(.83,1.13),h=high*(1.076-.491*t+spread(.094))
    const girth=between(.014,.022)+.003*stage
    const foot=i<3?base:offsetStock(g,base,a,between(.068,.135),girth)
    const knee=step(foot,a,reach*.25,h*.384,spread(.082))
    const elbow=step(knee,a,reach*.318,h*.32,spread(.042))
    const neck=step(elbow,a,reach*.228,h*.187,spread(.072))
    const size=between(.177,.237)+.013*stage
    const head=step(neck,a+spread(.4),reach*.19,size*.94-.09*t)
    g.branch([foot,knee,elbow,neck,head],girth,.005,{flex:between(.438,.574)})
    g.cloud(elbow,[.336,.204,.272],{form:'leaf',turn:-a,shade:-.094,tilt:.379,flex:.517})
    g.cloud(neck,[.274,.135,.223],{form:'leaf',turn:-a,shade:between(.072,.148),tilt:.19,flex:.629})
    if(t>.36)g.cloud(knee,[.261,Math.min(.191,knee[1]*.78),.219],{form:'leaf',shade:-.18,flex:.467})
    for(const [j,node] of [knee,elbow,neck].entries()){
      const orientation=a+j*1.541+spread(.23)
      for(const s of [-1,1]){
        const b=orientation+s*1.57,reach=between(.178,.26)-j*.017
        const petiole=twig(g,node,b,between(.063,.141),between(.023,.092),.006,.569,'green')
        sprig(g,petiole,b,reach,between(-.093,.078),between(.163,.221),
          {count:4,shade:j*.069-.06,flex:.623+.07*j})
      }
    }
    mophead(g,head,a,size,palette,i>2&&g.random()<.14)
  }
}

const azaleaPetals=[
  ['#cb2542','#ee3d58','#ff8481'],
  ['#d23d40','#ff6056','#ffab82'],
  ['#ba1d55','#ea3674','#ff829b']
]

// Trumpets open to different sides of each terminal whorl.
function azaleaTruss(g,node,a,palette){
  const r=g.between(.113,.176)
  const pos=step(node,a,.099,g.between(.065,.14))
  g.branch([node,pos],.006,.0028,{bark:'green',flex:.621})
  g.cloud(pos,[r,r*.733,r*1.19],
    {form:'bloom',color:g.pick(palette.slice(0,2)),turn:-a,tilt:.28,flex:.705,density:1.221})
  for(let i=0;i<3;i++){
    const b=a+i*spiral,h=g.between(.29,.83),radial=Math.sqrt(1-h*h)
    const p=i===0?pos:step(pos,b,r*(g.refined?.751:.502)*radial,r*(g.refined?.63:.449)*h)
    if(i>0)g.branch([pos,p],.0035,.0017,{bark:'green',flex:.671})
    g.accent(p,r*(g.refined?g.between(.38,.57):g.between(.26,.371)),{form:'flower',axis:step([0,0,0],b,radial,h),
      aspect:1.174,color:g.pick(palette.slice(1)),flex:.709})
  }
}

export function azalea(g){
  const {stage,between,spread}=g
  const n=g.count(5,6)+2*stage,phase=between(0,circle),width=between(.731,.943)+stage*.087
  const palette=g.pick(azaleaPetals),base=stock(g,.064+.015*stage,.114)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.247),outer=i>1
    const reach=width*(outer?between(.56,1.01):between(.14,.35))
    const h=(outer?between(.4,.718):between(.779,.953))+.077*Math.cos(a-phase)
    const heel=step(base,a,reach*.37,h*.37,spread(.073))
    const elbow=step(heel,a,reach*.34,h*.426,spread(.181))
    const wrist=step(elbow,a,reach*.29,h*.204,spread(.065))
    g.branch([base,heel,elbow,wrist],between(.023,.037)+stage*.005,.008,{flex:between(.25,.392)})
    g.cloud(heel,[.321,Math.min(.192,heel[1]*.738),.247],{form:'round',turn:-a,shade:-.184,flex:.392})
    g.cloud(elbow,[.387,.223,.319],{form:'round',turn:-a,tilt:.277,shade:-.143,flex:.433})
    g.cloud(wrist,[.326,.181,.268],{form:'round',shade:spread(.089),turn:-a,tilt:.461,flex:.543})
    const side=twig(g,elbow,a-1.218,.348,.169,.012,.483)
    g.cloud(side,[.286,.161,.204],{form:'round',turn:-a+1.182,tilt:.339,shade:.011,flex:.552})
    if(g.refined&&outer&&i%2===0){
      const lip=twig(g,heel,a-.46,.425,.081,.013,.59)
      const low=twig(g,lip,a+.16,.192,-.05,.006,.68,'green')
      g.cloud(lip,[.231,.123,.193],{form:'round',turn:-a,tilt:-.14,shade:-.083,openCore:true})
      azaleaTruss(g,low,a+.35,palette)
    }
    const tuft=twig(g,side,a-.786,.109,.14,.006,.56,'green')
    g.cloud(tuft,[.129,.085,.136],{form:'bloom',turn:-a+.99,color:palette[1],flex:.672})
    sprig(g,tuft,a-1.206,.114,.057,.086,{form:'bloom',color:palette[2],count:7})
    for(const [j,node] of [heel,elbow,wrist,wrist].entries()){
      const dir=a+[-1.497,.914,-.526,.933][j]+spread(.314)
      const reach=between(.169,.294),rise=between(.096,.231)+(j===0?.139:0)
      const tip=step(node,dir,reach,rise)
      g.branch([node,step(node,dir,reach*.543,rise*.336),tip],.01,.0036,{bark:'green',flex:.523})
      g.cloud(tip,[.203,.133,.178],{form:'lance',turn:-dir,tilt:.25,shade:between(.015,.176),flex:.579})
      for(const s of [-1,1])sprig(g,tip,dir+s*1.08,.162,between(-.019,.084),.109,
        {form:'lance',count:5,shade:.152,flex:.689})
      if(j===2||g.random()<.79)azaleaTruss(g,tip,dir,palette)
    }
  }
}

const lilacPetals=[
  ['#75439c','#a86cc3','#d29be8'],
  ['#8750bd','#b48cee','#d2baff'],
  ['#6450b9','#8987ef','#c6bdff']
]

function panicle(g,node,a,rise,palette){
  const reach=rise*g.between(.117,.546),r=rise*g.between(.248,.319),flex=g.between(.701,.819)
  const base=step(node,a,reach*.171,.211*rise)
  const mid=step(node,a,reach*.391,rise*.469,g.spread(.023))
  const upper=step(node,a,reach*.687,rise*.729,g.spread(.027))
  const tip=step(node,a,reach,rise,g.spread(.032))
  const tilt=-Math.atan2(reach,rise)
  g.spray([node,base,mid,upper,tip],r*(g.refined?1.38:1.711),{form:'bloom',color:palette[1],side:tangent(a),count:17,flex})
  g.cloud(base,[r,r*.964,r*.918],{form:'bloom',turn:-a,tilt,color:palette[0],flex})
  g.cloud(mid,[r*.826,r*1.103,r*.818],{form:'bloom',turn:-a,tilt,color:palette[1],flex})
  g.cloud(upper,[r*.519,r*.908,r*.526],{form:'bloom',turn:-a,tilt,color:palette[2],flex})
  if(g.refined){
    // Separate the four-lobed flowers at the ends of the panicle.
    for(let i=0;i<8;i++){
      const b=a+i*spiral
      const root=i<3?mid:i<6?upper:tip
      const span=i<3?.68:i<6?.46:.105
      const p=step(root,b,r*span,r*g.between(-.064,.23))
      g.branch([root,p],.0038,.0019,{bark:'green',flex})
      g.accent(p,r*g.between(.207,.304),{form:'flower',
        axis:step([0,0,0],b,.85,.53),color:palette[i<2?0:i<5?1:2],flex})
    }
  }else g.accent(upper,r*.146,{form:'flower',axis:step([0,0,0],a,.6,.8),color:palette[2],flex})
}

function lilacFork(g,node,a,reach,rise,radius,inks,heads){
  const {spread,between}=g
  const fork=step(node,a,reach*.584,rise*.465,spread(.083))
  const end=step(fork,a,reach*.416,rise*.535,spread(.054))
  const tilt=Math.atan2(rise,reach)
  g.branch([node,fork,end],radius,.0041,{flex:between(.453,.64)})
  g.cloud(fork,[.296,.171,.236],{form:'leaf',turn:-a,tilt,shade:-.031,flex:.586})
  g.cloud(end,[.254,.149,.206],{form:'leaf',turn:-a,tilt:tilt*.461,shade:.106,flex:.652})
  for(const s of [-1,1]){
    const b=a+s*between(1.034,1.589)
    const petiole=twig(g,fork,b,.149,.139,.009,.606,'green')
    sprig(g,petiole,b,.166,between(.039,.112),.148,{count:5,shade:.069})
    sprig(g,end,b,between(.187,.254),between(-.058,.084),.157,{count:4,shade:.084})
    if(heads===2||s===1){
      const shoot=twig(g,end,b,between(.045,.127),between(.046,.089),.004,.688,'green')
      panicle(g,shoot,b+spread(.487),between(.312,.492),inks)
    }
  }
}

export function lilac(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,n=g.count(4,5)+stage
  const high=between(1.941,2.214),width=between(.674,.939)+stage*.069
  const palette=g.pick(lilacPetals),base=stock(g,.083+.018*stage,.061)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.278),t=i/n,r=width*Math.sqrt(.103+t)
    const h=high*(1.042-.373*t+spread(.091))
    const girth=between(.032,.045)+stage*.005
    const foot=i<2?base:offsetStock(g,base,a,between(.114,.227),girth)
    const heel=step(foot,a-.412,r*.134,h*.202,spread(.076))
    const knee=step(heel,a+.641,r*.216,h*.21,spread(.098))
    const joint=step(knee,a,r*.256,h*.229,spread(.147))
    const neck=step(joint,a-.627,r*.18,h*.181,spread(.116))
    g.branch([foot,heel,knee,joint,neck],girth,.014,{flex:between(.318,.444)})
    g.cloud(neck,[.319,.182,.258],{form:'leaf',turn:-a,tilt:1.074,shade:-.132,flex:.553})
    g.cloud(joint,[.329,.223,.275],{form:'leaf',turn:-a,tilt:.941,shade:-.157,flex:.502})
    lilacFork(g,knee,a+1.049,.493,h*between(.27,.415),girth*.486,palette,1)
    lilacFork(g,joint,a-.849,.442,h*.237,girth*.374,palette,1)
    lilacFork(g,neck,a+.191,.238,h*.213,.0137,palette,2)
    const shoot=twig(g,heel,a-.527,.29,between(.329,.492),.013,.512)
    sprig(g,shoot,a-.868,.222,.227,.157,{count:7,shade:-.05})
    if(i<3){
      const lower=step(joint,a,-.211,.148)
      const stem=step(lower,a,-.163,.223)
      g.branch([joint,lower,stem],.009,.003,{flex:.553})
      g.cloud(stem,[.328,.258,.266],{form:'leaf',turn:-a,tilt:-.573,shade:.053,flex:.597})
      sprig(g,stem,a+.876,.156,.224,.151,{count:6,shade:.11})
    }
  }
}
