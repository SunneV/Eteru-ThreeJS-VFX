import * as T from 'three'
import {sandShape,sandWard} from './sand.js'
import {surface} from './surface.js'
import {enamel} from './enamel.js'
import {motion} from './motion.js'
import {lotus,twister} from './living.js'
import {honeycomb,ivory,granite,winter,bark} from './armor.js'
import {tideCrest,bubbles,undertow} from './water.js'
import {faraday,arcane,thunder,wildfire,magma,blood,dark} from './elements.js'
import {slow,reverse,haste} from './chronos.js'
import {party,cathedral,silence,library,lock,camp} from './sanctums.js'
import {buckler,prism,mirror,well,invincible,orbiting,peony} from './relics.js'
import {shroud} from './cloak.js'
import {resonator,conductor,fissure,loom,rippleDisc,collapse,overload} from './reactions.js'

const designs=new Map<number,(g:ReturnType<typeof surface>)=>void>([
  [335,resonator],[538,conductor],[820,fissure],[822,loom],[823,rippleDisc],
  [844,collapse],[845,overload],[849,shroud],
  [718,prism],[804,buckler],[818,mirror],[819,well],[828,invincible],[831,orbiting],[833,peony],
  [668,slow],[669,haste],[848,reverse],
  [803,party],[805,cathedral],[839,silence],[841,library],[842,sandShape],[843,lock],[850,camp],
  [528,faraday],[801,arcane],[806,wildfire],[808,thunder],
  [811,g=>dark(g)],[812,blood],[830,magma],[945,g=>dark(g,true)],
  [473,g=>winter(g,'enclosure')],[477,g=>winter(g,'mirror')],[807,g=>winter(g,'ice')],[814,g=>winter(g,'mantle')],
  [584,g=>granite(g,'armor')],[599,g=>granite(g,'dome')],[813,g=>granite(g,'skin')],
  [773,g=>ivory(g)],[815,g=>ivory(g,true)],[816,bark],[802,honeycomb],
  [199,tideCrest],[611,g=>bubbles(g,false)],[810,undertow],[846,g=>bubbles(g,true)]
])
// Project the incoming ray onto the nearest panel at construction time.
// Surface sampling is deterministic even for wards with a hollow centre.
export function wardSite(positions){
  let cost=Infinity
  const site=new T.Vector3()
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)
    const d=(x+.42)**2+(y-2.61)**2+.13*(z-2.4)**2
    if(d<cost){cost=d;site.set(x,y,z)}
  }
  return site
}

export function buildWardSurface(r){
  const design=designs.get(r.id)
  if(!design||volumes.has(r.id)&&r.wardShape!=='peony')return null
  const g=surface(r)
  design(g)
  return g.geometry()
}

export function ward(group,r){
  const geo=buildWardSurface(r)
  const site=wardSite(geo.attributes.position)
  if(designs.get(r.id)===sandShape)return sandWard(group,r,geo,site)
  const pulse=motion(group,r,site)
  const sides=pulse.uniforms.rupture.value===2?[-1,1]:[0]
  for(const side of sides){
    const mesh=new T.Mesh(geo,enamel(pulse.uniforms,side))
    mesh.frustumCulled=false
    mesh.name=r.short
    mesh.renderOrder=4
    group.add(mesh)
  }
  return t=>pulse.update((t/r.duration)%1)
}
const volumes=new Map([[809,twister],[833,lotus]])
export function wardOf(r){
  if(r.mod||!r.shieldMode)return null
  const volume=volumes.get(r.id)
  if(volume&&r.wardShape!=='peony')return volume
  return designs.has(r.id)?ward:null
}
