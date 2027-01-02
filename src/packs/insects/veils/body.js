import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {model} from '../model.js'
import {jointed,basket} from './legs.js'
import {bodyFrame,limbs} from '../armature.js'
import {coat,feet} from './cuticle.js'
import {abdomen,buildsOf,markRings} from './anatomy.js'
import {chest} from './thorax.js'
import {rock} from './fulcrum.js'
import {head} from './head.js'

const posing=({base,neck,hinge},emperor,lace)=>frame+bodyFrame+(lace?'':rock(hinge))+`
uniform float uAbdomen;
uniform vec3 uPin;
void pose(inout vec3 p,inout vec3 n){
  if(part>9.5){
    float u=clamp((${base}-p.x)/uAbdomen,0.,1.);
    float tilt=mix(uTools.x,uTools.y,u*u);
    float swing=uTools.z*u;
    vec3 base=vec3(${base},-.021,0.);
    p-=base;
    p.xy=spun(tilt)*p.xy;n.xy=spun(tilt+2.*u*u*(uTools.y-uTools.x))*n.xy;
    p.xz=spun(swing)*p.xz;n.xz=spun(2.*swing)*n.xz;
    p+=base;
    if(uJoints.w>0.){
      vec3 tip=vec3(-uAbdomen,0.,0.);
      tip.xy=spun(uTools.y)*tip.xy;
      tip.xz=spun(uTools.z)*tip.xz;
      vec3 drift=uPin-base-tip;
      p+=u*u*drift*uJoints.w;
      n.xy=spun(-1.6*u*drift.y*uJoints.w/uAbdomen)*n.xy;
    }
  }else if(part>2.5){
    ${emperor?`if(part>5.5&&part<6.5){
      float take=bell((uT-uHit-.373)*21.)*smoothstep(.044,.12,-p.y);
      p.y-=.016*take;
      p.z*=1.+.147*take;
    }`:''}
    if(part>6.5){
      float a=smoothstep(.71,2.77,p.x),s=sign(p.z);
      p.y+=a*(uJoints.z+.116*sin(uT*9.36+uPattern+s-3.1*a));
      p.z+=a*a*(uTools.w+.146*sin(uT*5.61+uPattern+s));
    }
    p.x-=${neck};
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.xz=spun(uJoints.x)*p.xz;n.xz=spun(uJoints.x)*n.xz;
    p.yz=spun(-.628*uEffort.z)*p.yz;n.yz=spun(-.628*uEffort.z)*n.yz;
    p.x+=${neck};
  }
  ${lace?'':'else if(part>2.125)rock(p,n);'}
  carry(p,n);
}
`
export function body({record,group,own,uniforms,detail}){
  const {form}=record,m=model(detail)
  chest(m,form)
  head(m,form,detail)
  const reach=abdomen(m,own,form)
  const geometry=markRings(m.finish(),form,reach)
  uniforms.uAbdomen={value:reach}
  bodies(group,{name:form+' · compound eyes and articulated abdomen',uniforms,detail,
    geometry,pose:posing(buildsOf[form],form==='emperor',form==='lacewing'),paint:coat(form),side:DoubleSide})
  const girth=form==='emperor'?.354:form==='demoiselle'?.26:.355
  bodies(group,{name:form+' · six bristled legs and gripping feet',uniforms,detail,
    geometry:form==='lacewing'?limbs(detail):basket(detail,form),pose:jointed,paint:feet(form),side:DoubleSide,
    copies:copiesOf(6,i=>[[i,i%2?1:-1,girth+.023*(i>>1),0],[0,0,0,0]])})
}
