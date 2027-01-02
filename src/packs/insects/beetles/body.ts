import {DoubleSide} from 'three'
import {bodies,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {tarsi} from './tarsi.js'
import {bodyFrame,jointed} from '../armature.js'
import {light} from '../cuticle.js'
import {anatomy} from './anatomy.js'
import {enamel} from './enamel.js'

const pose=frame+bodyFrame+`
uniform vec4 uShell;
uniform float uWidth,uBreed,uArm,uNod;
uniform vec3 uSocket;
void pose(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  if(part==0.||part==9.){
    float arch=smoothstep(1.09,1.72,-p.x);
    p.y+=uJoints.w*arch;
    n.xy=spun(-uJoints.w*arch)*n.xy;
  }
  if((part>=3.&&part<=8.)||(part==10.&&uBreed<.5)){
    if(part==5.){
      float root=uBreed<.5?.92:uBreed<1.5?.916:uBreed<2.5?1.048:.856;
      float joint=uBreed<.5?.179:uBreed<1.5?.401:uBreed<2.5?.179:.067;
      float y=uBreed<.5?.046:uBreed<1.5?.021:uBreed<2.5?.046:.067;
      vec3 base=vec3(root,y,joint*side);
      p-=base;
      float gust=.137*sin(uT*6.12+uPattern+side)+.541*uJoints.x;
      float up=.141*cos(uT*5.47+uPattern+side)+.341*uJoints.x;
      if(uBreed>1.5&&uBreed<2.5)up-=min(0.,uJoints.y)*.87;
      float tip=smoothstep(.017,uBreed>2.5?.941:.548,length(p));
      float lag=tip*(.081*sin(uT*11.+uPattern+side-3.46*tip)+.321*uJoints.x);
      p*=uArm;
      p.xz=spun(side*gust)*p.xz;n.xz=spun(side*gust)*n.xz;
      p.xy=spun(up+lag)*p.xy;n.xy=spun(up+lag)*n.xy;
      p+=base;
    }
    if(part==6.){
      vec3 fulcrum=vec3(.96,.042,.298*side);
      p-=fulcrum;p.x*=uArm;
      float opening=side*(.326*uJoints.z-.023+.006*sin(uT*8.+uPattern));
      p.xz=spun(opening)*p.xz;n.xz=spun(opening)*n.xz;
      p+=fulcrum;
    }
    if(part==7.)p.z+=side*.018*sin(uT*14.19+uPattern);
    if(part==8.)p.y*=uArm;
    p.x-=uShell.w;
    p.xy=spun(uJoints.y)*p.xy;n.xy=spun(uJoints.y)*n.xy;
    p.x+=uShell.w;
  }
  if((part>=2.&&part<=8.)||part==10.){
    vec2 base=vec2(uSocket.x,.086);
    p.xy=base+spun(uNod)*(p.xy-base);
    n.xy=spun(uNod)*n.xy;
  }
  p.z*=uWidth;n.z/=uWidth;
  carry(p,n);
}
`

const coat=enamel+`
uniform float uLength;
vec4 paint(Hit h){
  vec3 p=h.rest,n=h.normal,v=h.view;
  float tag=floor(h.part+.5);
  if(tag==4.)return vec4(glass(h)+lowLight(h),1.);
  float grain=lattice(p*86.+uPattern);
  float edge=fresnel(n,v,2.34),sun=keyed(n);
  vec3 c=patina(h,p,0.);
  if(tag==9.){
    float along=8.*(.055-p.x)/(1.662*uLength);
    float seam=abs(fract(along)-.5);
    float plate=1.-smoothstep(.387,.494,seam+.037*grain);
    float girdle=smoothstep(-.052,-.007,p.y+.069+1.23*p.z*p.z);
    float lucid=(.611+.39*plate)*(1.-.547*girdle);
    float depth=(.821+.24*grain)*(.981-.59*edge);
    float lantern=uEffort.w*depth*(.72+.387*lucid);
    vec3 ivory=mix(vec3(.168,.077,.004),vec3(.289,.392,.016),lucid);
    c=mix(c,ivory,.639)+vec3(.346,.861,.031)*edge*uEffort.w;
    c+=lantern*uGlow*(.62+1.716*lucid)+uEffort.w*vec3(.459,.421,.074)*plate;
    c*=1.-.233*smoothstep(.313,.521,seam);
  }else if(tag==0.||tag==1.){
    float plate=sin(p.x*31.+1.72*p.z*p.z);
    float stripe=smoothstep(.82,.99,plate)*smoothstep(.1,.5,abs(p.z));
    c*=.247+.097*plate;
    vec3 band=uBreed>1.5&&uBreed<2.5?vec3(.017,.044,.079):vec3(.115,.033,.004);
    c+=band*stripe+vec3(.013,.014,.026)*grain;
    c+=vec3(.041,.094,.153)*edge*(.518+.347*plate);
  }else if(tag==11.||tag==12.){
    float hinge=tag==12.?1.:.0;
    vec3 plate=mix(vec3(.032,.014,.021),vec3(.078,.046,.026)+uBody*.33,hinge);
    if(uBreed<.5)plate=mix(plate,vec3(.039,.126,.071),.819);
    c=lacquer(h,plate*(.71+.31*grain),91.);
    c+=vec3(.166,.131,.079)*(hinge*.43+edge*.391);
  }else if(tag==5.||tag==7.){
    float gold=smoothstep(1.034,1.571,p.x);
    c=lacquer(h,mix(vec3(.016,.01,.023),vec3(.134,.049,.008),gold),51.);
    c+=uGlow*.094*edge;
  }else if(tag==6.||tag==8.){
    float worn=smoothstep(.31,.467,p.y)+smoothstep(1.74,2.02,p.x);
    float striation=.5+.5*cos(231.*p.z+9.34*p.x+16.2*p.y+2.01*grain);
    c*=tag==8.?.424:.783;
    c+=vec3(.067,.017,.004)*(.437+.563*striation)*worn*(.33+.67*sun);
    float bevel=ink(fract(11.13*p.y+5.73*p.x+.17*grain)-.5,.087)*worn;
    c+=vec3(.061,.026,.008)*bevel;
    c+=vec3(.43,.58,.72)*gloss(n,v,116.)+vec3(.369,.174,.046)*(edge+.414*sky(n,v));
  }else if(uBreed>2.5&&tag==2.){
    float hood=length((vec2(p.x,p.z)-vec2(.376,.0))*vec2(4.52,4.29));
    float border=smoothstep(.87,1.019,hood+.04*grain);
    float hem=smoothstep(1.44,1.64,hood+.061*grain);
    vec3 scarlet=mix(uBody,vec3(.972,.63,.131),hem);
    c+=border*scarlet*(.34+.42*sun);
  }else if(uBreed>.5&&uBreed<2.5){
    vec3 collar=uBreed<1.5?vec3(.371,.177,.063):vec3(.139,.246,.414);
    float ledge=ink(abs(p.x-.293+.128*p.y),.023);
    c=c*.371+vec3(.006,.007,.009)*grain+collar*(.071*ledge+.773*edge+.104*sky(n,v));
    if(tag==10.)c*=1.49;
  }
  return vec4(c+lowLight(h),1.);
}
`
const legPaint=light+`
uniform float uBreed;
uniform vec4 uEffort;
uniform vec3 uLamp;
vec4 paint(Hit h){
  float ridge=ink(abs(h.rest.y-.821),.027);
  float warm=smoothstep(.52,.98,h.rest.y);
  vec3 hue=mix(vec3(.014,.009,.017),vec3(.066,.018,.009),warm);
  if(uBreed<.5)hue+=vec3(.008,.061,.037);
  vec3 c=lacquer(h,hue,51.)+vec3(.057,.023,.009)*ridge;
  float brass=ink(abs(h.rest.y-.076),.038)+.72*ridge;
  c+=vec3(.139,.071,.016)*brass*(.438+.562*keyed(h.normal));
  c+=vec3(.149,.16,.193)*fresnel(h.normal,h.view,2.1);
  vec3 delta=uLamp-h.pos;
  c+=uGlow*uEffort.w*.039/(.107+dot(delta,delta));
  return vec4(c,1.);
}
`

export function body({group,record:{form},detail,uniforms,own}){
  bodies(group,{name:'Beetle · pronotum, ventrites, jaws and segmented feelers',
    geometry:anatomy(form,detail,own),pose,paint:coat,detail,uniforms,side:DoubleSide})
  const girth={rosechafer:.772,stagbeetle:.841,rhinoceros:1.032,firefly:.572}[form]
  bodies(group,{name:'Beetle · hooked tarsi and alternating tripods',geometry:tarsi(detail),detail,uniforms,
    side:DoubleSide,copies:copiesOf(6,i=>[[i,i%2?1:-1,girth*(i<2?1.082:1),0],[0,0,0,0]]),
    pose:frame+jointed,paint:legPaint})
}
