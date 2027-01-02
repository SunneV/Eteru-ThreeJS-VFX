import {layout} from './garden/plan.js'
import {CatmullRomCurve3,Vector3} from 'three'
import {mulberry32} from '../../core/rng.js'
import {species} from './species.js'

// New plants from a seed. The seed of the catalog card keeps the authored
// layout; every other seed grows its own trunk, boughs, crown and mounds, and
// hands them to the same card, wood and shading code. Totals stay near the
// authored ones, so a variant costs the same to draw.
const GOLDEN=Math.PI*(3-Math.sqrt(5)),TAU=Math.PI*2
const mix=(a,b,t)=>a+(b-a)*t

// Habit: boughs [least, most], span on the trunk, reach low to high, rise,
// lobe radius, lobe flatness, height, lean, spiral. `side` gathers the boughs
// on the lee side of the trunk.
const habits={
  upright:[
    {boughs:[6,8],span:[.40,.82],reach:[1.45,1.05],rise:.92,lobe:1.06,flat:.86,tall:1,lean:.22},
    {boughs:[6,8],span:[.34,.90],reach:[.98,.72],rise:.78,lobe:.98,flat:1.02,tall:1.14,lean:.14},
    {boughs:[7,9],span:[.36,.88],reach:[1.92,.78],rise:.62,lobe:.94,flat:.70,tall:1.08,lean:.16},
    {boughs:[6,8],span:[.44,.86],reach:[1.50,1.20],rise:.80,lobe:1.02,flat:.80,tall:.94,lean:1.05,side:.55},
    {boughs:[5,6],span:[.46,.76],reach:[1.20,1.05],rise:1.22,lobe:1.22,flat:.92,tall:.9,lean:.30}
  ],
  spreading:[
    {boughs:[7,9],span:[.38,.76],reach:[2.05,1.20],rise:.72,lobe:1.26,flat:.58,tall:1,lean:.20},
    {boughs:[7,9],span:[.52,.80],reach:[2.25,1.55],rise:1.02,lobe:1.22,flat:.50,tall:1.1,lean:.16},
    {boughs:[8,9],span:[.34,.86],reach:[2.20,.90],rise:.50,lobe:1.16,flat:.54,tall:1.04,lean:.24},
    {boughs:[6,8],span:[.40,.74],reach:[2.05,1.45],rise:.70,lobe:1.26,flat:.60,tall:.9,lean:1.15,side:.5}
  ],
  bush:[
    {ring:[4,5],low:[2,3],crown:[1,2],wide:1.20,tall:1},
    {ring:[5,6],low:[3,4],crown:[0,1],wide:1.42,tall:.80},
    {ring:[3,4],low:[2,3],crown:[2,3],wide:.98,tall:1.22},
    {ring:[4,5],low:[2,3],crown:[1,1],wide:1.28,tall:.94,twin:1}
  ]
}
const sum=(list,k)=>list.reduce((total,item)=>total+item[k],0)

function dice(seed,stream){
  const random=mulberry32((Math.imul(seed>>>0,0x9e3779b1)^stream)>>>0)
  for(let i=0;i<4;i++)random()
  return {random,between:(a,b)=>a+random()*(b-a),spread:a=>(random()-.5)*2*a,
    count:([a,b])=>a+Math.floor(random()*(b-a+1)),pick:list=>list[Math.floor(random()*list.length)]}
}

// Lobes that sit inside one another read as one ball. Slide them apart.
function settle(lobes,fixed,least){
  for(let pass=0;pass<14;pass++)for(let i=0;i<lobes.length;i++)for(let j=i+1;j<lobes.length;j++){
    const a=lobes[i],b=lobes[j]
    let dx=(b[0]-a[0])/(a[3]+b[3]),dy=(b[1]-a[1])/(a[4]+b[4]),dz=(b[2]-a[2])/(a[5]+b[5])
    const d=Math.hypot(dx,dy,dz)||1e-3,gap=least-d
    if(gap<=0)continue
    const push=gap*.5/d
    dx*=push*(a[3]+b[3]);dy*=push*(a[4]+b[4])*.6;dz*=push*(a[5]+b[5])
    if(i>=fixed){a[0]-=dx;a[1]-=dy;a[2]-=dz}
    b[0]+=dx;b[1]+=dy;b[2]+=dz
  }
}

// Light reaches the lobes that face the sun and stand high. Cards follow the
// surface of a lobe, so a small one is not denser than a large one.
function dress(plant,lobes,phase){
  const sun=new Vector3(...plant.light).normalize(),n=lobes.length
  const cx=sum(lobes,0)/n,cy=sum(lobes,1)/n,cz=sum(lobes,2)/n,to=new Vector3()
  const lit=lobes.map(l=>to.set(l[0]-cx,(l[1]-cy)*1.35,l[2]-cz).dot(sun))
  const low=Math.min(...lit),high=Math.max(...lit),[dark,bright]=plant.shadeRange
  const area=lobes.map(l=>(l[3]*l[4]+l[4]*l[5]+l[3]*l[5])/3),whole=area.reduce((a,b)=>a+b,0)
  const inner=sum(plant.lobes,8),outer=sum(plant.lobes,9)
  lobes.forEach((l,i)=>{
    l[6]=mix(dark,bright,Math.pow((lit[i]-low)/Math.max(1e-3,high-low),.72))
    l[7]=phase+i*.7
    l[8]=Math.max(10,Math.round(inner*area[i]/whole))
    l[9]=Math.max(20,Math.round(outer*area[i]/whole))
  })
  return lobes.map((_,i)=>i).sort((a,b)=>lit[b]-lit[a])
}

// Bounds of the crown and everything that was authored against them.
function fit(plant,lobes,top){
  const wide=Math.max(...lobes.map(l=>Math.max(Math.abs(l[0])+l[3],Math.abs(l[2])+l[5])))+.12
  const tall=top+.06,kx=wide/plant.extent[0],ky=tall/plant.extent[1]
  const at=([x,y,z])=>[x*kx,y*ky,z*kx],{air}=plant
  return {extent:[wide,tall],height:plant.height*ky,reach:plant.reach*kx,
    focus:[(Math.min(...lobes.map(l=>l[0]-l[3]))+Math.max(...lobes.map(l=>l[0]+l[3])))*.35,plant.focus[1]*ky],
    air:{...air,
      ribbons:air.ribbons.map(([points,width])=>[points.map(at),width*Math.sqrt(ky)]),
      swirls:air.swirls.map(([x,a,b,...rest])=>[x*kx,a*ky,b*ky,...rest]),
      veils:air.veils.map(([x,y,z,w,h,...rest])=>[x*kx,y*ky,z*kx,w*kx,h*ky,...rest])}}
}
function temper(motion,d){
  const [from,decay,rate,...rest]=motion.rebound
  return {...motion,gust:motion.gust*d.between(.92,1.08),lag:motion.lag*d.between(.85,1.3),
    rebound:[from,decay*d.between(.9,1.12),rate*d.between(.88,1.1),...rest]}
}

function tree(plant,d){
  const habit=d.pick(habits[plant.key]),{between,spread}=d
  const authored=plant.limbs[0][0],tall=authored[authored.length-1][1]*habit.tall*between(.9,1.1)
  const heading=between(0,TAU),lean=habit.lean*between(.6,1.2),bow=between(.10,.26),twist=between(0,TAU)
  const trunkPoints=Array.from({length:6},(_,k)=>{
    const t=k/5,drift=lean*t**1.5,wave=bow*Math.sin(t*Math.PI*1.7)*Math.min(1,t*3)
    return [Math.cos(heading)*drift+Math.cos(twist+t*2.4)*wave,tall*t,Math.sin(heading)*drift+Math.sin(twist+t*2.4)*wave]
  })
  const trunk=new CatmullRomCurve3(trunkPoints.map(p=>new Vector3(...p)))
  const count=d.count(habit.boughs),turn=between(0,TAU),lobes=[],boughs=[],start=new Vector3()

  const crown=habit.lobe*between(1.08,1.24),tip=trunk.getPointAt(1)
  lobes.push([tip.x+spread(.12),tall+crown*habit.flat*.18,tip.z+spread(.12),crown,crown*habit.flat*1.02,crown*between(.94,1.04)])
  for(let i=0;i<count;i++){
    const h=count<2?0:i/(count-1),t=mix(...habit.span as [number,number],h)+spread(.025)
    let angle=turn+i*GOLDEN+spread(.28)
    // A sheltered tree carries its boughs on the lee side.
    if(habit.side){
      const off=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading))
      angle=heading+off*(1-habit.side*.55)
    }
    const reach=mix(...habit.reach as [number,number],h)*between(.84,1.16),rise=habit.rise*between(.7,1.25)*(1-.25*h)
    const r=habit.lobe*between(.80,1.10)*mix(1.02,.90,h)
    trunk.getPointAt(t,start)
    const dx=Math.cos(angle),dz=Math.sin(angle),bend=spread(.22)
    const end=[start.x+dx*reach,start.y+rise,start.z+dz*reach]
    lobes.push([end[0]+dx*r*.24,end[1]+r*habit.flat*.26,end[2]+dz*r*.24,r,r*habit.flat,r*between(.92,1.06)])
    boughs.push({t,start:start.toArray(),dx,dz,bend,h})
  }
  settle(lobes,1,.60)
  // The first bough leaves the trunk well above a walking head.
  const clear=plant.key==='upright'?2.15:2.05
  for(const l of lobes)l[1]=Math.max(l[1],clear+l[4])

  const girth=Math.sqrt(sum(lobes.map(l=>[l[3]*l[5]]),0)/sum(plant.lobes.map(l=>[l[3]*l[5]]),0))*between(.94,1.1)
  const [,base,thin,...shape]=plant.limbs[0]
  const limbs=[[trunkPoints,base*girth,thin*girth,...shape]],twigs=[],sprouts=[]
  boughs.forEach(({start:[x,y,z],dx,dz,bend,h},i)=>{
    const lobe=lobes[i+1],end=[lobe[0]-dx*lobe[3]*.24,lobe[1]-lobe[4]*.22,lobe[2]-dz*lobe[5]*.24]
    const radius=mix(.140,.092,h)*girth*between(.9,1.1)
    limbs.push([[[x,y,z],[mix(x,end[0],.46)-dz*bend,mix(y,end[1],.40)+.06,mix(z,end[2],.46)+dx*bend],end],radius,radius*.34,14,8])
    for(const s of [-1,1]){
      const a=Math.atan2(dz,dx)+s*between(.45,.95),far=lobe[3]*between(.52,.78),up=lobe[4]*between(.25,.72)
      const tipAt=[end[0]+Math.cos(a)*far,end[1]+up,end[2]+Math.sin(a)*far]
      twigs.push([[[mix(x,end[0],.86),mix(y,end[1],.88),mix(z,end[2],.86)],
        [mix(end[0],tipAt[0],.5),mix(end[1],tipAt[1],.42),mix(end[2],tipAt[2],.5)],tipAt],radius*.32,radius*.11,7,6])
    }
    if(plant.sprouts&&i<6)for(let k=0;k<2;k++)
      sprouts.push([x+dx*.24+spread(.05),y+.14+k*.05,z+dz*.24+spread(.05),Math.atan2(dx,dz)+spread(.6),between(.32,.58),between(.68,.95)])
  })
  for(let i=0;i<4;i++){
    const a=turn+i*GOLDEN+1,l=lobes[0],from=trunk.getPointAt(between(.88,.97))
    const end=[l[0]+Math.cos(a)*l[3]*.58,l[1]+l[4]*between(.25,.6),l[2]+Math.sin(a)*l[5]*.58]
    twigs.push([[from.toArray(),[mix(from.x,end[0],.45),mix(from.y,end[1],.55),mix(from.z,end[2],.45)],end],.046*girth,.015*girth,7,6])
  }
  const order=dress(plant,lobes,between(0,TAU)),bright=order.slice(0,Math.min(6,lobes.length-1))
  const top=Math.max(...lobes.map(l=>l[1]+l[4])),{wood}=plant
  return {lobes,limbs,twigs,...fit(plant,lobes,top),motion:temper(plant.motion,d),
    ...(plant.sprouts&&{sprouts}),
    sunlit:{...plant.sunlit,lobes:bright},
    wood:{...wood,flute:[wood.flute[0],wood.flute[1]*between(.8,1.25),wood.flute[2]*spread(1.6),wood.flute[3]],
      wash:[wood.wash[0]*between(.72,1.35),...wood.wash.slice(1)],top:[tall*.53,tall*.89,wood.top[2]]}}
}

function shrub(plant,d){
  const habit=d.pick(habits.bush),{between,spread}=d,lobes=[]
  const tall=habit.tall*between(.9,1.12),wide=habit.wide*between(.92,1.1),turn=between(0,TAU)
  const mound=(x,y,z,r,flat)=>lobes.push([x,y,z,r,r*flat,r*between(.9,1.02)])
  if(habit.twin){
    const a=between(-.5,.5),off=wide*.56
    mound(Math.cos(a)*off,1.52*tall,Math.sin(a)*off,.98*between(.94,1.06),.82)
    mound(-Math.cos(a)*off,1.28*tall,-Math.sin(a)*off,.92*between(.9,1.08),.80)
  }else mound(spread(.32),1.60*tall,spread(.16),1.06*between(.94,1.08),.80)
  const core=lobes.length,ring=d.count(habit.ring),low=d.count(habit.low),crown=d.count(habit.crown)
  for(let i=0;i<ring;i++){
    const a=turn+i/ring*TAU+spread(.3)
    mound(Math.cos(a)*wide*1.06,between(.82,1.14)*tall,Math.sin(a)*wide*.86,between(.84,.98),.76)
  }
  for(let i=0;i<low;i++){
    const a=turn+.6+i/low*TAU+spread(.4)
    mound(Math.cos(a)*wide*.94,between(.50,.66),Math.sin(a)*wide*.82,between(.80,.92),.58)
  }
  for(let i=0;i<crown;i++){
    const a=turn+2+i*GOLDEN
    mound(lobes[0][0]+Math.cos(a)*.62,(1.78+.12*i)*tall,lobes[0][2]+Math.sin(a)*.5,between(.54,.70),.80)
  }
  settle(lobes,core,.48)
  for(const l of lobes)l[1]=Math.max(l[1],l[4]*.86)
  const order=dress(plant,lobes,between(0,TAU)),top=Math.max(...lobes.map(l=>l[1]+l[4]))
  // Dark pockets lie where two mounds meet.
  const pockets=[]
  for(let i=0;i<lobes.length;i++)for(let j=i+1;j<lobes.length;j++){
    const a=lobes[i],b=lobes[j],near=Math.hypot((a[0]-b[0])/(a[3]+b[3]),(a[1]-b[1])/(a[4]+b[4]),(a[2]-b[2])/(a[5]+b[5]))
    if(near<.86)pockets.push([near,(a[0]+b[0])*.5,Math.max(.36,(a[1]+b[1])*.5),(a[2]+b[2])*.5])
  }
  pockets.sort((a,b)=>b[0]-a[0])
  const base=fit(plant,lobes,top),k=base.extent[0]/plant.extent[0]
  return {lobes,...base,motion:temper(plant.motion,d),
    skirt:{...plant.skirt,radii:plant.skirt.radii.map(r=>r*k)},
    sunlit:{...plant.sunlit,lobes:order.slice(0,5)},
    moss:{...plant.moss,lobes:lobes.map((_,i)=>i).filter(i=>i>=core).slice(0,7)},
    crevice:{...plant.crevice,pockets:pockets.slice(0,7).map(p=>p.slice(1))}}
}

const kept=new Map()
export function plantFor(variant,seed?,stage=1){
  if(variant>=species.length&&Number.isInteger(variant))return layout(variant,seed,stage)
  const plant=species[variant]??species[0]
  if(seed==null||seed===plant.seed)return plant
  const key=plant.key+seed
  let grown=kept.get(key)
  if(!grown){
    const d=dice(seed,plant.stream)
    grown={...plant,stream:(plant.stream^Math.imul(seed,0x85ebca6b))>>>0,...(plant.wood?tree:shrub)(plant,d)}
    if(kept.size>=12)kept.delete(kept.keys().next().value)
    kept.set(key,grown)
  }
  return grown
}
