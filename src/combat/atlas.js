import * as T from 'three'
import {atlas} from '../packs/atlas/pack.js'
import {brush} from '../packs/atlas/brush.js'
import {painters as air} from '../packs/atlas/air.js'
import {ground} from '../packs/atlas/impactsGround.js'
import {vault,mantle,plates,rampart,buckler} from '../packs/atlas/fieldsIce.js'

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

// Local +Z points toward the incoming attack. Keep the held phase,
// with off-centre illumination driven by the real contact, even on a seek.
const wards={
  vault:[vault,.93,1.67,1.87],
  mantle:[mantle,1.64,1.62,1.62],
  rampart:[rampart,1.54,0,1.63],
  parry:[(f,t)=>plates(f,t,.65,0,true),1.54,0,1.05],
  buckler:[buckler,1.51,0,1.52]
}

export function atlasWard(root,recipe){
  const [draw,y,z,span]=wards[atlas[recipe.variant].paint]
  const f=brush(root,recipe)
  const contact={value:new T.Vector3()},age={value:-1}
  const medium=root.getObjectByName('Medium')
  Object.assign(medium.material.uniforms,{contact,age})
  return {
    anchor:new T.Vector3(0,y,z),span,
    tick(t,point,elapsed,gain){
      contact.value.copy(point)
      age.value=elapsed
      const u=.49+.11*Math.sin(3*t)
      f.begin(u,0,0,gain)
      draw(f,u)
      f.fog(0,y,z,span,span,.24,1,.15)
      if(age.value>=0){
        const {x,y,z}=contact.value
        const power=Math.exp(-6*elapsed)
        f.fog(x,y,z,.61,.61,.52,2,1.6*power)
        f.ring(x,y,z,.11+elapsed*2.7,.032,2,power,Math.PI*.5)
      }
      f.end()
    }
  }
}
