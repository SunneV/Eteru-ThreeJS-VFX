import * as T from 'three'
import phoenixForm,{plan as birdOf} from '../effects/forms/phoenix.js'
import {BIRD,birdPlace} from '../core/formKit/birdPath.js'
import {combustion} from '../effects/cinema/combustion.js'
import {smooth} from './plan.js'

// The caster sets the circle a few steps ahead. The bird of the library effect
// rises out of it, and its dive ends in the middle of the formation.
export const birdSeconds=(e,t)=>BIRD.leaves+(t-e.launch)*e.pace
export function layCircle(e,seed,stance,yaw){
  e.circle=new T.Vector3(stance[0]+Math.sin(yaw)*5.2,0,stance[2]+Math.cos(yaw)*5.2)
  e.prey=e.landing.clone().sub(e.circle)
  const {direction,climb,dive}=birdOf(seed)
  e.bird={heading:direction,climb,dive,wide:.45}
  return e.origin.copy(e.circle).setY(5.9)
}
export const birdPoint=(e,t,out)=>birdPlace(birdSeconds(e,t),e.bird,e.prey,out).add(e.circle)

export function createPhoenix(group,c,light,eventsByBeat){
  const root=new T.Group(),prey=eventsByBeat[0][0].prey.clone(),point=new T.Vector3()
  root.name='Phoenix'
  group.add(root)
  const palette=()=>c.colors.slice(1,4)
  const baseRecipe={id:419,seed:c.seed,colors:palette(),duration:BIRD.take,density:c.compact?.6:1,lod:c.compact?2:0,prey,places:eventsByBeat.map(([e])=>e.prey)}
  const recipe:typeof baseRecipe & {layer?:(node:T.Group,kind:string,patch:object)=>ReturnType<typeof combustion>}=baseRecipe
  // It ends in the same ball of fire as the effect of the library.
  recipe.layer=(node,kind,patch)=>combustion(node,{...recipe,...patch,kind,sourceKind:kind})
  const tick=phoenixForm(root,recipe)
  let shown=palette()
  // The look can change its colours while the take goes on.
  function repaint(){
    const next=palette()
    if(next.every((hex,i)=>hex===shown[i]))return
    shown=next
    root.traverse(({material}:import('../core/renderNode.js').RenderNode)=>{
      ;['deep','body','glow'].forEach((key,i)=>material?.uniforms?.[key]?.value.set(next[i]))
      // The ball of fire names its colours in its own way.
      ;['tint','bright'].forEach((key,i)=>material?.uniforms?.[key]?.value.set(next[i+1]))
    })
  }
  function update(t,b){
    const e=eventsByBeat[b.i][0],T=birdSeconds(e,t),age=t-e.strike
    root.visible=T>0&&T<BIRD.take
    if(!root.visible)return
    repaint()
    root.position.copy(e.circle)
    prey.copy(e.prey)
    tick(T)
    if(age>0)light(e.landing,20*(1-smooth(age/.9)),c.colors[1],16)
    else if(T>BIRD.rises)light(birdPoint(e,t,point),26*smooth((T-BIRD.rises)/1.2),c.colors[1],14)
    else if(T>BIRD.lands)light(point.copy(e.circle).setY(.8),12,c.colors[1],8)
  }
  return {update,dispose:()=>tick.dispose?.()}
}
