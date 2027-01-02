import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {jointed} from '../../armature.js'
import {model} from '../../model.js'
import {jointColor,feet} from '../feet.js'

// The anterior tibia ends in a spur. Unlike the two climbing pairs it
// plants directly into the sand, without a segmented foot past the blade.
function rake(d){
  const m=model(d)
  m.line(0,[[0,0,0],[.026,.461,0],[0,1,0]],q=>.076+.037*Math.sin(q*3.026))
  m.oval(0,[0,.016,0],[.118,.133,.107])
  m.line(1,[[0,0,0],[-.079,.438,0],[-.048,.839,0],[0,1,0]],q=>.044+.044*Math.sin(q*2.36),16)
  m.oval(1,[-.011,.023,0],[.083,.14,.088])
  for(let i=0;i<4;i++){
    const y=.217+.174*i
    m.line(1,[[-.072,y,0],[-.133-.017*i,y+.062,0],[-.167-.028*i,y+.171,.023]],
      q=>(.041+.012*i)*(1.-q)+.006,9)
  }
  m.line(1,[[.021,.72,0],[.056,.914,.026],[.018,1.017,.059]],q=>.046-.037*q)
  return m.finish()
}
const shade=jointColor+`
vec4 paint(Hit h){
  float grain=lattice(h.rest*31.+uPattern);
  vec3 c=mix(umber(),uBody,.158+.261*grain);
  c+=vec3(.017,.175,.21)*ink(h.rest.x-.039,.024)*smoothstep(.064,.561,h.rest.y);
  c+=vec3(.39,.201,.074)*smoothstep(.813,.981,h.rest.y)*grain;
  return vec4(dyedLeg(h,c),1.);
}
`
export function legs({group,detail,uniforms}){
  for(const fore of [true,false]){
    const copies=copiesOf(fore?2:4,i=>[[i+(fore?0:2),i%2?1:-1,fore?.873:1.021,0],[0,0,0,0]])
    bodies(group,{name:fore?'Scarab · toothed anterior tibiae':'Scarab · four gripping legs',
      geometry:fore?rake(detail):feet(detail,1.21),copies,detail,uniforms,pose:frame+jointed,paint:shade,side:DoubleSide})
  }
}
