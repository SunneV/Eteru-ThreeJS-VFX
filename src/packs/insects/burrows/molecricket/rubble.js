import {DoubleSide,IcosahedronGeometry} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {beats,advance} from './motion.js'
import {earth,loam} from './earth.js'

const pose=earth+`
void pose(inout vec3 p,inout vec3 n){
  float elapsed=uT-trait.x;
  float q=clamp(elapsed/trait.y,0.,1.);
  float settle=smoothstep(.826,1.,q);
  // The spade clears the face sideways before the clod falls back.
  float x=seat.x+seat.z*q*(.34+.66*q);
  float z=seat.y+seat.w*q*(1.71-.71*q);
  float r=trait.w;
  float drop=4.*q*(1.-q);
  float start=grade(x,z)+.059+.183*fract(17.3*trait.z);
  float finish=soil(x,z)+r*.529;
  float y=mix(start,finish,smoothstep(.074,.92,q))+drop*trait.z;
  y+=.019*settle*sin(12.139*elapsed)*exp(-9.*max(0.,elapsed-trait.y));
  p*=r*(.733+.524*cellular(p+trait.z));
  float surface=soil(x,z);
  y=mix(min(y,surface-.094),y,smoothstep(0.,.157,q));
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

export function rubble({group,detail,uniforms,own,loose,roll,power}){
  const events=beats(own)
  const copies=copiesOf(loose(own.count*2,53),i=>{
    const j=i%5?i%events.length:4
    const big=j===4,side=roll.sign()
    const face=-1.389+1.172*own.size+j*advance(own)
    const x=face+roll.range(-.023,.155)
    const z=roll.range(.143,.427)
    const flight=roll.range(.22,.493)*(big?1.39:1)*(.78+.176*power)*own.scoop
    const y=roll.range(.114,big?.843:.432)*(.674+.269*power)*(side>0?.74:1)
    const r=roll.range(.021,big?.119:.098)*(side>0?.594:1)
    return [[x,z*side,roll.range(-.917,-.176),(roll.range(.927,1.231)-z)*side],
      [events[j]+roll.range(.027,.121),flight,y,r]]
  })
  bodies(group,{name:'Earth · soil fragments from each stroke',detail,uniforms,pose,paint:clay,
    side:DoubleSide,copies,geometry:new IcosahedronGeometry(1,0)})
}
