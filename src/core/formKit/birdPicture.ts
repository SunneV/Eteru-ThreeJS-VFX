import {BIRD,eased,held} from './birdPath.js'

// What the place does while the phoenix is there. The bird lights it, it grows
// dark before the sun bursts and before the blow, the sun lights the mountains
// up and stands in the air between the feathers, the blow does it once more.
const {take,lands,rises,opens,climbs,stops,bursts,leaves,hits,reborn}=BIRD
const mixed=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
// The sun hangs behind the summit as the camera of the take sees it.
const sunOf=summit=>[summit.x,summit.y+4.4,summit.z-27]
const blown=age=>age<0?0:held(age/.05)*Math.exp(-Math.max(0,age-.05)*1.9)

export function phoenixLight(T,bird,summit,prey){
  if(T<lands)return {position:[0,.8,0],intensity:5*eased(0,lands,T),distance:9}
  const age=T-hits
  if(age>=0){
    const b=blown(age),ends=1-eased(take-1,take,T)
    return {position:[prey.x,prey.y+1.6+2.4*b,prey.z],intensity:(620*b+13*Math.exp(-age*.5)+5*eased(reborn-hits,reborn-hits+1,age))*ends,distance:18+240*b}
  }
  const grown=eased(rises,opens+.4,T),flash=Math.exp(-(((T-opens-.2)/.3)**2))
  const near={position:[bird.x,bird.y,bird.z],intensity:14+22*grown+60*flash,distance:12+10*grown+16*flash}
  // It burns lower while the sky holds its breath, then the sun takes over.
  const sun=eased(bursts,bursts+.35,T)*(1-eased(leaves+.35,hits-.25,T)),burst=Math.exp(-(((T-bursts-.12)/.2)**2))
  return {position:mixed(near.position,sunOf(summit),sun),intensity:near.intensity*(1-sun)+(120+230*burst)*sun,distance:near.distance+(300-near.distance)*sun}
}

// What the pressed air does to the picture: once under the first stroke, once
// where it stops dead, once from the blow. [second, metres a second, how strong]
function rippleOf(T,summit,prey){
  const own=([[climbs,26,.018,[0,.8,0]],[stops,40,.046,[summit.x,summit.y+1,summit.z]],[hits,52,.050,[prey.x,prey.y+1,prey.z]]] as const).findLast(([at])=>T>=at)
  if(!own)return null
  const [at,fast,power,place]=own,age=T-at
  return {at:place,radius:1.5+fast*(1-Math.exp(-age*1.5))/1.5,power:power*held(age/.03)*Math.exp(-age*3.4)}
}
export function phoenixPicture(T,summit,prey){
  const age=T-hits
  const early=.34*eased(.3,1.5,T)*(1-eased(opens-.1,opens+.15,T)),climb=.72*eased(climbs+.5,bursts-.15,T)*(1-eased(bursts,bursts+.16,T))
  const dive=.8*eased(leaves+.2,hits-.35,T)*(1-eased(hits,hits+.05,T)),after=age>0?.22*eased(.25,.9,age)*(1-eased(1.7,3.2,age)):0
  const sun=eased(bursts,bursts+.5,T)*(1-eased(leaves+.2,leaves+1.1,T)),blow=age<0?0:held(age/.04)*Math.exp(-age*2.6)
  // The flash blinds: for a moment everything is white, then the eye has
  // closed and only slowly sees the place again.
  const stop=T-bursts,blind=b=>b<0?1:1+.75*Math.exp(-((b/.05)**2))-.34*eased(.05,.22,b)*(1-eased(.35,1.25,b))
  return {ripple:rippleOf(T,summit,prey),exposureBoost:blind(age)*(1+(blind(stop)-1)*.6),bloomSpike:.5*Math.exp(-((age/.09)**2)),hush:Math.max(early,climb,dive,after),shaft:.10*sun+.66*blow,contact:age<0?sunOf(summit):[prey.x,prey.y+1.8,prey.z],blur:.5*blow*Math.exp(-age*4)}
}
