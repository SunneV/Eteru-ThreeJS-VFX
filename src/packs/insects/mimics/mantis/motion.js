import {bell,hz,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {duration,hit} from './score.js'

// x impulse, height, bank and turn of the thorax, tilt of the pronotum,
// angle of coxa, femur, then opening between femur and toothed tibia.
// The lever opens before the body moves. It closes from the tip inwards.
const reach=route([
  [0,-.045,.52,-.07,.23,.872,-1.09,1.08,.385],
  [1,.009,.64,.054,.14,1.06,-.95,1.31,.355],
  [2.78,0,.617,.032,.24,1.104,-1.13,1.4,.285],
  [3.53,.036,.65,-.072,.328,1.027,-.98,1.23,.38],
  [4.23,-.074,.607,.035,.126,1.15,-1.11,1.35,.312],
  [5.26,.034,.661,-.018,.132,1.045,-1.028,1.264,.421],
  [5.96,-.074,.593,.039,.096,1.19,-1.14,1.28,.462],
  [6.18,-.086,.558,.009,.156,1.08,-1.013,1.21,.684],
  [6.296,-.043,.601,.014,.132,.97,-.72,1.107,1.433],
  [6.395,.119,.672,-.014,.112,.622,-.337,.731,1.86],
  [6.443,.23,.679,-.014,.104,.52,-.302,.587,1.352],
  [hit,.271,.646,-.003,.094,.524,-.401,.721,.483],
  [6.583,.211,.61,.012,.09,.667,-.597,.939,.371],
  [6.723,.109,.588,-.057,.154,.881,-.789,1.081,.429],
  [7.03,-.034,.657,-.074,.24,1.151,-1.044,1.244,.394],
  [7.44,.032,.613,.052,.245,1.005,-1.11,1.243,.371],
  [8.52,-.018,.641,-.013,.292,1.024,-1.33,1.29,.418],
  [9.25,.011,.656,.009,.408,.999,-1.411,1.221,.394],
  [10.33,-.007,.609,.056,.373,1.064,-1.435,1.297,.347],
  [11.4,.034,.634,-.029,.251,.997,-1.393,1.212,.372],
  [duration,.026,.594,.021,.109,.919,-1.291,1.173,.412]
])

const target=route([
  [0,.38,.26],[1,.35,.17],[1.81,-.19,.24],[2.45,.117,.18],[2.98,.37,.11],
  [3.21,.431,.213],[3.57,.14,.026],[3.942,-.36,-.151],[4.42,-.297,-.077],
  [4.814,.247,.097],[5.3,.166,.081],[5.76,.324,-.047],[6.24,.032,.15],
  [6.46,-.019,.34],[7.2,-.103,.291],[8.013,.091,.311],
  [9.04,.024,.185],[10.23,.086,.371],[11.004,.137,.24],[duration,-.061,.113]
])

// Bend the broad leaf about its petiole. The feet and the dew read the
// very same surface as the drawn lamina.
export function blade(x,z,sag,twist){
  const u=(x+3.26)/6.64
  return 1.615+.223*Math.sin(3.43*u)-.206*u-.24*u*u+twist*z+
    (sag-.109)*u*u*1.16+.137*(Math.sqrt(.012+z*z)-.109)+.066*z*z
}

export function hunt(p,power){
  const bend=joint(),twist=joint(),tail=joint(),bow=joint(),wait=joint()
  const face=joint(),chin=joint(),arms=joint(),flutter=joint(),bounce=joint()
  const mass=p.load*power,rate=Math.sqrt(mass),keys=[],angles=[],brace=joint()
  const f={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,walk:0,wave:0,tilt:0,stem:0,roll:0,
    turn:0,look:0,tail:0,lift:0,coxa:0,femur:0,claw:0,wind:0,fold:0,flutter:0}
  let wasX=0,last=0
  return track(duration,f,(t,r)=>{
    const air=t*p.rhythm,walk=2*smooth(.694,2.875,t+.08*(p.rhythm-1))
    const offset=t-hit,push=bell((offset+.063)*7.63)
    const tempo=hit+offset*(1+(.081-.081*rate)*bell(offset*.85))
    reach(tempo,keys)
    target(tempo,angles)
    const [x,y,bank,yaw,tilt,coxa,femur,claw]=keys
    const sway=.053*Math.sin(air*3.93+.49)+.034*Math.cos(air*6.92)
    const quiet=smooth(5.14,6.11,t)*(1-smooth(6.7,7.36,t))
    const stride=Math.sin(walk*Math.PI*4),step=Math.sin(walk*Math.PI*2)
    const tension=smooth(6.12,6.435,t)*(1-smooth(6.677,7.096,t))
    const impulse=bell((offset-.028)*23),support=.74+.29*mass
    r.walk=walk
    // The four feet keep their purchase. Load the hind pair first,
    // carry the thorax past the wrists, then recoil against the fore pair.
    const crouch=bell((offset+.329)*7.71)
    const lunge=bell((offset+.036)*13.17)
    const transfer=brace.step(-.103*crouch+.149*lunge-.069*impulse,514,22,rate)
    r.x=-.312+.328*(walk-2)+x/support+.033*step+transfer
    r.z=(.087*p.path*sway*6+.066*step)*(1-.91*quiet)+.023
    r.wave=air
    const travel=x+transfer
    const v=t>0?(travel-wasX)*hz:0
    const a=v-last
    if(t>0){tail.kick(-.369*a);bow.kick(-.593*a);arms.kick(-.29*a)}
    last=v
    wasX=travel
    const force=bend.step((-.092-.033*stride-.279*push+.174*impulse)*mass,112,8.35,.72+.26*mass)
    r.stem=force+.055*Math.sin(2.42*air+.31)
    r.roll=twist.step(-.069*step+.217*bank-.083*impulse-.061*Math.sin(air*3.45),121,8.1,rate)
    const supportY=y+.027*stride-.037*(mass-1)+.019*Math.sin(4.41*air)
    r.y=blade(r.x,r.z,r.stem,r.roll)+p.size*(supportY-.073*crouch+.064*lunge-.031*impulse)
    r.bank=bank+.062*step+r.roll*.3+.079*transfer
    r.pitch=bounce.step(-.036*stride+.064*Math.sin(2.72*air)*(1-quiet)-.093*push,195,14,mass)
    r.yaw=yaw+.039*step+p.sweep*(1-.5*quiet)
    r.tilt=tilt+.031*Math.sin(air*4.01)*(1-quiet)
    r.tail=tail.step(.094*Math.sin(air*2.52)+p.curl+.082*stride-.193*push+.128*crouch,116,8.41,mass)
    r.lift=wait.step(.26*step+.84*push,89,13,rate)
    r.turn=face.step(angles[0],369,25,rate)
    r.look=chin.step(angles[1],346,22,rate)
    r.wind=bow.step(.133*Math.cos(air*3.12)-.146*stride+.187*impulse+p.bow,140,8.17,rate)
    r.coxa=coxa+.044*step
    r.femur=femur+.037*step
    r.claw=claw
    r.fold=arms.step(.075*Math.sin(air*6.571)*(1-quiet)+.11*tension,124,11,rate)
    r.flutter=flutter.step(.036*stride+.177*impulse+.038*Math.cos(air*6),175,9.3,mass)
  })
}
