import {light,facets} from '../../materials/satin.js'

const lime=light+`
uniform float uBlush;
vec3 chlorophyll(Hit h,float glaze){
  vec3 p=h.rest;
  float fiber=lattice(p*vec3(19.,11.,28.)+uPattern);
  float ochre=.098+.36*fiber+.39*glaze;
  vec3 deep=mix(uBody*.362,vec3(.042,.133,.011),.46);
  return mix(deep,mix(uBody,vec3(.754,.793,.056),.43),ochre);
}
`

// A pale line divides the leathery forewings. The brown markings sit
// on that moving surface, with finer branches following each raised rib.
export const bladeColor=lime+`
uniform float uSpot;
vec4 paint(Hit h){
  curtain(h);
  float k=h.part;
  vec3 p=h.rest;
  float u=(.272-p.x)/2.311,z=abs(p.z);
  float side=sign(p.z);
  float w=.061+.616*pow(max(.0,sin(u*2.886)),.907);
  w*=1.-.679*smoothstep(.727,1.04,u);
  float v=z/(w+.028);
  vec3 q=vec3(11.714*u,6.136*p.z,uPattern);
  float wash=lattice(q);
  float detail=lattice(6.6*q);
  float grain=lattice(17.317*q);
  float shade=.149+.27*wash+.14*detail+.32*v;
  vec3 c=chlorophyll(h,shade);
  vec3 gold=vec3(.741,.714,.116);
  vec3 rust=vec3(.314,.084,.013);
  float shaft=u-.199*z-.097*z*z+.014*sin(z*16.+uPattern);
  float arch=shaft+.019*side*sin(8.87*u);
  float run=arch*9.169;
  float vein=ink(fract(run)-.5,.018);
  float small=ink(fract(4.*run+1.411*z)-.5,.044);
  float net=ink(fract(13.13*z+.66*sin(10.73*run))-.5,.043);
  float edge=smoothstep(.671,1.02,v+.118*(wash-.47));
  float scorch=smoothstep(.586,.896,detail+.226*wash+.077*side)*edge;
  c=mix(c,gold,.214*edge+.23*vein+.17*small+.114*net);
  c=mix(c,rust,.77*scorch*uBlush);
  c*=.699+.242*grain+.163*sin(6.283*run);
  if(k<1.998){
    float stripe=smoothstep(.361,.854,v+.152*wash);
    c=mix(c,vec3(.394,.542,.061),.35)*(.44+.51*stripe);
    c+=gold*.33*edge;
    if(k>.948)c=mix(rust,gold,.286+.49*wash);
    if(k>1.084&&k<1.16)c=vec3(.106,.022,.004);
  }else if(k<2.061){
    float axis=ink(z,.019+.009*wash);
    c=mix(c,mix(gold,uGlow,.18),.723*axis);
    c*=1.-.389*ink(z-.049,.021)-.193*ink(fract(run)-.455,.029);
    vec2 polar=(p.xz-vec2(-1.116+.066*side,.433*side))*vec2(.849,1.051);
    float r=length(polar)/uSpot+.018*(detail-.5);
    c=mix(c,gold,1.-smoothstep(.068,.095,r));
    c=mix(c,vec3(.059,.021,.006),1.-smoothstep(.044,.067,r));
    c=mix(c,vec3(.584,.237,.054),1.-smoothstep(.024,.043,r));
    c=mix(c,rust,.39*smoothstep(.78,.93,grain)*smoothstep(.42,.59,wash));
  }else{
    c=mix(gold,vec3(.817,.841,.343),.41+.36*wash);
    if(k>2.171)c*=.833;
  }
  float back=.242+.178*edge;
  c=silk(h,c,.174,back);
  c+=uGlow*.246*fresnel(h.normal,h.view,2.7)*smoothstep(.52,.91,v);
  c*=.747+.279*smoothstep(.093,.257,u);
  return vec4(c,1.);
}
`
export const headColor=lime+facets+`
vec4 paint(Hit h){
  curtain(h);
  float k=h.part;
  vec3 p=h.rest;
  if(k>1.253&&k<1.37){
    vec3 c=facetedEye(h,vec3(.404,.273,.016),vec3(.094,.026,.004),.819,112.);
    return vec4(.738*c,1.);
  }
  float side=smoothstep(.007,.152,abs(p.z));
  vec3 c=chlorophyll(h,.321+.132*side);
  float spine=ink(p.z,.017);
  c+=vec3(.481,.378,.062)*spine*smoothstep(.077,.134,p.y);
  c*=.639+.419*smoothstep(-.123,.067,p.y);
  if(k>.191&&k<.249)c+=vec3(.076,.124,.03);
  if(k>.271&&k<.401)c*=.47;
  if(k>.484&&k<.931)c=vec3(.652,.617,.031);
  if(k>1.375)c=mix(c,vec3(.129,.036,.004),smoothstep(.087,.201,-p.y));
  if(k>1.64)c=mix(vec3(.101,.043,.005),vec3(.904,.553,.063),.4+.39*sin(p.x*182.));
  return vec4(silk(h,c,.343,.14),1.);
}
`
export const legColor=lime+`
vec4 paint(Hit h){
  curtain(h);
  float k=h.part;
  vec3 p=h.rest;
  float a=abs(p.x),end=abs(2.*p.y-1.);
  vec3 c=chlorophyll(h,.427+.526*end);
  float rip=lattice(23.*p+uPattern);
  float line=ink(fract((p.y-a*.83)*8.13)-.5,.06);
  float outer=smoothstep(.063,.188,a+.11*end+.063*(rip-.42));
  c=mix(c,vec3(.766,.748,.183),.3*line+.41*outer);
  c*=1.-.414*ink(end-.826,.051);
  c=mix(c,vec3(.291,.079,.014),.755*outer*smoothstep(.41,.89,rip)*uBlush);
  if(k>1.962)c=mix(vec3(.151,.04,.003),vec3(.487,.396,.026),.5+.43*cos(19.*p.y));
  if(fract(k+.022)>.22&&k<1.92)c=mix(c,uGlow,.41);
  if(k>3.18)c=vec3(.036,.012,.002);
  return vec4(silk(h,c,.182,.363),1.);
}
`
