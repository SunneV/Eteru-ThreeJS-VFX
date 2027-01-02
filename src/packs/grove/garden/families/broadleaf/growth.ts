// Y is up. Angles follow the cloud rotation, so local +X points down -Z at a quarter turn.
export const circle=2*Math.PI
export const spiral=Math.PI*(3-Math.sqrt(5))

export function at([x,y,z]:readonly number[],angle,reach,rise=0,side=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  return [x+c*reach+s*side,y+rise,z-s*reach+c*side]
}

export function tangent(angle){
  return [Math.sin(angle),0,Math.cos(angle)]
}

export function roots(g,heel,radius){
  const turn=g.between(0,circle),count=g.count(4,6)+g.stage
  for(let i=0;i<count;i++){
    const a=turn+circle*i/count+g.spread(.31),r=radius*g.between(.22,.39)
    const length=radius*g.between(1.81,3.04)
    const joint=at(heel,a,length*.42,radius*.24-heel[1],g.spread(radius*.24))
    const knee=at(heel,a,length*.69,-radius*.017-heel[1],g.spread(radius*.45))
    const tip=at(heel,a,length,-radius*.21-heel[1],g.spread(radius*.66))
    g.branch([heel,joint,knee,tip],r,r*.14,{bark:'root',flex:0})
    if(i<g.stage+1){
      const toe=at(knee,a+g.pick([-1,1])*g.between(.45,.94),length*.45,-radius*.23)
      g.branch([knee,toe],r*.36,r*.12,{bark:'root',flex:0})
    }
  }
}

// Every branching node is an actual point of the parent tube. This keeps small
// crotches closed even when the renderer changes the tube tessellation.
export function trunk(g,levels,radius,{lean,bow,bark='bark',flex=.24,flare=.55}){
  const heading=g.between(0,circle),curve=heading+g.between(.85,2.1)
  const drift=lean*g.between(.55,1.35),bend=bow*g.between(.7,1.24)
  const foot=[0,-.075,0],heel=at(foot,heading,bend*.13,.075+radius*1.14)
  const nodes=levels.map((level,i)=>{
    const t=level/levels.at(-1),swing=Math.sin(1.7*Math.PI*t)
    const gap=Math.min(level-(levels[i-1]??heel[1]),(levels[i+1]??level+.96)-level)
    const axis=at([0,level,0],heading,drift*t**1.45,g.spread(gap*.23))
    return at(axis,curve+i*.32,bend*swing,0,g.spread(.23*bend))
  })
  g.branch([foot,heel,...nodes],radius,radius*.14,{bark,flex,flare:flare*.46})
  roots(g,heel,radius)
  return nodes
}

export function twig(g,start,a,reach,rise,r,{bark='bark',flex=.54,bend=.1}={}){
  const length=Math.hypot(reach,rise)
  const joint=at(start,a,reach*.48,rise*.52+bend*length,g.spread(.13*length))
  const tip=at(start,a,reach,rise,g.spread(.09*length))
  g.branch([start,joint,tip],r,r*.24,{bark,flex})
  return tip
}

// A secondary bough keeps its forward direction while its side shoot turns
// away at the bend. The two unequal ends each carry their own crown.
export function forked(g,start,a,reach,rise,r,side,{bark='bark',flex=.47,bend=.04}={}){
  const length=Math.hypot(reach,rise)
  const curve=side*length*g.between(.11,.23)
  const elbow=at(start,a,reach*.27,rise*.28+bend*length*.7,curve*.49)
  const fork=at(start,a,reach*.56,rise*.54+bend*length,curve)
  const knee=at(start,a,reach*.79,rise*.76+g.spread(.09)*length,curve*.41)
  const lead=at(start,a,reach,rise,g.spread(.11)*length)
  g.branch([start,elbow,fork,knee,lead],r,r*.21,{bark,flex})
  const angle=a+side*g.between(.75,1.43)
  const split=twig(g,fork,angle,length*g.between(.42,.69),rise*.31+length*g.spread(.19),r*.47,
    {bark,flex:flex+.12,bend:-bend})
  return [lead,split]
}

interface SprayOptions {
  form?:string
  count?:number
  flex?:number
  shade?:number
  color?:unknown
  botany?:unknown
  side?:number[]
}
export function spray(g,start,a,reach,rise,width,{form='leaf',count=6,flex=.88,shade=0,color,botany}:SprayOptions={}){
  const length=Math.hypot(reach,rise)
  const knee=at(start,a,reach*.56,rise*.46+length*.15,g.spread(.08*length))
  const tip=at(start,a,reach,rise,g.spread(.12*length))
  const options:SprayOptions={form,side:tangent(a),count,flex,shade}
  if(botany)options.botany=botany
  if(color)options.color=color
  g.spray([start,knee,tip],width,options)
  return tip
}

// A short stalk can lean in the wind, but hangs with the weight of the fruit.
export function stalk(g,start,a,length,side=0){
  const knee=at(start,a,length*.21,-length*.37,side*.44)
  const tip=at(start,a,length*.26,-length,side)
  g.branch([start,knee,tip],.01,.005,{flex:.78,bark:'green'})
  return tip
}
