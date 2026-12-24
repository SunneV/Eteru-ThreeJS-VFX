import {bodies} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {cracks,sky} from './clockDialArt.js'
import {GLASS,shards} from './clockGlass.js'
import {SIGNS,signs,wheels} from './clockSigns.js'
import {gold,works} from './clockTime.js'

const piece=gl`
varying vec3 vHome,vRun;
// How far a piece has come loose in the great breath: the inner ones go first.
float looseAt(vec3 home){return smoothstep(0.,.35,now()-12.3-1.15*length(home.xy)/${GLASS}-.35*fract(home.z*17.));}
// What is left of a flying piece: it burns down from its edge.
float leftOf(vec3 home){float s=now()-BLOW,a=.75+1.0*fract(home.z*29.);return home.z>1.?1.:1.-smoothstep(a,a+.8,s);}
`
const fly=works+gl`
attribute vec3 home,run;
`+piece+gl`
void turned(inout vec3 p,vec3 k,float a){p=mix(k*dot(k,p),p,cos(a))+sin(a)*cross(k,p);}
void pose(inout vec3 p,inout vec3 n){
  float s=now()-BLOW,far=length(home.xy)/${GLASS},id=fract(home.z);
  vHome=home;vRun=run;
  vec3 r=cellular3(vec3(home.xy*7.3,id*9.)),c=vec3(home.xy,0.);
  // The glass gives way a little before it breaks.
  float bent=mood.w*(.17*(1.-far*far)+.05*sin(id*90.))+.035*(r.x-.5)*looseAt(home);
  p-=c;
  if(s<=0.){p.z+=bent;p=hung(c+p);n=stand*n;return;}
  if(home.z>1.){
    // The piece with the twelve comes slowly past the lens.
    float q=1.-exp(-3.6*s);
    vec3 a=vec3(-.25,1.,0.)*.97,b=vec3(0.,0.,1.);
    turned(p,b,-turn*.55*s);turned(n,b,-turn*.55*s);
    turned(p,a,turn*(1.25*s+.5*s*s));turned(n,a,turn*(1.25*s+.5*s*s));
    p=hung(c)+stand*p*size+vec3(turn*(2.7*s+1.9*s*s),-1.75*q-1.1*s*s,12.2*q);n=stand*n;
    if(s>1.3)p=vec3(0.,-9.,0.);
    return;
  }
  vec3 k=normalize(r.zxy-.5+vec3(1e-3)),v=vec3(home.xy*(.62+.9*r.x)+(r.yz-.5)*1.2,(r.z>.30?1.:-.8)*mix(2.6,1.1,far)*(.30+r.x));
  v*=(3.1+4.4*r.y*r.y)*force;
  // Fast at first, then the air holds it and it rains down.
  float q=(1.-exp(-2.5*s))/2.5,a=(3.+13.*r.x)*(1.-exp(-1.1*s))/1.1*(r.y>.5?1.:-1.);
  p*=leftOf(home);
  turned(p,k,a);turned(n,k,a);
  c.z+=bent;
  p=hung(c+v*q+p);n=stand*n;
  p.y-=1.75*s*s/(1.+.30*s);
  p.y=max(p.y,.03);
}
`
const glass=works+gold+signs+wheels+piece+sky+cracks+gl`
vec4 paint(Hit h){
  vec2 p=h.rest.xy;
  float t=now(),s=t-BLOW,r=length(p),px=length(fwidth(p))*.7,id=fract(vHome.z),wall=1.-step(.5,abs(vRim.y));
  // Drawn from twelve on, with a torn and burning edge.
  float born=t-drawnAt(roundOf(p))-.10-.24*(1.-r/${GLASS});
  if(t<1.5)born-=.22*(strata(vec3(p*3.6,pattern))-.42);
  if(born<0.)discard;
  vec3 view=h.view*stand,warm1=mix(body,glow,.30),own=cellular3(vec3(vHome.xy*5.1,id*7.));
  // A piece that has come loose mirrors and bends the light its own way.
  float loose=s>0.?1.:looseAt(vHome);
  p+=(own.xy-.5)*.055*loose;
  float turned=roundOf(p);
  // The face is ground like a lens, so what it mirrors bends and slides.
  vec3 n=normalize(h.normal+stand*(vec3(p*.10,0.)+vec3(own.xy-.5,0.)*.22*loose)*step(.5,h.rest.z*30.)),shine=mirrored(reflect(-h.view,n));
  float asleep=s>0.?0.:mood.z,lamp1=s>0.?.9:mood.x,rung=s>0.?0.:stir.y;
  vec2 slip=view.xy/max(.35,view.z)+(own.yz-.5)*.45*loose,deep1=p-slip*.55,mid1=p-slip*.26;
  vec3 mine=mix(hue[int(id*11.99)],warm1,.22),heart1=hung(vec3(0.,0.,.5))-h.pos;
  float near=length(heart1);heart1/=max(near,1e-3);
  if(wall>.5){
    // The cut of the glass: amber in the depth, with the fire of the blow in it.
    // The large piece passes close to the eye, so its cut stays deep and dark.
    float lit=(.35+.65*abs(dot(n,heart1)))*(vHome.z>1.?.42:1.);
    return vec4((mix(vec3(.16,.11,.07),mine*1.5,s>0.?.85*exp(-1.3*s)+.12:.0)*(.30+.7*fresnel(n,h.view,2.)+.5*lattice(h.rest*24.))*lit+mine*2.2*(1.-leftOf(vHome)))*force,1.);
  }
  float mist=strata(vec3(deep1*.95+vec2(t*.03,0.),pattern));
  // A calm face, almost black: the numerals and the hands have it for themselves.
  vec3 col=mix(vec3(.005,.007,.013),vec3(.013,.015,.026),smoothstep(.35,.75,mist));
  col*=1.25-.38*r;
  if(h.rest.z>0.){
    col+=heavens(deep1,px)*.30*(1.-.5*asleep);
    float train=wheelAt(mid1,0,px)+wheelAt(mid1,1,px)+wheelAt(mid1,2,px),step1=exp(-6.*beat.y);
    // Where the numerals stand the wheels step back. They are copper, only
    // the hands are pure gold.
    col+=mix(body,deep,.10)*train*(.13+.24*step1)*lamp1*mix(1.,.20,smoothstep(1.52,1.72,length(mid1)));
  }
  // Engine turning round the middle and hairline circles: the work of a
  // watchmaker.
  float a=turned*6.2831853,petal=r+.050*cos(a*12.),guilloche=hair((fract(petal*15.)-.5)/15.,.0025,px)*smoothstep(1.30,1.22,r)*smoothstep(.36,.5,r);
  float lines=hair(r-2.33,.007,px)+.8*hair(r-1.60,.007,px)+.6*hair(r-1.56,.003,px)+.8*hair(r-1.28,.005,px),dash=hair((fract(turned*60.+.5)-.5)*r*.10472,.006,px)*step(2.33,r)+hair((fract(turned*12.+.5)-.5)*r*.5236,.010,px)*step(1.28,r)*step(r,1.56);
  col+=body*(.05*guilloche+.42*lines+.62*dash)*lamp1;
  // Numerals: large and of pale gold, to be read at once. One shines up when
  // its tick has fallen. In the great breath only the twelve stays lit.
  float hours=turned*12.,nigh=floor(hours+.5),off=(hours-nigh)*.5235988;
  int k=int(mod(nigh+11.,12.)+.5);
  vec2 q=vec2(sin(off),cos(off))*r-vec2(0.,1.95);
  float noon=k==11?1.:0.,since=sinceTick(float(k)),lit=smoothstep(0.,.06,since),flash=exp(-3.2*max(0.,since))*lit;
  float seen=lit*(1.-mix(.86,.10,noon)*asleep)*(.75+.25*sin(t*2.+float(k)*1.7))*(s>0.?1.:.35+.65*min(1.,stir.x+rung+mood.z));
  col+=hue[k]*exp(-4.6*length(q*vec2(1.,1.15)))*(.05*seen+.42*flash+.45*rung);
  if(abs(q.y)<.38){
    float d=numeralAt(q/1.16,k)*1.16,soft=px*.8,in1=smoothstep(soft,-soft,d);
    vec2 g=vec2(dFdx(d),dFdy(d));
    float bevel=smoothstep(-.022,-.004,d),face=dot(g/max(length(g),1e-5),vec2(-.6,.8))*bevel;
    vec3 inlay=mix(body,glow,.50)*(.86+.22*face)*(.40+.60*max(lamp1,noon*asleep));
    inlay=mix(inlay,mix(hue[k],hot[k],.12+.30*(1.-bevel)+.35*flash)*(.95+.30*(1.-bevel)),seen*.45)+hot[k]*(.12*seen+.85*flash+.7*rung);
    if(s>0.)inlay+=mix(hue[k],hot[k],.4)*1.1*exp(-1.1*s);
    col=mix(col,inlay,in1)+mix(body*.05,hue[k]*.30,seen)*exp(-max(0.,d)*34.)*(1.-in1)*(.45+.55*seen+1.4*flash+1.2*rung);
  }
  // The heart shines on its glass, and the bell runs over it.
  vec3 fed=mix(warm1,hot[int(clamp(beat.x,0.,11.))],.35);
  if(s<0.)col+=fed*core.y*(.13*exp(-4.4*max(0.,r-core.x))+.12*exp(-7.*beat.y)*exp(-1.8*r));
  if(rung>0.)col+=mix(body,glow,.25)*(.9*exp(-abs(r-bellAt())*5.)+.20*exp(-1.4*max(0.,bellAt()-r)))*rung;
  col+=shine*(.045+.45*fresnel(n,h.view,4.))+vec3(.80,.80,.86)*.03*smoothstep(.02,.0,abs(fract(dot(p,vec2(.42,.31))+slip.x*.35+.2)-.5)-.09)*smoothstep(2.4,1.2,r);
  if(s<0.){
    // The hands stand before the glass and throw a soft shadow on it.
    float drawn=smoothstep(.7,1.1,t),by=toHands(p-vec2(.05,-.07)+slip*.12);
    col*=1.-.80*drawn*smoothstep(.30,.03,by);
    if(t>12.1)col=cracked(col,p,r,px,asleep);
    col+=warm1*1.3*exp(-13.*born);
  }else{
    // The face stays dark and keeps its picture. Its edge shines in the
    // colour of an element, a few are white hot, and it glints.
    float soft=fwidth(vRim.x),line1=smoothstep(.008+soft,.008,vRim.x)*min(1.,.014/max(soft,1e-5)),facing=abs(dot(n,heart1)),hotter=vHome.z>1.?.7:step(.76,fract(id*7.31)),left=leftOf(vHome);
    float through=pow(max(0.,dot(-h.view,heart1)),2.),glint=pow(max(0.,dot(reflect(-h.view,n),vec3(-.449,.748,.489))),24.);
    col=col*(1.05*exp(-.6*s)+.55)+mine*(.02+.12*through)*(vHome.z>1.?.25:1.)*exp(-2.2*s)*(1.-smoothstep(1.,6.,near)*.6);
    col+=mine*(exp(-vRim.x*34.)*.30+line1*.55)*(1.2*exp(-1.1*s)+.22)*(.25+.75*facing)+hotter*mix(mine,glow,.6)*line1*1.5*exp(-1.4*s)*(.4+.6*facing)+mix(mine,glow,.6)*(vHome.z>1.?.09:.70)*glint*exp(-.35*s);
    // It burns down to an ember.
    col=mix(col,mix(mine,glow,.25)*1.6,smoothstep(.95,.25,left));
  }
  return vec4(max(vec3(0.),col)*mix(1.,force,.5),1.);
}
`
export const dial=(group,{w,base,own,train})=>bodies(group,{name:'Glass of the dial',geometry:shards(own),...base,uniforms:{...base.uniforms,...train.uniforms,signs:{value:SIGNS}},pose:w.H+fly,paint:w.H+glass})
