import {DoubleSide,Vector3} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {arc,lining,radius,section} from './whorl.js'
import {pebble,dressing,sand,underwater} from './mineral.js'

const carried=frame+`
uniform mat3 uWhorl;
uniform vec4 uCase;
void carryCase(inout vec3 p,inout vec3 n){
  p=uCase.xyz+uCase.w*uWhorl*p;
  n=uWhorl*n;
  p.x*=uDirection;
  n.x*=uDirection;
}
`

// A dark silk tube remains visible through the gaps between sand grains.
// The far end and the circular mouth are open, including from below.
const silk=underwater+`
vec4 paint(Hit h){
  float fleck=strata(h.rest*84.+uPattern);
  float band=ink(fract(h.rest.y*119.+3.13*fleck)-.5,.041);
  vec3 c=mix(vec3(.026,.013,.008),vec3(.223,.144,.064),fleck);
  c*=.216+.624*keyed(h.normal);
  c+=vec3(.38,.244,.154)*(.074*band+.229*gloss(h.normal,h.view,29.));
  return vec4(haze(c,h),1.);
}
`
const crust=sand+`
vec4 paint(Hit h){
  float k=fract(h.trait.w*.61347);
  vec3 c=mineral(h,k);
  float edge=length(h.rest);
  c*=.614+.379*edge;
  float band=h.trait.y;
  float shade=smoothstep(.121,.469,band);
  float stripe=bell((band-.569)*8.138);
  c*=mix(vec3(.136,.071,.036),vec3(.987,.871,.779),shade);
  c+=vec3(.243,.147,.072)*stripe*(.461+.593*k);
  c*=.81+.19*smoothstep(-.78,.45,h.seat.y);
  c+=vec3(.049,.111,.125)*gloss(h.normal,h.view,39.);
  return vec4(haze(c,h),1.);
}
`

function quarry({detail,roll,own}){
  const turns=detail.pick(124,103,84),circle=detail.pick(24,21,17)
  const point=new Vector3()
  return copiesOf(turns*circle,i=>{
    const row=Math.floor(i/circle),column=i%circle
    const u=(row+roll.range(-.31,.31))/turns
    const angle=(column+(row%2)*.5+roll.range(-.261,.261))*2*Math.PI/circle
    const r=radius*Math.exp((u-1)*arc*.137),pitch=r*arc/turns
    section(u,angle,point)
    const outer=1+.237*Math.cos(angle)
    const size=pitch*outer*roll.range(.512,.719)*detail.pick(1,.967,.92)+.0036
    const shoulder=.513+.468*Math.cos(angle)+roll.range(-.041,.038)
    return [[point.x,point.y,point.z,size],[roll.range(-3,3),shoulder,
      roll.next(),roll.range(0,200)+own.pattern]]
  })
}

export function shell(s){
  const {group,detail,uniforms}=s
  bodies(group,{name:'Snailcase · open silk lining',detail,uniforms,
    side:DoubleSide,geometry:lining(detail),paint:silk,
    pose:carried+'void pose(inout vec3 p,inout vec3 n){carryCase(p,n);}'})
  bodies(group,{name:'Snailcase · sorted grains on a logarithmic coil',detail,uniforms,
    side:DoubleSide,geometry:pebble(detail),copies:quarry(s),paint:crust,
    pose:carried+dressing+`
    void pose(inout vec3 p,inout vec3 n){
      cut(p,n);
      p=seat.xyz+p*seat.w;
      carryCase(p,n);
    }`})
}
