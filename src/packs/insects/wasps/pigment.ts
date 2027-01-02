import {light} from '../cuticle.js'
import {reflected} from '../hornet/mirror.js'
import {enamel} from '../hornet/chitin.js'

const bands=enamel+`
uniform float uMark;
vec3 jet(){
  return vec3(.005,.003,.008)+uDeep*.243;
}
vec3 stripes(Hit h,float tag){
  vec3 p=h.rest;
  float x=(-p.x-.41)/uLength;
  float a=atan(p.y+.036,abs(p.z)+.0001);
  float fleck=lattice(vec3(x*47.,a*12.,uPattern));
  float wave=.02*fleck+.041*sin(uPattern+.71*tag+2.55*a);
  float lane=x+.031*sin(2.94*a)+.34*wave;
  float bar=fract((lane-.262)*4.279);
  vec3 dye=jet();
  if(uMark<.5){
    float orange=smoothstep(.924,.942,lane)*(1.-smoothstep(1.22,1.255,lane));
    float lip=ink(lane-1.214,.023);
    float seam=ink(lane-.461,.017)+ink(lane-.677,.009);
    dye=mix(dye,mix(uBody,uGlow,.077+.346*lip+.211*fleck),orange);
    dye+=uBody*.296*seam;
    dye+=vec3(.058,.011,.003)*smoothstep(1.38,1.69,lane);
  }else if(uMark<1.5){
    float chevron=max(0.,1.-1.74*abs(a-1.54));
    float notch=max(0.,1.-3.87*abs(a-.784-.37*wave));
    float spot=length(vec2((bar-.513)*5.644,(a-.324-wave)*5.44));
    float cut=.222+.46*chevron+.176*notch;
    float yellow=smoothstep(cut,cut+.031,bar)*smoothstep(.747,.871,spot);
    yellow*=smoothstep(.217,.249,lane);
    dye=mix(dye,mix(uBody,uGlow,.681+.26*fleck),yellow);
  }else{
    float angle=sin(a*4.53+.581*wave);
    float tile=fract((lane-.497)*4.798+.107*angle);
    float stripe=smoothstep(.517+.109*angle,.56+.089*angle,tile);
    float flank=length(vec2((lane-.556)*8.34,(a-.136)*2.71));
    float color=max(stripe*smoothstep(.652,.771,lane),1.-smoothstep(.791,.906,flank));
    dye=mix(dye,mix(uBody,uGlow,.684+.153*fleck),color);
    dye+=vec3(.107,.025,.002)*ink(lane-.167,.048);
  }
  float pit=length(vec2((bar-.273)*8.64,(a+.039)*9.67));
  float pore=1.-smoothstep(.29,.531,pit);
  float poreRim=ink(pit-.501,.064);
  float thread=ink(bar-.943,.043)*smoothstep(.25,.762,lane);
  vec3 c=enamel(h,dye,111.);
  c*=1.-.741*pore-.207*thread;
  c+=mix(uBody,uGlow,.322)*(.137*poreRim+.037*thread);
  return c;
}
`

export const shell=bands+`
vec3 thorax(Hit h,float tag){
  vec3 p=h.rest;
  float z=abs(p.z),v=p.y+.058*sin(3.41*p.x);
  float ridge=ink(z-.144+.09*p.x,.028)*smoothstep(.207,.323,v);
  float collar=ink(p.x-.354+z*.416,.046)*smoothstep(.006,.111,p.y);
  float shoulder=1.-smoothstep(.694,.958,length(vec2((v-.023)*6.66,(p.x-.155)*9.33)));
  float apron=1.-smoothstep(.653,.829,length(vec2((p.x+.306)*7.643,(z-.119)*9.397)));
  float shield=apron*smoothstep(.16,.29,p.y);
  float detail=max(max(collar,shoulder),max(shield,ridge));
  vec3 dye=jet()+.024*uBody;
  if(uMark<.5)dye+=uBody*(.077*detail+.051*ridge+.023*step(1.5,tag));
  else dye=mix(dye,brass(),detail*(uMark<1.5?.92:.873));
  vec3 c=enamel(h,dye,68.);
  // A cool sky reflection separates the raised plate from the dark
  // shoulder of the hornet and catches the narrow paper wasp waist.
  c+=vec3(.049,.082,.141)*(ridge+.396*collar)*(.33+.67*keyed(h.normal));
  return c*(.912+.081*sin(7.*p.x+12.*p.z));
}
vec3 face(Hit h,float tag){
  vec3 p=h.rest;
  if(tag==4.||tag==5.)return glass(h);
  float z=abs(p.z);
  vec3 dye=jet();
  if(tag==3.||tag==9.){
    float front=smoothstep(.577,.837,p.x);
    float brow=ink(z-.062-.41*p.y,.031)*smoothstep(.04,.139,p.y);
    float signum=1.-smoothstep(.042,.065,length(vec2(z,p.y+.03)));
    float speck=1.-smoothstep(.023,.037,length(vec2(z-.106,p.y+.143)));
    float mark=uMark<.5?.136*brow:max(brow,max(speck,signum));
    vec3 plate=uMark<.5?mix(uBody,uGlow,.246):brass();
    float cheek=smoothstep(.227,.318,z)*smoothstep(.057,.279,p.y);
    dye=mix(dye,plate,max(front,.69*cheek*step(.5,uMark))*(1.-mark));
  }else if(tag==8.){
    float elbow=ink(p.x-1.125,.055);
    float joint=ink(fract(p.x*24.+p.y*7.)-.14,.13);
    float amber=uMark>1.5?.12+.74*smoothstep(.976,1.196,p.x):.044+.117*elbow;
    dye+=uBody*amber*(1.-.251*joint);
  }else dye+=uBody*(.049+.167*smoothstep(.751,1.017,p.x));
  return enamel(h,dye,81.);
}
vec4 paint(Hit h){
  float tag=floor(h.part+.5);
  vec3 colour;
  if(tag>10.)colour=stripes(h,tag);
  else if(tag>2.&&tag<10.)colour=face(h,tag);
  else colour=thorax(h,tag);
  return finishImage(h,vec4(colour,1.));
}
`

export const foot=light+reflected+`
uniform float uMark;
vec4 paint(Hit h){
  // A vertex tag may interpolate just below its integer. Keep the
  // half-step bristle tags on the same segment as their cuticle.
  float bone=floor(h.part+.25),t=bone+h.rest.y;
  float ridge=ink(fract(h.rest.y*7.9)-.117,.089);
  float joint=1.-smoothstep(.012,.139,min(abs(h.rest.y),abs(1.-h.rest.y)));
  float band=ink(fract(h.rest.y*4.+.134)-.162,.094)*step(1.5,bone);
  float bristle=step(.24,h.part-bone);
  float tip=1.-smoothstep(3.74,3.98,t);
  float start=uMark<.5?1.477:.656;
  float sock=smoothstep(start,start+.237,t)*tip;
  vec3 amber=mix(uBody,uGlow,uMark>1.5?.247:.729);
  vec3 dye=mix(.286*umber()+uBody*.033,amber,sock);
  float rear=smoothstep(.011,.058,abs(h.rest.z-.032));
  dye*=1.-.221*rear-.167*bristle;
  dye=mix(dye,vec3(.113,.031,.009),sock*(.541*joint+.274*band));
  vec3 c=lacquer(h,dye,58.)*(.944+.096*ridge-.218*joint);
  c+=uGlow*.106*bristle*keyed(h.normal);
  float wet=1.-smoothstep(.0,.161,abs(h.pos.y-water));
  c+=vec3(.47,.729,.953)*wet*(.477*fresnel(h.normal,h.view,2.1)+.424*gloss(h.normal,h.view,66.));
  return finishImage(h,vec4(c,1.));
}
`

export const silk=light+reflected+`
uniform float uMark;
vec4 paint(Hit h){
  float tone=fract(h.part)*2.56;
  float edge=fresnel(h.normal,h.view,2.64);
  float back=step(10.,h.part);
  float tint=uMark<.5?.13:.316;
  vec3 c=mix(.569*umber(),mix(uBody,uGlow,.49+.22*back),tint*tone*tone);
  c*=.243+.972*keyed(h.normal);
  c+=mix(vec3(.39,.618,.873),uGlow,.62)*edge*(.106+.353*backlit(h.normal));
  return finishImage(h,vec4(c,1.));
}
`
