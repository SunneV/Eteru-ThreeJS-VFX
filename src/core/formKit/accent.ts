import {Vector3} from 'three'
import {crown} from './accentCrown.js'
import {dome} from './accentDome.js'
import {lights} from './accentLight.js'
import {sparks} from './accentSparks.js'
import {firecloud} from './accentFirecloud.js'
import {puffs} from './accentPuffs.js'
import {rime} from './accentRime.js'
import {arcs,links,ribbons} from './accentStrands.js'
import {layerOf} from './accentLayer.js'
import {bloom,orbits,risers,streams,tails,wind} from './accentWays.js'
import {clockOf,detailOf,dice,paletteOf} from './recipe.js'

// What an effect gains without a single solid body: energy that gathers, a
// flash, flat rings, sparks, ribbons, arcs, a crown of tongues and what is
// left of it. A form names the places and the moments, the parts know how
// each matter behaves.
export const onRing=(angle,r,y=.04,[cx,,cz]:readonly number[]=[0,0,0])=>[cx+Math.cos(angle)*r,y,cz+Math.sin(angle)*r]
// The lights of one hit: a flash, two flat rings and the lit ground.
export const blow=(spot,ground,at,radius,later=at,power=1)=>[{kind:'flash',spot,at,span:.65,radius,power:1.25*power},
  {kind:'ring',spot:ground,at,span:.9,radius:radius*1.15,power},{kind:'ring',spot:ground,at:later,span:.85,radius:radius*.75,power:.8*power},
  {kind:'glow',spot:ground,at,span:1.5,radius:radius*1.1,power:1.3*power}]
export const FIRE=0,FROST=1,VOLT=2,SOFT=3

const moments=`
uniform float cycle,again,lead,first,size,wild,way,turn,pattern,style;
uniform vec3 axis;
// Seconds since a moment of the take and seconds up to it, below zero on the
// other side. In a loop both always lie ahead of zero.
float past(float t,float hit){float d=t-hit;return (again>.5?fract(d):d)*cycle;}
float ahead(float t,float hit){float d=hit-t;return (again>.5?fract(d):d)*cycle;}
// The phase of the original, and its own seconds.
float phaseOf(float t){return (t*cycle-lead)/first;}
// Two directions square to the axis.
void square(vec3 y,out vec3 x,out vec3 z){x=normalize(cross(abs(y.y)>.9?vec3(0.,0.,1.):vec3(0.,1.,0.),y));z=cross(y,x);}
`
const number=n=>{const s=String(+n.toFixed(4));return /[.e]/.test(s)?s:s+'.'}
const point=p=>`vec3(${p.map(number).join()})`
// Places: a list of points, or GLSL `vec3 spot(float k,float t)` when they move.
const places=spots=>typeof spots==='string'?spots
  :`vec3 spot(float k,float t){return ${spots.map((p,i)=>i<spots.length-1?`k<${i}.5?${point(p)}:`:point(p)).join('')};}\n`

export function accentOf(group,recipe,own,{spots,style=SOFT,axis=[0,1,0],colors={}}){
  const clock=clockOf(recipe),detail=detailOf(recipe),{deep,body,glow}=paletteOf(recipe)
  const cycle=recipe.duration||2.4,{lead=0,tail=0}=recipe.take??{},first=cycle-lead-tail
  const uniforms:Record<string,import('three').IUniform>={...clock.uniforms,deep,body,glow,...colors,cycle:{value:cycle},lead:{value:lead},first:{value:first},again:{value:+!!recipe.loop},
    size:{value:own.size??1},wild:{value:recipe.turb??1},way:{value:own.path??1},turn:{value:own.direction??1},pattern:{value:own.pattern??0},
    style:{value:style},axis:{value:new Vector3(...axis).normalize()}}
  const kit={group,uniforms,detail,at:moments+places(spots),roll:own.roll}
  const layers=[],tick=(...now)=>{clock.tick(...now as Parameters<typeof clock.tick>);for(const update of layers)update(...now)}
  tick.dispose=()=>{for(const update of layers)update.dispose()}
  const a={uniforms,detail,at:kit.at,roll:own.roll,tick,
    // The clock of a form that also moves a body of its own.
    with:update=>Object.assign((...now)=>{update(...now);tick(...now)},{dispose:tick.dispose}),
    risers:options=>risers(a,options),
    orbits:options=>orbits(a,options),
    tails:(rows,options)=>tails(a,rows,options),
    wind:options=>wind(a,options),
    streams:options=>streams(a,options),
    bloom:options=>bloom(a,options),
    rime:(rows,options?)=>rime(kit,rows,options),
    layer:(kind,options)=>{layers.push(layerOf({group,recipe,cycle},kind,options))},
    lights:list=>lights(kit,list),
    sparks:(list,look)=>sparks(kit,list,look),
    ribbons:options=>ribbons(kit,options),
    arcs:options=>arcs(kit,options),
    links:(list,look?)=>links(kit,list,look),
    // The moment of a phase of the original, and that many seconds later.
    when:(phase,seconds=0)=>(lead+phase*first+seconds)/cycle,
    crown:options=>crown(kit,options),
    dome:options=>dome(kit,options),
    puffs:options=>puffs(kit,options),
    firecloud:options=>firecloud(kit,options)}
  return a
}
// The same parts around a body that a form builds itself: its own dice, so
// the body keeps its seed.
export const gainOf=(group,recipe,{size=1,path=1,direction=1,pattern=0},options)=>
  accentOf(group,recipe,{roll:dice(recipe.seed*3+911),size,path,direction,pattern:+pattern||0},options)
