import {surface} from './parts.js'

// A sun like ours seen through a filter, on one card: a dark orange disc whose surface boils
// in cells and bright threads, spots with hot rims, a thin red layer over its
// edge, loops of plasma that stand on it and a corona that seethes. It keeps
// below white, so a bird in front of it stays readable.
// The form gives GLSL in `where`:
//   vec3 sunAt(vec3 eye)     its middle
//   vec4 sunLife(float t)    radius, how strongly it burns (0 hides it), how
//                            much of its corona is up, how far it has cooled
//   vec4 sunMood(float t)    how far its light has gone into what stands in
//                            front of it (an eclipse with a burning edge), how
//                            white it glows, seconds since a wave ran out of its
//                            middle (below 0: none), how the corona answers it
// `storm` says which sun it is: how many spots, how high its loops stand, how
// far it shines, how fast it boils. 1 is ours on a usual day.
const WIDE=2.3
// While it glows white its star reaches further than the card of the sun would.
const reach=`
float flareOf(vec4 s,vec4 m){return min(21.,s.x*5.+70.*max(0.,m.y-.6));}
float spreadOf(vec4 s,vec4 m){return m.y<.01?1.:max(1.,flareOf(s,m)/(WIDE*max(.01,s.x)));}
`
const card=where=>`uniform float life;
`+where+reach+`
vec3 surface(vec2 u){
  vec4 s=sunLife(life),m=sunMood(life);
  vec3 eye=eyePoint(),c=sunAt(eye);
  if(s.y<=.002)return c;
  vec3 toEye=normalize(eye-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  vec2 f=(u-.5)*2.*s.x*WIDE*spreadOf(s,m);
  return c+right*f.x+up*f.y;
}
`
const plasma=`
uniform float life,pattern,second;
uniform vec4 storm;
uniform vec3 deep,body,glow;
// Threads of plasma: bright where two folds of a noise meet.
float threads(vec3 p){return pow(1.-abs(2.*strata(p)-1.),4.);}
vec3 hot(float h){
  vec3 col=mix(deep*.045,deep*.40,smoothstep(0.,.36,h));
  col=mix(col,mix(deep,body,.50)*.72,smoothstep(.32,.68,h));
  return mix(col,mix(body,glow,.30)*1.02,smoothstep(.68,1.12,h));
}
// A small sun that boils fast is hotter than a big one: dark orange is its
// coldest tone, its threads are white.
float small(){return smoothstep(2.4,3.2,storm.w);}
vec3 blaze(float h){
  vec3 col=mix(deep*.55,mix(deep,body,.72),smoothstep(-.05,.42,h));
  col=mix(col,mix(body,glow,.42)*1.12,smoothstep(.40,.80,h));
  return mix(col,mix(glow,vec3(1.),.35)*1.5,smoothstep(.82,1.35,h));
}
`
const disc=`
vec4 discAt(vec2 p,float r,float T,vec4 s,vec4 m,float edge){
  // The wave lifts the surface like a lens while it runs under it.
  float wave=m.z<0.?0.:exp(-abs(r-m.z*1.9)/.07)*exp(-m.z*1.5);
  p*=1.-.10*wave;
  vec3 n=vec3(p,sqrt(max(0.,1.-r*r))),q=n;
  float far=r;
  q.xz*=spun(T*.035+pattern);q.xy*=spun(.4);T*=storm.w;
  // It boils: what wells up pushes the pattern of the next finer layer.
  vec3 well=vec3(lattice(q*4.6+vec3(0.,T*.26,pattern)),lattice(q*4.6+vec3(T*.23,7.,pattern)),lattice(q*4.6+vec3(3.,pattern,-T*.25)))-.5;
  float broad=strata(q*3.4+well*1.2+vec3(pattern,0.,T*.12)),web=threads(q*8.5+well*3.2+vec3(0.,pattern,-T*.34));
  float grain=lattice(q*34.+well*9.+vec3(0.,T*.9,pattern))*.6+lattice(q*71.-well*12.+vec3(T*1.3,0.,pattern))*.4;
  float spot=smoothstep(.72,.79,strata(q*2.6+well*.35+vec3(17.,pattern,0.))+.06*storm.x),rim=spot*(1.-spot)*4.;
  float heat=.26+.70*(broad-.5)+.46*web*(.35+broad)+.36*(grain-.5)-.34*spot+.34*rim;
  // Darker towards its edge, then the red layer over it lights up.
  heat*=.62+.38*sqrt(n.z);
  float limb=1.-n.z;
  // Eclipsed it glows on in its threads and along its edge only.
  heat*=1.-m.x*(.46+.22*smoothstep(1.,.35,far));
  heat+=.40*pow(limb,3.6)*(.6+.8*web)+m.x*(.52*pow(limb,1.9)+.16*web)+.62*wave*(.5+web);
  heat=heat*(1.-.55*s.w)-.10*s.w;
  float fast=small();
  heat=mix(heat,.10+.55*broad+.62*pow(strata(q*5.2+well*2.2+vec3(0.,pattern,-T*.42)),1.5)+.30*grain+.45*pow(limb,1.6),fast*.72);
  // The folds stay dark while it gets hotter, so it never turns flat.
  heat+=1.25*m.y*mix(1.,.35+1.1*web,fast)+fast*.30*(web-.35);
  return vec4(mix(mix(hot(clamp(heat,0.,1.2)),blaze(heat),fast),glow*(1.15+.6*web)+.35,m.y*m.y),smoothstep(1.,1.-edge*1.6-.10*fast*grain,r)*min(1.,s.y*1.6));
}
`
const crown=loops=>`
uniform vec4 arches[${loops}];
vec4 crownAt(vec2 p,float r,float T,vec4 s,vec4 m){
  vec2 d=normalize(p+1e-5);
  float up=r-1.;
  // Tongues seethe along the edge, streamers reach out of them.
  vec3 q=vec3(d*2.4,pattern);
  vec2 bend=vec2(lattice(vec3(d*3.1,up*2.4-T*.55+pattern)),lattice(vec3(d*3.3+9.,up*2.1-T*.48)))-.5;
  float sway=strata(vec3((d+bend*.30*(.3+up))*9.5,up*3.6-T*1.05+pattern)),tall=.05+.26*pow(lattice(q*1.9+vec3(0.,0.,T*.18)),2.)+.06*s.z+.34*m.w;
  float tongues=smoothstep(.42,.95,sway+.30*exp(-up/tall*1.6)-.26*up/tall)*exp(-up/tall*.7);
  float rays=pow(strata(vec3((d+bend*.10*up)*7.5,T*.10+pattern)),2.4)*exp(-up*2.3/(storm.z*(1.+1.3*m.w)))*(.5+.8*sway)*(.6+.4*storm.z+1.1*m.w);
  float light=.62*tongues*(1.+1.1*small())+1.30*rays+.26*exp(-up*11.)+.13*exp(-up*2.3);
  // The wave leaves the edge and goes on as a front of torn light.
  if(m.z>=0.)light+=1.5*exp(-abs(r-m.z*1.9)/(.035+.05*m.z))*exp(-m.z*2.1)*(.35+.9*sway);
  // Loops stand on two feet, rise, thin out and let go.
  for(int i=0;i<${loops};i++){
    vec4 a=arches[i];
    float turn=mod(atan(p.y,p.x)-a.x+3.1416,6.2832)-3.1416,w=a.y;
    if(abs(turn)>w*1.7||up>.7*max(1.,storm.y))continue;
    float age=fract(T*a.w+a.z),high=(.10+.46*a.y*2.)*storm.y*smoothstep(0.,.55,age)*(1.+.5*smoothstep(.6,1.,age))*min(1.,s.z),here=smoothstep(0.,.12,age)*(1.-smoothstep(.72,1.,age));
    vec2 e=vec2(turn/w,(up+.02)/max(.02,high));
    float l=length(e),along=atan(e.y,e.x),knots=lattice(vec3(along*3.4-T*1.5,l*5.,a.x*9.)),off=(l-1.+.34*(knots-.5))*high;
    light+=here*step(0.,up)*(.9*exp(-abs(off)/.012)+.34*exp(-abs(off)/.045))*(.35+1.1*knots);
    // Rain falls back inside of it.
    light+=here*step(0.,up)*.22*smoothstep(1.,.5,l)*pow(lattice(vec3(e.x*9.,e.y*3.+T*1.2,a.x*7.)),3.);
  }
  light*=smoothstep(.985,1.012,r)*smoothstep(WIDE,WIDE*.62,r)*s.z*s.y*(1.-.6*s.w);
  vec3 col=mix(deep*.8,mix(deep,body,.62),smoothstep(.10,.62,light));
  return vec4(mix(mix(col,mix(body,glow,.3+.5*m.w),smoothstep(.62,1.5,light)),glow*1.2,m.y*smoothstep(.1,.5,light)),min(1.,light));
}
`
const star=`
vec4 starAt(vec2 p,float r,vec4 s,vec4 m){
  float far=r*s.x/max(.01,flareOf(s,m)),a=atan(p.y,p.x);
  vec3 d=vec3(cos(a),sin(a),0.);
  float rays=pow(lattice(d*5.2+vec3(0.,0.,pattern)),2.6)*1.5+.8*pow(lattice(d*17.+vec3(3.,1.,pattern)),4.),to=.22+.95*rays;
  float light=smoothstep(to,to*.12,far)*(.25+rays)+.9*exp(-far*7.);
  return vec4(mix(mix(deep,body,.55),mix(body,glow,.75)*1.2,smoothstep(.10,.80,light))+.55*light*light,min(1.,light*1.5*m.y)*smoothstep(1.,.75,far));
}
`
const whole=`
vec4 paint(Hit h){
  vec4 s=sunLife(life),m=sunMood(life);
  vec2 p=(h.uv-.5)*2.*WIDE*spreadOf(s,m);
  float r=length(p),T=life*second,edge=max(fwidth(r),.002);
  if(s.y<=.002||(r>WIDE&&m.y<=.01))discard;
  // The disc covers what of its corona stands behind it.
  vec4 far=r>1.-2.*edge&&r<WIDE?crownAt(p,r,T,s,m):vec4(0.),near=r<1.?discAt(p,r,T,s,m,edge):vec4(0.);
  if(m.y>.01&&r>1.-2.*edge){vec4 b=starAt(p,r,s,m);far=vec4(mix(far.rgb,b.rgb,b.a),far.a+b.a*(1.-far.a));}
  float rest=far.a*(1.-near.a),all=near.a+rest;
  if(all<.004)discard;
  return vec4((near.rgb*near.a+far.rgb*rest)/all,all);
}
`
export function sun(group,{roll,where,uniforms,detail,order=1,loops=6,storm=[1,1,1,1]}){
  const arches=Array.from({length:loops},(_,i)=>[(i+roll.range(.1,.9))/loops*6.2832-3.1416,roll.range(.10,.24),roll.next(),roll.range(.10,.17)]),sized=code=>code.replaceAll('WIDE',WIDE.toFixed(2))
  return surface(group,{name:'Sun',columns:1,rows:1,uniforms:{...uniforms,arches:{value:arches.flat()},storm:{value:storm}},detail,transparent:true,order,shape:sized(card(where)),paint:sized(where+reach+plasma+disc+crown(loops)+star+whole)})
}
