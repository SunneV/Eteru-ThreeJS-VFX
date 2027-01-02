import {DoubleSide} from 'three'
import {shelf} from '../../../../core/shelf.js'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {faceColor,trunkColor,legColor} from './lacquer.js'
import {trunk,curl,face,watch} from './form.js'
import {legs,feet} from './feet.js'
import {spin} from './motion.js'
import {rig} from './rig.js'
import {gallery} from './loom.js'
import {barkBed} from './bark.js'

export {plan} from './score.js'

const paths=shelf(6)
export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>spin(s.own,s.power)),actor=rig(s.own,path)
  Object.assign(s.uniforms,actor.uniforms)
  function piece(name,geometry,pose,paint,copies?){
    bodies(s.group,{name,geometry,uniforms:s.uniforms,detail:s.detail,
      pose:frame+bodyFrame+pose,paint,side:DoubleSide,copies})
  }
  const pairs=(n,first)=>copiesOf(n,i=>[[first+i,i%2?1:-1,0,0],[0,0,0,0]])
  piece('Gallery · ten segments and cerci',trunk(s.detail),curl,trunkColor)
  piece('Gallery · arched face',face(s.detail),watch,faceColor)
  piece('Gallery · silk combs',legs(s.detail,true),feet,legColor,pairs(2,0))
  piece('Gallery · walking legs',legs(s.detail,false),feet,legColor,pairs(4,2))

  barkBed(s)
  const weave=gallery(s,path)

  function tick(t){
    weave(t)
    actor.pose(t)
    const palm=s.uniforms.uSpinners.value[1]
    s.group.visible=t>.046&&t<s.duration-.046
    palm.toArray(s.picture.contact)
    palm.toArray(s.light.position)
    s.light.intensity=.76
    s.light.distance=2.321
    s.picture.hush*=.141
    s.picture.shaft=0
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
