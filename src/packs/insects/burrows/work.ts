import {Vector3,Vector4} from 'three'
import {dice} from '../../../core/formKit/recipe.js'
import {shelf} from '../../../core/shelf.js'
import {smooth,bell} from '../../../shared/meadow/motion.js'
import {skeleton,solve} from '../armature.js'
import {contacts} from '../contact.js'

export function variation(score,traits){
  return seed=>{
    const r=dice(seed,score.id*3+41)
    return {count:r.int(...score.seed.count as Parameters<typeof r.int>),layout:r.int(0,score.seed.layout-1),direction:r.sign(),
      size:r.range(.93,1.049),pattern:r.range(0,36),path:r.range(.925,1.085),rhythm:r.range(.92,1.087),
      load:r.range(.86,1.109),...traits(r)}
  }
}

export function rig<K extends string>(s,legs,names:readonly K[]){
  const skin=skeleton(s.own.direction),stamp=contacts(skin.uniforms),cells={} as Record<K,Vector4>
  for(const name of names)skin.uniforms[name]={value:cells[name]=new Vector4()}
  Object.assign(s.uniforms,skin.uniforms)
  function pose(f){
    skin.pose(f,legs)
    stamp()
  }
  return {...skin,...cells,pose}
}

// Feet are targets on the support. Bring each into the anatomical frame
// once, before solving the two rigid links and the rolling tarsus.
export function footTarget(){
  const target=new Vector3()
  return (f,back,toe,x,y,z,grip=1)=>{
    target.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/f.scale)
    // A planted foot must be bit-identical after scrubbing. Interpolating
    // at 1 still rounds against the coordinates left by the previous frame.
    if(grip===1)toe.copy(target)
    else toe.lerp(target,grip)
  }
}

export function knee(bones,i,bend,axis,femur,tibia,offset,roll){
  const hip=bones[i],joint=bones[i+1],heel=bones[i+2],pad=bones[i+3],toe=bones[i+4]
  const side=i%2?1:-1
  heel.set(toe.x+offset+.064*roll,toe.y+.094+.045*Math.abs(roll),toe.z-.045*side)
  solve(hip,joint,heel,bend,axis,femur,tibia)
  pad.copy(heel).lerp(toe,.57)
  pad.z+=side*.025
  pad.y+=.018*roll
}

const paths=shelf(12)
export function stage(track,build){
  return s=>{
    const key=s.record.form+'/'+s.recipe.seed+'/'+s.power
    const sample=paths.borrow(key,()=>track(s.own,s.power)),pose=build(s,sample)
    const f:{t?:number}={},reach=s.recipe.spellReach??1
    function tick(t){
      sample(t,f)
      f.t=t
      const a=smooth(.018,.73,t)*(1-smooth(s.duration-.78,s.duration-.065,t))
      const accent=bell((t-s.hit-.054)*9)
      s.group.visible=a>.001
      s.group.scale.setScalar(reach*a)
      s.group.rotation.z=(1-a)*-.225*s.own.direction
      s.picture.hush*=.124
      s.picture.shaft=.043*accent
      s.picture.blur=0
      s.light.intensity=(.756+1.174*accent)*a
      s.light.distance=4
      pose(f,s.picture.contact)
      for(let i=0;i<3;i++)s.light.position[i]=s.picture.contact[i]
      s.light.position[1]+=.14
    }
    tick.dispose=()=>paths.giveBack(key)
    return tick
  }
}
