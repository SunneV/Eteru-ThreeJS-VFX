import {Vector3} from 'three'
import {natureOf} from '../strike/natures/index.js'

// How something is hit decides how it gives way. A blade opens a slit, an
// arrow goes through at one point, a fireball leans on it with its whole
// front. In metres: half the length of the slit, radius of the blunt front.
const shapes={
  slash:{half:.7,blunt:0},wave:{half:.62,blunt:.02},special:{half:.8,blunt:0},
  bow:{half:0,blunt:0,pierce:.1},crossbow:{half:0,blunt:0,pierce:.14},volley:{half:0,blunt:0,pierce:.07},
  beam:{half:0,blunt:.1},lightning:{half:0,blunt:.02},orb:{half:0,blunt:.2},meteor:{half:0,blunt:.9}
}
export const shapeOf=c=>shapes[c.type]??shapes.orb
// An eclipse first draws everything in. A shield gives way when it lets go.
export const waitOf=c=>natureOf(c.skin).delay??0

const up=new Vector3(0,1,0)
// Where the edge of the blade or the crest of the wave runs, in the world.
export function edgeOf(e,plan,out=new Vector3()){
  const c=plan.config,b=plan.beats[e.beat],roll=c.type==='wave'?(e.roll??0)*.7:0
  const tilt=(c.type==='wave'&&c.wave==='rift'?Math.PI/2:c.type==='wave'&&c.wave==='cross'?.75:b?.tilt??0)+roll
  if(!e.side)return out.set(1,0,0)
  return out.copy(e.side).multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt)).normalize()
}
