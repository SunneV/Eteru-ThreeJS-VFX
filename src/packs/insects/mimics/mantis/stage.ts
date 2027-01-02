import {DoubleSide} from 'three'
import {shelf} from '../../../../core/shelf.js'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bell} from '../../../../shared/meadow/motion.js'
import {prey} from '../../prey/fly.js'
import {bodyFrame} from '../../armature.js'
import {faceColor,trunkColor,trapColor,legsColor} from './pigment.js'
import {head,placeHead} from './face.js'
import {trunk,placeTrunk} from './figure.js'
import {legs,pincers,frameOfLimb} from './limbs.js'
import {hunt} from './motion.js'
import {rig} from './rig.js'
import {leaf} from './leaf.js'
import {orchid} from './orchid.js'

export {plan} from './score.js'

const paths=shelf(6)
export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>hunt(s.own,s.power)),actor=rig(s.own,path)
  Object.assign(s.uniforms,actor.uniforms)
  function piece(name,form,pose,paint,copies?){
    bodies(s.group,{name,geometry:form(s.detail),uniforms:s.uniforms,detail:s.detail,
      pose:frame+bodyFrame+pose,paint,side:DoubleSide,copies})
  }
  const pairs=(n,first)=>copiesOf(n,i=>[[i+first,i%2?1:-1,i>=2?1:0,1],[0,0,0,0]])
  piece('Orchid · shield and rising abdomen',trunk,placeTrunk,trunkColor)
  piece('Orchid · tracking head',head,placeHead,faceColor)
  piece('Orchid · four femoral fans',legs,frameOfLimb,legsColor,pairs(4,2))
  piece('Orchid · folding traps',pincers,frameOfLimb,trapColor,pairs(2,0))

  const dew=leaf(s,path)
  prey(s)
  orchid(s)

  function tick(t){
    dew(t)
    actor.pose(t)
    const fly=s.uniforms.uMidge.value,kick=bell((t-s.hit-.041)*9.83)
    s.group.visible=t>.046&&t<s.duration-.046
    s.picture.contact[0]=fly.x
    s.picture.contact[1]=fly.y
    s.picture.contact[2]=fly.z
    s.light.intensity=.74+kick*1.07
    s.light.distance=3.12
    s.picture.hush*=.22
    s.picture.shaft=.044*kick
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
