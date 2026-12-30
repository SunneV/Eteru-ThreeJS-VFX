import {Vector3} from 'three'
import {CYCLE} from './species.js'

// Follow the pointer as one broad, damped contact. Separate filters for
// position and strength avoid a kick when the ray changes depth or leaves
// a gap in the foliage. No mouse-event velocity is added to the wind.
export function createHover({height,extent},strength,touch,shove){
  const center=new Vector3(),target=new Vector3(),normal=new Vector3(),direction=new Vector3()
  const scale=Math.min(height,extent[0]*2.8)
  const radius=Math.min(.29*height,.52*extent[0])
  let previous=null,amount=0,gain=0
  function reset(){
    previous=null
    gain=amount=0
    touch.set(0,0,0,0)
    shove.set(0,0,0,0)
  }
  function follow(time,held){
    const step=previous===null?0:time-previous
    // Treat normal cycle wrap as forward playback, not a change of scene.
    const delta=step<-.95*CYCLE?step+CYCLE:step
    previous=time
    if(delta<0||delta>.35){reset();return}
    const dt=Math.min(.055,delta)
    const chase=1-Math.exp(-dt*13),ease=1-Math.exp(-dt*(held?12:8))
    if(held){
      if(amount===0&&gain===0){
        center.copy(held.point)
        target.copy(held.point)
        direction.copy(held.way)
        normal.copy(held.way)
      }
      target.lerp(held.point,chase)
      direction.lerp(held.way,chase)
    }
    center.lerp(target,chase)
    normal.lerp(direction,chase)
    gain+=((held?1:0)-gain)*ease
    amount+=(gain-amount)*ease
    if(!held&&amount<.00005){reset();return}
    touch.set(center.x,center.y,center.z,radius)
    const force=Math.min(.065,scale*.011),power=amount*strength
    shove.set(normal.x*force,normal.y*force,normal.z*force,Math.min(.069,scale*.012)).multiplyScalar(power)
  }
  return {follow,reset}
}
