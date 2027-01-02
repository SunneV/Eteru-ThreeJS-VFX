import {eyes} from '../cuticle.js'

// The iridescent layer follows the rest coordinates, with a second broad
// reflection from the sky. A normal derived from the local height field
// keeps grooves on the shell as the camera travels over the shoulder.
export const enamel=eyes+`
uniform float uBreed;
uniform vec4 uEffort;
uniform vec3 uLamp;
vec3 patina(Hit h,vec3 p,float groove){
  vec3 n=h.normal,v=h.view;
  vec3 a=dFdx(h.pos),b=dFdy(h.pos);
  vec3 x=cross(b,n),y=cross(n,a);
  float area=dot(a,x);
  float grain=lattice(97.*p+uPattern),d=lattice(33.*p+uPattern);
  float scale=1.-smoothstep(.006,.026,length(fwidth(p)));
  float relief=scale*(.00074*(grain-.53)+.00048*d-.00233*groove);
  n=normalize(n-(dFdx(relief)*x+dFdy(relief)*y)*sign(area)/max(.000001,abs(area)));
  vec3 ray=reflect(-v,n);
  float edge=fresnel(n,v,2.38);
  float sun=keyed(n),band=dot(ray,normalize(vec3(-.25,.78,.484)));
  float skyBand=smoothstep(.22,.38,band)*(1.-smoothstep(.43,.68,band));
  float line=1.-smoothstep(.0,.173,abs(band-.694));
  float light=gloss(n,v,169.)+.138*gloss(n,v,23.);
  float blue=smoothstep(.16,.91,ray.y);
  float rim=sky(n,v)*.74+edge*(.17+.54*backlit(n));
  vec3 dye=uBody,reflection=mix(vec3(.216,.38,.619),vec3(.69,.861,.997),blue);
  if(uBreed<.5){
    float facing=dot(n,v);
    float phase=9.71*facing+1.24*p.x+.63*p.z+1.03*d+.82*sin(uPattern)+.89;
    vec3 foil=.5+.5*cos(phase+vec3(-.2,1.37,3.8));
    float brass=smoothstep(.467,.92,1.-facing+.131*p.y);
    dye=.271*uBody+vec3(.001,.014,.026)+vec3(.021,.089,.074)*foil;
    dye=mix(dye,vec3(.673,.285,.003),.754*brass);
    reflection=mix(reflection,vec3(.139,1.08,.536)+.46*foil,.684);
    dye+=vec3(.113,.041,.002)*edge+vec3(.129,.079,.005)*line;
    dye+=.092*foil*skyBand+.074*foil*gloss(n,v,37.);
    light*=.749;
  }else if(uBreed<1.5){
    float copper=.5+.5*sin(p.z*11.41+4.7*p.x+uPattern+1.99*d);
    dye*=.231+.484*copper;
    dye+=vec3(.032,.009,.006)*d;
    reflection=mix(reflection,vec3(1.03,.473,.187),.388+.32*edge);
  }else if(uBreed<2.5){
    dye=vec3(.004,.006,.013)+vec3(.009,.015,.028)*d+.031*uBody;
    reflection=mix(vec3(.149,.283,.479),vec3(.663,.813,1.),blue);
    reflection+=vec3(.473,.209,.061)*smoothstep(.261,.83,-ray.y);
    light*=.81;
  }else{
    dye=mix(vec3(.017,.016,.034),vec3(.051,.042,.054),d);
    reflection*=.73;
    light*=.584;
  }
  dye*=.714+.217*d+.193*grain-.558*groove;
  vec3 c=dye*(vec3(.199,.237,.251)+vec3(.953,.91,.777)*sun);
  float horizon=1.-smoothstep(.0,.137,abs(ray.y-.237+.132*ray.x));
  float ribbon=1.-smoothstep(.06,.274,abs(ray.x+.31*ray.z-.341));
  c+=reflection*(.003+.053*skyBand+.073*line+.197*rim+.021*blue+.073*horizon+.052*ribbon*blue);
  c+=vec3(.229,.326,.421)*edge*(.13+.45*backlit(n));
  c+=vec3(1.,.927,.778)*(.649*light+rim*.177)*(1.-.52*groove);
  return c;
}
vec3 lowLight(Hit h){
  vec3 delta=uLamp-h.pos;
  float facing=max(.0,dot(h.normal,normalize(delta)));
  return uGlow*uEffort.w*(.013+.18*facing)/(.114+dot(delta,delta));
}
`
