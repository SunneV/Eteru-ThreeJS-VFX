import {gl,TONES} from '../kit.js'

// The evergreen as one function of the moment. Whatever sits on the tree asks
// `boughAt` where its bough is, so needles, glass, lamps and light share one
// wind, one weight and one growth.
//
// The energy runs in one line: up with the wood, down with the glass, up with
// the lamps, and the star at the end of it.
export const WHEN={sink:1.15,grow:1.3,hang:5.0,give:7.55,light:9.15,lit:12.05,star:13.0,write:13.35,written:15.05,fade:17.6,ash:18.3}
export const TALL=5,CROWN=5.70,REACH=2.0
const SPAN=3.4,HANGS=2.5,CLIMB=WHEN.lit-WHEN.light,SLIM=.80,TOP=.26
// The same length of a bough for the script that lays cards on it.
export const lengthOf=(h,id)=>(REACH+(TOP-REACH)*h**SLIM)*(.86+.26*id)

// h: how far up the trunk a bough stands (0..1), a: its angle, id: its own
// number, v: from the trunk (0) to the tip (1), t: seconds.
export const tree=gl`
uniform vec2 breeze;
uniform vec3 garland; // windings, first angle, lamps
// The story hangs on the moment, what lives in it runs on: wind, twinkle and
// flakes go on for a while beyond it when the story is held.
uniform float beyond;
float live(float t){return t+beyond;}
float hushOf(float t){return smoothstep(${WHEN.lit-.1},${WHEN.lit+.55},t)*(1.-smoothstep(${WHEN.star},${WHEN.star+.40},t));}
// One wind for everything: a steady push, gusts that run through it, and a
// held breath before the star.
vec2 windOf(float t){
  float l=live(t),gust=.60+.26*sin(l*.93+pattern)+.18*sin(l*1.71+pattern*2.3)+.11*sin(l*3.3+1.7);
  return (vec2(.86,.42)*turn+.24*vec2(sin(l*.61),cos(l*.47))+breeze*.12)*gust*wild*(1.-.8*hushOf(t));
}
vec3 leanOf(float y,float t){
  float q=max(0.,y)/${TALL};
  vec2 w=windOf(t-q*.35)*.115+vec2(sin(live(t)*1.63-q),cos(live(t)*1.37-q*1.2))*.022*wild;
  return vec3(w.x,0.,w.y)*q*q;
}
float tipOf(float t){return ${TALL}*(1.-pow(1.-clamp((t-${WHEN.grow})/${SPAN},0.,1.),1.7));}
// The young stem is thin and bends under its own haste.
vec3 stemAt(float y,float t){
  float soft=1.-smoothstep(${WHEN.grow+2.2},${WHEN.grow+3.9},t),q=clamp(y/max(.2,tipOf(t)),0.,1.);
  return leanOf(y,t)+vec3(sin(y*1.7+t*2.1),0.,cos(y*1.3+t*1.8))*.085*soft*q*q*wild;
}
float rootOf(float h){return mix(1.02,${TALL-.30},h);}
// A number below zero is a short bough that fills a gap.
float lengthOf(float h,float id){return mix(${REACH},${TOP},pow(h,${SLIM}))*(.86+.26*id);}
float bornAt(float h,float id){return ${WHEN.grow+.10}+${SPAN}*(1.-pow(1.-rootOf(h)/${TALL},.588))+.32*fract(abs(id)*7.3);}
// Moments of the two waves that dress the tree: glass downwards, light upwards.
float hangAt(float h,float id){return ${WHEN.hang}+${HANGS}*pow(max(0.,1.-h),.85)+.18*abs(id);}
float lampAt(float way1){return ${WHEN.light}+${CLIMB}*pow(way1,.62);}
// A heavy spring: it swings past its place and comes back.
float sprung(float s){return s<=0.?0.:1.-exp(-2.7*s)*(cos(4.4*s)+.61*sin(4.4*s));}
float dipOf(float s){return s<=0.?0.:1.-exp(-2.0*s)*cos(6.6*s);}
vec3 boughAt(float h,float a,float id,float v,float t){
  float s=t-bornAt(h,id),o=sprung(s),late=sprung(s-.40*v),long1=smoothstep(-.05,1.2,s)*(.84+.16*late);
  vec2 push=windOf(t-.28*v-.25*id);
  float along=dot(push,vec2(cos(a),sin(a))),across=dot(push,vec2(-sin(a),cos(a))),hit=t-${WHEN.star}-(1.-h)*.42;
  float bob=(.036*sin(live(t)*1.45+id*23.-v*1.4)+.020*sin(live(t)*2.6+id*41.-v*2.2))*wild-.055*along;
  float flung=hit>0.?exp(-2.1*hit)*sin(7.4*hit):0.;
  // Rolled up like the head of a fern at first. Open it leaves the trunk, hangs
  // under its needles and lifts its tip.
  float from=mix(.10,mix(1.43,.72,pow(h,2.6))+.16*(id-.5),o)+.085*dipOf(t-hangAt(h,id))*(1.-.45*h)+bob*o-.13*flung;
  float b=max(.06,mix(2.9,mix(.62,.30,h),late)+.10*bob*v),th=from+b*v,l=lengthOf(h,id)*long1;
  vec2 q=vec2(sin(th)-sin(from),cos(from)-cos(th))/b*l;
  q.x+=.20*l*v*v*v*late;
  float turned=a+(.22*(id-.5)+.05*across+.018*sin(live(t)*1.9+id*31.))*v*o;
  vec3 p=vec3(cos(turned)*q.y,rootOf(h)+q.x,sin(turned)*q.y);
  return p+stemAt(p.y,t);
}
// The garland climbs in windings that keep the same distance between lamps.
float highOf(float way1){return (1.-sqrt(max(0.,1.-1.6*way1*.6)))/.8;}
float wayOfHigh(float h){return (h-.4*h*h)/.6;}
vec3 garlandAt(float way1,float t){
  float h=highOf(way1),a=garland.y+turn*garland.x*6.28318*h,sag=.5-.5*cos(way1*garland.x*37.);
  vec3 p=boughAt(h*.93,a,.5,.90-.05*sag,t);
  return p+vec3(0.,.05-.075*sag*(1.-.6*h),0.);
}
float breathOf(float t){return 1.-.94*hushOf(t);}
// How much light of the lamps falls on a place of the tree, and of the star.
float lampsOn(vec3 p,float t){
  float h=clamp((p.y-.72)/${TALL-.95},0.,1.),a=garland.y+turn*garland.x*6.28318*h;
  float off=(fract((atan(p.z,p.x)-a)/6.28318+.5)-.5)/garland.x*${TALL-.9},on=t-lampAt(wayOfHigh(h));
  float fresh=on>0.?1.+1.3*exp(-3.2*on):0.;
  return (exp(-off*off*9.)+.22*smoothstep(${WHEN.star},${WHEN.star+.8},t))*smoothstep(0.,.3,on)*fresh*breathOf(t)*(1.+.45*smoothstep(${WHEN.star},${WHEN.star+.8},t));
}
float starOn(vec3 p,float t){
  float s=t-${WHEN.star},d=${CROWN}-p.y;
  return s<0.?0.:smoothstep(0.,.08,s-.05*d)*(.55+2.2*exp(-1.7*s))/(1.+.30*d*d);
}
// What is left of a part when the tree turns to golden snow, from the ground
// up. Below zero it is gone.
float leftOf(float y,float n,float t){return y/${CROWN}+.30*(n-.5)-mix(-.22,1.22,(t-${WHEN.ash})/1.25);}
`
// What a paint of the tree starts from.
// The edge that burns is a thin rim of gold with embers and char behind it.
export const inked=code=>TONES+code+`vec3 burnt(vec3 col,float left){
  float rim=smoothstep(.040,.004,left);
  return mix(mix(col,body*vec3(.62,.22,.05),.75*smoothstep(.20,.05,left)),mix(body,glow,.12)*1.25,rim);
}\n`
