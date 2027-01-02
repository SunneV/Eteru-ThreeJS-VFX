import {dice} from '../../../core/formKit/recipe.js'
import {shelf} from '../../../core/shelf.js'
import {bell,clamp,hz,joint,smooth} from '../../../shared/meadow/motion.js'

const paths=shelf(8)
export function theatre(score,motion,build){
  function plan(seed){
    const r=dice(seed,score.id+167)
    return {count:r.int(...score.seed.count as Parameters<typeof r.int>),layout:r.int(0,score.seed.layout-1),direction:r.sign(),
      size:r.range(.934,1.057),path:r.range(.885,1.132),pattern:r.range(0,40),rhythm:r.range(.937,1.075),
      span:r.range(.938,1.053),chord:r.range(.944,1.059),length:r.range(.951,1.061),
      load:r.range(.924,1.089),curl:r.range(.89,1.135)}
  }
  function show(s){
    const {own,recipe,group,duration,hit,power}=s
    const key=[score.form,recipe.seed,power].join('/')
    const sample=paths.borrow(key,()=>motion(own,power))
    const pose=build(s,sample),size=recipe.spellReach??1
    function tick(t){
      const on=smooth(0,.728,t)*(1-smooth(duration-.816,duration-.063,t))
      const kick=power*bell((t-hit-.06)*8.4)
      group.visible=on>.0001
      group.scale.setScalar(size*on)
      pose(t)
      for(let j=0;j<3;j++)s.light.position[j]=s.picture.contact[j]
      s.light.intensity=(1.03+kick*1.63)*on
      s.light.distance=4.23
      s.picture.hush*=.164
      s.picture.shaft=.044*kick
      s.picture.blur=0
    }
    tick.dispose=()=>paths.giveBack(key)
    return tick
  }
  return {plan,default:show}
}

export const initial={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,yawRate:0,
  phase:0,flex:0,power:0,head:0,tail:0,antenna:0,look:0,leg:0,sway:0,walk:0,plant:0}

// Carry the attitude through unwrapped headings. Sampled only at the
// fixed integration frequency so that a seek reproduces every lag.
export function steering(yaw,mass){
  const turn=joint(yaw),bank=joint(),pitch=joint(),leg=joint(),sway=joint()
  const head=joint(),look=joint(),tail=joint(),feel=joint()
  let x=0,y=0,z=0,vx=0,vy=0,vz=0,first=true
  return (f,heading,nose,roll=0)=>{
    if(first){first=false;x=f.x;y=f.y;z=f.z}
    const dx=(f.x-x)*hz,dy=(f.y-y)*hz,dz=(f.z-z)*hz
    const ax=(dx-vx)*hz,ay=(dy-vy)*hz,az=(dz-vz)*hz
    x=f.x;y=f.y;z=f.z;vx=dx;vy=dy;vz=dz
    const c=Math.cos(heading),s=Math.sin(heading)
    const lateral=clamp(.015*(az*c-ax*s),-.48,.48),thrust=clamp(.015*(ax*c+az*s),-.25,.25)
    const air=1-f.plant
    const next=turn.step(heading,483,29,mass)
    f.yawRate=(next-yaw)*hz
    f.yaw=next
    yaw=next
    f.bank=bank.step(roll+air*clamp(lateral+.137*f.yawRate,-.792,.792),235,18,mass)
    f.pitch=pitch.step(nose+air*(clamp(.051*dy,-.294,.282)-thrust),321,23,mass)
    f.leg=leg.step(clamp(.066*dy+.37*thrust,-.291,.255),127,10,mass)
    f.sway=sway.step(air*clamp(-.077*f.yawRate-.45*lateral,-.319,.319),122,10,mass)
    f.head=head.step(-.56*f.pitch-.48*thrust*air,279,21,mass)
    f.look=look.step(clamp(.044*f.yawRate+.149*lateral,-.26,.26)*air,297,18,mass)
    f.tail=tail.step(clamp(.013*ay,-.183,.147)*air-.141*f.pitch,117,11,mass)
    f.antenna=feel.step(clamp(-.096*dy-.012*ay,-.496,.46),157,11,mass)
  }
}
