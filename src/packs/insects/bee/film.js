import {light} from '../cuticle.js'
import {venation} from '../venation.js'

export const film=light+venation+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,k=h.seat.y;
  vec3 n=h.normal,eye=h.view;
  float edge=min(min(v,1.-v),min(s,1.-s)*2.68);
  float cell=cells(h.uv,k),radius=mix(.013,.0047,s);
  float vein=ink(cell,radius),rib=ink(edge,.009+.019*(1.-v)*(1.-s));
  float rim=max(vein,rib)*(1.-k*(1.-smoothstep(.0,.11,v)));
  float dotWing=abs(dot(n,eye));
  float relief=1.-smoothstep(.0,.053,cell);
  float corrugation=cos(cell*111.)*relief;
  float silk=sin(149.*s+6.*v+3.*sin(v*13.))*(1.-smoothstep(.02,.049,fwidth(s)));
  float stripe=sin(36.*s+14.*v+7.*dotWing);
  float grain=lattice(vec3(s*51.,12.*v,uPattern));
  float film=.26*s+.093*v+.72*dotWing+.039*grain+.032*stripe+.047*corrugation+.011*silk;
  vec3 colours=.53+.47*cos(turn*(vec3(.16,.76,.49)+film));
  float shine=gloss(n,eye,48.)+.56*sky(n,eye);
  float sun=keyed(n),edgeLight=.24+.76*sun;
  vec3 opal=mix(vec3(.29,.55,.72),colours,.56);
  vec3 pane=mix(uBody*.71,opal,smoothstep(.03,.54,s))*(.55+.45*sun);
  pane+=uGlow*(.18*(1.-dotWing)+.072*grain+.063*stripe);
  pane+=vec3(.125,.221,.28)*(.19*silk+.47*relief);
  vec3 gold=mix(umber(),uBody,.22+.44*edgeLight);
  float node=1.-smoothstep(.72,1.04,length((h.uv-vec2(.632,.042))*vec2(20.,17.)));
  vec3 c=mix(pane,gold,max(rim,node));
  float line=ink(cell-radius*.72,.0035);
  c+=mix(vec3(.93,1.,1.24),uGlow,.62)*(.36*line+.66*rib)*edgeLight;
  c+=vec3(.87,.965,1.)*shine*(.48+.53*rim);
  float a=.24+.17*sun+.16*(1.-dotWing)+.094*grain+.107*relief;
  return vec4(c,min(.97,a+.53*rim+.17*shine+.5*node));
}
`
