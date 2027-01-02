import * as T from 'three'
import {lastContact} from '../events.js'
import {intercept,wardRise} from '../groupWard.js'
import {smooth} from '../plan.js'
import {createTracker} from '../../blocks/shared.js'
import {createBlockContext} from '../../core/blocks.js'

import {edgeOf,shapeOf,waitOf} from './blow.js'
import {breakUniforms,brokenMaterial} from './broken.js'
import {createCracks} from './cracks.js'
import {domeMatters} from './domeMatter.js'
import {domeGeometry} from './sphere.js'
import {createWater} from './water.js'
import {createFeed} from './feed.js'

const byContact=(a,b)=>a.contact-b.contact||a.id-b.id
const fallback=['#0a2463','#12a0b0','#a8fff2']

// The shield over a whole formation. Its shape, the moments of its hits and
// the owner's hand come from the plan, its body from one of four materials.
export function createDome(group,plan,cast){
  const field=plan.groupWard
  if(!field){
    const skip=()=>{}
    skip.dispose=()=>{}
    return skip
  }
  const {center,radius,caster,breach}=field,c=plan.config
  const owner=cast.opponents[caster],hits=plan.events.filter(e=>e.groupWard?.primary).sort(byContact)
  const root=new T.Group()
  root.name='Formation ward'
  root.position.copy(center)
  group.add(root)
  const matter=c.shell??'hex',duration=(c.fractureMs??1600)/1000,seed=c.seed
  const palette=plan.wardPalette?.length>=3?plan.wardPalette:fallback
  const ctx=createBlockContext({group:root,duration,seed,palette}),tracker=createTracker(ctx)
  const shape=shapeOf(c),wait=waitOf(c)
  const u=breakUniforms(palette,seed%97)
  // Names shared with the crack web, one cell each.
  Object.assign(u,{high:u.pale,mid:u.body,low:u.deep,gain:u.rise,radius:{value:radius},fraction:{value:-1},lost:{value:.16},might:{value:{normal:1,heavy:1.35,ultimate:1.9}[c.power]??1},
    ports:{value:Array.from({length:10},()=>new T.Vector3(0,-radius*4,0))},tap:{value:new T.Vector3()},hand:{value:new T.Vector3()}})
  // Light reaches a fixed way over a large dome, all the way over a small one.
  u.span.value=Math.min(radius*1.25,1.6+radius*.42)*(shape.pierce?.72:1)
  u.blunt.value=shape.blunt
  u.life.value=duration
  u.wait.value=Math.min(wait,duration*.2)
  if(hits.length)u.hole.value.copy(hits.at(-1).end).sub(center)
  for(const e of plan.events)if(!e.groupWard&&e.launch<breach+duration&&e.contact>breach)
    u.ports.value[e.target].copy(intercept(plan,e,e.origin)).sub(center)
  if(matter==='tide')createWater(tracker,u,{radius,compact:c.compact,seed})
  else{
    const geometry=domeGeometry(matter,{seed,radius,hits,center,compact:c.compact})
    tracker.mesh('Ward '+matter,geometry,brokenMaterial(u,{upright:'normalize(hub+vec3(0.,.0001,0.))',depthWrite:matter==='hex',...domeMatters[matter]}),4)
    if(matter==='glass'&&hits.length)createCracks(tracker,u,hits,field)
  }
  const feed=createFeed(tracker,u,{compact:c.compact})
  const edges=hits.map(e=>{
    const n=e.end.clone().sub(center).normalize(),line=edgeOf(e,plan)
    line.addScaledVector(n,-line.dot(n))
    return line.lengthSq()>1e-4?line.normalize():line.set(1,0,0)
  })
  if(edges.length)u.slit.value.set(...edges.at(-1).toArray() as [number,number,number],shape.half)

  function update(t){
    const after=t-breach,raise=wardRise(field,t),last=lastContact(hits,t)
    const gain=raise*(1-smooth((after/duration-.64)/.36))
    root.visible=gain>0
    u.clock.value=t
    u.damage.value=hits[last]?.groupWard.damage??0
    u.rise.value=gain
    u.after.value=after>=0?after:-1
    u.fraction.value=Math.max(-1,after/duration)
    u.strain.value=after>=0?1.2*Math.exp(-Math.max(0,after-u.wait.value)*4.5):
      hits[last]?.groupWard.breaks?smooth((t-hits[last].contact)/Math.max(.05,breach-hits[last].contact))**2:0
    const hand=u.hand.value
    hand.copy(owner.point('hand_R',hand)).sub(center)
    u.tap.value.copy(hand).multiplyScalar(.52).setY(radius).setLength(radius)
    for(const [i,strike] of u.strikes.value.entries()){
      const e=hits[last-i],age=e?t-e.contact-wait:-1
      if(age<0){strike.set(0,0,0,-1);continue}
      strike.set(e.end.x-center.x,e.end.y-center.y,e.end.z-center.z,Math.min(age,.05)+Math.max(0,age-Math.max(.05,e.hold)))
      u.blows.value[i].set(edges[last-i].x,edges[last-i].y,edges[last-i].z,shape.half)
    }
    feed(t,after)
  }
  update.dispose=()=>{tracker.dispose();root.removeFromParent()}
  return update
}
