import {at,forked,roots,spiral,spray,twig} from './growth.js'

// The two opposed leaves fold away from the node at different angles.
function mapleLeaf(g,base,a,size){
  const node=twig(g,base,a,size*.86,-.14,.014,{bark:'dark',flex:.77})
  const width=g.between(.04,.053),shade=g.spread(.095)
  if(g.refined){
    for(const dir of [-1,1]){
      const length=g.between(.19,.31)
      spray(g,node,a+dir*.82,length,-length*.36,width,{botany:'japaneseMaple',shade,flex:.98})
    }
    return
  }
  for(let i=-2;i<=2;i++){
    const length=g.between(.16,.24)*(1-.14*Math.abs(i))
    spray(g,node,a+i*.49,length,-length*.49,width,{form:'strap',count:4,shade,flex:.98})
  }
}

function pad(g,from,a,size,shade){
  const tilt=g.between(-.24,.13)
  const low=g.refined&&from[1]<2.13
  const depth=low?.77:1
  g.cloud(from,[size*1.08,size*g.between(.36,.51)*depth,size*.89*depth],{
    form:'lance',turn:a,shade,tilt,flex:.76,density:1.13
  })
  if(size>.57)mapleLeaf(g,from,a+.34,size)
  const tip=twig(g,from,a-.71,size*.81,-.09,.016,{bark:'dark',flex:.72})
  g.cloud(tip,[size*.58,.17*depth,size*.53*depth],{form:'lance',turn:a-.71,tilt:-.26,shade:shade-.08,flex:.83})
  spray(g,tip,a-.71,.26,-.17,.13,{form:'lance',shade:shade-.05,botany:'japaneseMaple'})
}

// The longest arm counters the leaning trunk. Higher pads recede towards
// the apex, leaving narrow windows of sky between each tier.
export function japaneseMaple(g){
  const angle=g.spread(.58)+g.pick([0,Math.PI])
  const base=g.between(.112,.145)*[.71,1,1.24][g.stage]
  const foot=[0,-.055,0],heel=at(foot,angle,.045,.23)
  const first=at(heel,angle,.3,.44,.03)
  const split=at(first,angle,g.between(.16,.31),.43,-.14)
  const elbow=at(split,angle,-.2,.39,-.06)
  const crook=at(elbow,angle,-.37,.43,.18)
  const high=at(crook,angle,.13,.47,.12)
  const top=at(high,angle,.32,.49,-.13)
  g.branch([foot,heel,first,split,elbow,crook,high,top],base,.025,{bark:'dark',flex:.24,flare:.37})
  roots(g,heel,base)
  const n=g.count(5,6)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=angle+Math.PI+i*spiral+g.spread(.31)
    const start=[split,elbow,crook,high][Math.floor(t*3.84)]
    const spread=g.refined?1+.098*Math.cos(2*(angle-a))+.05*(1-t):1
    const reach=(2.01-1.11*t)*g.between(.88,1.14)*(.82+.19*g.stage)*spread
    const rise=g.between(.36,.67)+t*.15+(g.refined?.19*Math.sin(2*a):0)
    const side=g.pick([-1,1])*g.between(.2,.35)
    const knee=at(start,a,reach*.27,rise*.89,side*.71)
    const fork=at(start,a,reach*.58,rise*.84,side)
    const joint=at(start,a,reach*.82,rise*1.1,side*.46)
    const end=at(start,a,reach,rise,side*.37)
    const r=base*(.54-.25*t),shade=t*.19-.1
    g.branch([start,knee,fork,joint,end],r,.012,{bark:g.refined&&t<.39?'bark':'dark',flex:.45})
    const size=g.between(.58,.8)*(1-.19*t)
    pad(g,end,a,size,shade)
    const b=a-Math.sign(side)*1.12
    const wing=twig(g,joint,b,size*.89,g.spread(.18),r*.44,{bark:'dark'})
    pad(g,wing,b,size*.71,shade-.03)
    const c=a+Math.sign(side)*1.31
    const [upper,inner]=forked(g,fork,c,size*1.12,g.between(.34,.61),r*.55,Math.sign(side),{bark:'dark'})
    pad(g,upper,c,size*.89,shade+.12)
    if(!g.refined||t>.26)g.cloud(inner,[size*.76,.23,size*.71],{form:'lance',turn:c+Math.sign(side),tilt:.16,shade:shade-.06})
  }
  pad(g,top,angle,.86,.12)
  for(let i=0;i<3;i++){
    const a=angle+i*spiral
    const [highTip,spur]=forked(g,top,a,g.between(.48,.84),g.between(.29,.57),.027,1,{bark:'dark'})
    pad(g,highTip,a,g.between(.49,.65),.17)
    g.cloud(spur,[.51,.22,.46],{form:'lance',turn:a+.78,tilt:.14,shade:.08})
  }
}
