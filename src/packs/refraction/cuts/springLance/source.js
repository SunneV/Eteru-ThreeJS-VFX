import {current} from './current.js'

// The spring draws from a rotating annulus. Its crest contracts inwards
// at launch and flattens once the stream has drained the source.
export const sink=current+`
vec3 surface(vec2 uv){
  float t=uT,v=uv.y;
  float pull=charge(t)+.52*second(t+.61);
  float phase=turn*uv.x-brush_direction*(t*2.35+v*1.14);
  vec2 aim=vec2(cos(phase),sin(phase));
  float rise=live(.04,.64,2.88,3.54,t);
  float noise=lattice(vec3(aim*4.29,v*2.7-t));
  float rim=bell(5.1*(v-.58+.13*pull));
  float r=(.36+1.79*v+.28*(noise-.5))*pickUp(t,4.78)-.29*pull*rim;
  float y=.049+rim*rise*(.08+.31*noise+.23*pull);
  return vec3(spring.x+aim.x*r,y,aim.y*r);
}
`
export const intakeFoam=current+`
vec4 paint(Hit h){
  float a=turn*h.uv.x,v=h.uv.y;
  float pressure=charge(uT)+.52*second(uT+.61);
  float rim=bell(8.81*(v-.58+.13*pressure));
  vec3 flow=vec3(3.21*vec2(cos(a),sin(a)),v*4.42+uT*2.39);
  float n=grit(flow).x;
  float fade=live(.04,.61,2.92,3.49,uT);
  float film=fade-.89*abs(2.*v-1.)-.37+.09*rim+.26*(n-.5);
  vec4 skin=waterSkin(h,flow,.27+.42*rim+.12*pressure,film);
  skin.rgb+=uGlow*.34*rim*n;
  return skin;
}
`

export const well=current+`
vec3 surface(vec2 uv){
  float t=uT,a=uv.x*turn,d=uv.y*3.14159,swirl=brush_direction*(2.86*t+.74*d);
  float rise=smoothstep(.06,.91,t);
  float liveJet=live(.04,.91,3.06,3.45,t);
  vec3 n=vec3(cos(a)*sin(d),cos(d),sin(a)*sin(d));
  n.xz=spun(swirl)*n.xz;
  float mass=(.71+.39*charge(t)+.25*second(t+.6))*brush_size*liveJet;
  float push=bell((t-1.61)*8.);
  float grain=lattice(n*3.25+vec3(brush_pattern,-t*.86,0.));
  vec3 shape=n*(.81+.38*grain)*mass;
  shape*=vec3(1.+push*.85,1.-push*.29,1.-push*.18);
  return spring+shape+vec3(0.,-1.68*(1.-rise),0.);
}
`
export const source=current+`
vec4 paint(Hit h){
  vec3 q=h.pos-spring;
  q.xz=spun(-uT*2.9*brush_direction)*q.xz;
  return waterSkin(h,q*4.2-vec3(0.,1.61*uT,0.),.43+.16*charge(uT),.68);
}
`
export const roots=current+`
vec3 drawUp(float s){
  float phase=s*8.15-uT*3.48+seat.x;
  float a=seat.x+(s*(3.74+.84*trait.w)-uT*2.35)*brush_direction;
  float radius=mix(seat.y,.31,s)+.19*sin(phase)+.083*sin(s*14.15+uT*6.28+seat.x);
  vec2 p=vec2(cos(a),sin(a))*radius;
  float y=1.69*s+.19*sin(s*3.14159)*brush_path-.24*bell(6.7*s);
  return spring+vec3(p.x,y-1.61,p.y);
}
vec3 surface(vec2 uv){
  float run=uv.y*smoothstep(.05,.95,uT);
  vec3 p=drawUp(run),axis=normalize(drawUp(run+.01)-p);
  vec3 side=normalize(cross(axis,vec3(0.,1.,0.)));
  vec2 twist=vec2(cos(uv.x*turn),sin(uv.x*turn));
  float ripple=lattice(vec3((run-uT*.86)*8.43,twist*1.7)+seat.x);
  float width=(.124+.142*trait.y)*(.36+1.24*ripple)*(1.+.21*run);
  float open=live(.02,.49,3.01,3.57,uT+.21*trait.x);
  return p+width*open*(twist.x*side+twist.y*cross(axis,side));
}
`
export const intake=`
vec4 paint(Hit h){
  float v=h.uv.y,r=h.uv.x;
  vec3 flow=vec3(v*7.8-7.66*uT,vec2(cos(r*turn),sin(r*turn))*1.65)+h.trait.w*21.;
  float fade=live(.0,.52,3.01,3.57,uT+.21*h.trait.x);
  float skin=fade-.39-.11*v;
  vec4 water=waterSkin(h,flow,.61+.14*v,skin);
  float draw=bell(3.2*(v-.25-.24*sin(uT*6.+h.seat.x)));
  water.rgb+=mix(uBody,uGlow,.43)*(.04+.46*draw)*unit(fade)*(.27+.66*grit(flow).x);
  return water;
}
`
