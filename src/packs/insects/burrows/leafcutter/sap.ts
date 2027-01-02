import {DoubleSide,SphereGeometry} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {at,attachment} from './blade.js'

// Wet sap wells up along the fresh cut. A few pre-existing beads remain
// attached to the waxed rim and tilt with the minim on the fragment.
const pose=frame+attachment+`
void pose(inout vec3 p,inout vec3 n){
  float x=seat.x;
  float opened=smoothstep(.002,.026,uCut.y-seat.y);
  float abscissa=wound(x);
  float z=abscissa+seat.z*(width(x)-abscissa);
  float loose=trait.x;
  float bloom=loose>.5?1.:opened;
  if(loose<.5)z=abscissa-.041;
  float r=seat.w*bloom;
  if(r<.0001){p=vec3(0.);return;}
  float wave=.142*sin(uT*9.169+trait.y)*uSail.x;
  p*=r;
  p.x+=wave*p.y;
  p.y*=.686+.217*loose;
  p+=vec3(x,top(x,z)+.253*r,z);
  if(loose>.5)carried(p,n);
  else p.x*=uDirection;
}
`
const paint=light+`
vec4 paint(Hit h){
  vec3 n=h.normal,v=h.view;
  float rim=fresnel(n,v,1.871);
  vec3 c=mix(vec3(.113,.321,.027),vec3(.512,.781,.112),smoothstep(.1,.817,-n.y));
  c+=vec3(.559,.782,.419)*rim;
  c+=vec3(1.38,1.54,1.21)*gloss(n,v,162.);
  c+=vec3(.316,.671,.932)*sky(n,v);
  return vec4(c,1.);
}
`
export function sap({detail,uniforms,group,own,roll,loose}){
  const count=loose(own.count,10)
  const copies=copiesOf(count,i=>{
    const carry=i%4===0
    const arc=.061+.89*((i+.247*roll.next()+.34*own.layout)%count)/count
    const x=at(own,arc),z=roll.range(.738,.907)
    const r=carry?roll.range(.012,.054):roll.range(.011,.026)
    return [[x,arc,z,r],[+carry,roll.range(0,20),0,0]]
  })
  bodies(group,{name:'Leaf · sap beads on the cut',uniforms,detail,copies,pose,paint,side:DoubleSide,
    geometry:new SphereGeometry(1,detail.pick(13,9,5),detail.pick(9,6,4))})
}
