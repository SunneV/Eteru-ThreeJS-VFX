import {Vector3} from 'three'
import {shelf} from '../../../core/shelf.js'
import {dice} from '../../../core/formKit/recipe.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'
import {skeleton} from '../armature.js'
import {contacts} from '../contact.js'

const paths=shelf(8)
export function variety({id,seed}){
  return value=>{
    const roll=dice(value,id+84)
    return {count:roll.int(...seed.count as Parameters<typeof roll.int>),layout:roll.int(0,seed.layout-1),direction:roll.sign(),
      size:roll.range(.933,1.046),length:roll.range(.935,1.06),span:roll.range(.957,1.057),
      girth:roll.range(.895,1.105),load:roll.range(.882,1.106),steps:roll.int(3,5),
      path:roll.range(.826,1.163),rhythm:roll.range(.912,1.088),pattern:roll.range(0,40)}
  }
}

export function puppet(p,sample,feet,accent){
  const skin=skeleton(p.direction),uniforms=skin.uniforms
  const stamp=contacts(uniforms),f:{time?:number,scale?:number}={},contact=new Vector3()
  function pose(t){
    sample(t,f)
    f.time=t
    f.scale=p.size
    skin.pose(f,feet)
    stamp()
    contact.copy(uniforms.uChest.value)
    accent(skin,f,contact)
    return f
  }
  const result={pose,uniforms,contact}
  return result as typeof result & {rock?:unknown,path?:unknown}
}

export function show({motion,rig,build}){
  return s=>{
    const {own,group,power,record:{form},duration,hit,recipe,light,picture}=s
    const key=form+'/'+recipe.seed+'/'+power
    const sample=paths.borrow(key,()=>motion(own,power))
    const actor=rig(own,sample,power)
    Object.assign(s.uniforms,actor.uniforms)
    const update=build(s,actor)
    const reach=recipe.spellReach??1
    function tick(t){
      const f=actor.pose(t),kick=bell((t-hit-.04)*9.4)
      update?.(f)
      const open=smooth(.018,.68,t)*(1-smooth(duration-.72,duration-.074,t))
      group.visible=open>.001
      group.scale.setScalar(reach*open)
      actor.contact.toArray(picture.contact)
      actor.contact.toArray(light.position)
      light.position[1]+=.08
      light.intensity=(1.03+kick*power*1.41)*open
      light.distance=3.78
      picture.hush*=.136
      picture.shaft=.043*kick
      picture.blur=0
    }
    tick.dispose=()=>paths.giveBack(key)
    return tick
  }
}
