import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {light} from '../cuticle.js'

// The inner bend stays against the vault, while feeding the membrane
// moves the apical bend towards the tip (Saito et al., PNAS 2017, fig. 1).
// Blend across the vein radius so the spar bends instead of breaking.
const creases=`
float bend(float x,float radius){
  float d=clamp(x+radius,0.,2.*radius);
  return d*d/(4.*radius)+max(0.,x-radius);
}
vec2 seams(float v,float feed){
  float diamond=max(0.,1.-abs(v-.466)*4.1);
  float root=.395-.005*v+.003*diamond;
  return vec2(root,mix(root,.724+.006*v-.004*diamond,feed));
}
`
const shape=frame+bodyFrame+`
uniform float uSpan,uWidth;
uniform vec4 uHinges;
`+creases+`
vec3 surface(vec2 q){
  float side=seat.x,s=q.x,v=q.y,work=uTools.w;
  float sweep=uTools.z,hinge=uHinges.x,tip=uHinges.y,fan=uHinges.z,feed=uHinges.w;
  float taper=mix(v,.5,smoothstep(.88,1.,s));
  float phase=uEffort.x+1.24*uEffort.y*s*s-.273*taper*s+.149*uEffort.z*side;
  vec2 lines=seams(taper,feed);
  float second=bend(s-lines.x,.017),third=bend(s-lines.y,.017);
  float a=3.141593*(1.-hinge*feed);
  float b=-2.08*feed*max(0.,hinge-tip);
  vec2 fold=vec2(s-second,0.)+unitAt(a)*(second-third)+unitAt(b)*third;
  fold*=2.276*uSpan;
  float stepA=smoothstep(lines.x-.021,lines.x+.021,s);
  float stepB=smoothstep(lines.y-.021,lines.y+.021,s);
  fold.y+=.039*feed*(stepA*(1.-hinge)+stepB*(1.-tip));
  // The ribbed anal lobe rolls towards the two supporting loops.
  float margin=sqrt(max(.0009,1.-pow(s,5.)));
  float chord=(.054+1.013*pow(max(0.,sin(2.55*s)),.794))*margin;
  float packed=(.051+.193*smoothstep(0.,.132,s))*sqrt(max(.003,1.-pow(s,15.)));
  float curve=sin(v*3.141593);
  float pleat=sin(v*turn*3.)*.017+curve*.018;
  float width=mix((.465-v)*packed,(.128+.056*s-v)*chord+.037*sin(13.*s)*v*v*margin,fan);
  float stroke=sin(phase-.164*cos(phase)),turning=cos(phase);
  float pitch=(.626*turning+.142*sin(2.*phase))*(.56+.44*s)*work;
  float cuff=smoothstep(.0,.057,s);
  width*=cuff;
  float arch=mix(pleat*packed*3.48,(.064+.029*turning*work)*chord*curve,fan)*cuff;
  float route=1.-sweep;
  float gate=smoothstep(.907,1.483,fold.x)*route;
  float back=smoothstep(.37,.96,fold.x);
  float rest=smoothstep(.08,.72,fold.x)*outAt(.813,1.324,fold.x);
  float hump=.041*sin(min(3.14,3.8*fold.x))+(.081*uEffort.w-.056)*back-.103*rest;
  float bow=route*hump-.473*gate+.308*route*smoothstep(1.38,2.4,fold.x);
  float neck=(.078*back+.029*gate)*route;
  vec3 p=vec3(-fold.x+.242*gate,fold.y+arch+bow+width*sin(pitch),width*cos(pitch)-neck);
  float rise=.291*sweep+work*(.604*stroke+.116*turning*s-.111*side*uEffort.z);
  float launch=smoothstep(uHit-1.56,uHit-1.03,uT)*outAt(uHit+.33,uHit+.71,uT);
  launch+=smoothstep(.59,1.15,uT)*outAt(2.42,2.77,uT);
  rise+=.347*launch*sweep*(1.-.64*max(0.,stroke))*smoothstep(.211,.69,s);
  // The steep recovery stroke travels behind the rocking elytron.
  float rake=.153*launch*smoothstep(-.35,.95,turning);
  p.xy=spun(-rise)*p.xy;
  p.xz=spun(-1.09*sweep+work*(.053*stroke-.06*turning+rake))*p.xz;
  p+=vec3(.041,.312,.306*uWidth);
  p.z*=side;
  return world(p);
}
`
const paint=light+creases+`
float vein(vec2 p,vec2 a,vec2 b,float bow){
  vec2 d=b-a,x=p-a;
  float t=clamp(dot(x,d)/dot(d,d),0.,1.);
  vec2 at=x-d*t-vec2(-d.y,d.x)*(bow*4.*t*(1.-t));
  return dot(at,at);
}
vec2 web(vec2 p){
  // Two arched basal loops. Lighter forks spread out from these spars
  // along the trailing lobe and towards the supple tip.
  vec2 base=vec2(.016,.313),elbow=vec2(.835,.116),wrist=vec2(1.158,.213);
  vec2 yoke=vec2(.824,.493),cubitus=vec2(.473,.597),joint=vec2(.994,.425);
  float r=min(vein(p,base,elbow,-.066),vein(p,elbow,wrist,-.113));
  r=min(r,min(vein(p,wrist,joint,-.149),vein(p,base,joint,-.075)));
  r=min(r,min(vein(p,base,cubitus,.11),vein(p,cubitus,yoke,.063)));
  r=min(r,vein(p,yoke,joint,.05));
  vec2 radial=vec2(1.641,.181),median=vec2(1.427,.568),fork=vec2(1.593,.684);
  float f=min(vein(p,wrist,radial,.058),vein(p,radial,vec2(2.122,.278),-.076));
  f=min(f,min(vein(p,joint,median,-.063),vein(p,median,fork,.035)));
  f=min(f,min(vein(p,median,radial,.147),vein(p,radial,vec2(2.104,.539),.092)));
  f=min(f,min(vein(p,fork,vec2(2.011,.805),-.087),vein(p,fork,vec2(1.72,.977),.084)));
  f=min(f,min(vein(p,yoke,vec2(1.348,.971),-.163),vein(p,yoke,vec2(.922,.982),-.074)));
  f=min(f,min(vein(p,cubitus,vec2(.583,.978),-.081),vein(p,base,vec2(.338,.982),-.123)));
  f=min(f,vein(p,vec2(.102,.25),vec2(.651,.057),-.079));
  return sqrt(vec2(r,f));
}
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  vec3 n=h.normal,eye=h.view;
  float veinRadius=mix(.023,.007,s);
  vec2 d=web(h.uv*vec2(2.186,1.));
  float distanceToVein=min(d.x,d.y);
  float mesh=max(ink(d.x,veinRadius),(.91-.226*s)*ink(d.y,.67*veinRadius));
  float relief=ink(abs(distanceToVein-veinRadius*1.17),.61*veinRadius);
  float ridges=sin(104.*v+13.7*s+2.42*sin(s*8.+v*11.));
  float filmGrain=lattice(vec3(s*69.,v*54.,uPattern));
  float margin=smoothstep(.55,.87,v);
  float filaments=ink(abs(fract(27.*s-2.1*v+.55*sin(v*4.+s*12.))-.5),.05)*margin;
  float edge=min(min(v,1.-v),min(s,1.-s)*2.1);
  float lip=ink(edge,.012+.022*(1.-v));
  vec2 folds=abs(s-seams(v,1.));
  float diamond=abs(s-.552)+.523*abs(v-.466);
  float crease=max(ink(min(folds.x,folds.y),.0042),.86*ink(diamond-.161,.006));
  float key=keyed(n),rim=fresnel(n,eye,2.4);
  float band=dot(n,eye)*.691+.294*s+.103*v+.031*sin(v*8.+s*36.)+.061*distanceToVein+.012*ridges+.014*filmGrain;
  vec3 prism=.5+.5*cos(turn*2.7*band+vec3(.09,2.06,4.1));
  vec3 c=vec3(.201,.192,.153)+.265*prism+.126*rim;
  c*=.514+.626*key;
  c+=vec3(.82,.952,1.)*(.54*sky(n,eye)+.66*gloss(n,eye,24.));
  float wires=max(lip,mesh);
  float stigma=length(vec2((s-.572)*9.3,(v-.103-.034*sin(16.*s))*14.8));
  float pigment=1.-smoothstep(.691,1.21,stigma+.17*filmGrain);
  c*=1.-.48*pigment+.096*(filmGrain-.48)+.043*ridges;
  c+=vec3(.192,.156,.118)*filaments;
  c+=vec3(.218,.187,.233)*relief*(.56+.44*key);
  c=mix(c,vec3(.125,.051,.039)+uGlow*(.082+.41*key+.4*rim),wires);
  c+=crease*vec3(.139,.177,.194)+vec3(.13,.185,.213)*rim;
  return vec4(c,clamp(.339+.17*rim+.58*wires+.16*crease+.099*relief+.096*filaments+.213*pigment,.23,.978));
}
`

export function fans({group,detail,uniforms}){
  surface(group,{name:'Hindwings · spring veins and two transverse creases',detail,uniforms,
    columns:detail.pick(84,58,32),rows:detail.pick(34,24,12),shape,paint,
    copies:copiesOf(2,i=>[[i?1:-1,0,0,0],[0,0,0,0]]),transparent:true,order:4})
}
