import {classes} from '../combat/space/classes.js'
import {clamp,wrap} from './tactics.js'

// Intercept drifting obstacles on the intended course. Retain the chosen
// side through the turn so the helm cannot alternate between two tangents.
export function skirtRocks(unit,course,rocks){
  const [bow,rise,beam]=classes[unit.key].radii
  const reach=Math.max(bow,beam),speed=Math.max(unit.velocity,unit.spec.speed*unit.throttle)
  const look=reach+2+speed*2.7
  const fx=Math.cos(course),fz=Math.sin(course)
  let obstacle,angle,hand,closest=Infinity
  for(const rock of rocks){
    if(!rock.hp)continue
    const r=rock.radius,y=Math.abs(unit.y-(rock.y??0))
    if(y>=rise+r)continue
    let x=rock.x-unit.x,z=rock.z-unit.z
    if(x*x+z*z>(look+r)*(look+r))continue
    const forward=fx*x+fz*z
    if(forward<=0)continue
    const lead=Math.min(3,forward/Math.max(.7,speed))
    x+=(rock.vx??0)*lead
    z+=(rock.vz??0)*lead
    const across=fx*z-fz*x
    // Let a crossing obstacle keep moving while the stern clears it.
    const drift=Math.max(0,-Math.sign(across)*(fx*(rock.vz??0)-fz*(rock.vx??0)))
    const margin=.55+drift*Math.min(3.5,reach/Math.max(.7,speed))
    const width=(beam+r)*Math.sqrt(1-(y/(rise+r))**2)+margin
    const keep=unit.detour&&unit.detour.rock===rock.id
    if(Math.abs(across)>width+(keep?.3:0))continue
    const range=Math.hypot(x,z)
    const remaining=range-reach-r
    if(remaining>=closest)continue
    obstacle=rock
    closest=remaining
    hand=keep?unit.detour.hand:Math.abs(across)>.05?-Math.sign(across):(unit.id%2?1:-1)
    const tangent=Math.asin(Math.min(1,width/Math.max(.01,range)))
    angle=Math.atan2(z,x)+hand*(tangent+.08)
  }
  if(!obstacle){
    unit.detour=null
    return course
  }
  if(!unit.detour||unit.detour.rock!==obstacle.id)unit.detour={rock:obstacle.id,hand}
  const turn=Math.abs(wrap(angle-unit.heading))
  const brake=clamp(closest/(speed*1.25+.5),.05,1)
  // During a slow firing run, hold the firing arc and let a small
  // crossing stone pass. Matching its drift would drag us out of range.
  if(unit.throttle<.39&&obstacle.radius<beam*.4&&Math.hypot(obstacle.vx??0,obstacle.vz??0)>.18){
    unit.throttle=0
    return course
  }
  unit.throttle*=1-clamp(turn*1.45,0,1)*(1-brake)
  return angle
}
