import {seam} from './basalt.js'

// A neck thins in the middle. It breaks first at the lower end, then the
// bead contracts toward the upper face, stretches and falls under gravity.
export const glass=seam+`
vec3 surface(vec2 uv){
  float age=uT-strikeOf(seat.x),at=seat.z,v=uv.y;
  float snap=smoothstep(at,at+.18,age);
  float sag=max(0.,age-at-.21);
  float r=seat.x;
  vec3 from=joint(vec3(r,0.,seat.y),-1.,uT),to=joint(vec3(r,0.,seat.y),1.,uT);
  vec3 p=mix(from,to,v);
  float strand=sin(3.14159*v);
  float weight=spread(age)*strand;
  p.y-=weight*(.11+.39*trait.x)-.02;
  p.x+=weight*.21*sin(1.75*seat.x+age*7.+turn*trait.y);
  p.z+=.107*sin(v*3.14159)*trait.w;
  float lengthening=.88+.48*pickUp(sag,4.2);
  p=mix(p,to+vec3(0.,-.17+seat.w*3.2*(v-.5)*lengthening,0.),snap);
  float waist=.32+.32*trait.x+.081*sin(uT*4.3+trait.w);
  float tongue=bell(7.1*(v-.89+.46*pickUp(age,2.11)));
  float neck=1.-.89*bell((v-waist)*3.7);
  neck+=.21*tongue+.19*strand*sin(11.*v+3.1*uT+7.*trait.y);
  float bead=1.18*sqrt(max(0.,4.*v*(1.-v)))*(1.36-.72*v)/sqrt(lengthening);
  neck=mix(neck,bead,snap);
  float width=seat.w*max(.063,neck)*pickUp(age,22.)*outAt(.21,.98,sag);
  vec2 section=width*vec2(cos(turn*uv.x),sin(turn*uv.x));
  p.xy+=spun(tilt()*(1.-snap))*vec2(section.x,0.);
  p.z+=section.y;
  p.y-=5.5*sag*sag;
  p.x+=sag*.41*trait.w;
  return p;
}
`
export const syrup=seam+`
vec4 paint(Hit h){
  if(h.pos.y<.021)discard;
  float age=uT-strikeOf(h.seat.x),heat=outAt(.23,1.93,age-h.seat.z);
  float vein=lattice(h.pos*vec3(8.,3.,5.)+vec3(0.,uT*6.,brush_pattern));
  float rim=fresnel(h.normal,h.view,2.3);
  float skin=smoothstep(.46,.79,vein+.22*rim);
  vec3 glow=mix(uBody,uGlow,.37*vein+.21*keyed(h.normal));
  glow=mix(glow,uDeep*.71+uBody*.24,skin*.59);
  glow+=uGlow*(gloss(h.normal,h.view,19.)+.31*fresnel(h.normal,h.view,2.));
  return vec4(glow*heat*(.79+.84*uPower),1.);
}
`

export const blade=seam+`
vec3 surface(vec2 uv){
  float dt=uT-uHit-seat.y;
  float head=unit((dt+.15)/.30);
  float s=uv.x*head;
  float v=(uv.y-.5)*seat.w;
  float y=(seat.z+v)*sin(3.14159*s);
  float x=(2.*s-1.)*4.43;
  y+=.94*x*x*.0484*brush_direction;
  vec2 edge=spun(tilt())*vec2(x,y);
  return vec3(edge+vec2(0.,2.65),.06+.35*abs(x)*.21+.34*v*sin(s*3.14159));
}
`
export const edge=`
vec4 paint(Hit h){
  float dt=uT-uHit-h.seat.y,v=2.*h.uv.y-1.,s=h.uv.x;
  float noise=strata(vec3(s*8.-dt,v*6.,h.trait.z*24.));
  float rip=abs(v)+.89*(noise-.5)+.6*bell(s*7.)+smoothstep(.05,.46,dt+.22*(1.-s));
  vec3 fire=mix(uBody*(.62+noise),uGlow*2.35,bell(11.*(v-.04*noise)));
  return vec4(fire*uPower,outAt(.34,.83,rip)*outAt(.94,1.,s));
}
`
