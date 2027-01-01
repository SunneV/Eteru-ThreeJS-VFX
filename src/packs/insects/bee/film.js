import {light} from './chitin.js'

// Cell boundaries in span / chord coordinates. The vein radius is in
// physical units so the shorter cross veins stay thin in the close-up.
export const film=light+`
float twig(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  vec2 q=p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return dot(q,q);
}
float cells(vec2 uv,float hind){
  vec2 p=uv*vec2(2.68,1.);
  vec2 a=vec2(.01,.43),b=vec2(.73,.317),c=vec2(1.19,.196);
  vec2 d=vec2(1.6,.245),e=vec2(1.92,.152),f=vec2(2.46,.125);
  vec2 g=vec2(.6,.713),j=vec2(1.061,.61),k=vec2(1.42,.552);
  vec2 l=vec2(1.706,.505),m=vec2(2.035,.469),r=vec2(2.451,.342);
  float q=min(twig(p,a,b),twig(p,b,c));
  q=min(q,min(twig(p,c,d),twig(p,d,e)));
  q=min(q,min(twig(p,e,f),twig(p,f,vec2(2.62,.02))));
  q=min(q,min(twig(p,a,g),twig(p,g,j)));
  q=min(q,min(twig(p,j,k),twig(p,k,l)));
  q=min(q,min(twig(p,l,m),twig(p,m,r)));
  q=min(q,min(twig(p,b,j),twig(p,c,vec2(1.46,.006))));
  if(hind<.5){
    q=min(q,min(twig(p,d,k),twig(p,l,e)));
    q=min(q,min(twig(p,e,vec2(2.21,.415)),twig(p,j,vec2(1.27,.975))));
    q=min(q,min(twig(p,vec2(1.19,.827),vec2(1.612,.758)),twig(p,vec2(1.612,.758),l)));
    q=min(q,min(twig(p,vec2(1.612,.758),vec2(2.25,.923)),twig(p,m,vec2(2.32,.767))));
  }else q=min(q,min(twig(p,c,k),twig(p,k,vec2(1.71,.985))));
  return sqrt(q);
}
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,k=h.seat.y;
  vec3 n=h.normal,eye=h.view;
  float edge=min(min(v,1.-v),min(s,1.-s)*2.68);
  float cell=cells(h.uv,k),radius=mix(.012,.0035,s);
  float vein=ink(cell,radius),rib=ink(edge,.009+.019*(1.-v)*(1.-s));
  float rim=max(vein,rib)*(1.-k*(1.-smoothstep(.0,.11,v)));
  float dotWing=abs(dot(n,eye));
  float stripe=sin(36.*s+14.*v+7.*dotWing);
  float grain=lattice(vec3(s*51.,12.*v,uPattern));
  float film=.26*s+.093*v+.72*dotWing+.039*grain+.032*stripe;
  vec3 colours=.53+.47*cos(turn*(vec3(.16,.76,.49)+film));
  float shine=gloss(n,eye,48.)+.56*sky(n,eye);
  float sun=keyed(n),edgeLight=.24+.76*sun;
  vec3 opal=mix(vec3(.29,.55,.72),colours,.56);
  vec3 pane=mix(uBody*.71,opal,smoothstep(.03,.54,s))*(.55+.45*sun);
  pane+=uGlow*(.18*(1.-dotWing)+.072*grain+.063*stripe);
  vec3 gold=mix(umber(),uBody,.22+.44*edgeLight);
  float node=1.-smoothstep(.72,1.04,length((h.uv-vec2(.632,.042))*vec2(20.,17.)));
  vec3 c=mix(pane,gold,max(rim,node));
  float line=ink(cell-radius*.72,.0035);
  c+=mix(vec3(.93,1.,1.24),uGlow,.62)*(.36*line+.66*rib)*edgeLight;
  c+=vec3(.87,.965,1.)*shine*(.48+.53*rim);
  float a=.23+.17*sun+.13*(1.-dotWing)+.094*grain;
  return vec4(c,min(.97,a+.53*rim+.17*shine+.5*node));
}
`
