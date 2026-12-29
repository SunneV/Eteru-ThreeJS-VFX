import {stoneSurface} from '../../../../core/matter/stone.js'
import {paintKit} from '../cutKit.js'

// The thread anchors use the same plane and separation as the basalt faces.
export const seam=`
float tilt(){return brush_direction*(.13+.23*brush_layout+.31*(brush_path-1.));}
float strikeOf(float x){return uHit+.30*x/8.86;}
float spread(float age){
  return .49*pickUp(age,18.)+.51*pickUp(age,.92);
}
vec3 joint(vec3 p,float side,float t){
  float age=t-strikeOf(p.x),d=spread(age)*brush_path;
  float push=brush_direction*(side>0.?-.32:.18);
  float brace=live(-.71,-.25,-.11,.03,age);
  float shock=.088*sin(17.6*max(0.,age))*exp(-5.4*max(0.,age));
  p.xy*=1.-.084*brace+shock;
  p.xy=spun(tilt())*(p.xy+vec2(push,side>.0?1.26:-.43)*d*abs(side));
  p.z+=side*.26*d;
  p.y+=2.65;
  return p;
}
float inside(){return .81+.22*brush_layout;}
float outside(){return 1.91*brush_size;}
`

// The landing follows the centre of each slab. Use the same point for
// the rock, its rebound and the splash it kicks out of the molten bed.
const falling=seam+`
vec3 restCentre(vec4 loc,float t){
  float r=mix(inside(),outside(),.5);
  vec2 mid=spun(.5*(loc.x+loc.y))*vec2(r,0.);
  return joint(vec3(mid,0.),loc.z,t);
}
float releaseOf(vec4 key){return uHit+1.48+.46*key.z;}
float impactOf(vec4 loc,vec4 key){
  float release=releaseOf(key);
  float from=restCentre(loc,release).y;
  return release+sqrt(max(.0,(from-.28)/5.9));
}
vec3 fallingCentre(vec4 loc,vec4 key,float t,out float momentum){
  float release=releaseOf(key);
  vec3 start=restCentre(loc,release);
  float dt=max(.0,t-release);
  float air=impactOf(loc,key)-release;
  float fall=min(dt,air),land=max(.0,dt-air);
  float bounce=11.8*air*(.17+.16*key.x);
  float up=land*(bounce-5.9*land);
  float skid=fall+.47*pickUp(land,4.2)/4.2;
  momentum=fall+.31*pickUp(land,6.)/6.;
  start.xz+=skid*vec2(sign(start.x)*(.23+1.34*key.y),key.w*2.6);
  start.y+=max(0.,up)-5.9*fall*fall;
  return start;
}
`
export const crown=falling+`
vec3 surface(vec2 uv){
  float impact=impactOf(seat,trait),age=uT-impact;
  if(age<.0||age>.68)return vec3(0.);
  float unused;
  vec3 origin=fallingCentre(seat,trait,impact,unused);
  vec2 dir=vec2(cos(turn*uv.x),sin(turn*uv.x));
  float wave=lattice(vec3(dir*3.1,trait.z*21.));
  float push=pickUp(age,6.1),v=uv.y;
  float power=unit((impact-releaseOf(trait))*.97);
  float tip=2.41*power*(.09+.91*wave*wave);
  float y=tip*push*outAt(.19,.62,age)*v;
  float r=.13+push*(.39+.61*trait.x+.37*v*wave)*(.31+power);
  vec2 p=origin.xz+dir*r;
  return vec3(p.x,.032+y,p.y);
}
`
export const spraySkin=falling+`
vec4 paint(Hit h){
  float age=uT-impactOf(h.seat,h.trait);
  float v=h.uv.y;
  float wave=strata(vec3(h.pos.xz*7.14,brush_pattern+v*1.6-age));
  float edge=bell(11.9*(v-.88+.24*wave));
  float hot=outAt(.17,.57,age+.13*v);
  vec3 fire=mix(uDeep*.27,uBody,unit(.61*hot+wave*.57));
  fire+=uGlow*(edge*.51+.36*wave)*hot;
  float skin=smoothstep(.04,.31,wave-.21*v-.46*smoothstep(.17,.56,age));
  float fade=live(.0,.06,.37,.62,age)*outAt(uDuration-.39,uDuration-.04,uT);
  return vec4(fire*(.72+.44*uPower),skin*fade);
}
`

// Wrap a bevelled slab around the local z axis. Its two caps have flat
// normals so the fresh break can light up before the outside begins to cool.
export const lift=paintKit+falling+`
void pose(inout vec3 p,inout vec3 n){
  float born=.012+trait.y*.35+.31*abs(sin(seat.x));
  float climb=smoothstep(born,born+.85,uT);
  float age=uT-uHit,drop=max(0.,uT-releaseOf(trait));
  if(climb<=0.||uT>=uDuration-.04){p=vec3(0.);return;}
  float bite=(trait.w*.116)*(p.z-.5)*sin(3.14159*p.x);
  float a=mix(seat.x,seat.y,.018+.964*p.x+bite);
  float swell=sin(3.14159*p.x);
  float r=mix(inside(),outside(),p.z)+swell*(trait.x-.5)*.49;
  float width=(seat.y-seat.x)*r;
  vec3 b=vec3(r,0.,p.y*(.69+.52*trait.y)+.08*swell);
  mat2 arc=spun(a+(1.-climb)*2.1*brush_direction);
  b.xy=arc*b.xy;
  b.xy+=.22*spread(age)*swell*(arc*vec2(1.,0.));
  n=vec3(n.z/(outside()-inside()),n.x/width,n.y);
  n.xy=spun(tilt())*arc*n.xy;
  b.z+=trait.w*.51*(1.-climb);
  b*=.31+.69*climb;
  p=joint(b,seat.z,uT);
  p.y-=3.89*(1.-climb);
  if(drop>0.){
    float spin;
    vec3 destination=fallingCentre(seat,trait,uT,spin);
    vec3 centre=restCentre(seat,uT);
    mat2 tumble=spun(spin*trait.w*5.);
    mat2 bank=spun(spin*seat.z*(trait.y-.5)*4.3);
    vec3 local=p-centre;
    local.yz=tumble*local.yz;n.yz=tumble*n.yz;
    local.xy=bank*local.xy;n.xy=bank*n.xy;
    float land=uT-impactOf(seat,trait);
    float sink=smoothstep(.11,.93,land);
    p=destination+local*(1.-.47*sink);
    p.y-=.49*sink;
  }
}
`
export const crust=paintKit+stoneSurface+seam+`
vec4 paint(Hit h){
  if(h.pos.y<.021)discard;
  float angle=mix(h.seat.x,h.seat.y,h.rest.x);
  float age=uT-strikeOf(cos(angle)*mix(inside(),outside(),h.rest.z)),id=h.trait.z;
  vec3 rock=h.rest*vec3(1.21,1.26,1.65)+id*12.;
  float closeness=min(abs(sin(h.seat.x)),abs(sin(h.seat.y)));
  float lamp=bell(age*3.2);
  float surge=bell((age+.37+.29*cos(angle))*8.42);
  float heat=(.54+.41*lamp+.38*bell(closeness*6.))*outAt(.86,2.7,age+.33*h.trait.x);
  vec3 sun=vec3(0.,2.65,.45)-h.pos;
  vec3 color=stoneLight(rock,id,h.pos,h.normal,.26,heat,sun,.71+lamp*3.1,uDeep,uBody,uGlow);
  float fracture=bell(sin(angle)*9.);
  float inner=outAt(.0,.09,h.rest.z);
  float lava=strata(rock*3.2+vec3(0.,0.,-uT*.42));
  float bright=unit((fracture*(.22+.78*smoothstep(-.02,.04,age))+inner*.53)*(.32+lava));
  color+=uBody*heat*(2.2*bright+.25*h.edge+.54*gloss(h.normal,h.view,16.));
  color+=uGlow*heat*heat*bright*bright*1.14;
  float azimuth=h.rest.x-.47+.43*(lava-.5)+.1*sin(17.*h.rest.z+9.*id);
  float thread=ink(azimuth,.013)+.52*ink(azimuth-.41*(h.rest.z-.3),.011);
  float route=1.-smoothstep(.42,.93,h.rest.z+.41*(lava-.5));
  float mineral=thread*route*(.24+.56*lamp)*(.42+.71*id);
  color*=.84+.37*lava;
  color+=(uBody+uGlow*.21)*mineral*heat;
  color+=(uBody*.64+uGlow*.18)*surge*route*(.24+.74*thread);
  float pool=bell((h.pos.y-.04)*3.1)*smoothstep(1.58,2.14,age)*outAt(uDuration-.96,uDuration-.17,uT);
  color+=uBody*pool*(lava+.36*h.edge);
  float shrink=smoothstep(uDuration-.79,uDuration-.04,uT);
  if(shrink>.0&&shrink>.66*lava+.34*h.rest.z)discard;
  color*=1.-.78*shrink;
  return vec4(color*(.75+.39*uPower),1.);
}
`
