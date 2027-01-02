import {DoubleSide} from 'three'
import {shelf} from '../../../../core/shelf.js'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {abdomen,spread} from './veins.js'
import {thorax,legs,walk,peer} from './thorax.js'
import {bough} from './bough.js'
import {pace} from './motion.js'
import {rig} from './rig.js'
import {bladeColor,legColor,headColor} from './pigment.js'

export {plan} from './score.js'

const paths=shelf(6)
export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>pace(s.own,s.power)),actor=rig(s.own,path)
  Object.assign(s.uniforms,actor.uniforms)
  function piece(name,form,pose,paint,copies?){
    bodies(s.group,{name,geometry:form(s.detail),uniforms:s.uniforms,detail:s.detail,
      pose:frame+bodyFrame+pose,paint,side:DoubleSide,copies})
  }
  const copies=copiesOf(6,i=>[[i,i%2?1:-1,i<2?1:i<4?.53:.774,i>>1],[0,0,0,0]])
  piece('Walking leaf · paired tegmina',abdomen,spread,bladeColor)
  piece('Walking leaf · head and thorax',thorax,peer,headColor)
  piece('Walking leaf · lobed legs',legs,walk,legColor,copies)

  bough(s)

  function tick(t){
    actor.pose(t)
    const foot=s.uniforms.uPads.value[1]
    s.group.visible=t>.046&&t<s.duration-.046
    foot.toArray(s.picture.contact)
    foot.toArray(s.light.position)
    s.light.intensity=.71
    s.light.distance=2.14
    s.picture.hush*=.14
    s.picture.shaft=0
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
