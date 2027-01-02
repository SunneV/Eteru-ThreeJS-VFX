import {light} from '../cuticle.js'
import {lenses} from './lenses.js'
import {shelter} from './fulcrum.js'
import {buildsOf} from './anatomy.js'

const pigment={
  emperor:`
  vec3 c=mix(vec3(.055,.269,.028),vec3(.317,.738,.068),.33+.21*grain+.36*smoothstep(-.09,.17,p.y));
  if(h.part>10.9){
    // Continuous dorsal stripe, interrupted at the narrow blue shoulders
    // of each segment. Only the very first tergite is apple green.
    float broad=bell((band-.74)*6.);
    float mask=abs(p.z)/(.077+.034*(1.-step(11.9,h.part)));
    float stripe=1.-smoothstep(.283,.371,mask-.291*broad);
    float flank=1.-smoothstep(.005,.017,abs(p.y+.045));
    float stitch=bell((band-.87)*16.)*flank;
    float top=smoothstep(-.041,.033,p.y);
    float bar=ink(band-.885,.017)*smoothstep(-.039,.014,p.y);
    float black=max(max(stripe*top,max(stitch,.87*bar)),ring);
    c=mix(uBody,vec3(.028,.767,1.),.29+.21*grain+.32*top);
    c=mix(c,vec3(.439,.85,.793),.51*(1.-smoothstep(-.086,-.035,p.y)));
    c=mix(c,uDeep,black);
    if(h.part>19.9)c=uDeep;
  }else if(h.part<2.5){
    c=mix(c,vec3(.003,.051,.035),.096*seam);
    if(h.part>.5)c=mix(c,vec3(.019,.098,.039),.488);
    if(h.part>.5&&p.y>.156&&p.x>.116)c=vec3(.022,.606,.944);
    if(h.part>1.5)c=mix(vec3(.019,.036,.012),vec3(.193,.058,.009),smoothstep(.155,.211,p.y));
    if(h.part>2.125)c=mix(vec3(.094,.031,.009),vec3(.549,.279,.057),smoothstep(.156,.214,p.y));
  }else if(h.part>2.5&&h.part<9.5){
    c=mix(vec3(.326,.593,.079),vec3(.846,.728,.158),smoothstep(.487,.621,p.x));
    if(h.part>5.5)c=mix(vec3(.057,.019,.005),vec3(.69,.618,.061),smoothstep(-.139,-.04,p.y));
    // The pentagon sits high on the frons, just under the ocelli.
    float cheek=abs(p.z);
    float side=max(cheek+.23*(p.y-.068)-.034,.046+.67*cheek-p.y);
    float shield=(1.-smoothstep(-.002,.003,side+.0016*grain))*smoothstep(.527,.566,p.x);
    float seamLine=1.-smoothstep(.001,.005,abs(p.y+.078-.084*cheek));
    float jaw=1.-smoothstep(.002,.006,abs(p.y+.015+.104*cheek));
    float cheekInk=(.46*jaw+.79*seamLine)*smoothstep(.52,.56,p.x);
    c=mix(c,vec3(.373,.655,.167),.74*smoothstep(.002,.074,p.y));
    c=mix(c,vec3(.023,.017,.007),max(shield,cheekInk));
    if(h.part>6.5)c=mix(uDeep*.252,vec3(.076,.137,.037),.414*smoothstep(.099,.113,p.y));
  }
  `,
  demoiselle:`
  float metallic=.5+.43*cos(2.313+4.38*abs(dot(n,v))+.394*grain+3.16*p.y);
  vec3 c=mix(vec3(.003,.019,.117),vec3(.008,.296,.214),metallic);
  c=mix(c,uDeep,h.part>9.5?.96*ring:.249*seam);
  c+=mix(vec3(.005,.103,.656),uGlow*.587,metallic)*gloss(n,v,15.);
  if(h.part<2.5)c*=.48+.38*smoothstep(-.11,.062,p.y)+.11*grain;
  if(h.part>.5&&h.part<2.5)c=mix(c,vec3(.005,.013,.028),.721);
  if(h.part>2.125&&h.part<2.5)c=vec3(.064,.217,.344);
  if(h.part>5.5&&h.part<9.5)c*=.12;
  if(h.part>16.9)c=mix(c,vec3(.937,.112,.006),1.-smoothstep(-.062,-.037,p.y));
  if(h.part>19.9)c=uDeep;
  `,
  lacewing:`
  float stripe=1.-smoothstep(.032,.067,abs(p.z)+.012*grain);
  vec3 c=mix(uBody,vec3(.782,.889,.139),stripe*smoothstep(.02,.139,p.y));
  c=mix(c,vec3(.057,.271,.022),h.part>9.5?.543*ring:.099*seam);
  if(h.part>.5&&h.part<2.5)c=mix(c,vec3(.099,.367,.028),.712);
  if(h.part>5.5&&h.part<7.5)c=mix(vec3(.076,.03,.004),vec3(.686,.449,.047),.27+.25*sin(172.*p.x));
  `
}

export function coat(form){
  return light+lenses(form)+shelter(buildsOf[form])+`
vec4 paint(Hit h){
  vec3 p=h.rest,n=h.normal,v=h.view;
  float grain=lattice(86.*p+uPattern);
  if(abs(h.part-4.)<.5)return vec4(compound(h),1.);
  if(abs(h.part-8.)<.5)return vec4(vec3(.107,.064,.021)+vec3(.47,.389,.24)*sky(n,v),1.);
  if(abs(h.part-5.)<.5)return vec4(lacquer(h,vec3(.003,.011,.018),112.)+.716*gloss(n,v,76.),1.);
  float band=fract(h.part+.0001)/.75;
  float ring=ink(band-.038,.027);
  float seam=ink(fract(7.16*p.x-3.74*p.y+.028*grain)-.5,.04);
  ${pigment[form]}
  c*=.871+.23*grain+.021*sin(171.*p.x);
  c=lacquer(h,c,41.);
  c+=vec3(.486,.69,1.)*(.25*sky(n,v)+.364*gloss(n,v,87.));
  if(h.part<2.5)c*=shelter(p,h.part);
  return vec4(c,1.);
}
`
}
export function feet(form){
  return light+`
vec4 paint(Hit h){
  float t=h.rest.y;
  vec3 bone=${form==='lacewing'?'mix(uBody,uGlow,.343)':'mix(uDeep,uBody,.016)'};
  float joint=1.-smoothstep(.01,.174,min(t,1.-t));
  vec3 c=bone*(1.-.66*joint);
  ${form==='emperor'?'if(h.part<.5)c+=vec3(.286,.076,.008)*smoothstep(.18,.69,t);':''}
  float spine=step(.24,fract(h.part+.0001));
  c*=1.-.736*spine;
  if(h.part>2.9)c*=.32;
  c=lacquer(h,c,67.);
  ${form==='emperor'?`
  float gather=bell((uT-uHit)*2.71);
  c+=vec3(.163,.341,.379)*gather*(.156+.67*fresnel(h.normal,h.view,1.77));
  `:''}
  return vec4(c+vec3(.067,.13,.176)*sky(h.normal,h.view),1.);
}
`
}
