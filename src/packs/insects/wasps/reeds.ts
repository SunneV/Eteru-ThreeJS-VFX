import {copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pondFrame} from '../hornet/mirror.js'

// Keep the flight corridor free. A cluster of cattails grows behind the
// perch, arrowheads lean out over the left bank, ribbons fringe both sides.
export function shoots(p,roll){
  return copiesOf(p.count,i=>{
    const side=(p.mark===2&&i%3===0)||(p.mark===0&&i<4)?1:-1
    const a=2.4*i+p.pattern
    const x=side*roll.range(2.424,2.768),z=(side>0?-.537:-.828)+.276*Math.sin(a)-.059*p.layout
    const kind=p.mark===0?Number(i>1):p.mark+1
    const height=kind===0?roll.range(1.236,1.731):side<0?roll.range(.676,.997):roll.range(.867,1.286)
    return [[x,z,a,height],[kind,roll.range(.832,1.124),roll.range(-1,1),roll.next()]]
  })
}

export const rush=frame+pondFrame+`
vec3 surface(vec2 q){
  float u=q.y,v=2.*q.x-1.,kind=trait.x;
  vec2 dir=unitAt(seat.z),right=vec2(-dir.y,dir.x);
  float wind=.094*sin(3.47*uT+seat.z-2.441*u)+.082*dot(dir,breeze);
  float kick=uPond.y*(.713+.181*trait.z)+wind;
  float lean=(.33+.31*trait.w)*u*u;
  vec2 center=seat.xy+vec2(.356*kick*u*u,.0);
  float y=u*seat.w;
  vec2 d;
  if(kind<.5){
    float cob=smoothstep(.636,.723,u)*(1.-smoothstep(.883,.964,u));
    float stem=.023*(1.-smoothstep(.96,1.,u));
    float r=trait.y*(stem+.067*cob);
    center+=dir*lean*.492;
    d=unitAt(q.x*turn)*r;
  }else if(kind<1.5){
    float bevel=pow(max(0.,sin(3.141593*u)),.63);
    center+=dir*lean*1.54;
    d=right*v*bevel*.127*trait.y;
    y+=.041*v*v*bevel-.193*u*u;
  }else if(kind<2.5){
    float lip=smoothstep(.319,.546,u);
    float fan=pow(max(0.,sin(3.141593*smoothstep(.323,1.,u))),.784);
    float width=.021*(1.-u)+.339*fan*(1.+.179*trait.z);
    center+=dir*lean*(1.021+trait.w);
    y+=.092*v*v*fan-.189*abs(v)*lip*(1.-u);
    d=right*v*width;
  }else{
    float ribbon=sin(2.437*u)*pow(1.-u,.391);
    float twist=sin(4.516*u+seat.z+1.739*uT);
    center+=dir*(.31*u+lean)+right*.136*twist*u;
    y+=.106*twist*u*u+.06*v*v*ribbon;
    d=spun(.91*twist)*right*v*ribbon*.108;
  }
  vec2 xz=(center+d)*uPond.x;
  return vec3(xz.x*uDirection,water+y*uPond.x,xz.y);
}
`

export const rushDye=frame+`
vec4 paint(Hit h){
  float u=h.uv.y,v=abs(2.*h.uv.x-1.),kind=h.trait.x;
  float grain=lattice(vec3(h.uv*vec2(16.,33.),h.trait.y));
  float rib=ink(v,.074),edge=ink(1.-v,.049);
  float thread=ink(fract(v*7.9+.43*sin(u*5.)+.091*grain)-.5,.047);
  vec3 c=mix(vec3(.002,.021,.022),vec3(.039,.191,.069),u*.731+grain*.29);
  if(kind<.5){
    float cob=smoothstep(.647,.719,u)*(1.-smoothstep(.899,.947,u));
    vec3 silk=mix(vec3(.086,.019,.016),vec3(.523,.157,.044),grain);
    c=mix(c,silk,cob);
  }else{
    vec3 tip=kind<1.5?vec3(.237,.363,.107):kind<2.5?vec3(.511,.592,.121):vec3(.042,.349,.294);
    float vein=ink(fract(9.719*u-.638*v+.08*grain)-.518,.055);
    c=mix(c,tip,.261*u+.217*edge+.211*rib+.086*thread+.126*vein*step(1.5,kind));
  }
  c*=.81+.318*grain;
  c*=.344+.757*keyed(h.normal);
  c+=vec3(.093,.131,.121)*(.23*gloss(h.normal,h.view,33.)+.35*fresnel(h.normal,h.view,2.43));
  return vec4(c,1.);
}
`
