import {Vector3} from 'three'
import {dragonAt} from './flights.js'
import {DUEL,dark,eased,held} from './score.js'
import {eyeAt} from './shots.js'
import {MOON} from './moon.js'

// The heart of the storm: a light in the deck of cloud that never goes out while
// the dragon is there. It stands behind it as the lens sees it, so what is black
// flies before a bright cloud and its wings let the light through. Over the
// clouds it is the moon that does so.
const {dragon,above,last}=DUEL,FAR=78,HIGH=75,eye=new Vector3(),from=new Vector3(),moon=new Vector3()
export function heartAt(T,out){
  dragonAt(T,from);eye.fromArray(eyeAt(T))
  const x=from.x-eye.x,z=from.z-eye.z,l=Math.hypot(x,z)||1
  out.set(from.x+x/l*FAR,HIGH,from.z+z/l*FAR)
  const up=eased(above-.2,above+.2,T)
  if(up>0)out.lerp(moon.fromArray(MOON).sub(from).setLength(FAR).add(from),up)
  return held((1-.42*up)*eased(dragon+.7,dragon+2.2,T)*(1-eased(last-.3,last,T))*(1-.8*dark(T))*(.84+.16*Math.sin(T*1.7)+.08*Math.sin(T*4.3)))
}
