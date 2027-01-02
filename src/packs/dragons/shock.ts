import {Vector3} from 'three'
import {createPressure} from '../../core/matter/pressure.js'
import {STORM,held} from './timing.js'

// The air that the dragon presses: a wave runs out where it throws its wings
// open against its own fall, where its breath tears the ground open, where the
// ball goes off, where it lands and where it roars. A thin shell of it shines,
// and the picture behind it bends, see `ripple` of the film.
const {opens,spits,widens,spent,slams,roars,leaps}=STORM
export const STOPS=opens+.16
// [second, metres of the shell, its power, seconds, metres a second of the bend, how strong it is, height]
const waves=[[STOPS,24,.3,.7,40,.056],[spits+.07,17,.22,.5,34,.040,.8],[widens+.02,20,.18,.6,38,.030,1],[spent+.03,31,.24,.7,46,.022,2],[slams,24,0,.6,36,.046,.8],[roars+.06,24,0,.9,30,.026],[leaps+.16,13,.6,.6,22,.018,1]]
export function stormShock(group,{uniforms,detail,flight}){
  const at=waves.map(([t,,,,,,y])=>y===undefined?flight.place(t,new Vector3()):new Vector3(0,y,t===slams?.4:1.5))
  // Out of its throat, not out of its belly.
  at[5].set(0,4.6,3.2)
  const press=createPressure(group,{uniforms,detail,waves:waves.map(([t,size,power,lasts])=>({at:t,size,power,lasts})),look:{pale:'vec3(.13,.17,.21)',tone:'mix(body,vec3(.86,.95,1.),.6)',shine:.85}})
  // What the film has to bend now, in metres of the dragon.
  return T=>{
    press(T,(i,place)=>place.copy(at[i]))
    const i=waves.findLastIndex(w=>w[4]&&T>=w[0])
    if(i<0)return null
    const [from,,,,fast,power]=waves[i],age=T-from
    // A ring as narrow as the dragon would wrap it into a ball of glass: it bends
    // the picture only once it stands clear of the body.
    const radius=1.2+fast*(1-Math.exp(-age*1.5))/1.5
    return {at:at[i].toArray(),radius,power:1.35*power*held((radius-3.2)/6)*Math.exp(-age*3.4)}
  }
}
