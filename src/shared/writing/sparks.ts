import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../core/formKit/index.js'
import {gl} from '../showKit.js'

// Everything around the letters that draws a trail, in one draw. seat: a place
// on the page, its turn or a free number, what it is. trait: three free numbers
// and its colour.
//   0 on its way from the blow into a letter   1 thrown by the pen
//   2 thrown by all letters when they flare up   3 fire that drips, or rises off them
//   4 a crumb of a stroke that lets go
const ways=gl`
vec3 round1(float a,float h){return vec3(vec2(cos(a),sin(a))*sqrt(max(0.,1.-h*h)),h).xzy;}
vec3 toLetter(float s,float at){
  float a=s+when.w,u=clamp(a/(at+when.w),0.,1.),k=u*u*(3.-2.*u);
  vec3 goal=hang(seat.xy,0.),d=normalize(round1(trait.x*6.2832,trait.z*2.-1.)+normalize(goal-blast.xyz)*.9);
  return mix(blast.xyz+d*(1.2+2.2*trait.y)*(1.-exp(-9.*a)),goal,k*k)+wander(a*2.+trait.x,trait.y*31.)*.30*wild*u*(1.-u);
}
// Thrown off the page: first fast, then the air stops it and it sinks.
vec3 thrown(float a,float power,float weight){
  vec3 right,up,front;facing(right,up,front);
  float b=trait.x*6.2832;vec3 d=right*cos(b)+up*(sin(b)*.8+.25)+front*(trait.y*2.-.7);
  vec3 p=hang(seat.xy,.03)+d*power*(.3+trait.z*trait.z)*(1.-exp(-4.5*a))/4.5;
  p.y=max(min(low,p.y),p.y-weight*a*a);
  return p;
}
vec3 dripped(float a){vec3 p=hang(seat.xy,.03);p.y=max(min(low,p.y),p.y-.12*a-2.3*a*a);p.x+=.03*sin(a*19.+trait.y*40.)*a;return p;}
// The heat carries every second one up instead.
vec3 risen(float a){return hang(seat.xy,.05)+vec3(turn*(.15+.5*trait.x)*a*a,(.7+1.1*trait.y)*a,.25*a)+wander(a*.8,trait.x*50.)*.30*a*wild;}
vec3 loose(float a){return trait.y>.3?risen(a):dripped(a);}
// What lets go flies away from the blow, brakes, and falls as glitter.
vec3 fallen(float a){
  vec3 p=hang(seat.xy,.03),d=normalize(p-blast.xyz+vec3(0.,0.,.8))*(.35+.85*trait.z)+round1(trait.y*6.2832,trait.x*2.-1.)*.45;
  float brake=(1.-exp(-2.8*a))/2.8,weight=1.5+2.6*trait.x*trait.x;
  p+=d*blast.w*brake+wander(a*.4*way,trait.y*50.)*.4*a*wild;
  p.x+=turn*.25*a*a;
  p.y=max(low,p.y-weight*(a-brake));
  return p;
}
`
const shapeOf=nose=>ways+gl`
vec3 surface(vec2 u){
  float t=now(),s=t-when.x,v=u.y,k=seat.w,a,wide;vec3 p,b,none=vec3(0.,-9.,0.);
  if(k<.5){
    // The first letters may burn before the blow: their sparks still need time to fly.
    float end=max(litAt(seat.z)*(.94+.06*trait.y),.16-when.w);
    if(s<-when.w||s-.10>end)return none;
    a=max(-when.w,min(s,end)-.10*v);
    p=toLetter(a,end);b=toLetter(a+.008,end);wide=.075*(1.-.7*v);
  }else if(k<1.5){
    a=s-litAt(seat.z);
    if(a<0.||a>.20+.45*trait.z)return none;
    a=max(0.,a-.055*v);
    p=thrown(a,9.,2.2);b=thrown(a+.008,9.,2.2);wide=(.026+.040*trait.y*trait.y)*(1.-.7*v);
  }else if(k<2.5){
    a=s-when.y;
    if(a<0.||a>.25+.60*trait.z)return none;
    a=max(0.,a-.075*v);
    p=thrown(a,14.,1.8);b=thrown(a+.008,14.,1.8);wide=(.030+.045*trait.y*trait.y)*(1.-.7*v);
  }else if(k<3.5){
    a=s-mix(when.y+.15,when.z-.35,seat.z);
    if(a<0.||a>.40+.40*trait.x)return none;
    a=max(0.,a-.10*v);
    p=loose(a);b=loose(a+.01)-vec3(0.,1e-4,0.);wide=(.022+.050*trait.z*trait.z)*(1.-.75*v);
  }else{
    a=s-freeAt(seat.xy)-.05*seat.z;
    if(a<0.||a>.70+1.1*trait.x)return none;
    a=max(0.,a-(.06+.16*trait.x)*smoothstep(0.,.4,a)*v-.03*v);
    p=fallen(a);b=fallen(a+.01)+vec3(0.,1e-4,0.);wide=(.030+.060*trait.x*trait.x)*(1.-.6*v);
  }
  vec3 toEye=eyePoint()-p,side=normalize(cross(b-p,toEye)+1e-5);
  // A round nose, not a cut end.
  return p+side*(u.x-.5)*max(wide,.0034*length(toEye))*sqrt(min(1.,v*${nose}+.05));
}
`
const paint=gl`
vec4 paint(Hit h){
  float s=now()-when.x,v=h.uv.y,x=abs(h.uv.x*2.-1.),line1=pow(max(0.,1.-x),1.6),core=smoothstep(.6,.05,x),k=h.seat.w,seen=lensAt();
  vec3 flag=flagAt(h.trait.w),rim=rimAt(h.trait.w),hot=heatAt(h.trait.w);
  float head=exp(-v*9.),grit=lattice(vec3(v*9.-s*3.,h.trait.y*60.,floor(s*24.))),a;
  if(k<.5){
    // At the heart all ways meet: there they stay dim, or it burns to white.
    a=line1*(pow(max(0.,1.-v),1.5)*.6+head)*mix(.10,1.,smoothstep(.3,2.2,length(h.pos-blast.xyz)));
    return vec4(mix(mix(rim,flag,.6),mix(flag,hot,.6)*1.5,head*core),min(1.,a)*seen);
  }
  // No nested choices: the compiler of Windows gives up on them.
  vec4 what=vec4(step(k,1.5),step(1.5,k)*step(k,2.5),step(2.5,k)*step(k,3.5),step(3.5,k));
  float born=dot(what,vec4(litAt(h.seat.z),when.y,mix(when.y+.15,when.z-.35,h.seat.z),freeAt(h.seat.xy)+.05*h.seat.z));
  float b=clamp((s-born)/dot(what,vec4(.20+.45*h.trait.z,.25+.60*h.trait.z,.40+.40*h.trait.x,.70+1.1*h.trait.x)),0.,1.);
  // Glitter crackles before it goes out.
  float blink=1.-what.w*smoothstep(.35,.8,b)*step(fract(s*13.+h.trait.y*37.),.38);
  a=line1*(pow(max(0.,1.-v),1.5)*mix(1.,smoothstep(.2,.7,grit),step(3.5,k))*.85+exp(-v*11.)*core)*(1.-b*b)*blink;
  return vec4(mix(mix(rim,flag,.6),hot*1.6,exp(-v*6.)*core)*min(1.25,force),min(1.,a)*seen);
}
`
// `spots` and `lows` of pen.js in metres, each with the colour of its place.
// `thrown` false: there is no blow to come from, the pen writes alone.
export function sparksOf(w,{spots,lows,roll,page,light,share=1,came=true,order=11}){
  const {group,H,uniforms,detail,thin,crowd}=w,rows=[],count=(n,least)=>Math.round(crowd(n,least)*share)
  const put=(kind,n,from=spots,moment:(point:unknown)=>number=()=>roll.next())=>{for(let i=0;i<n;i++){const p=from[Math.floor(roll.next()*from.length)];rows.push([[p[0],p[1],moment(p),kind],[roll.next(),roll.next(),roll.next(),p[3]]])}}
  if(came)for(const p of thin(spots.filter((_,i)=>i%2===0)))rows.push([[p[0],p[1],p[2],0],[roll.next(),roll.next(),roll.next(),p[3]]])
  put(1,count(260,40),spots,p=>p[2])
  put(2,count(170,30))
  put(3,count(320,20),lows.length?lows:spots)
  for(const p of thin(spots.flatMap((p,i)=>i%3?[p]:[p,p])))rows.push([[p[0],p[1],roll.next(),4],[roll.next(),roll.next(),roll.next(),p[3]]])
  surface(group,{name:'Sparks of the letters',columns:1,rows:detail.pick(8,6,4),uniforms,detail,transparent:true,blending:AdditiveBlending,order,
    shape:H+page+shapeOf(detail.pick('10.','8.','6.')),paint:H+light+paint,copies:copiesOf(rows.length,i=>rows[i])})
}
