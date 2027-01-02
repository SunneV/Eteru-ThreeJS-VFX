import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {light} from '../cuticle.js'
import {radiusAt} from './venation.js'

// The two tubes run through the same cross-section as the film, before
// twist and sweep. Span, flex, tip lag and the four anchors stay shared.
const section=`
vec3 surface(vec2 q){
  float s=q.y,hind=seat.y,radial=trait.w;
  float root=1.-smoothstep(.0,.147,s);
  float v=radiusAt(s,hind)*radial;
  float width=mix(.0077,.0056,radial)*(1.+.982*root-.604*s);
  vec2 rim=unitAt(turn*q.x)*width*(1.-smoothstep(.932,1.,s));
  return membrane(vec2(s,v),rim);
}
`
const pigment={
  emperor:`
  float node=.544-.115*h.seat.y;
  float clasp=bell((s-node)*79.);
  vec3 c=mix(vec3(.876,.461,.032),vec3(.049,.021,.009),max(radial,clasp));
  c=mix(c,vec3(.116,.029,.006),.683*bell((s-.85)*22.));
  `,
  demoiselle:`
  vec3 c=mix(vec3(.012,.139,.328),vec3(.003,.019,.087),radial);
  c+=vec3(.014,.229,.306)*gloss(h.normal,h.view,18.);
  `,
  lacewing:`
  vec3 c=mix(vec3(.438,.726,.142),vec3(.031,.153,.008),radial);
  c=mix(c,vec3(.699,.719,.221),.64*bell((s-.811)*16.));
  `
}
export function spars(group,detail,uniforms,form,sheet,copy){
  const paint=light+`
vec4 paint(Hit h){
  float s=h.uv.y,radial=h.trait.w;
  ${pigment[form]}
  c*=.81+.16*lattice(vec3(s*97.,h.uv.x,uPattern));
  return vec4(lacquer(h,c,63.)+vec3(.148,.317,.394)*sky(h.normal,h.view),1.);
}
`
  surface(group,{name:form+' · raised costa and radius',detail,uniforms,copies:copiesOf(8,copy),
    shape:sheet+radiusAt(form)+section,paint,closed:true,
    columns:detail.pick(7,5,4),rows:detail.pick(73,43,22)})
}
