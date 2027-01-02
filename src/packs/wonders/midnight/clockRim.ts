import {AdditiveBlending} from 'three'
import {copiesOf,glyphs,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {circle,shine} from './clockRings.js'
import {MINUTES,RIM} from './clockSigns.js'
import {gold,works} from './clockTime.js'

// The rim: a massive ring of worked gold with engraved signs and inside it a
// slim one with sixty minutes. Both are cut into arcs from the start.
// The section of a ring, from the inner side over the front to the back:
// metres from its middle line, metres towards the watcher.
const FORM=[[-.26,-.12],[-.26,.05],[-.235,.115],[-.185,.135],[-.165,.085],[.095,.085],[.115,.15],[.165,.19],[.215,.15],[.235,.10],[.26,.05],[.26,-.08],[.20,-.15],[-.20,-.15],[-.26,-.12]]
const SIDES=FORM.length-1
const form=gl`uniform vec2 form[${String(FORM.length)}];
`
const ring=works+form+gl`
varying vec3 vOut,vFront;
// A broken arc burns down from both ends like a fuse.
float leftOf(){float a=.9+.9*trait.x;return 1.-smoothstep(a,a+1.0,now()-BLOW);}
void turned(inout vec3 p,vec3 k,float a){p=mix(k*dot(k,p),p,cos(a))+sin(a)*cross(k,p);}
vec3 surface(vec2 u){
  // seat: first and last angle of the arc, which ring, own number.
  float s=now()-BLOW,slim=seat.z,x=min(u.x*${SIDES},${SIDES-.001}),mid=.5*(seat.x+seat.y),a=mid+(u.y-.5)*(seat.y-seat.x)*leftOf();
  int i=int(x);
  vec2 f=mix(form[i],form[i+1],x-float(i))*mix(vec2(1.),vec2(.41,.62),slim)*(.35+.65*sqrt(leftOf()));
  float far=mix(${RIM},${MINUTES},slim),r=far+f.x;
  vec3 out1=vec3(sin(a),cos(a),0.),front=vec3(0.,0.,1.),p=out1*r+front*(f.y+.02*slim);
  if(s>0.){
    // The arcs keep to their circle for a while, like the hoop of a fire
    // wheel, then they are carried away and tumble.
    float q=(1.-exp(-1.9*s))/1.9,w=turn*(2.2+1.6*trait.x)*q*mix(1.,-1.2,slim),b=(trait.y-.5)*7.*q;
    vec3 c=vec3(sin(mid),cos(mid),0.)*far,k=normalize(vec3(cos(mid),-sin(mid),0.)+(trait.xyz-.5)*1.1);
    p-=c;turned(p,k,b);turned(out1,k,b);turned(front,k,b);
    p+=c*(1.+(.62+.55*trait.z)*q*force)+vec3(0.,0.,(trait.w-.38)*7.*q);
    p.xy=spun(w)*p.xy;out1.xy=spun(w)*out1.xy;front.xy=spun(w)*front.xy;
  }
  vOut=stand*out1;vFront=stand*front;
  p=hung(p);
  if(s>0.)p.y-=2.3*s*s/(1.+.25*s);
  return p;
}
`
const worked=works+form+gold+glyphs+gl`
varying vec3 vOut,vFront;
// Way of the section at a step of it, counted round.
vec2 wayAt(int i){int a=i<0?i+${String(SIDES)}:i>=${String(SIDES)}?i-${String(SIDES)}:i;vec2 g=form[a+1]-form[a];return normalize(vec2(-g.y,g.x));}
vec4 paint(Hit h){
  float t=now(),s=t-BLOW,slim=h.seat.z,x=min(h.uv.x*${SIDES},${SIDES-.001}),left=1.-smoothstep(.9+.9*h.trait.x,1.9+.9*h.trait.x,s),a=mix(h.seat.x,h.seat.y,.5+(h.uv.y-.5)*left),turned=fract(a/6.2831853+1.),born=t-drawnAt(turned)-.03-.05*slim;
  if(born<0.)discard;
  int i=int(x);
  float at=x-float(i),w=fwidth(x);
  vec2 f=mix(form[i],form[i+1],at);
  // Edges are a little round, and never sharper than a pixel.
  float soft=max(.14,w),lean1=.5*smoothstep(soft,0.,min(at,1.-at));
  vec2 n2=normalize(mix(wayAt(i),wayAt(at<.5?i-1:i+1),lean1));
  // Rope on the crest, a milled edge outside, brushed steps between.
  float far=mix(${RIM},${MINUTES},slim),long1=turned*6.2831853*far,crest=smoothstep(5.5-w,5.5+w,x)*smoothstep(8.+w,8.-w,x),mill=smoothstep(9.-w,9.+w,x)*smoothstep(11.+w,11.-w,x);
  float rope=sin(long1*mix(38.,60.,slim)+f.x*70.*(1.-slim))*crest+sin(long1*46.)*mill*.7;
  vec3 out1=normalize(vOut),front=normalize(vFront),along1=cross(front,out1);
  vec3 n=normalize(out1*n2.x+front*n2.y+along1*rope*.42);
  bool within=dot(normalize(out1*n2.x+front*n2.y),h.view)<-.05;
  if(dot(n,h.view)<0.)n=-n;
  float px=length(fwidth(h.pos))*.7,day=s>0.?.34*exp(-.35*s)+.16:mood.x;
  float scratch=.86+.28*lattice(vec3(long1*3.,f.x*160.,slim*9.))+.10*(lattice(vec3(long1*26.,f.x*30.,3.))-.5);
  vec3 warm1=mix(body,glow,.18),heart1=hung(vec3(0.,0.,.62))-h.pos;
  float near=length(heart1);heart1/=max(near,1e-3);
  vec3 col=(gilded(n,h.view)+turnedLight(along1,h.view)*(1.-crest)*(1.-mill))*scratch*(.05+1.05*day)*(1.-.45*abs(rope)*(crest+mill));
  float hours=turned*12.,nigh1=floor(hours+.5);
  int k=int(mod(nigh1+11.,12.)+.5);
  float since=sinceTick(float(k)),lit=smoothstep(0.,.08,since),flash=lit*exp(-2.6*max(0.,since)),nigh=smoothstep(.5,.30,abs(hours-nigh1)),rung=s>0.?0.:stir.y;
  float seen=lit*nigh*(1.-.80*mood.z);
  vec3 tint=mix(warm1,hue[k],.88*seen);
  // Its own element and the heart are mirrored in the gold. In the great
  // breath the heart is the only light that is left.
  float lamp1=max(0.,dot(n,heart1));
  col+=hue[k]*flash*nigh*(.30+.5*max(0.,dot(n,-out1)))+hue[k]*seen*.16*max(0.,.4+dot(n,-out1));
  if(s<0.)col+=warm1*(core.y*(.16+.10*mood.z)*(1.-.75*stir.w)+mood.y*.35)*lamp1*scratch;
  float inlaid=clamp((x-4.)/w+.5,0.,1.)*clamp((5.-x)/w+.5,0.,1.);
  if(inlaid>0.){
    // The floor of the channel: dark enamel with signs that glow.
    float y=f.x+.035,deep1=clamp(at,0.,1.);
    vec3 floor1=(vec3(.020,.014,.012)*(.5+.6*scratch)+tint*.02)*(.12+.95*day);
    if(slim<.5){
      float cell=turned*60.,id=floor(cell);
      vec2 q=vec2((fract(cell)-.5)*${2*Math.PI*RIM/60},y)/.110;
      bool gem=mod(id+.5,5.)>4.||mod(id+.5,5.)<1.;
      float d=gem||abs(q.x)>.80?9.:glyph(q*vec2(1.12,1.),id+pattern),wave=.55+.45*sin(turned*37.7-t*2.2*turn+3.*lattice(vec3(id,floor(t*.8),1.)));
      float sign1=hair(d,.075,px/.11),halo=exp(-max(0.,d)*5.5);
      floor1+=tint*(sign1*(.34+.38*wave)+halo*(.02+.05*wave))*(.30+.70*day)+hot[k]*(flash*nigh*(sign1*1.5+halo*.35)+rung*(sign1*1.3+halo*.3));
    }else{
      float minute=turned*60.,which=floor(minute+.5),e=(minute-which)*${2*Math.PI*MINUTES/60},five=step(mod(which+.5,5.),1.);
      float d=mix(max(abs(e)-.011,abs(y)-.075),abs(e)*1.3+abs(y)*.72-.066,five),mark1=smoothstep(.006,-.004,d),run=exp(-pow((mod(minute-12.*t*turn+30.,60.)-30.)*.28,2.));
      floor1+=tint*mark1*(.75+1.1*run+.9*exp(-5.*beat.y))*(.35+.75*day)+tint*.25*exp(-max(0.,d)*26.)+hot[k]*(flash*nigh+rung)*mark1*1.5;
    }
    col=mix(col,floor1*(smoothstep(0.,.05,deep1)*smoothstep(1.,.95,deep1)*.6+.4),inlaid);
  }
  if(t>STRIKE&&s<0.)col+=mix(body,glow,.45)*exp(-abs(bellAt()-far)*2.6)*2.2*stir.y;
  col+=warm1*(1.25*exp(-12.*born)+.22*exp(-5.*born));
  // Cracks run into the gold as well: it splits where it was cut.
  float cut=min(h.uv.y,1.-h.uv.y)*(h.seat.y-h.seat.x)*far*max(left,.02);
  if(s<0.){
    float jag1=.012*(lattice(vec3(f.x*30.,h.seat.w,slim))-.5);
    col+=mix(body,glow,.4)*mood.w*(1.-stir.w)*(2.4*smoothstep(.016,.004,cut+jag1)+.4*exp(-cut*18.));
  }else{
    if(within)return vec4(body*.75*exp(-1.4*s)+body*.04,1.);
    // Only what looks at the blow is lit by it, the rest stays dark gold. It
    // is white hot where it was torn, and there it goes on burning.
    float fuse=smoothstep(1.,.90,left);
    float glint=pow(max(0.,dot(reflect(-h.view,n),heart1)),14.);
    col+=mix(deep*.2+body*.9,body,.5)*lamp1*lamp1*1.15*exp(-1.7*s)*(1.-.45*abs(rope)*(crest+mill))*scratch+mix(body,glow,.4)*glint*1.1*exp(-1.1*s);
    col+=mix(body,glow,.45*exp(-1.5*s)+.4*fuse)*(1.5*exp(-cut*48.)*max(exp(-1.2*s),fuse)+.55*exp(-cut*11.)*fuse);
  }
  return vec4(max(vec3(0.),col),1.);
}
`

export function rim(group,{w,base,own}){
  const {roll,detail}=w,uniforms={...base.uniforms,form:{value:FORM.flat()}}
  const arcs=[own.arcs,own.arcs-2].flatMap((n,slim)=>{const from=roll.range(0,6.28),cuts=Array.from({length:n},(_,i)=>from+(i+roll.range(-.28,.28))/n*2*Math.PI);return cuts.map((a,i)=>[a,i<n-1?cuts[i+1]:cuts[0]+2*Math.PI,slim,i])})
  surface(group,{name:'Rim of gold',columns:SIDES,rows:detail.pick(26,16,8),...base,uniforms,copies:copiesOf(arcs.length,i=>[arcs[i],[roll.next(),roll.next(),roll.next(),roll.next()]]),shape:w.H+ring,paint:w.H+worked})
  surface(group,{name:'Rings of light',columns:detail.pick(120,72,40),rows:3,closed:true,...base,copies:copiesOf(6,i=>[[i,0,0,0],[0,0,0,0]]),shape:w.H+circle,paint:w.H+shine,transparent:true,blending:AdditiveBlending,order:5})
}
