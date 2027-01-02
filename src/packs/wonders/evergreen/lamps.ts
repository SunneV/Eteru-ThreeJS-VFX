import {AdditiveBlending} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {gl,TONES} from '../kit.js'
import {CROWN,inked,REACH,TALL,tree,WHEN} from './tree.js'

// Tinsel that climbs the tree behind the light that lays it.
const tinsel=tree+gl`
vec3 surface(vec2 u){
  float t=now(),q=u.y;
  if(t<lampAt(max(0.,q-.01)))return vec3(0.,-9.,0.);
  vec3 p=garlandAt(q,t),go=normalize(garlandAt(min(1.,q+.004),t)-garlandAt(max(0.,q-.004),t)+1e-6),side=normalize(cross(go,eyePoint()/size-p)+1e-6);
  float twist=q*garland.x*46.+live(t)*.4,fresh=exp(-3.*(t-lampAt(q)));
  return (p+side*(u.x-.5)*(.030+.030*abs(sin(twist))+.05*fresh))*size;
}
`
const foil=inked(tree)+gl`
vec4 paint(Hit h){
  float t=now(),q=h.uv.y,k=h.uv.x*2.-1.,born=t-lampAt(q);
  vec3 p=h.pos/size;
  float left=leftOf(p.y,.5,t);
  if(born<0.||left<0.)discard;
  float strand1=lattice(vec3(q*garland.x*150.,k*2.6,3.)),cut=smoothstep(1.,.5,abs(k)+.9*(strand1-.45));
  if(cut<.4)discard;
  float flash=pow(max(0.,sin(strand1*37.+live(t)*2.2+dot(h.view,vec3(19.,11.,23.)))),8.);
  vec3 col=mix(body*.34,glow*.55,strand1*strand1)*(.45+.6*keyed(h.normal))+mix(body,glow,.7)*flash*(.9+1.6*starOn(p,t));
  col+=mix(body,glow,.4)*(3.4*exp(-4.5*born)+.55*breathOf(t)*step(0.,born))*(.6+.4*strand1);
  // A run of light goes up the finished garland, the last one feeds the star.
  float feed=smoothstep(.10,.0,abs(q-(t-${WHEN.lit-.20})/.75))*step(t,${WHEN.star});
  return vec4(col+glow*2.6*feed,1.);
}
`
// Lamps. seat: way along the garland, own number, size, colour. In front of
// the garland a head of light runs on, its sparks fall behind.
const bulb=tree+gl`
vec4 mote(float l){
  float t=l*cycle,s=t-lampAt(seat.x);
  vec3 p;
  if(seat.w<-.5){
    // Sparks of the running head.
    float b=s/(.5+.8*trait.y);
    if(b<0.||b>1.)return vec4(0.);
    p=garlandAt(seat.x,lampAt(seat.x))+(cellular3(vec3(seat.y*91.,trait.x*17.,3.))-.5)*vec3(1.,.8,1.)*(1.-exp(-3.*s))*.9-vec3(0.,.55*s*s,0.);
    return vec4(p*size,.020*(1.-b)*(.5+trait.z));
  }
  if(s<0.||leftOf(rootOf(highOf(seat.x)),.5,t)<0.)return vec4(0.);
  // Most hang on the garland, some sit alone on the tips of the boughs.
  p=trait.w>.5?boughAt(highOf(seat.x),trait.z*6.28318,.5,.97,t):garlandAt(seat.x,t);
  vec3 out1=normalize(vec3(p.x,.25,p.z)+1e-5),eye=normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz/size-p);
  float twinkle=.80+.20*sin(live(t)*(1.7+2.*trait.x)+trait.y*40.),flare=1.+1.5*exp(-5.*s);
  return vec4((p+out1*.05+eye*.16*smoothstep(-.1,.4,dot(out1,eye)))*size,seat.z*flare*twinkle*(.30+.70*breathOf(t))*(1.+.30*smoothstep(${WHEN.star},${WHEN.star+.8},t))*smoothstep(0.,.06,s));
}
`
const gleam=TONES+gl`
uniform float life,cycle,wild,size,pattern,turn,again;
float now(){return life*cycle;}
`+tree.slice(0,tree.indexOf('// One wind'))+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float bead=exp(-r*r*34.),halo=pow(1.-r,3.),x=max(exp(-34.*abs(f.x))*pow(1.-abs(f.y),3.),exp(-34.*abs(f.y))*pow(1.-abs(f.x),3.));
  if(vSeat.w<-.5)return vec4(mix(body,glow,bead)*2.2,min(1.,halo+bead));
  float k=vSeat.w;
  vec3 tone=k<.5?mix(body,glow,.25):k<1.5?vec3(1.05,.045,.030):mix(vec3(.18,.45,1.),glow,.15);
  float on=1.-.72*hushOf(now());
  return vec4((mix(tone,glow,smoothstep(.35,1.,bead))*(1.+2.4*bead)+tone*.4*halo)*on,min(1.,bead*1.3+.55*halo+.35*x));
}
`
export function lamps(group,{base,H,M,roll,detail,crowd,count,order,style}){
  surface(group,{name:'Tinsel',columns:1,rows:detail.pick(460,260,130),...base,shape:H+tinsel,paint:H+foil})
  // All warm, warm with red, or warm with the blue of the night.
  const hue=i=>style===0?0:i%3===order%3?style:0,sparks=crowd(150,30),lone=Math.round(count*.7)
  motes(group,{name:'Lamps',...base,mote:M+bulb,speck:gleam,stretch:0,order:7,copies:copiesOf(count+lone+sparks,i=>i<count
    ?[[(i+.5)/count,roll.next(),roll.range(.150,.195)*(1-.25*i/count),hue(i)],[roll.next(),roll.next(),roll.next(),0]]
    :i<count+lone?[[(i-count+.5)/lone,roll.next(),roll.range(.085,.135),hue(i)],[roll.next(),roll.next(),roll.next(),1]]:[[roll.next(),roll.next(),0,-1],[roll.next(),roll.next(),roll.next(),0]])})
}

// The one line of energy: threads that wind into the snow, come out of it with
// the wood, turn at the top and go down with the glass. seat: number, first
// angle, lag. trait: free.
const line='float now(){return life*cycle;}\n'+tree+gl`
vec3 lineAt(vec4 seat,vec4 trait,float t){
  float up=clamp((tipOf(t)+.12)/${TALL},0.,1.),fall=pow(clamp((t-${WHEN.hang-.15})/2.75,0.,1.),1.18),h=min(up,1.-fall),wave=.10*sin(t*3.1+trait.x*20.);
  float a=seat.y+turn*(3.1*t+.9*(1.-h)*(trait.y-.3)),r=(${REACH}*pow(max(0.,1.-h),.8)*1.10+.34)*(.94+.16*trait.z)*smoothstep(${WHEN.grow-.3},${WHEN.grow+1.7},t)+.05;
  vec3 p=vec3(cos(a)*r,mix(.25,${TALL+.25},h)+wave+.30*(trait.w-.5),sin(a)*r);
  // Before: a whirl that closes on the place of the spark.
  float q=clamp((t+.35)/${WHEN.sink+.35},0.,1.),r0=(1.7+1.5*trait.z)*pow(1.-q,.8),b=a+turn*2.6*q*q;
  vec3 g=vec3(cos(b)*r0,.10+r0*(.16+.42*trait.w)+.10*sin(q*5.+trait.x*9.)*(1.-q),sin(b)*r0);
  return mix(g,p,smoothstep(${WHEN.sink},${WHEN.grow+.35},t));
}
float lagOf(vec4 seat,vec4 trait,float t){return seat.z*smoothstep(${WHEN.grow},${WHEN.grow+1.2},t);}
float longOf(vec4 trait,float t){return mix(.55,1.3+.8*trait.w,smoothstep(${WHEN.grow-.2},${WHEN.grow+1.5},t));}
vec3 wayOf(float v){float t=now();return lineAt(seat,trait,t-lagOf(seat,trait,t)-v*longOf(trait,t))*size;}
float powerOf(vec4 seat,vec4 trait,float v){
  float t=now()-lagOf(seat,trait,now()),head=t-v*longOf(trait,now());
  float dive=1.-smoothstep(${WHEN.sink-.12},${WHEN.sink+.02},head)*(1.-smoothstep(${WHEN.grow},${WHEN.grow+.35},head));
  return 1.15*smoothstep(-.05,.45,head)*dive*smoothstep(${WHEN.hang+3.0},${WHEN.hang+2.35},t)*pow(1.-v,1.6)*smoothstep(0.,.03,v+.01);
}
`
export function energy(w,{roll}){
  w.ribbons({name:'Line of energy',way:line,count:8,wide:.095,rows:[110,64,34],extra:{breeze:w.uniforms.breeze,garland:w.uniforms.garland,beyond:w.uniforms.beyond},
    fill:(i,n)=>[[i,i/n*6.283,.10*i,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})
}
