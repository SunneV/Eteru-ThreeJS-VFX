import * as T from 'three'
import {createAngelImpact} from './angelImpact.js'
import {createAngelHalos} from './angelHalos.js'
import {bindAngelWings} from './angelWings.js'
import {angelPose,angelDivePoint} from './angelMotion.js'
import {actorAt} from './cast.js'
import {sat,smooth,stream} from './plan.js'
import {seal} from './surfaces.js'

const up=new T.Vector3(0,1,0)
const PI=Math.PI
const phase=(t,a,b)=>smooth((t-a)/Math.max(.00001,b-a))
const gain={quick:.62,normal:.81,heavy:1,ultimate:1.28}

// Preserve the positional constructor for existing integrations.
export function createAngelStrike(group,colors,config,plan,cast,emit,light){
  return bindAngelStrike({group,colors,c:config,plan,cast,emit,light})
}

export function bindAngelStrike({group,colors,c:config,plan,cast,emit,light}){
  const options={wings:true,wingSpan:1,wingMotion:config.wingMotion,wingPitch:config.wingPitch,
    impactFx:true,hostVisible:true,halos:true}
  const wings=bindAngelWings(group,colors,config.compact,options)
  const impact=createAngelImpact(group,colors,config.compact)
  const rings=createAngelHalos(group,colors,config.compact)
  const floor=seal(group,colors,1,'takeoff-seal')
  const halo=seal(group,colors,0,'head-halo')
  const power=gain[config.power]
  const p=new T.Vector3(),v=new T.Vector3(),n=new T.Vector3()
  const trails=plan.beats.map(beat=>{
    const random=stream(config.seed,beat.i+722)
    return Array.from({length:config.compact?36:96},(_,i)=>({
      radius:.5+random()*1.23,angle:i*2.39996+random()*.23,
      delay:.58*random(),life:1.1+random()*.78
    }))
  })
  let post={}
  function update(t,b,e,enabled){
    const a=b.angel,back=cast.hero.backFrame(),age=t-e.contact
    const blocked=!!(e.groupWard||e.barrier||e.defense==='guard'||e.defense==='ward')
    const missed=e.defense==='evade'
    const state=wings.update(t,b,back,config.power)
    for(const root of wings.roots)root.visible&&=enabled&&options.wings
    if(!options.hostVisible)cast.hero.rig.group.visible=false
    const amount=enabled&&options.impactFx?power*(blocked?.51:missed?.16:1):0
    impact.update(amount?age:-20,e.end,config.power,blocked,missed)
    rings(t,a,e.end,power,enabled&&options.impactFx&&options.halos&&!missed&&!blocked)
    if(enabled&&options.impactFx&&options.halos&&!missed&&!blocked&&age>0&&age<a.flight*1.6){
      const front=age/a.flight*9.8
      for(let i=0;i<(config.compact?16:37);i++){
        const ratio=(i*.618034)%1,h=front-ratio*5.2
        if(h<=0||h>=10.8)continue
        const angle=i*2.4+h*.38,r=(.17+.11*h)*(.75+.31*Math.sin(i*9.7))
        p.set(e.end.x+r*Math.cos(angle),h,e.end.z+r*Math.sin(angle))
        v.set(-.38*r*Math.sin(angle),1,.38*r*Math.cos(angle)).normalize()
        emit(p,v,.016+.018*ratio,.41+.64*ratio,colors[i%3===0?3:2],1.3*(1-ratio)*power)
      }
    }
    const {open,rise,hang,dive,fold,fade}=state
    const energized=enabled?smooth(open*1.9)*fade:0
    const stroke=Math.sin(Math.PI*rise)
    const intensity=energized*(1-fold*.74)
    const lift=smooth(open)*(1-phase(t,a.lift,a.lift+.38))
    p.fromArray(a.takeoff);p.y=.042
    floor(p,up,1.3*(.5+.66*open+rise)*power,enabled?lift*.68:0,t*.32)
    cast.hero.point('head',p)
    n.set(0,.95,.32).applyQuaternion(back.quaternion).normalize()
    p.addScaledVector(n,.42)
    halo(p,n,.47*power,intensity*.67,t*.47)
    p.copy(back.center).addScaledVector(n,.96)
    light(p,.12*intensity+.26*stroke,config.colors[2],2.8)
    if(!missed&&age>=0&&age<.75)light(e.end,amount*12*Math.exp(-age*8),config.colors[2],8)
    // Sparks inherit the takeoff socket, then spiral under their own inertia.
    const trail=trails[b.i]
    for(let i=0;enabled&&i<trail.length;i++){
      const {radius,angle,delay,life}=trail[i]
      const u=sat((t-b.ready-delay)/life)
      if(u<=0||u>=1)continue
      const twist=angle+u*1.9,x=Math.cos(twist),z=Math.sin(twist)
      p.set(a.takeoff[0]+radius*x,.1+u*u*4.7,a.takeoff[2]+radius*z)
      v.set(-.32*z,1,.32*x)
      emit(p,v,.009,.038+u*.14,colors[i%5===0?3:2],Math.sin(u*PI)*power)
    }
    // A ribbon of gold outlines the actual descending curve, even on a seek.
    if(enabled&&t>b.release&&age<.24){
      for(let i=0;i<(config.compact?16:36);i++){
        const stamp=t-i*.0068
        if(stamp<b.release||stamp>e.contact)continue
        angelDivePoint(b,stamp,p)
        angelDivePoint(b,stamp+.005,v).sub(p).normalize()
        p.y+=1.02
        emit(p,v,.042*(1-i/40),.28,colors[2],1.3*(1-i/40)*power)
      }
    }
    const hit=age<0?0:Math.exp(-age*13)*amount
    post={whiteout:hit*.23,bloomSpike:hit*.42,impact:hit*.54,
      rush:hit*.53+.16*fold*dive,blur:hit*.33,contact:e.end.toArray()}
  }
  const aim=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3()
  function camera(t,framing,aspect){
    const b=actorAt(plan,t),a=b.angel
    const age=t-a.contact
    const dive=phase(t,b.release,a.contact),ascend=phase(t,a.lift,a.hover)
    const widen=phase(t,b.start,b.ready+.17)
    const orbit=phase(t,a.lift-.05,b.release+.03)
    const follow=phase(t,b.release-.035,a.contact+.04)
    const settle=phase(t,a.contact+.03,b.end)
    const scale=1/Math.max(.38,Math.min(framing.height*1.24,aspect*framing.width*.76,1))
    if(framing.mode!=='cinema'){
      const middle=aim.fromArray(a.takeoff).lerp(target.fromArray(b.target),.48)
      middle.y=a.height*.45+1
      return {eye:[middle.x-5*scale,middle.y+3*scale,middle.z+(a.height+9)*scale],aim:middle.toArray(),fov:48,roll:0}
    }
    // Start near the shoulder line, orbit through three quarters and give
    // the dive room to cross the frame before the hard contact.
    const hit=plan.events[b.i]
    const defense=hit?.defense
    const ringsOn=options.impactFx&&options.halos&&!hit?.groupWard&&!hit?.barrier&&
      defense!=='guard'&&defense!=='evade'&&defense!=='ward'
    const reveal=ringsOn?phase(age,0,a.flight*1.05)*(1-phase(age,a.flight*1.52,a.flight*2.72)):0
    const theta=b.yaw+PI-.085-orbit*.48-1.81*follow-.18*settle
    const turn=Math.sin(PI*ascend)
    const air=phase(t,a.lift,a.hover)*(1-dive)
    const extra=Math.max(0,options.wingSpan-1)*7*widen
    const radius=scale*(7.2+widen*(1.7+1.7*power)+extra+air*2.15+turn*1.1+3.4*Math.sin(PI*follow)-.23*dive+3.3*settle+reveal*(6.4-power))
    aim.fromArray(angelPose(b,t).p)
    aim.y+=1.24+.42*widen+.23*ascend-.44*turn
    target.fromArray(b.target)
    const cross=phase(t,b.release-.14,b.release+.14)
    aim.lerp(target,.13*cross+.34*dive)
    aim.lerp(target.setY(5.04),reveal)
    aim.y+=.32*settle
    eye.copy(aim).add(target.set(Math.sin(theta)*radius,
      radius*(.15-.22*orbit+.37*follow+.075*settle+.12*reveal),Math.cos(theta)*radius))
    const jolt=age>=0?Math.exp(-age*5.2)*power:0
    eye.y+=.19*jolt*Math.cos(age*70)
    eye.z+=.14*jolt*Math.sin(age*87)
    return {eye:eye.toArray(),aim:aim.toArray(),fov:44+4*widen+4*turn-6*jolt+1.8*settle,
      roll:2*orbit-3*follow+settle+3*jolt*Math.sin(age*39)}
  }
  return {roots:wings.roots,update,camera,post:()=>post,setOptions(next){Object.assign(options,next)},dispose(){impact.dispose()}}
}
