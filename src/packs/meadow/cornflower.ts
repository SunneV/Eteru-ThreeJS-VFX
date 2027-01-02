import {Group,NormalBlending,Vector4} from 'three'
import {motes,copiesOf} from '../../core/formKit/parts.js'
import {dice} from '../../core/formKit/recipe.js'
import {frame} from '../../core/choreography/variation.js'
import {joint,track,smooth,bell,hz} from '../../shared/meadow/motion.js'
import {discHeight} from '../../shared/meadow/cornflower/support.js'
import {departures} from '../../shared/meadow/cornflower/release.js'
import {flower} from '../../shared/meadow/cornflower/bloom.js'
import {bloom,stemHeight as bed} from './list.js'

export function plan(seed){
  const rng=dice(seed,917)
  return {count:rng.int(...bloom.seed.count as Parameters<typeof rng.int>),layout:rng.int(0,bloom.seed.layout-1),
    direction:rng.sign(),size:rng.range(.92,1.067),path:rng.range(.81,1.189),
    rhythm:rng.range(.864,1.148),pattern:rng.range(0,40)}
}

const drift=frame+`
vec4 mote(float q){
  float t=q*uDuration-seat.w;
  float span=min(1.71+trait.w*.51,uDuration-seat.w-.097);
  if(t<0.||t>=span)return vec4(0.);
  float a=t/span,drag=(1.-exp(-1.871*t))/1.871;
  vec3 p=seat.xyz+trait.xyz*drag;
  p+=vec3(.373*uDirection+.16*breeze.x,-1.17,.179*breeze.y)*(t-drag);
  p.y+=.247*t*sin(3.*t+p.x*2.731+uPattern);
  p+=wander(.413*t,53.*trait.w)*t*.541;
  float glint=pow(.5+.5*cos(t*15.+trait.w*27.),4.);
  float r=(.008+.017*trait.w+.009*glint)*smoothstep(.0,.087,t)*(1.-smoothstep(.49,1.,a));
  return vec4(p,p.y>.021?r:0.);
}
`
const gold=frame+`
vec4 speck(vec2 f,float speed){
  float r=length(f),grain=1.-smoothstep(.267,.55,r);
  float halo=exp(-3.64*r*r)*(1.-smoothstep(.74,1.,r));
  vec3 c=mix(uBody,uGlow,.43+.57*vTrait.w);
  return vec4(c*(.74+.763*grain),.22*halo+.571*grain);
}
`

// Bake each release in the leaning flower's frame. Once the grain is free,
// the return swing of the stem cannot reverse its path.
function cloud(s,follow){
  const {group,uniforms,detail,own,recipe,hit,power}=s
  const rng=dice(recipe.seed,591),f:{lean?:number}={},a:{lean?:number}={}
  const copies=copiesOf(detail.copies(detail.pick(923,524,228),140),()=>{
    const burst=rng.chance(.69),angle=rng.range(0,2*Math.PI),r=.894*Math.sqrt(rng.next())
    const plume=Math.floor((angle+own.pattern)*1.273)
    const phase=Math.sin(plume*4.717)
    const front=.159+r*(.083+.148*own.direction*Math.cos(angle))
    const t=burst?hit+front+.036*phase+rng.range(-.023,.047):rng.range(1.91,7.84)
    const v=(burst?1:.36)*power
    follow(t,f);follow(t-.012,a)
    const c=Math.cos(f.lean),d=Math.sin(f.lean)
    const x=r*Math.cos(angle),z=r*Math.sin(angle),y=discHeight(bed,f,x*own.direction,z)
    const gust=own.direction*(1.41+1.362*own.path+.83*phase)*v
    const vx=(a.lean-f.lean)*bed/.012
    const vy=(y-discHeight(bed,a,x*own.direction,z))/.012
    return [[(c*x-d*y)*own.size,(c*y+d*x)*own.size,z*own.size,t],
      [gust+.371*vx+x*1.25,1.01+.391*vy+v*(.74+.719*phase+rng.range(.17,2.78)),1.481*z+rng.range(-.78,.78),rng.next()]]
  })
  motes(group,{name:'Cornflower · pollen following the gust',detail,uniforms,copies,mote:drift,
    speck:gold,fit:true,blending:NormalBlending,stretch:.46})
}

export function oscillation(p,power){
  const fold=joint(),tilt=joint(),bank=joint(),roll=joint(),{hit,duration}=bloom
  const lastGust=departures(p,duration)[0].time-.144
  return track(duration,{stem:0,lean:0,slopeX:0,slopeZ:0},(t,f)=>{
    const breeze=.028*Math.sin(t*3.23*p.rhythm+p.pattern)
    const gust=power*(bell((t-hit+.213)*5.31)+.462*bell((t-lastGust)*6.37))
    if(Math.round(t*hz)===Math.ceil(hit*hz)){
      fold.kick(1.13*power)
      tilt.kick(.732*p.direction*power)
    }
    f.stem=fold.step(breeze-.188*gust,144,6.12,p.size)
    f.lean=tilt.step(-p.direction*(.055+breeze*1.971+.188*gust),78,4.047,p.size)
    f.slopeX=bank.step(-.47*f.lean*p.direction-.16*gust+.028*Math.sin(p.pattern+t*4.9),157,7.23,p.size)
    f.slopeZ=roll.step(.041*Math.cos(t*3.1+p.pattern)-.087*gust*Math.sin(p.pattern),83,5.91,p.size)
  })
}

export default function show(s){
  const axis=new Group(),follow=oscillation(s.own,s.power),state={}
  s.uniforms.uChest={value:new Vector4(0,0,0,0)}
  axis.scale.setScalar(s.own.size)
  s.group.add(axis)
  const open=flower({...s,group:axis,base:s.group},follow,bed,1.19+.23*s.own.path)
  cloud(s,follow)
  return t=>{
    const f=follow(t,state),pulse=bell((t-s.hit-.135)*6)
    s.group.visible=open(t,f)
    axis.rotation.z=f.lean
    s.light.intensity=(1.03+1.67*pulse)*smooth(0,.82,t)*(1-smooth(s.duration-1.42,s.duration-.1,t))
    s.light.position[0]=-Math.sin(f.lean)*(bed+f.stem)*s.own.size
    s.light.position[1]=Math.cos(f.lean)*(bed+f.stem)*s.own.size
    s.picture.hush*=.23
    s.picture.blur=0
    s.picture.shaft=.118*pulse
  }
}
