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
  float relief=scale*(.00068*(grain-.53)+.00043*d-.00179*groove);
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
    dye=.492*uBody+vec3(.001,.028,.021)+vec3(.036,.103,.071)*foil;
    dye=mix(dye,vec3(.616,.278,.003),.683*brass);
    reflection=mix(reflection,vec3(.231,.976,.539)+.5*foil,.591);
    dye+=vec3(.113,.041,.002)*edge+vec3(.129,.079,.005)*line;
    dye+=.061*foil*skyBand+.062*foil*gloss(n,v,37.);
    light*=.613;
  }else if(uBreed<1.5){
    float copper=.5+.5*sin(p.z*11.41+4.7*p.x+uPattern+1.99*d);
    dye*=.27+.411*copper;
    dye+=vec3(.013,.005,.006)*d;
    reflection=mix(reflection,vec3(.927,.432,.221),.351+.32*edge);
  }else if(uBreed<2.5){
    dye=vec3(.003,.005,.009)+vec3(.009,.013,.024)*d+.019*uBody;
    reflection=mix(vec3(.139,.252,.414),vec3(.547,.741,.929),blue);
    light*=.81;
  }else{
    dye=mix(vec3(.017,.016,.034),vec3(.051,.042,.054),d);
    reflection*=.73;
    light*=.584;
  }
  dye*=.784+.217*d+.193*grain-.414*groove;
  vec3 c=dye*(vec3(.199,.237,.251)+vec3(.953,.91,.777)*sun);
  c+=reflection*(.004+.064*skyBand+.051*line+.157*rim+.029*blue);
  c+=vec3(1.,.927,.778)*(.649*light+rim*.177)*(1.-.52*groove);
  return c;
}
vec3 lowLight(Hit h){
  vec3 delta=uLamp-h.pos;
  float facing=max(.0,dot(h.normal,normalize(delta)));
  return uGlow*uEffort.w*(.013+.18*facing)/(.114+dot(delta,delta));
}
`
