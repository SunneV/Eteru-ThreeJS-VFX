import * as T from 'three'
import {brush} from '../packs/atlas/brush.js'
import {painters as air} from '../packs/atlas/air.js'
import {ground} from '../packs/atlas/impactsGround.js'

// Only the contact response is shared. Combat owns travel, interception,
// damage and the resolved world point. The whole response fits in the tail.
const responses={
  tempest:{draw:air.funnel,study:{burn:true,storm:true}},
  orchard:{draw:ground.orchard,study:{hit:.34}},
  urchin:{draw:ground.urchin,study:{hit:.13}}
}

export function atlasImpact(group,plan,colors){
  const c=plan.config
  const effect=responses[c.variant]
  if(!effect)return null
  const root=new T.Group()
  group.add(root)
  root.name='Atlas contact'
  const f=brush(root,{colors:colors.slice(0,3),seed:c.seed,lod:c.compact?2:0})
  return t=>{
    const e=plan.events.findLast(e=>e.contact<=t&&e.damage>0&&e.defense==='hit'&&!e.groupWard)
    const age=e?t-e.contact:-1
    root.visible=age>=0&&age<.93
    if(!root.visible)return
    root.position.copy(e.end)
    root.position.y=.025
    root.scale.setScalar(.68+.22*e.radius)
    const u=age/.93
    f.begin(u,0,0)
    effect.draw(f,u,effect.study)
    f.end()
  }
}
