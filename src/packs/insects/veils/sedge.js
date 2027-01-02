import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {light} from '../cuticle.js'

// The two seed heads bend after the blade and recover at different rates.
const pose=frame+`
uniform vec4 uLeaf;
void pose(inout vec3 p,inout vec3 n){
  float t=p.y;
  float gust=sin(3.41*uT+uPattern+seat.w-1.11*t)*.041+.045*breeze.x;
  float bend=gust+.16*uLeaf.x+.32*uLeaf.y;
  p.x+=t*(seat.x+bend*t);
  p.y*=seat.y;
  p.z+=t*seat.z;
  p+=vec3(-2.67,.008,.113*sin(uPattern));
  p.x*=uDirection;
  n.x*=uDirection;
}
`
const gold=light+`
vec4 paint(Hit h){
  float grain=lattice(h.rest*47.+uPattern);
  vec3 c=mix(vec3(.069,.14,.016),vec3(.269,.362,.057),grain);
  if(h.part>.5)c=mix(vec3(.094,.032,.006),vec3(.684,.297,.049),grain);
  if(h.part>1.5)c=mix(vec3(.437,.184,.023),vec3(.997,.712,.19),grain);
  return vec4(c*(.42+.71*keyed(h.normal))+vec3(.16,.11,.08)*gloss(h.normal,h.view,43.),1.);
}
`
export function sedge({group,detail,own,uniforms}){
  const m=model(detail),sides=detail.pick(9,6,4)
  m.line(0,[[0,0,0],[.052,.76,0],[0,1.228,0],[0,1.553,0]],u=>.042-.029*u)
  m.oval(1,[0,1.371,0],[.061,.207,.063],0,0,sides)
  for(let i=0;i<24;i++){
    const u=i/24,k=2.399*i+own.pattern
    const x=Math.cos(k),z=Math.sin(k),r=.046*Math.sin(.51+u*2.236),y=1.204+u*.36
    m.oval(1,[r*x,y,r*z],[.033,.061,.033],-.414*x,0,sides)
    m.line(2,[[r*x,y,r*z],[r*1.52*x,y+.029,r*1.52*z],[r*2.164*x,y+.076,r*2.164*z]],
      t=>.012-.007*t,detail.pick(5,3,2),detail.pick(5,4,3))
  }
  bodies(group,{name:'Sedge · flower spikes',detail,uniforms,geometry:m.finish(),side:DoubleSide,
    pose,paint:gold,copies:copiesOf(2,i=>[[i?-.16:-.462,.836+.108*i,-.495-.198*i,.76+2.31*i],[0,0,0,0]])})
}
