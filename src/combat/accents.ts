import * as T from 'three'
import {dashProgress,isAngelic,isBlade,isRanged,sat,smooth,stream} from './plan.js'
import {eddy,chargeEnergy} from './volume.js'

const up=new T.Vector3(0,1,0),tau=2*Math.PI
const radial=Array.from({length:44},(_,i)=>[Math.cos(i*2.39996)*.9,Math.sin(i*2.39996)*.83])
const rays=Array.from({length:9},(_,i)=>new T.Vector3(Math.sin(i*2.4),Math.cos(i*2.4),.35*Math.cos(i*4.6)))

// Steps and dashes draw from the same deterministic stream, with one extra
// sample per dash particle. Only the time-varying interpolation runs per frame.
function trailSeeds(c,i){
  const random=stream(c.seed,i+391)
  return Array.from({length:c.compact?24:72},(_,j)=>{
    const x=random(),delay=(.16+.42*x)*random()
    if(c.motion==='dash')random()
    return {x,delay,offset:Math.cos(j*2.39996)*.25}
  })
}

export function createAccents({c,player=undefined,colors,wardColor=undefined,eventsByBeat,portals=undefined,seedCloud=undefined,charge=undefined,ground=undefined,emit,light,streaks=true}){
  const blade=isBlade(c.type),ranged=isRanged(c.type),melee=c.type==='slash'
  const warp=c.motion==='teleport',skip=c.motion==='blink',dash=c.motion==='dash'
  const trails=!streaks||warp||skip||isAngelic(c)?null:eventsByBeat.map((_,i)=>trailSeeds(c,i))
  const chargeSeeds=ranged||isAngelic(c)?null:eventsByBeat.map((_,i)=>
    Float64Array.from({length:c.compact?24:68},stream(c.seed,i+722)))
  const p=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3(),center=new T.Vector3(),normal=new T.Vector3()
  function motion(b,pose,t){
    const u=pose.u,energy=Math.sin(Math.PI*u)
    normal.set(Math.sin(b.yaw),0,Math.cos(b.yaw))
    for(let i=0;i<portals.length;i++){
      const ring=portals[i]
      p.fromArray(i?b.stance:b.from)
      p.y=1
      ring(p,normal,1.34*energy,warp?energy:0,t*(i?3:-3),.65)
    }
    if(u>=1||warp||skip||!streaks)return
    d.fromArray(b.stance).sub(v.fromArray(b.from))
    v.fromArray(b.stance)
    for(const {x,delay,offset} of trails[b.i]){
      if(dash)p.fromArray(b.from).lerp(v,dashProgress(sat(u-x*.23))).addScaledVector(up,.17+x*1.25)
      else{
        p.fromArray(b.from).lerp(v,sat(u-delay))
        p.y+=.06
        p.z+=offset
      }
      emit(p,d,.006+.009*x,dash?.16+.37*x:.046,colors[4],energy*(dash?1.17:.51))
    }
  }
  function gather(t,b,pose,muzzle,anchor){
    const {wind}=pose
    const active=pose.u>=1
    const release=melee?eventsByBeat[b.i][0].contact:b.release
    const gain=active?chargeEnergy(wind)*(1-smooth((t-release)/.19)):0
    const r=(blade?.42:ranged?.25:.74)*b.power
    normal.subVectors(muzzle,anchor).normalize()
    center.copy(muzzle)
    const anim=t+(player?.sustain??0)
    const size=r*(.53+.67*wind)*(1+.045*Math.sin(anim*13))
    if(blade)center.lerp(anchor,.56*(1-wind))
    seedCloud(center,normal,size,size,blade?size*1.52:size,anim,gain*.91,0,wind,c.seed+b.i)
    charge(center,normal,r*(.32+.71*wind),gain*(blade?.55:1),anim*1.62)
    p.fromArray(b.stance);p.y=.025
    ground(p,up,r*(1.3+wind),ranged?0:gain*.48,t)
    if(!gain)return
    if(c.power==='ultimate'){
      for(let j=0;j<68;j++){
        const a=j*tau/68+anim*3.4
        const reach=(1.34+.42*Math.cos(4*a))*(1-.56*wind)
        p.copy(center)
        p.x+=Math.cos(a)*reach;p.y+=Math.sin(a*2+anim)*r*.77;p.z+=Math.sin(a)*reach
        d.set(-Math.sin(a),Math.cos(2*a+anim)*.5,Math.cos(a))
        emit(p,d,.013,.147,colors[2],gain*1.72)
      }
    }
    if(ranged){
      const cross=c.type==='crossbow'
      v.set(-normal.z,0,normal.x)
      for(let j=0;j<28;j++){
        const a=j*tau/28+anim*3
        d.copy(v).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
        p.copy(muzzle).addScaledVector(d,r*(cross?.82:1.04)).addScaledVector(normal,-(1-wind)*.42)
        emit(p,cross?normal:d,.008,cross?.14:.042,colors[2],gain)
      }
      return
    }
    const samples=chargeSeeds[b.i]
    for(let j=0;j<samples.length;j++){
      const a=j*2.39996+wind*3.1,rnd=samples[j],k=(anim*.93+rnd)%1
      const spread=r*(.08+(1-k)**1.37)
      d.set(Math.sin(a),Math.cos(a)*1.14,Math.sin(7*a)*.69)
      p.copy(center).addScaledVector(d,spread)
      eddy(p,t,c.seed,.18*(1-k))
      emit(p,d,.008+.01*rnd,.024+spread*.09,colors[j%2?2:3],gain*(1.2+k))
    }
    light(center,gain*2.35,c.colors[1])
  }
  function contact(t,e,ring,shock){
    const age=t-e.contact
    if(e.defense==='evade'||age<0||age>e.hold+.69)return
    const guard=e.defense==='guard'||e.defense==='ward'
    const cut=guard&&melee
    const n=cut?0:c.compact?(guard?9:15):guard?26:44
    const rng=stream(e.seed,23),u=sat(age/.62)
    const energy=e.radius*(guard?.68:c.force/100)
    const power=(1-smooth(Math.max(0,age-e.hold)/.52))
    const palette=e.defense==='ward'?wardColor:colors
    const radius=energy*(.22+1.09*(1-(1-u)**3))
    if(ring){
      ring(e.end,e.heading,radius,power*.85,t)
      center.copy(e.end);center.y=.027
      shock(center,up,radius*(c.impact==='push'?1.65:1),guard?0:power*.49,t)
    }
    for(let i=0;i<n;i++){
      const seed=rng(),speed=1.5+3.1*seed
      const q=age-rng()*.042
      const depth=rng()
      if(q<0||q>.26+.38*seed)continue
      d.copy(e.heading).multiplyScalar((guard?-1:1)*(.18+depth*.63))
      d.addScaledVector(e.side,radial[i][0])
      d.y+=radial[i][1]+(c.impact==='launch'&&!guard?.98:.31)
      p.copy(e.end).addScaledVector(d,energy*speed*q*(1-.64*q))
      p.y=Math.max(.035,p.y-4.9*q*q)
      eddy(p,t,e.seed,.13*sat(q*5))
      d.y-=q*1.7
      emit(p,d,(.011+seed*.016)*energy,(.043+seed*.15)*(1-u)*energy,palette[i%3===0?4:3],2*power)
    }
    const needles=cut?(c.compact?0:3):c.compact?4:9
    const flash=4*(1-smooth(age/.19))
    for(let i=0;i<needles;i++)emit(e.end,rays[i],.028*energy,.74*energy,palette[5],flash)
    light(e.end,2.95*power*energy,c.colors[5]??c.colors[1],5)
  }
  return {motion,gather,contact}
}
