import {frame} from '../../../../core/choreography/variation.js'
import {bodyFrame} from '../../armature.js'
import {light} from '../../cuticle.js'

// The rolled lateral rim and the narrow suture meet the pronotum at
// different angles. Close the inner and outer skins along all four edges.
export const cases=frame+bodyFrame+`
vec3 surface(vec2 q){
  float s=q.x,v=q.y,side=seat.x,t=uTools.x;
  float u=1.-abs(v*2.-1.);
  float phi=1.493*u;
  float inside=smoothstep(.493,.509,v)*outAt(.939,1.,u)*smoothstep(.007,.051,u);
  inside*=outAt(.951,1.,s)*smoothstep(.009,.051,s);
  float flute=.5+.5*cos(turn*5.2*u+.483*sin(4.91*s));
  float raised=.0053*flute*flute*flute+.009*bell((u-.932)*26.);
  raised+=.008*bell((s-.936)*37.)+.007*bell((u-.068)*29.);
  float w=(.284-.007*s+.036*sin(s*3.23))*(1.-.057*inside)+raised;
  float along=.249-.967*s-.011*sin(u*3.14)+.103*s*s*u*u;
  along-=.051*(1.-s)*(1.-s)*(1.-u)*(1.-u);
  along+=.064*pow(s,7.)*pow(abs(u*2.-1.),3.);
  vec3 pivot=vec3(.227,.157,.232);
  float y=.066+(.179+.033*sin(3.13*s)+raised)*cos(phi)-.019*inside-.014*s;
  y+=.011*bell((s-.933)*27.)-.018*pow(s,9.);
  vec3 p=vec3(along,y,.006+w*sin(phi))-pivot;
  p.yz=spun(.243*t)*p.yz;
  p.xz=spun(-1.203*t)*p.xz;
  p.xy=spun(-1.376*t-.055*uEffort.w*sin(uEffort.x+.19*side))*p.xy;
  p+=pivot;
  p.z*=side;
  return world(p);
}
`
export const amber=light+`
vec4 paint(Hit h){
  float s=h.uv.x,v=1.-abs(h.uv.y*2.-1.);
  float grain=lattice(vec3(s*127.,v*73.,uPattern));
  float dust=lattice(vec3(s*49.,v*19.,uPattern));
  float edge=max(ink(v-.951,.034),ink(1.-s,.024));
  float seam=ink(v,.037)+ink(s-.062,.017);
  float crease=ink(s-.889,.014)+ink(v-.867,.019);
  float veins=sin(v*96.+s*3.+grain);
  float pits=smoothstep(.679,.868,dust);
  float scratch=ink(sin(v*123.+s*3.476+.216*grain),.14)*dust;
  float blotch=bell((v-.671)*3.11)*smoothstep(.094,.733,s);
  vec3 color=mix(umber(),uBody,.354+.552*blotch);
  color=mix(color,uGlow,.187*blotch+.219*edge+.131*scratch);
  color*=.774+.231*grain+.039*veins-.374*pits;
  color*=1.-min(.781,.604*seam+.331*crease);
  color*=1.-.473*smoothstep(.496,.539,h.uv.y);
  vec3 c=lacquer(h,color,134.)+vec3(.251,.342,.413)*sky(h.normal,h.view);
  c*=.614+.389*smoothstep(.024,.149,s);
  return vec4(c,1.);
}
`
