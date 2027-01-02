import {rig,articulate} from '../rig.js'
import {body} from './body.js'
import {wings} from './wings.js'
import {siphon,tube} from './siphon.js'
import {flowers} from './petunia.js'
import {wake} from './wake.js'

export {motion} from './motion.js'
const hip=[.157,.013,-.156],length=[.196,.244,.268]
function folded(i,f,bones,back,bend,axis){
  const row=i>>1,side=i%2?1:-1,k=i*5
  const spread=f.feed+.293*f.draw
  bones[k].set(hip[row],-.208,.119*side)
  bones[k+4].set(.194-.411*row+.112*spread-.142*f.leg,
    -.428-.063*row-.052*spread-.08*f.leg,side*(.164+.096*row)+.12*f.sway)
  articulate(bones,k,row,side,length[row],bend,axis)
}

export function actor(p,sample){
  const skin=rig(p,sample,folded)
  const reach=siphon(p,skin.uniforms)
  function pose(t){
    const f=skin.pose(t)
    reach(f)
    return f
  }
  return {uniforms:skin.uniforms,pose}
}

export function build(s,sample){
  const {uniforms,pose}=actor(s.own,sample)
  Object.assign(s.uniforms,uniforms)
  body(s)
  wings(s)
  tube(s)
  flowers(s)
  wake(s,pose)
  return t=>{
    const f=pose(t),target=uniforms.uFlower.value[Number(t>5.46)]
    const mix=f.draw
    s.picture.contact[0]=f.x*s.own.direction*(1-mix)+target.x*mix
    s.picture.contact[1]=f.y*(1-mix)+target.y*mix
    s.picture.contact[2]=f.z*(1-mix)+target.z*mix
  }
}
