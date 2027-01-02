import {DoubleSide,IcosahedronGeometry} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {beats} from './motion.js'
import {hit} from './score.js'
import {earth,loam} from './earth.js'

const pose=earth+`
void pose(inout vec3 p,inout vec3 n){
  float elapsed=uT-trait.x;
  float q=clamp(elapsed/trait.y,0.,1.);
  float settle=clamp((elapsed-trait.y)*9.1,0.,1.);
  // The spade clears the face sideways before the clod falls back.
  float x=seat.x+seat.z*q*(1.29-.29*q);
  float z=seat.y+seat.w*q*(1.71-.71*q);
  float r=trait.w;
  float drop=4.*q*(1.-q);
  float start=grade(seat.x,seat.y)+.076+.124*fract(17.3*trait.z);
  float finish=soil(x,z)+r*.529;
  float y=mix(start,finish,q)+drop*trait.z;
  y+=.47*r*4.*settle*(1.-settle);
  p*=r*(.733+.524*cellular(p+trait.z))*smoothstep(0.,.068,q);
  float spin=q*(3.681+trait.z*6.047);
  p.yz=spun(spin)*p.yz;n.yz=spun(spin)*n.yz;
  p.xy=spun(.337*spin)*p.xy;n.xy=spun(.337*spin)*n.xy;
  p+=vec3(x,y,z);
  p.x*=uDirection;n.x*=uDirection;
}
`
const clay=loam+`
vec4 paint(Hit h){
  vec3 c=earthColor(h);
  c*=1.23+.891*fract(h.trait.y*23.863);
  float clay=bell((uT-h.trait.x-h.trait.y*.477)*6.);
  c+=vec3(.271,.097,.022)*keyed(h.normal)*clay;
  return vec4(c*shadowAt(h.pos),1.);
}
`

export function rubble({group,detail,uniforms,own,loose,roll,power},sample,skin){
  const events=beats(own)
  // Capture both sweeps once. Fragments start at the actual tooth under
  // each seed and load, even if the viewer seeks straight to the burst.
  const stroke:{t?:number}={}
  const ejections=events.map(beat=>{
    stroke.t=beat+.088/own.rhythm
    skin.pose(sample(stroke.t,stroke))
    return uniforms.uPads.value.slice(0,2).map(tip=>tip.clone())
  })
  const copies=copiesOf(loose(own.count*2,53),i=>{
    const j=i%5?i%events.length:4
    const big=events[j]===hit,side=roll.sign()
    const tooth=ejections[j][side>0?1:0]
    const x=tooth.x*own.direction-roll.range(.04,.236)
    const z=side*tooth.z+roll.range(-.049,.083)
    const flight=roll.range(.22,.493)*(big?1.39:1)*(.78+.176*power)*own.scoop
    const y=roll.range(.187,big?.967:.527)*(.674+.269*power)*(side>0?.91:1)
    const r=roll.range(.024,big?.126:.098)*(side>0?.78:1)
    return [[x,z*side,roll.range(-1.186,-.384),(roll.range(.963,1.279)-z)*side],
      [events[j]+roll.range(.063,.128)/own.rhythm,flight,y,r]]
  })
  bodies(group,{name:'Earth · soil fragments from each stroke',detail,uniforms,pose,paint:clay,
    side:DoubleSide,copies,geometry:new IcosahedronGeometry(1,0)})
}
