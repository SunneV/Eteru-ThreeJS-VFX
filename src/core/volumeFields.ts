// Each medium supplies RGB radiance and extinction in a shared local volume.
// Motion uses the same absolute phase for playback and scrubbing.
const cloud=`
  vec3 q=p;
  q.xz+=.15*sin(vec2(5.,3.)*q.y+uClock);
  vec3 f=warp(q*2.35-vec3(.3,1.2,.18)*uClock);
  float d=length(q*vec3(1.,1.16,1.)+f*.42);
  float billow=.68-d+.32*f.y+.09*f.x;
  float opacity=smoothstep(-.13,.14,billow);
  float sun=saturate(.48+.42*f.z+.18*q.y+.15*sin(8.*q.x-4.*q.y));
  vec3 rgb=mix(dark,light,pow(sun,1.6));
  rgb=mix(rgb,accent,flash*exp(-2.2*d)*1.5);
  return vec4(rgb,opacity*3.8);`

const orb=`
  float d=length(p);
  vec3 q=p;
  q.xy=spin(q.xy,uClock*.72-1.6*d);
  vec3 n=warp(q*3.6+vec3(0.,-.64*uClock,uClock*.37));
  float shell=.61-d+.17*n.r+.08*n.g;
  float veins=1.-smoothstep(.01,.08,abs(n.r+.47*n.g));
  float m=smoothstep(-.04,.05,shell);
  float curl=pow(max(0.,1.-abs(n.b+.14)*2.8),3.);
  vec3 rgb=mix(dark,mid,smoothstep(-.09,.07,shell));
  rgb=mix(rgb,high*1.98,smoothstep(.09,.24,shell+.23*n.b));
  rgb+=high*(veins*.63+curl*.65)*smoothstep(-.08,.12,shell);
  float rays=max(0.,n.b+.24)*(1.-smoothstep(.46,.69,d-.14*n.x));
  return vec4(rgb,11.*m+1.4*rays);`

const gate=`
  float depth=p.x;
  float r=length(p.zy);
  float a=atan(p.y,p.z+.00001);
  float arc=a+side*2.9*uClock+depth*4.-r*4.5;
  vec3 n=warp(vec3(cos(arc),sin(arc),r+depth)*2.2+vec3(0.,0.,-uClock));
  float radius=.54+.21*depth+.12*n.y;
  float shell=abs(r-radius-.11*n.z);
  float f=1.-smoothstep(.01,.159,shell);
  float bands=pow(.5+.5*sin(6.*arc+9.*n.x),3.);
  float fray=smoothstep(.18,.7,.5+n.z);
  vec3 color=side>0.?vec3(.06,.68,.49):vec3(.085,.29,.95);
  vec3 rgb=mix(.045*color,color*.81,f)+vec3(.62,.95,1.)*(bands+.21*fray)*f;
  return vec4(rgb,7.3*f*(.24+fray)*(1.-smoothstep(.38,.93,abs(depth))));`

export const fields={
  steam:`vec3 light=vec3(1.09,1.3,1.5),accent=vec3(1.8,1.22,.7);
    float flash=1.-smoothstep(.04,.45,phase);`+cloud,
  dust:`vec3 light=vec3(.34,.48,.69),accent=vec3(2.,.84,.22);
    float flash=1.-smoothstep(.02,.37,phase);`+cloud,
  haze:`vec3 light=high*.58,accent=mid;
    float flash=.1;`+cloud,
  sun:orb,storm:orb,crystal:orb,
  gates:gate,
  horizon:`
    float r=length(p.xy),d=length(p);
    if(d<.335)return vec4(.0003,.0009,.003,170.);
    vec2 polar=spin(p.xy,(1.6*uClock+1.5)*.8+3.1/(r+.04));
    vec3 n=warp(vec3(polar*4.3,p.z*4.-uClock*.44));
    float torus=length(vec2(r-.39-.04*n.x,p.z*1.42));
    float rings=exp(-92.*abs(torus-.024));
    float ribbons=pow(.5+.5*sin(42.*r+6.*n.g+3.*uClock),3.);
    float dust=(1.-smoothstep(.08,.51,torus))*(.4+ribbons)*smoothstep(-.38,.29,n.y);
    vec3 rgb=mix(vec3(.023,.037,.13),vec3(.54,.77,1.4),ribbons+.28*n.z);
    return vec4(rgb+vec3(2.4,2.1,2.)*rings,14.*rings+4.4*dust);`,
  breaker:`
    float h=p.y*.5+.5;
    float u=saturate((h-.095)*1.22);
    float a=atan(p.z,p.x+.00001)+yaw;
    float r=length(p.xz);
    float head=smoothstep(0.,.56,phase)*1.12;
    float curl=smoothstep(.55,1.,u);
    float path=turns*u*6.28318+.18*sin(u*7.-uClock*2.);
    float arc=sin(.5*(a-path));
    float radial=.66-.34*u+.16*curl;
    vec3 n=warp(vec3(p.x*3.,u*6.-1.9*uClock,p.z*3.));
    float shell=length(vec2(r-radial+.086*n.y,arc*.32+.042*n.x));
    float strength=smoothstep(.0,.11,head-u)*(1.-smoothstep(.6,.98,phase)*(1.-smoothstep(.05,.69,u)));
    float crest=.17+.062*sin(u*4.7)+.055*n.r;
    float fill=smoothstep(-.03,.034,crest-shell)*strength*smoothstep(.05,.14,h)*(1.-smoothstep(.84,.98,h));
    float vein=pow(1.-saturate(abs(n.b-.43*n.r)*2.),6.);
    float top=smoothstep(.13,.21,shell+.055*n.y);
    vec3 rgb=mix(dark,mid,.38+.32*n.x+.24*sin(8.*u-1.65*uClock));
    rgb=mix(rgb,high*(.82+.24*n.y),saturate(top*.29+vein*.39+.21*curl));
    rgb+=vec3(1.,.51,.18)*pow(u,3.)*sin(phase*3.14159)*.52;
    return vec4(rgb,fill*10.);`,
  collision:`
    float age=smoothstep(.02,.24,phase);
    float compress=smoothstep(.54,.74,phase);
    float explosion=smoothstep(.75,.99,phase);
    vec3 q=p;
    q.x+=.052*sin(uClock*6.)*(1.-compress);
    float r=length(q.yz);
    vec3 n=warp(vec3(q.yz*3.7,abs(q.x)*2.8+uClock*2.4));
    float radius=(.59-.31*abs(q.x))*(1.-compress*.83)*age;
    float impact=max(abs(q.x)-.56,r-radius)+.17*n.y;
    float nova=length(q)-(.065+.18*compress+.68*explosion+.06*n.x);
    float f=1.-smoothstep(-.05,.08,min(impact,nova));
    float edge=saturate(.28+.7*n.b+.46*r);
    vec3 hot=mix(vec3(2.4,.76,.19),vec3(1.32,.126,.024),edge);
    vec3 cold=mix(vec3(.28,1.3,2.2),vec3(.14,.08,1.4),edge);
    vec3 rgb=mix(hot,cold,smoothstep(-.09,.09,q.x+.11*n.x));
    rgb+=vec3(1.,.89,.58)*(3.1*exp(-17.*abs(q.x))+.54*n.r+2.6*explosion);
    return vec4(rgb,f*6.2);`,
  mantle:`
    vec3 n=warp(p*vec3(4.,2.,4.)-vec3(0.,2.8*uClock,0.));
    float h=.5+.5*p.y;
    float r=length(p.xz+.14*n.xy);
    float fire=1.-smoothstep(.04,.22,abs(r-.52+.21*n.x)+.14*h);
    vec3 rgb=mix(vec3(.9,.06,.008),vec3(2.8,1.17,.23),saturate(.96-h+.52*n.y));
    return vec4(rgb,fire*4.*smoothstep(-.91,-.37,p.y)*(1.-smoothstep(.05,.96,p.y+.53*n.z))*(1.-smoothstep(-.2,.23,p.z)));`,
  ion:`
    vec3 n=warp(vec3(p.xy*3.,p.z*8.-uClock*4.));
    float d=length(p.xy+.36*n.xy);
    float s=1.-smoothstep(.14,.7,d);
    return vec4(mix(mid,high,s*s*.46),s*(.47+.35*n.z)*(1.-smoothstep(.68,.98,abs(p.z))));`,
  fault:`
    float r=length(p.xz);
    vec3 n=warp(p*5.-uClock);
    float d=abs(r-.72+.16*n.x);
    float h=.34+.32*n.g+.25*sin(23.*atan(p.z,p.x+.00001));
    float a=(1.-smoothstep(.03,.24,d))*smoothstep(-.7,-.5,p.y)*(1.-smoothstep(-.38,h+.05,p.y));
    return vec4(mix(mid,high,saturate(.41+.67*n.x)),a*3.);`,
  glass:`
    vec3 n=warp(vec3(p.xy*3.,p.z-uClock));
    float f=abs(length(p.xy)-.55+.05*n.y);
    float k=1.-smoothstep(.01,.07,abs(p.z+.08*n.x));
    float pulse=1.-smoothstep(.0,.08,abs(length(p.xy)-fract(phase*3.)));
    return vec4(mix(mid,high,saturate(.4+n.x)),k*(.3+1.3*pulse+2.*exp(-14.*f))*(1.-smoothstep(.56,.8,length(p.xy))));`,
  script:`
    vec3 n=warp(vec3(spin(p.xy,uClock*.58)*4.,p.z*3.));
    float f=abs(length(p.xy)-.57+.064*n.b);
    return vec4(mix(mid,high,.45+.37*n.g),exp(-9.*f-5.*abs(p.z))*(.85+.9*n.x));`,
  edge:`
    vec3 n=warp(p*3.+vec3(uClock*2.,0.,0.));
    float d=length(p.xy+.08*n.xy);
    float f=abs(d-.54+.09*n.y);
    return vec4(mix(mid,high,saturate(.42+n.r)),(1.-smoothstep(.35,.8,d))*exp(-7.*abs(p.z)-9.*f)*4.);`
}
