import {eyes,light} from '../cuticle.js'
import {reflected} from './mirror.js'

export const enamel=eyes+reflected+`
uniform float uLength;
vec3 mahogany(){
  return vec3(.059,.006,.003)+.102*uBody;
}
vec3 black(){
  return vec3(.006,.002,.003)+uDeep*.092;
}
vec3 brass(){
  return .816*uGlow+vec3(.057,.014,.0);
}
vec3 enamel(Hit h,vec3 pigment,float rough){
  vec3 n=h.normal,v=h.view;
  float g=lattice(h.rest*116.+uPattern);
  float grit=lattice(h.rest*34.);
  float pits=smoothstep(.71,.91,g);
  float detail=1.-smoothstep(.008,.025,length(fwidth(h.rest)));
  n=normalize(n+.052*detail*(cellular3(floor(h.rest*152.))-.5));
  float light=keyed(n),edge=fresnel(n,v,2.52);
  vec3 c=pigment*(.749+.198*grit+.218*g-.33*pits)*(.19+.872*light);
  float lobe=gloss(n,v,rough)*(.681+.319*grit);
  float skyward=smoothstep(-.16,.83,reflect(-v,n).y);
  c+=mix(vec3(.091,.027,.014),vec3(.141,.234,.396),skyward)*(.067+.557*edge);
  c+=vec3(.961,.682,.389)*(.36*lobe+.141*gloss(n,v,14.));
  c+=.38*vec3(.56,.774,1.)*sky(n,v)+.47*uGlow*edge*backlit(n);
  return c;
}
`
const pigment=enamel+`vec3 bands(Hit h,float segment){
  vec3 p=h.rest;
  float x=(-p.x-.41)/uLength;
  float a=atan(p.y+.036,abs(p.z)+.0001);
  float f=sin(2.7*a+.28*uPattern+segment*.53);
  float fleck=lattice(vec3(x*47.,a*12.,uPattern));
  float u=(x-.279)*4.461+.18*sin(2.83*a)+.035*f+.012*fleck;
  float notch=smoothstep(.55,.957,cos(5.41*a+.14*f));
  float gold=smoothstep(.337+.084*f,.361+.083*f,fract(u-.204*notch))*(1.-smoothstep(.97,.997,fract(u-.204*notch)));
  float tear=length(vec2((fract(u)-.543)*3.39,(a-.53+.061*f)*3.92));
  float k=1.-smoothstep(.71,.81,tear);
  float ring=segment<13.?.0:segment<14.?.263:.973;
  float fill=gold*(1.-k)*ring;
  vec3 base=mix(black(),mahogany(),1.-smoothstep(.01,.67,x));
  vec3 dye=mix(base,brass(),fill);
  float lap=pow(.5+.5*cos(u*turn),7.);
  dye=mix(dye,mahogany(),.246*lap);
  vec3 c=enamel(h,dye,101.);
  float seam=ink(fract(u-.203*notch)-.367,.018);
  float vent=length(vec2((fract(u)-.56)*7.42,(a+.137)*11.3));
  float collar=ink(abs(vent-.52),.132);
  float hairs=sin(151.*a+7.*fleck+5.33*u);
  c*=1.-.702*(1.-smoothstep(.384,.526,vent))+.053*hairs;
  c+=vec3(.195,.082,.021)*collar;
  c*=1.-.181*ink(abs(fract(u)-.941),.034);
  c+=vec3(.29,.146,.018)*lap*(.164+.24*fill);
  c+=vec3(.19,.097,.022)*seam;
  return c;
}
vec3 face(Hit h,float segment){
  vec3 p=h.rest;
  if(segment==4.||segment==5.)return glass(h);
  if(segment==3.||segment==9.){
    float stroke=length(vec2((abs(p.z)-.176)*4.8,(p.y+.08)*3.84));
    float cheek=1.-smoothstep(.74,.87,stroke+.055*sin(p.x*19.));
    float mask=smoothstep(.594,.788,p.x);
    vec3 dye=mix(mahogany(),mix(.58*uBody,brass(),max(cheek,segment==9.?1.:.0)),mask);
    float brow=1.-smoothstep(.061,.083,abs(p.z)+abs(p.y-.197)*.47);
    float jaw=ink(abs(p.z)+.139*p.y-.117,.017)*smoothstep(.056,.196,-p.y);
    float crest=ink(abs(p.z)-.121+.23*p.y,.012)*smoothstep(.046,.195,p.y);
    dye=mix(dye,black(),mask*max(brow,.728*jaw));
    dye+=mask*crest*vec3(.167,.055,.006);
    return enamel(h,dye,73.);
  }
  float root=1.-smoothstep(.887,1.396,p.x);
  float ridges=pow(.5+.5*cos((p.x+p.y*.23)*71.),3.);
  vec3 dye=mix(black(),mahogany(),root+.13*ridges);
  if(segment==6.)dye=mix(dye,brass(),.134*root);
  return enamel(h,dye,95.);
}
`
export const shell=pigment+`
vec4 paint(Hit h){
  float segment=floor(h.part+.5);
  vec3 color;
  if(segment>10.)color=bands(h,segment);
  else if(segment>2.&&segment<10.)color=face(h,segment);
  else{
    vec3 p=h.rest;
    float arch=smoothstep(.1,.283,p.y);
    float mantle=smoothstep(.019,.169,abs(p.z)-.037*sin(p.x*9.));
    vec3 dye=mix(black(),mahogany(),segment==2.?.881:.16+.418*mantle*arch);
    dye=mix(dye,.379*uBody,ink(abs(p.z)-.145-.077*p.x,.028)*arch);
    float stripe=ink(abs(p.z)-.312+.206*p.x,.015);
    float collar=ink(p.x-.22-.37*abs(p.z),.017);
    dye=mix(dye,brass(),.165*stripe+.51*collar);
    color=enamel(h,dye,87.);
    color*=.874+.136*sin(7.*p.x+12.*p.z);
  }
  return finishImage(h,vec4(color,1.));
}
`

export const foot=light+reflected+`
vec4 paint(Hit h){
  float ring=ink(h.rest.y-.89,.056);
  vec3 dye=mix(vec3(.052,.006,.003),uBody,.225*smoothstep(.27,.76,h.rest.y)+.349*ring);
  dye=mix(dye,umber(),.857*smoothstep(1.63,2.76,h.part+h.rest.y*.4));
  float joint=1.-smoothstep(.018,.115,min(abs(h.rest.y),abs(1.-h.rest.y)));
  float hair=step(.24,h.part-floor(h.part+.25));
  vec3 c=lacquer(h,dye,67.)*(1.-.34*joint)+.094*hair*uGlow;
  float wet=1.-smoothstep(.0,.17,abs(h.pos.y-water));
  c+=vec3(.542,.78,.924)*wet*(.61*fresnel(h.normal,h.view,2.1)+.52*gloss(h.normal,h.view,62.));
  return finishImage(h,vec4(c,1.));
}
`
