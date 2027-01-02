import {light,facets} from '../../materials/satin.js'

const nacre=light+`
uniform float uBlush;
vec3 cream=vec3(1.,.871,.715);
vec3 ruby=vec3(.39,.012,.057);
vec3 orchid(Hit h,float blush){
  vec3 p=h.rest;
  float pulp=lattice(18.*p+uPattern);
  float mottling=lattice(66.*p+uPattern);
  float freckles=smoothstep(.706,.837,mottling)*smoothstep(.41,.65,pulp);
  float red=clamp((blush+.235*(pulp-.52))*uBlush,.0,1.1);
  vec3 c=mix(cream,mix(vec3(.951,.049,.223),uBody,.545),smoothstep(.0,.93,red));
  c=mix(c,mix(ruby,uDeep,.44),.71*smoothstep(.819,1.137,red)+.22*freckles);
  return c*(.933+.108*mottling);
}
vec3 jointColor(vec3 c,float d){
  c=mix(c,vec3(.924,.49,.136),.51*smoothstep(.785,.969,d));
  return mix(c,vec3(.18,.022,.031),smoothstep(.964,1.017,d));
}
`

export const trunkColor=nacre+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part,z=abs(p.z);
  vec3 c;
  if(k>7.){
    float section=(k-8.)*10.;
    float edge=z/(.52-.277*smoothstep(.381,1.121,p.y));
    float sweep=.059*sin(69.*z+uPattern+section);
    float v=.638*p.y-.626*p.x-.473*z;
    float vein=ink(fract(v*15.+.053*sin(z*57.)+sweep)-.5,.041);
    float band=smoothstep(.298,.903,edge+.263*sweep);
    c=orchid(h,.163+.64*band+.208*smoothstep(.49,1.0,p.y)+sweep);
    c=mix(c,cream,.32*vein*band);
    c*=.897+.083*sin(section*1.41)+.073*abs(h.normal.y);
    if(k>8.94)c=vec3(.29,.016,.045);
  }else if(k>.95){
    float collar=abs(p.x-.445+.101*p.y+.035*sin(14.*p.z));
    c=orchid(h,.212+.56*smoothstep(.096,.194,z)+.3*smoothstep(.61,.79,p.x));
    c=mix(c,vec3(.75,.763,.132),1.-smoothstep(.048,.076,collar));
    c=mix(c,mix(vec3(.063,.193,.022),vec3(.343,.47,.045),keyed(h.normal)),
      1.-smoothstep(.031,.057,collar));
    if(k>1.28)c=mix(ruby,uDeep,.38);
  }else{
    c=orchid(h,.29+.57*smoothstep(.062,.186,z));
    c*=.66+.421*smoothstep(-.15,.152,p.y);
    if(k>.19)c=mix(c,cream,.438);
  }
  return vec4(silk(h,c,.41,.315),1.);
}
`

export const faceColor=nacre+facets+`
vec4 paint(Hit h){
  curtain(h);
  float k=h.part;
  vec3 p=h.rest;
  float z=abs(p.z);
  if(k>1.85&&k<2.4){
    float band=smoothstep(.011,.142,p.y);
    vec3 ivory=mix(vec3(.847,.407,.162),vec3(.939,.807,.396),band);
    vec3 c=facetedEye(h,ivory,mix(vec3(.313,.056,.084),uBody,.237),.982,98.);
    c*=.713+.251*band;
    return vec4(c,1.);
  }
  vec3 c=orchid(h,.14+.275*smoothstep(.06,.211,z)+.561*smoothstep(.153,.266,p.y));
  if(k>3.97){
    float a=length(p-vec3(.16,.109,.11*sign(p.z)));
    c=mix(vec3(.033,.007,.024),vec3(.821,.233,.021),ink(fract(14.*a)-.49,.129));
    c=mix(c,cream,.72*(1.-smoothstep(.01,.147,a)));
  }else if(k>2.91){
    c=jointColor(orchid(h,.416+1.5*z),4.12*max(p.x,-p.y));
  }else{
    float streak=abs(z-.174-.492*p.y);
    c=mix(c,ruby,.511*ink(streak,.012)*smoothstep(.011,.096,p.x));
    c*=1.-.231*smoothstep(.181,.266,z);
    if(k>.681&&k<.742)c*=vec3(.533,.216,.318);
    if(k>.792&&k<.866)c=mix(ruby,cream,.79);
    if(k>.59&&k<.641)c=vec3(.44,.07,.031);
  }
  return vec4(silk(h,c,.471,.282),1.);
}
`

export const legsColor=nacre+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part,y=p.y,fromKnee=abs(2.*y-1.);
  vec3 c;
  if(k<.98&&k>.371){
    float v=y-.107*p.x;
    float theta=abs(p.x)/(.014+(.179+.188*v)*pow(max(.0,sin((v-.038)*3.385)),.76));
    float ridge=v-.591*abs(p.x)-.658*p.x*p.x+.019*sin(19.*v+uPattern);
    float thick=ink(fract(ridge*7.7)-.5,.031);
    float filigree=ink(fract(31.*ridge-.82*theta)-.5,.057);
    float edge=smoothstep(.27,1.04,theta+.093*sin(23.*v));
    c=orchid(h,.129+.769*edge+.284*fromKnee-.125*theta*sin(v*31.+uPattern));
    c=mix(c,ruby,.315*thick*smoothstep(.037,.193,abs(p.x)));
    c+=cream*(.09*filigree+.286*ink(p.x,.011));
  }else{
    float cuts=sin((y+.281*p.x)*(k>1.942?27.:13.));
    float tone=.376+.446*fromKnee+.137*cuts;
    c=orchid(h,tone);
    if(k>1.94)c=mix(uDeep*.69,vec3(.876,.406,.113),.53+.47*cuts);
    if(k>3.162)c=vec3(.087,.009,.021);
  }
  return vec4(silk(h,c,.36,.509),1.);
}
`

export const trapColor=nacre+`
vec4 paint(Hit h){
  curtain(h);
  vec3 p=h.rest;
  float k=h.part,y=p.y;
  float blade=smoothstep(.42,.748,y);
  vec3 c=orchid(h,.242+.34*abs(2.*y-1.)+.332*smoothstep(-.041,.124,p.x));
  if(fract(k+.022)>.395||k>3.15){
    float l=p.x+(k<2.?-.066:-.01);
    c=mix(vec3(.924,.566,.218),ruby,smoothstep(.021,.065,l));
    c=mix(c,vec3(.052,.006,.02),smoothstep(.044,.094,l));
  }else if(k>2.98){
    c=mix(ruby,vec3(.878,.39,.148),.5+.47*sin(23.*y));
  }else if(k>.931&&k<1.998){
    float fold=abs(p.z)+p.x*.37;
    float streak=ink(fold-.124-.023*sin(3.21*y),.015);
    float comb=ink(fract((y-.497*p.x)*12.)-.5,.084);
    c=mix(c,ruby,.63*streak+.17*comb*blade);
    if(k>1.18)c=cream;
  }
  return vec4(silk(h,c,.398,.237),1.);
}
`
