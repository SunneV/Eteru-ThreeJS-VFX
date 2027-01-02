import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {buildsOf} from './anatomy.js'
import {paint} from './film.js'
import {spars} from './spars.js'

// Separate the costa from the trailing outline. Only the hindwing of
// Anax gains a wide anal fan close to its root. The nodus bends its costa.
const planform={
  emperor:`
  float fan=hind*.275*bell((s-.231)*3.83)*(1.-exp(-12.*s));
  float width=(.028+.413*(1.-exp(-7.93*s))+.068*bell((s-.616)*4.4)+fan)*tip;
  float node=.544-.115*hind;
  float kink=.019*bell((s-node)*26.);
  float costa=.124+.037*bell((s-.679)*7.)-.054*hind-kink;
  float leading=mix(.013,costa,1.-exp(-10.5*s))*tip-.123*pow(s,3.);
  `,
  demoiselle:`
  float blade=pow(max(.0,sin(2.07*s)),1.28)*smoothstep(.0,.486,s);
  float width=(.031+.768*blade+.103*sin(2.37*s))*tip*(1.+.037*hind);
  float leading=width*(.353+.044*s+.113*fold)-.084*s*s;
  `,
  lacewing:`
  float width=(.037+.664*pow(max(.0,sin(2.462*s)),.67))*tip*(.4+.6*smoothstep(.0,.349,s))*(1.-.129*hind);
  float leading=width*mix(.294-.086*hind,.026,fold)-.068*s*s;
  `
}

function shape(form){
  return frame+bodyFrame+`
uniform vec4 uAxis[4],uBend[4];
vec3 membrane(vec2 q,vec2 rim){
  vec4 axis=uAxis[int(seat.w)],bend=uBend[int(seat.w)];
  float side=seat.x,hind=seat.y,span=seat.z;
  float s=clamp(q.x,0.,1.),v=q.y,fold=bend.w;
  float tip=sqrt(max(.0,1.-pow(s,6.)));
  ${planform[form]}
  // Let the spar bend outward from the nodus. The trailing edge twists
  // with the film. Nothing translates the root, even when the wings furl.
  float curve=s*s*(1.54-.54*s);
  float chord=leading-v*width;
  float pleats=.0096*sin(v*26.+s*3.1)+.0041*sin(v*43.-s*5.6);
  float sail=width*(axis.w*sin(3.141593*v)+pleats);
  float feather=axis.z*mix(.36+.64*s,1.,fold)+bend.z*curve*(.62+.38*v);
  vec3 p=vec3(chord,sail,s*span);
  p.xy=spun(feather)*(p.xy+rim);
  p.yz=spun(-axis.y-bend.y*curve)*p.yz;
  p.xz=spun(axis.x+bend.x*curve)*p.xz;
  ${form==='lacewing'?'p.y+=fold*(.156-.035*hind)*smoothstep(0.,.177,s);':''}
  p+=trait.xyz;
  p.z*=side;
  return world(p);
}
`
}

export function wings({record:{form},detail,uniforms,group,own}){
  const {hinge,span}=buildsOf[form]
  const copy=i=>{
    const wing=i%4,hind=wing>>1
    return [[wing%2?1:-1,hind,span[hind]*own.span,wing],[...hinge[hind],i>>2]]
  }
  const sheet=shape(form)
  spars(group,detail,uniforms,form,sheet,copy)
  surface(group,{name:form+' · four independently hinged membranes',uniforms,detail,
    shape:sheet+'vec3 surface(vec2 q){return membrane(q,vec2(0.));}',
    paint:paint(form),copies:copiesOf(4,copy),
    columns:detail.pick(73,43,22),rows:detail.pick(32,18,8),transparent:true,order:3})
}
