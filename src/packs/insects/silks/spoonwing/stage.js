import {Vector4} from 'three'
import {contacts} from '../../contact.js'
import {rig,walker} from '../rig.js'
import {bed,landing,lift} from './score.js'
import {motion,surfaceY,first,stride} from './motion.js'
import {body} from './body.js'
import {streamers,ribbons} from './trails.js'
import {wings} from './wings.js'
import {umbel} from './umbel.js'
import {pollen} from './pollen.js'

export {motion}
const stance={land:landing,lift,width:.074,height:-.073,hip:[.164,.016,-.116],step:stride,
  offset:first,spread:[.293,.421,.368],reach:[.456,.013,-.509],leg:[.262,.273,.337]}
function suspended(toe,f,row,side){
  toe.set(.254-.413*row-.139*f.leg,-.383-.078*row-.083*f.leg,side*(.136+.08*row)+.171*f.sway)
}

export function actor(p,sample){
  const skin=rig(p,sample,walker(p,stance,surfaceY,suspended))
  const {uniforms}=skin,stamp=contacts(uniforms)
  const trail=streamers(p,sample,uniforms)
  uniforms.uBed={value:new Vector4()}
  return {uniforms,pose(t){
    const f=skin.pose(t)
    stamp()
    trail(f)
    // Clip the downstroke smoothly above the flower tips, including the
    // extra height of a tilted crown. The shader adds each side's roll.
    const height=f.y-bed-f.stem-.072-1.42*Math.hypot(f.slopeX,f.slopeZ)
    const arc=Math.asin(Math.min(.982,Math.max(0,height)/(2.067*p.span*f.scale)))
    uniforms.uBed.value.set(f.stem,f.slopeX,f.slopeZ,.046-arc)
    return f
  }}
}

export function build(s,sample){
  const {uniforms,pose}=actor(s.own,sample)
  Object.assign(s.uniforms,uniforms)
  body(s)
  ribbons(s)
  wings(s)
  pollen(s,umbel(s),sample)
  return t=>{
    const f=pose(t)
    s.picture.contact[0]=f.x*s.own.direction
    s.picture.contact[1]=f.y-.39*f.plant*f.scale
    s.picture.contact[2]=f.z
  }
}
