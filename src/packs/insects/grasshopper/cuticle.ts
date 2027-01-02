import {eyes,light} from '../cuticle.js'

// The wing flash is hidden at rest. A muted trace of its turquoise remains
// in the tibiae and the glassy compound eyes.
const lichen=`
uniform float uStripe;
const vec3 coal=vec3(.024,.015,.017);
const vec3 wheat=vec3(.908,.692,.262);
const vec3 russet=vec3(.473,.149,.022);
const vec3 leaf=vec3(.167,.381,.042);
float grainAt(vec3 p){
  float resolve=1.-smoothstep(.59,1.82,length(fwidth(p)));
  return mix(.476,lattice(p+uPattern),resolve);
}
vec3 enamel(Hit h,vec3 dye,float grain){
  float key=keyed(h.normal);
  float edge=fresnel(h.normal,h.view,2.38);
  vec3 shell=lacquer(h,dye*(.643+.513*grain),79.);
  shell+=wheat*(.167*edge+.022)*(1.-.56*key);
  shell+=vec3(.051,.072,.024)*smoothstep(.648,.881,grain);
  return shell;
}
`

export const shell=eyes+lichen+`
vec4 paint(Hit h){
  vec3 p=h.rest;
  float part=floor(h.part+.007),id=h.part-part;
  float grain=grainAt(p*108.);
  if(part==4.){
    vec2 q=vec2(p.x-.771,p.y-.253);
    float lane=sin(q.y*79.+q.x*38.+.47*sin(32.*q.x));
    float pupil=smoothstep(.031,.103,length(q+vec2(.008,-.017)));
    vec3 c=glass(h)+vec3(.211,.091,.012)*pupil*(.67+.26*lane+.23*grain);
    return vec4(c,1.);
  }
  float marbling=strata(p*vec3(15.,18.,21.)+uPattern);
  float mottle=marbling+.1*grain;
  vec3 dye=mix(vec3(.067,.153,.026),leaf,smoothstep(.183,.693,mottle));
  if(part<.5){
    float joint=fract(6.195*(p.x+.258)-.22*p.y+.142);
    float vent=length(vec2(joint-.56,(p.y+.054-.061*p.x)*4.8));
    dye=mix(leaf,wheat,smoothstep(.017,.244,-p.y+.027));
    dye=mix(dye,russet,.45*ink(p.y+.036-.031*p.x,.051));
    dye*=.48+.655*smoothstep(.0,.116,joint)-.53*ink(joint-.927,.046);
    dye=mix(dye,coal,ink(vent,.113));
    dye*=.58+.46*smoothstep(.287,1.52,-p.x);
  }else if(part<3.5){
    float stripe=p.y-.092-.128*p.x+.071*sin(8.7*p.x)+.051*(mottle-.46);
    float stripeWidth=.046+.061*smoothstep(.39,.87,marbling);
    float cheek=smoothstep(.024,.241,abs(p.z));
    float dark=ink(stripe-uStripe,stripeWidth)*cheek;
    float piping=ink(stripe-uStripe+.09,.018)*cheek;
    float lip=ink(.351+.057*sin(13.*p.x)-p.y,.024);
    float pits=smoothstep(.661,.768,mottle);
    dye=mix(dye,vec3(.61,.551,.123),lip*.57+pits*.23);
    dye=mix(dye,coal,dark*(.987-.16*grain));
    dye=mix(dye,wheat,piping*.9);
    dye*=.56+.544*smoothstep(-.176,.214,p.y);
    if(part==2.){
      float saddle=abs(p.x-.237+.058*sin(12.*p.y));
      float ridge=ink(saddle-.106,.012);
      dye*=1.-.493*ink(saddle-.089,.014)+.188*ridge;
      if(id>.11)dye=mix(wheat,russet,.236+.311*mottle);
    }
    if(part==3.){
      float cheekbone=ink(p.y+.112-.061*sin(15.*p.x),.039);
      dye=mix(dye,wheat,.496*cheekbone);
      if(id>.32)dye=mix(wheat,russet,.415);
    }
  }else if(part==5.){
    float at=length(p-vec3(.891,.265,.112*sign(p.z)));
    dye=mix(wheat,coal,smoothstep(.01,.713,at));
    dye=mix(dye,russet,.526*ink(fract(15.8*at)-.5,.124));
  }else if(part==8.)return vec4(glass(h)+vec3(.325,.206,.063),1.);
  else if(part==9.)dye=mix(leaf,coal,.741);
  else if(part>=10.)dye=mix(leaf,wheat,.216+.188*grain)*(.41+.49*mottle);
  else dye=mix(coal,russet,.68*mottle);
  float fold=ink(length(vec2(p.x-.215,p.y-.126)),.12);
  float occlusion=part<1.5?.71+.126*fold:.997;
  if(part==3.)occlusion*=1.-.34*ink(p.x-.483,.043);
  return vec4(enamel(h,dye,grain)*occlusion,1.);
}
`
export const shanks=light+lichen+`
vec4 paint(Hit h){
  vec3 p=h.rest;
  float t=p.y,k=floor(h.part+.007),id=h.part-k;
  float gr=grainAt(p*vec3(101.,76.,93.));
  float marble=lattice(p*vec3(24.,17.,24.)+uPattern);
  float band=ink(t-.845,.066);
  vec3 dye=mix(leaf,wheat,t*.53+.17*gr);
  if(h.seat.x>3.5&&k<.5){
    float crossBar=t+.53*p.x+.091*marble+uStripe;
    float bar=max(ink(crossBar-.36,.053),ink(crossBar-.665,.077));
    float ribs=ink(fract(10.47*t+abs(p.x+.008)*4.42)-.5,.107);
    dye=mix(dye,russet,smoothstep(.016,.16,-p.x));
    dye=mix(dye,coal,.902*bar);
    float cord=ink(abs(p.x-.074*sin(3.21*t))-.034,.013);
    dye*=.634+.319*ribs+.273*marble+.237*cord;
    dye=mix(dye,wheat,.694*ink(p.x-.009,.011));
    if(id>.04)dye=id<.194?mix(wheat,leaf,.249):id>.334?russet:coal;
  }else if(h.seat.x>3.5&&k<1.5){
    dye=mix(coal,uBody*(1.21-.48*t),smoothstep(.117,.273,t));
    dye=mix(dye,wheat,.71*ink(t-.121,.053));
    if(id>.18)dye=mix(coal,wheat,.284*smoothstep(.044,.094,p.x));
  }else{
    dye=mix(dye,coal,.94*band);
    dye=mix(dye,russet,.62*ink(t-.361,.071));
    if(k>=2.)dye=mix(coal,russet,.61*gr);
  }
  return vec4(enamel(h,dye,gr),1.);
}
`
