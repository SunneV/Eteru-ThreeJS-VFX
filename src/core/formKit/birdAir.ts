import {Group} from 'three'
import {cloudDeck} from '../matter/cloudDeck.js'
import {dustWave} from '../matter/dustWave.js'
import {valleyHaze} from '../matter/haze.js'
import {createPressure} from '../matter/pressure.js'
import {BIRD,eased,held} from './birdPath.js'

// The air of the valley the phoenix flies in: haze that tells how far away it
// is, a heavy deck of cloud it shoots up into, the ring of air that runs on when
// it stops dead and tears that deck open, and the dust its strokes and its blow
// drive over the ground. All of it is lit by the bird, then by the sun, then by
// the blow, and dark where none of them reaches.
const {take,rises,opens,climbs,stops,bursts,leaves,hits}=BIRD
const fire='mix(body,glow,.42)*vec3(1.,.70,.44)'
const deck={low:[-112,20,-122],high:[112,64,28],floor:30,tone:'mix(body,glow,.36)*vec3(1.,.66,.40)',dark:'vec3(.0105,.0100,.0125)',pale:'vec3(.066,.068,.086)',far:210}
const haze={tone:fire,near:'vec3(.026,.026,.032)',away:'vec3(.066,.068,.084)',dense:.019,shine:.032}
const dust={tone:fire,dark:'vec3(.0120,.0098,.0090)',pale:'vec3(.070,.058,.052)',shine:.085,ends:'vec3(1.,1.,1.)',burn:2.6,wet:false,fine:1.9,dense:.8,tall:.6}
const air={pale:'vec3(.16,.14,.15)',tone:'mix(body,vec3(1.,.93,.86),.62)',shine:1}
const waves=[
  {at:climbs-.02,size:12,power:.7,lasts:.7},{at:stops-.01,size:26,power:1.2,lasts:1},{at:hits,size:34,power:.7,lasts:.7}
]
const blown=age=>age<0?0:held(age/.04)*Math.exp(-Math.max(0,age-.04)*1.7)
export function birdAir(parent,{roll,uniforms,detail,summit,prey}){
  const group=new Group()
  group.name='Layer';parent.add(group)
  const own={...uniforms,uFlash:{value:[0,6,0,0]},uT:{value:0}},flash=own.uFlash.value
  valleyHaze(group,{uniforms:own,look:haze})
  const {hole,seen}=cloudDeck(group,{uniforms:own,detail,look:deck})
  const wave=dustWave(group,{roll,uniforms:own,detail,take,blows:[[climbs-.02,.36,13],[hits+.01,1.2,21]],look:dust})
  const press=createPressure(group,{uniforms:own,detail,waves,look:air})
  const place=(i,at)=>i===0?at.set(0,.6,0):i===2?at.copy(prey).setY(prey.y+.8):at.copy(summit).setY(summit.y+1)
  // T: second of the take, bird: where it is.
  return (T,bird)=>{
    own.uT.value=T
    const age=T-hits,alive=eased(rises,opens+.3,T)*(age<0?1:0),burst=blown(T-bursts),sun=eased(bursts,bursts+.3,T)*(1-eased(leaves+.3,hits-.3,T)),b=blown(age)
    const lit=[[bird.x,bird.y,bird.z,(1.5+1.9*Math.exp(-(((T-opens-.2)/.35)**2))+1.5*eased(leaves+.4,hits-.1,T))*alive*(1-sun)],[summit.x,summit.y+4,summit.z-20,(3.4+7*burst)*sun],[prey.x,prey.y+4,prey.z,12*b+.6*Math.exp(-Math.max(0,age)*.6)*held(age*20)]]
    const all=lit.reduce((n,l)=>n+l[3],0)||1
    for(let k=0;k<3;k++)flash[k]=lit.reduce((n,l)=>n+l[k]*l[3],0)/all
    flash[3]=all===1&&!lit.some(l=>l[3])?0:all
    // The ring tears the deck open, slowly it closes again.
    const open=T<stops?0:43*(1-Math.exp(-(T-stops)*3.1))*(1-.45*eased(hits+.6,take,T))
    hole.splice(0,4,summit.x,summit.y+5,summit.z-15,open)
    // No cloud before the bird, and none before the sun.
    const up=eased(bursts-.1,bursts+.3,T)*(1-eased(hits-.5,hits-.1,T))
    seen.splice(0,4,bird.x+(summit.x-bird.x)*up,bird.y+(summit.y+4-bird.y)*up,bird.z+(summit.z-27-bird.z)*up,T<hits?1:0)
    wave(T);press(T,place)
  }
}
