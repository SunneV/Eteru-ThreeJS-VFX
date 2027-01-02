import {NormalBlending,Vector3} from 'three'
import {copiesOf,motes} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {discHeight} from '../../../shared/meadow/cornflower/support.js'
import {disc} from '../bee/score.js'
import {drift,gold} from '../bee/pollen.js'
import {passes} from '../bee/forage.js'
import {shakes,sweeps} from './actions.js'

// Release grains from the same rotating abdominal frame as the ventral
// scopa. The mass keeps part of the brush velocity after leaving its hairs.
function scopa(actor,f,side,out){
  const c=Math.cos(f.tail),s=Math.sin(f.tail),x=-.604*c+.321*s,y=-.604*s-.321*c
  const u=Math.cos(f.steer),v=Math.sin(f.steer),z=side*.216
  return out.set(-.32+x*u+v*z,-.048+y,z*u-v*x)
    .applyMatrix3(actor.uniforms.uAttitude.value).multiplyScalar(f.scale).add(actor.uniforms.uChest.value)
}

export function pollen(s,actor){
  const {group,detail,own,recipe,uniforms,power,record:{form}}=s
  const lift=s.record.hit
  const rng=dice(recipe.seed,518),p=new Vector3(),previous=new Vector3(),speed=new Vector3()
  const bumble=form==='bumblebee',mason=form==='masonbee'
  const bursts=bumble?shakes(own.rhythm):mason?sweeps(own.rhythm):[5.825,6.127]
  const comb=passes(own.rhythm)
  const release=(t,side,out)=>{
    const f=actor.pose(t)
    return bumble?actor.basket(side,out):scopa(actor,f,side,out)
  }
  const max=bumble?1408:mason?881:693
  const copies=copiesOf(Math.min(max,detail.copies(detail.pick(max,max*.53,max*.217),70)),()=>{
    const pick=rng.next(),a=rng.next()*2*Math.PI,c=Math.cos(a),d=Math.sin(a)
    const side=rng.sign()
    let t
    if(bumble&&pick<.113){
      const time=side>0?comb.near:comb.far
      const life=rng.range(.221,.287),start=time-life+rng.range(.064,.135)
      return [[.058*c,rng.range(.016,.076),.058*d,start],[side,.266*d,.128*c,-life]]
    }
    if((bumble||mason)&&pick<.336){
      t=lift+rng.range(.044,3.862)
      release(t-.021,side,previous)
      release(t,side,p)
      speed.subVectors(p,previous).multiplyScalar(.486/.021)
      speed.x+=.563*c
      speed.y+=rng.range(-.42,.24)
      speed.z+=.794*d
    }else{
      const kick=pick>.717,beat=rng.pick(bursts)
      t=kick?lift+rng.range(.026,.301):beat+rng.range(-.076,.164)
      const r=rng.range(.097,.941)
      const x=mason&&!kick?-.693+.25*c:c*r,z=mason&&!kick?d*.379:d*r
      const f=actor.pose(t),force=kick?power:bumble?.988:mason?.351:.529
      const impulse=rng.range(1.34,4.271)*force
      p.set(x*own.direction,discHeight(disc,f,x,z),z)
      speed.set((c-.372*d)*impulse*own.direction,rng.range(1.81,5.08)*force,(d+.301*c)*impulse)
    }
    return [[p.x,p.y,p.z,t],[speed.x,speed.y,speed.z,rng.range(.721,1.574)]]
  })
  return motes(group,{name:'Floret pollen · lift, drag and shed grains',copies,detail,uniforms,
    mote:drift,speck:gold,fit:true,stretch:.43,blending:NormalBlending})
}
