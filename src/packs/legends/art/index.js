import * as T from 'three'
import {lcg} from '../../../core/rng.js'
import {Batch,rewind} from './mesh.js'
import {dye} from './shader.js'
import {fire,ice} from './elements.js'
import {fox,thread,moon} from './spirits.js'
import {dragon,koi} from './creatures.js'
import {quake,star} from './earth.js'

const poses=[fire,ice,fox,thread,moon,dragon,quake,star,koi]
// Vertex budgets for maximum detail and 2x secondary particles.
const surfaces=[5120,7168,4352,7424,4608,8704,5120,3840,7680]
const lights=[5632,3584,3584,3840,3840,2816,3328,4608,3584]
const clouds=[1216,224,0,0,160,160,320,352,160]

export function legends(group,r){
  const variant=r.variant??0
  const pose=poses[variant]
  const detail=[1,.79,.60,.39][Math.max(r.quality==='eco'?2:0,r.lod|0)]
  const density=T.MathUtils.clamp(r.density??1,.06,2)
  const {solid,glow,vapor,phase}=dye(r,clouds[variant],pose===fire?'fire':pose===moon?'moon':null)
  const body=new Batch(group,solid,surfaces[variant],detail,'Legend • surface')
  const light=new Batch(group,glow,lights[variant],detail,'Legend • light')
  const mist=vapor?new Batch(group,vapor,clouds[variant],detail,'Legend • atmosphere'):null
  if(mist)mist.mesh.renderOrder=10
  const rng=lcg(r.seed??r.id??1)
  const stream=Float32Array.from({length:1024},rng)
  const wind=new T.Vector3()
  const frame={body,light,mist,wind,detail,random:i=>stream[i&1023],
    count:n=>Math.round(density*n),turb:T.MathUtils.clamp(r.turbulence??1,0,2)}
  const duration=r.duration||3
  let previous=-1,wx=NaN,wz=NaN
  return function tick(seconds,x=0,z=0){
    const t=T.MathUtils.clamp(seconds/duration,0,1)
    if(t===previous&&x===wx&&z===wz)return
    previous=t;wx=x;wz=z
    wind.set(x,0,z).clampLength(0,3)
    phase.value=t
    rewind()
    body.begin();light.begin();mist?.begin()
    if(t>0&&t<1)pose(frame,t)
    body.end();light.end();mist?.end()
  }
}
