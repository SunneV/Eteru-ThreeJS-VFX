import {bodies,creased,merged} from '../../../core/formKit/index.js'
import {buildGeometry} from '../../../core/geometry/index.js'
import {common,gl,lamp,wonder} from '../kit.js'
import {CROWN,TALL,WHEN} from '../evergreen/tree.js'
import {boughsOf,wood} from '../evergreen/wood.js'
import {dyesOf,glassware,hangersOf} from '../evergreen/glass.js'
import {giftsOf,parcels} from '../evergreen/gifts.js'
import {crown} from '../evergreen/crown.js'
import {greeting} from '../evergreen/greeting.js'
import {energy,lamps} from '../evergreen/lamps.js'
import {afterSnow,land,mound} from '../evergreen/snowfield.js'
import {goldleaf,radiance,spike} from '../evergreen/star.js'
import {winter} from '../evergreen/winter.js'

// A Christmas tree in one breath: a spark sinks into the snow, the tree grows
// out of it, glass runs down its boughs and becomes the gifts, light climbs
// back up the garland, and at its end a great star opens. Its fire writes the
// greeting.
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(44,62),tiers:roll.int(10,12),arms:roll.int(4,6),
  star:roll.pick([5,6,8]),trim:roll.int(0,2),order:roll.int(0,2),style:roll.int(0,2),gifts:roll.int(5,8),
  swash:roll.int(0,2),ember:roll.int(0,2)}))

// Rays of the star: each is a ridge with four facets along x. Two layers, the
// one behind stands between the rays of the first.
function starBody(rays){
  const half=Math.PI/rays,at=.40,a=[Math.cos(half)*at,Math.sin(half)*at],one=index=>{
    const tip=[1,0,0],up=[a[0],a[1],0],low=[a[0],-a[1],0],front=[0,0,.21],back=[0,0,-.12]
    const position=[front,low,tip,front,tip,up,back,tip,low,back,up,tip].flat(),g=buildGeometry({position:[position,3]})
    g.computeVertexNormals()
    return {g:creased(g),index}
  }
  const list=[0,20].flatMap(layer=>Array.from({length:rays},(_,i)=>one(layer+i)))
  return merged(list.map(x=>x.g),(g,i,index)=>list[index].index)
}

// What flies: the line of energy, the greeting, motes that spiral into one
// point of the snow, and the two bursts.
function story(group,kit,w,own){
  const {s}=w
  energy(w,own)
  if(kit.words)greeting(group,kit)
  w.sparks([{mode:'gather',spot:0,at:s(WHEN.sink),count:190,span:1.1},{mode:'burst',spot:0,at:s(WHEN.grow),count:90,span:1.2},{mode:'gather',spot:1,at:s(WHEN.star-.32),count:170,span:.95},{mode:'burst',spot:1,at:s(WHEN.star),count:260,span:1.7}],
    {pullOf:[2.6,1.1,.55,.45],throwOf:[7.5,1,2.0,.1],grain:[.008,.028],stretch:5})
  w.lights([{kind:'gather',spot:0,at:s(WHEN.sink),span:1.0,radius:1.7,power:.55},{kind:'flash',spot:0,at:s(WHEN.sink),span:.6,radius:.9,power:.8},{kind:'ring',spot:2,at:s(WHEN.sink),span:.9,radius:2.6,power:.5},
    {kind:'gather',spot:1,at:s(WHEN.star-.30),span:.95,radius:1.6,power:.6},{kind:'flash',spot:1,at:s(WHEN.star),span:.8,radius:2.5,power:.45},{kind:'ring',spot:2,at:s(WHEN.star+.10),span:1.2,radius:6.6,power:.7}])
}

// `alone:false` builds the lit tree as a place for another effect: what stands
// there, without the greeting, the snow on the land and what is in flight. While that
// effect holds the story, `tick.beyond(seconds)` lets wind, lamps, star and
// flakes run on.
export default (group,recipe,{alone=true}={})=>{
  const own=plan(recipe.seed),{roll,arms,star}=own,k=own.size
  const w=wonder(group,recipe,own,{spots:[[0,.10,0],[0,CROWN*k,0],[0,.05,0],[0,1.0,0]],
    uniforms:{garland:{value:[arms,roll.range(0,6.283),own.count]},beyond:{value:0}}})
  const base={uniforms:w.uniforms,detail:w.detail},{H,M}=w,boughs=boughsOf(own),hangers=hangersOf(own,boughs),gifts=giftsOf(own),dyes=dyesOf(own.trim),kit={...w,...own,base,boughs,hangers,gifts,dyes,alone,words:recipe.greeting!==0}
  if(alone)land(group,kit.words?kit:{...kit,bare:-1})
  mound(group,kit)
  winter(group,kit)
  wood(group,kit)
  crown(group,kit)
  glassware(group,kit)
  parcels(group,kit)
  lamps(group,{...kit,count:w.detail.pick(1,.8,.55)*(70+arms*7)|0})
  bodies(group,{name:'Star',geometry:starBody(star),...base,uniforms:{...base.uniforms,rays:{value:star}},pose:H+spike,paint:H+goldleaf})
  radiance(group,{...kit,rays:star})
  if(alone)story(group,kit,w,own)
  // Without the words it is part of a place, on any ground: snow lies under it as well.
  if(alone&&!kit.words)afterSnow(group,1.3)
  const up=(from,to,a,b)=>t=>[0,(a+(b-a)*Math.min(1,Math.max(0,(t-from)/(to-from))))*k,1.4]
  const tick=lamp(w,[{at:.4,rise:.8,hold:.3,fall:1.2,power:7,place:[0,.5,.4]},{at:WHEN.grow+.3,rise:1,hold:1.8,fall:1.4,power:6,place:up(WHEN.grow,WHEN.hang,.6,TALL)},
    {at:WHEN.light,rise:.8,hold:1.9,fall:.5,power:12,place:up(WHEN.light,WHEN.lit,.8,4.2)},{at:WHEN.star,rise:.06,hold:.35,fall:1.8,power:34,place:[0,CROWN*k-.4,1.2]},{at:WHEN.star+.9,rise:.9,hold:3.6,fall:1.3,power:14,place:[0,3.2,1.6]}])
  tick.beyond=seconds=>{w.uniforms.beyond.value=seconds}
  return tick
}
