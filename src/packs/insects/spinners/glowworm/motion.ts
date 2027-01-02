import {Vector3,Vector4} from 'three'
import {bell,clamp,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {duration,hit} from './score.js'

export const coils=6
const knotY=3.331,knotZ=.419
const dance=route([
  [0,5.36,.42,2.021],[1.41,4.01,1.04,1.721],
  [2.78,2.16,1.882,1.074],[3.57,.304,1.49,.914],
  [4.041,-.348,1.866,.846],[4.425,-.128,2.021,.889],
  [4.96,.572,.916,.928],[5.304,.799,.823,.656],
  [hit,1.206,1.11,.419]
])

// Preserve length at capture. An angular impulse excites the loaded line,
// then six mouthfuls shorten its free length. Each return regrips the silk
// before taking another bite; the free end cannot slide back out.
export function pull(p,power){
  const mass=p.load*power,rate=Math.sqrt(mass),sway=joint(),fore=joint()
  const droop=joint(),arch=joint(),tail=joint(),stretch=joint(),nod=joint()
  const throat=joint(),front=joint(),rear=joint(),hind=joint(),lamp=joint(-.493)
  const initial={head:0,turn:0,feel:0,bob:0,grip:0,sag:0,length:0,
    theta:0,phi:0,lure:0,flux:0,neck:0,gulp:0,travel:0,wave:0,
    throat:0,front:0,rear:0,hind:0,tail:0}
  let struck=false
  return track(duration,initial,(t,f)=>{
    const air=t*p.rhythm,age=t-hit,lure=.51+.49*Math.cos(2.18*air+p.pulse)
    const follow=smooth(hit+.183,6.816,t)
    const creep=.17*Math.sin(1.944*air)+.077*Math.sin(3.21*air)+.016*Math.cos(11.873*air)
    const wind=.013*p.path*(Math.sin(air*3.071)+.621*Math.sin(air*4.77))
    const cycle=clamp((t-6.731)/(.764+.039*rate),0,coils)
    const phase=cycle-Math.floor(cycle),lift=smooth(.137,.681,phase)
    const inhale=lift*(1-smooth(.73,.984,phase))
    const jaw=smooth(.034,.151,phase)*(1-smooth(.729,.866,phase))
    const spool=Math.floor(cycle)+lift
    const haul=spool/coils
    const reach=follow
    f.head=p.anchor-(.477+creep)*(1-reach)-.056*inhale
    f.turn=reach
    f.travel=haul
    f.grip=jaw
    f.wave=air
    f.neck=nod.step(-.029*Math.sin(air*3.77)+.171*reach-.131*inhale,348,28,mass)
    f.feel=arch.step(.146*Math.sin(air*2.813)-.169*inhale+.138*bell(3.181*age),153,12,rate)
    f.bob=.081*inhale+.047*Math.sin(air*3.47)*(1-follow)
    f.gulp=inhale
    // Each grip compresses the anterior segments before the rest of the
    // column takes the load. The last spring carries the actual light.
    const brace=bell((age-.123)*7.3)
    const crawl=(1-follow)*(.34*Math.sin(3.21*air)+.19*Math.sin(5.71*air))
    f.throat=throat.step(crawl+.88*brace+inhale-.37*jaw,266,16,mass)
    f.front=front.step(f.throat,149,14,mass)
    f.rear=rear.step(f.front,137,13,mass)
    f.hind=hind.step(f.rear,127,13,mass)
    f.tail=lamp.step(-(.477+creep)*(1-reach)-.113*f.hind,59,11,mass)
    if(t>=hit&&!struck){
      sway.kick(1.341/rate)
      fore.kick(-.641/rate)
      stretch.kick(.917*rate)
      droop.kick(-.613*rate)
      struck=true
    }
    const catchMass=smooth(hit,hit+.077,t)*mass
    f.sag=droop.step(-.091*catchMass+.044*inhale+.026*Math.sin(2.497*air),106,7.97,rate)
    const rest=p.rope-(p.rope-.186)*haul
    const tension=stretch.step((.052*catchMass+.072*inhale)*rest/p.rope,184,9.11,rate)
    f.length=rest+tension
    const pendulum=34.81/Math.max(.386,rest)
    f.theta=sway.step(wind*(1-.817*follow)+.061*inhale,pendulum,2.48+.384*haul,rate)
    f.phi=fore.step(.51*wind+.047*inhale,pendulum*1.155,2.399,rate)
    f.lure=tail.step(.43+.48*lure+.38*bell(age*2.213)-.116*jaw,93.1,9.73,1)
    f.flux=.082*Math.sin(2.477*air)+.096*Math.cos(air*1.97)+.106*inhale
  })
}

export function rig(p,at){
  const f:Partial<Record<'turn'|'head'|'bob'|'neck'|'tail'|'sag'|'flux'|'hind'|'feel'|'rear'|'front'|'throat'|'lure'|'wave'|'grip'|'gulp'|'theta'|'length'|'travel',number>>={},arc=[],ref={}
  const hook=new Vector3(),end=new Vector3(),fly=new Vector4(),buzz=new Vector4()
  const head=new Vector4(),pulse=new Vector4(),jaw=new Vector4(),lamp=new Vector3()
  const anchor=new Vector3(),offset=new Vector3(),muscles=new Vector4()
  const uniforms={uHook:{value:hook},uEnd:{value:end},uMidge:{value:fly},uBuzz:{value:buzz},
    uMouth:{value:head},uPulse:{value:pulse},uClamp:{value:jaw},uLamp:{value:lamp},
    uMuscles:{value:muscles}}
  const sign=p.direction
  function line(f){
    hook.set((p.anchor-.056*f.gulp)*sign,knotY+f.sag+f.bob*f.turn,knotZ)
    const c=Math.cos(f.theta)
    end.set(Math.sin(f.theta)*sign,-c*Math.cos(f.phi),c*Math.sin(f.phi))
    end.multiplyScalar(f.length).add(hook)
  }
  at(hit,ref)
  line(ref)
  anchor.copy(end)
  function pose(t){
    at(t,f)
    line(f)
    const elapsed=t-hit,reach=f.turn
    const tug=elapsed<0?1:Math.exp(-1.11*elapsed)
    head.set(f.head*sign,hook.y+.006+(.166+f.bob)*(1-reach),knotZ-.378*(1-reach),f.neck)
    lamp.set((p.anchor+f.tail-2.816*p.reach)*sign,3.593+.106*f.sag+.38*f.flux+.074*f.hind,
      -.119+f.feel*.513-.083*f.rear)
    muscles.set(f.hind,f.rear,f.front,f.throat)
    pulse.set(f.lure,f.flux,f.wave,f.sag)
    jaw.set(f.grip,f.turn,f.gulp,f.feel)
    if(t<hit){
      dance(t,arc)
      const lock=smooth(4.861,hit,t),wind=(1-lock)*p.path
      offset.set((arc[0]+.046*wind*Math.cos(t*14.61))*sign,
        arc[1]+.063*wind*Math.sin(t*23.19),arc[2]+.051*wind*Math.cos(t*19.77))
      offset.x+=(anchor.x-1.206*sign)*lock
      offset.y+=(anchor.y-1.11)*lock
      offset.z+=(anchor.z-knotZ)*lock
    }else offset.copy(end)
    fly.set(offset.x,offset.y,offset.z,smooth(1.331,2.213,t)*smooth(.116,.75,duration-t))
    const bank=Math.PI*(1-smooth(3.883,4.513,t))-.61*smooth(4.86,hit,t)
    buzz.set(bank+.176*Math.cos(13.71*t)*tug,.146+1.021*smooth(hit,hit+.21,t)+.247*tug*Math.sin(t*14.23),
      .339*Math.sin(9.71*t)*tug+f.theta,elapsed<0?1:tug*(.614+.386*Math.cos(t*29.12)))
    return f
  }
  return {pose,uniforms}
}
