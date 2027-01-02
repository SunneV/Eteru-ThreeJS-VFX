import {AdditiveBlending} from 'three'
import {bodies,copiesOf,loft,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A shoal winds itself into a ball. It feels the hunter before we see it,
// draws tight, and is torn open along the hunter's way. Every fish knows how
// far it stands from that way: the shoal parts like cloth and closes again.
const STRIKE=4.9,HEART=2.75,SPEED=10
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(1700,2300),steep:roll.range(.55,1.05),stripes:roll.int(9,15)}))

// The way of the hunter: straight through the heart, then up and away.
// It cruises in from the side on a wide bend, sees its line and dashes.
const hunt=gl`
uniform vec3 aim;
uniform float form;
const vec3 HEART=vec3(0.,${HEART},0.);
vec3 hunter(float t){
  float s=t-${STRIKE},far=max(0.,-s-.30),g=s<0.?s+.62*(far-.38*(1.-exp(-far/.38))):(1.-exp(-1.7*s))/1.7;
  vec3 p=HEART*size+aim*${SPEED}*g;
  float bend=far*far/(1.+.45*far);
  p+=normalize(vec3(-aim.z,0.,aim.x))*turn*2.1*bend;p.y-=1.15*bend*(1.-.25*min(far,2.));
  // It turns before it meets the ground and climbs out on the far side.
  float c=max(0.,s-.05);p.y+=5.6*c*c/(1.+.55*c)+.8*(1.-exp(-6.*c));p.xz+=vec2(aim.x,aim.z)*c*c*2.2;p.z+=c*c*2.4;
  return p;
}
`
const shoal=hunt+gl`
float arrived(vec4 trait,float t){return smoothstep(0.,1.,(t-.05-trait.y*1.35)/2.1);}
float stroke(vec4 trait,float t){return t*(2.6+1.5*trait.z)+trait.w*40.;}
float leaving(vec4 trait,float t){float u=max(0.,t-7.5-1.1*trait.y);return u;}
vec3 way1(vec4 seat,vec4 trait,float t){
  float h=seat.x,in1=arrived(trait,t),fear=smoothstep(${STRIKE-1.1},${STRIKE-.1},t)*(1.-smoothstep(${STRIKE},${STRIKE+.4},t));
  float round1=sqrt(max(0.,1.-h*h)),ring=round1*seat.y,tall1=.86;
  // The seed: a ball, a ring with an open eye, or a tall pillar.
  if(form>.5&&form<1.5){ring=.62+.42*(seat.y-.75)*2.+.12*round1;tall1=.62;}
  if(form>1.5){ring=(.42+.20*sin(h*4.+pattern))*(.45+.62*seat.y);tall1=1.42;}
  // A fish swims in strokes: a few beats carry it forward, then it glides.
  float a=seat.z+turn*(1.28*way*t)/(.45+.6*ring)*(.8+.2*trait.x)+.10*sin(t*.9+trait.z*6.28)-turn*.085*cos(stroke(trait,t))/(.4+ring);
  float tight=(1.+.07*sin(t*.9+pattern))*(1.-.24*fear);
  vec3 p=vec3(cos(a)*ring,h*tall1,sin(a)*ring)*2.05*tight;
  // Neighbours bend together: the whole body has lumps and wisps.
  p+=wander(h*.8+t*.22*way,3.+pattern)*vec3(.55,.20,.55)*wild+wander(a*.5+t*.3,trait.z*3.)*.16;
  p+=HEART;
  // They come in from one side as a long band.
  vec3 far=vec3(-turn*(8.5+3.*trait.y),1.0+1.2*trait.z+.4*sin(t*2.+trait.x*9.),-3.4+1.6*trait.x);
  p=mix(far,p,in1);
  // Out of the way of the hunter: sideways, and a little along with it.
  vec3 q=p-HEART;float al=dot(q,aim);vec3 off=q-aim*al;
  float s=t-(${STRIKE}+al/${SPEED})+.16+.05*trait.x;
  if(s>0.){
    float gap=(1.-exp(-11.*s))*exp(-1.05*max(0.,s-.12)),near=exp(-dot(off,off)*.42);
    p+=normalize(off+vec3(.01,.02,.01))*2.5*force*gap*near*(.75+.5*trait.z)+aim*1.3*gap*near*near;
    p+=normalize(q+1e-3)*1.05*force*gap*(.5+trait.x);
  }
  // At the end the ball unwinds upwards into the night.
  float u=leaving(trait,t);
  p.y+=.8*u*u+.5*u;p.xz=HEART.xz+(p.xz-HEART.xz)*(1.+.20*u);
  p.y=max(p.y,.16+.1*trait.z);
  return p*size;
}
float shownOf(vec4 trait,float t){return smoothstep(0.,.25,arrived(trait,t))*(1.-smoothstep(.9,2.1,leaving(trait,t)));}
`
const swim=shoal+gl`
void pose(inout vec3 p,inout vec3 n){
  float t=now(),k=(.80+.45*trait.x)*shownOf(trait,t)*size*FISH;
  vec3 c=way1(seat,trait,t),ahead=way1(seat,trait,t+.05),past=way1(seat,trait,t-.05),go=ahead-past;
  float fast=min(3.,length(go)*10.);
  vec3 f=normalize(go+vec3(1e-5,0.,0.)),x=normalize(cross(vec3(0.,1.,0.),f)+vec3(1e-4)),y=cross(f,x);
  // How hard its own way bends, sideways, against its speed.
  float curve=clamp(dot(ahead+past-2.*c,x)*4./max(dot(go,go),2e-3),-3.2,3.2);
  // It banks a little into the turn. A bolting fish shows its flank.
  float roll1=-.16*curve+.13*sin(t*1.7+trait.w*20.)+.55*smoothstep(1.3,2.8,fast)*sin(t*6.+trait.w*30.);
  vec3 x2=x*cos(roll1)+y*sin(roll1);y=y*cos(roll1)-x*sin(roll1);x=x2;
  // One wave runs from the still head to the tail: strong while it strokes,
  // faint while it glides, wild while it flees.
  float back=.5-p.z,push=smoothstep(-.35,.65,sin(stroke(trait,t))),power=.22+.95*push+.55*smoothstep(1.1,2.4,fast);
  float phase=t*(15.+5.*trait.z)+trait.w*40.-back*5.4,reach=(.006+.012*back+.088*back*back)*power;
  p.x+=sin(phase)*reach;
  n.z-=n.x*cos(phase)*reach*5.4;
  // The spine follows the bend of the way, so a startled fish folds to a C.
  p.x+=.5*curve*p.z*p.z*k*.50;
  p=c+(x*p.x+y*p.y+f*p.z)*k*.50;
  n=normalize(x*n.x+y*n.y+f*n.z);
}
`
const scales=TONES+shoal+gl`
vec4 paint(Hit h){
  float t=now(),z=.5-h.rest.z,y=h.rest.y;
  vec3 n=h.normal,r=reflect(-h.view,n);
  float back=smoothstep(.03,.09,y),face=abs(dot(n,h.view));
  // A polished flank shows the sky above and the dark ground below.
  float sky=smoothstep(-.35,.75,r.y);
  float shine=pow(max(0.,dot(r,KEY)),10.),streak=pow(max(0.,dot(r,normalize(vec3(.5,.55,.65)))),18.);
  vec3 col=mix(deep*.07,mix(deep,body,.65)*.34,sky)*(.35+.8*keyed(n))+mix(body,glow,.6)*(.80*shine+.40*streak);
  col=mix(col,deep*.09+body*.05*face,.88*back);
  // The far side of the ball lies in deep water.
  col*=.40+.60*smoothstep(1.9,-.9,dot(h.pos/size-HEART,-h.view));
  // One bright line along the side, and a coloured sheen that turns with it.
  col+=mix(body,glow,.3)*.20*exp(-pow((y-.015)*46.,2.))*smoothstep(.1,.2,z)*smoothstep(.95,.8,z);
  col+=(.5+.5*cos(vec3(0.,2.1,4.2)+6.*face+h.trait.w*3.))*body*.12*(1.-back);
  col*=1.-.9*smoothstep(.030,.016,length(vec2(z-.105,y-.020)));
  // The alarm runs through the ball as a flash of silver.
  vec3 q=h.pos/size-HEART;float al=dot(q,aim),s=t-(${STRIKE}+al/${SPEED}),near=exp(-dot(q-aim*al,q-aim*al)*.16);
  float alarm=s>-.1?exp(-pow((s-.12-.10*length(q-aim*al))/.10,2.)):0.;
  float ripple=.5*pow(.5+.5*sin(q.y*2.4-t*2.6+q.x*1.1+pattern),8.);
  col+=mix(body,glow,.75)*(1.-back*.7)*(alarm*near*force*(.30+.9*sky)+ripple*(.10+.7*shine+.5*streak));
  return vec4(col,1.);
}
`
// The hunter: every slice of its body stands where the head was a moment ago.
// How long ago depends on its speed there, so the fish keeps its length.
const spine=hunt+gl`
float pace(float t){return max(1.5,length(hunter(t+.02)-hunter(t-.02))*25.);}
void slice(float v,out vec3 c,out vec3 f,out vec3 x,out vec3 y){
  float len=v*4.05*size,ago=len/pace(now());vec3 head=hunter(now());
  for(int i=0;i<3;i++)ago=max(0.,ago+(len-distance(head,hunter(now()-ago)))/pace(now()-ago));
  float t=now()-ago;
  c=hunter(t);f=normalize(hunter(t+.02)-hunter(t-.02));
  x=normalize(cross(vec3(0.,1.,0.),f)+vec3(1e-4));y=cross(f,x);
  // Slow strokes on the way in, hard ones in the dash, long ones after it.
  float s=now()-${STRIKE},far=max(0.,-s-.30),bank=.9*turn*smoothstep(.0,.5,s)-.55*turn*smoothstep(.15,.9,far);
  vec3 x2=x*cos(bank)+y*sin(bank);y=y*cos(bank)-x*sin(bank);x=x2;
  float dash=tanh((s+.12)/.42),beat=6.2*s+3.6*dash,power=.62+.65*(1.-dash*dash);
  c+=x*(sin(beat-v*4.6)*(.012+.30*v*v)-.02*sin(beat))*power;
}
`
const marlin=spine+gl`
vec3 surface(vec2 u){
  float v=u.y,a=u.x*6.28318;vec3 c,f,x,y;slice(v,c,f,x,y);
  float b=clamp((v-.24)/.70,0.,1.),bill=.018*smoothstep(0.,.24,v);
  float high=max(bill,.40*pow(max(0.,sin(3.1416*pow(b,.52))),1.1)*(1.-.3*b)+.030*step(.24,v)),wide=high*(v<.24?.9:.52);
  // The forked tail: a flat sickle.
  float tail=smoothstep(.92,1.,v);high+=.80*tail*tail;wide=mix(wide,.012,smoothstep(.90,.95,v));
  float up=sin(a);
  c-=f*tail*abs(up)*.42;
  return c+(x*cos(a)*wide+y*(up*high-.02))*size;
}
`
const hide=TONES+hunt+gl`
uniform float bars;
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,up=sin(h.uv.x*6.28318),n=strata(vec3(h.uv.x*6.,v*16.,2.));
  float back=smoothstep(-.25,.45,up),face=abs(dot(h.normal,h.view)),s=t-${STRIKE};
  vec3 col=mix(mix(body,glow,.45)*.62,mix(deep,body,.12)*.42,back)*(.45+.8*keyed(h.normal))*(.75+.5*n);
  // It lights up its bars before it strikes.
  float on=smoothstep(-1.2,-.3,s)*(1.-smoothstep(.7,1.8,s)),bar=smoothstep(.62,.95,.5+.5*sin(v*bars*6.28318))*smoothstep(.26,.34,v)*smoothstep(.92,.82,v);
  col+=mix(body,glow,.35)*bar*on*(1.15+.45*sin(t*23.+v*20.))*(.45+.55*back)+mix(deep,body,.8)*1.2*pow(1.-face,2.4);
  col+=glow*.55*pow(max(0.,dot(reflect(-h.view,h.normal),KEY)),22.);
  col*=1.-.9*smoothstep(.016,.009,length(vec2((v-.285)*1.,(up-.12)*.05)));
  float seen=smoothstep(-2.1,-1.2,s)*(1.-smoothstep(1.5,2.3,s));
  if(seen<lattice(h.pos*9.)*.98+.01)discard;
  return vec4(col,1.);
}
`
// Sail and side fins: seat.x says which.
const fin=spine+gl`
vec3 surface(vec2 u){
  float s=now()-${STRIKE},open1=.35+.65*smoothstep(.1,.5,s)*(1.-smoothstep(1.,1.6,s));vec3 c,f,x,y;
  if(seat.x<.5){
    float v=mix(.31,.80,u.x);slice(v,c,f,x,y);
    float edge=pow(max(0.,sin(3.1416*pow(u.x,.55))),.7)*(1.-.45*u.x);
    return c+(y*(.22*(1.-u.x)+.08+u.y*edge*.95*open1)-f*u.y*.22+x*sin(now()*15.+u.x*9.)*.03*u.y)*size;
  }
  slice(.42,c,f,x,y);float side=seat.x>1.5?1.:-1.,l=u.y*.80;
  return c+(x*side*(.10+l*.72)-y*(.10+l*.45)-f*(l*.72+u.x*.17*(1.-.75*u.y)))*size;
}
`
const web=TONES+hunt+gl`
vec4 paint(Hit h){
  float t=now(),s=t-${STRIKE},ray1=pow(.5+.5*sin(h.uv.x*70.),3.),face=abs(dot(h.normal,h.view));
  vec3 col=deep*.22+mix(deep,body,.65)*(.30+.60*ray1)*(.4+.6*keyed(h.normal))+body*.30*pow(1.-face,2.)+mix(body,glow,.4)*.55*smoothstep(.90,1.,h.uv.y);
  float seen=smoothstep(-2.1,-1.2,s)*(1.-smoothstep(1.5,2.3,s));
  if(seen<lattice(h.pos*9.)*.98+.01)discard;
  return vec4(col,.92);
}
`
// Air torn down with the hunter, and scales that glitter where it struck.
const loose=shoal+gl`
vec4 mote(float l){
  float t=l*cycle,b,s;
  if(trait.w<.5){
    float at=${STRIKE-.75}+seat.w*1.5;s=t-at;b=s/(.7+1.6*trait.x);if(b<0.||b>1.)return vec4(0.);
    vec3 p=hunter(at)+seat.xyz*(.10+.55*(1.-exp(-3.*s)))+wander(s*.7*way,trait.y*30.)*.20*s;p.y+=.75*s+.12*sin(s*9.+trait.y*20.)*s;
    return vec4(max(p,vec3(-99.,.04,-99.)),(.010+.040*trait.z*trait.z*trait.z)*smoothstep(0.,.08,b)*(1.-b*b));
  }
  if(trait.w<1.5){
    s=t-${STRIKE}-.10*seat.w;b=s/(2.2+1.4*trait.x);if(b<0.||b>1.)return vec4(0.);
    vec3 p=HEART*size+aim*(seat.w-.5)*2.6+seat.xyz*(1.4*(1.-exp(-3.2*s)))*force;
    p+=vec3(sin(s*2.3+trait.y*20.),0.,cos(s*1.9+trait.y*31.))*.16*s;p.y-=.42*s+.07*s*s;
    float twinkle=pow(abs(sin(s*(5.+5.*trait.z)+trait.y*30.)),7.);
    return vec4(max(p,vec3(-99.,.03,-99.)),(.007+.034*twinkle)*smoothstep(0.,.05,b)*(1.-b));
  }
  vec3 p=vec3(seat.x*5.,mod(seat.y*6.+t*.16,6.)+.1,seat.z*4.)+wander(t*.05*way+trait.x,trait.y*30.)*.5;
  return vec4(p,(.004+.010*pow(trait.z,4.))*smoothstep(.2,1.4,t)*(1.-smoothstep(8.2,9.6,t)));
}
`
const grain=TONES+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  if(vTrait.w<.5){float skin=smoothstep(.62,.92,r)*smoothstep(1.,.93,r),spot=smoothstep(.30,.0,length(f-vec2(-.35,.4)));return vec4(mix(body,glow,.5+.5*spot)*(.8+spot),min(1.,.10+.75*skin+spot));}
  float core=pow(1.-r,2.);return vec4(mix(body,glow,.4+.6*core)*(.8+1.9*core),core);
}
`
const beam=gl`
vec3 surface(vec2 u){
  float t=now(),x=seat.x+(u.x-.5)*seat.y*(.55+.75*u.y)+.25*sin(t*.33+trait.x*9.);
  return vec3(x-1.9*(1.-u.y),mix(7.2,.0,u.y),seat.z+.6*u.y);
}
`
const ray=TONES+gl`
vec4 paint(Hit h){
  float t=now(),x=abs(h.uv.x*2.-1.),n=lattice(vec3(h.uv.x*5.+h.trait.x*20.,t*.35,h.trait.y*9.));
  float a=pow(1.-x*x,2.)*(.25+.9*n)*smoothstep(0.,.25,h.uv.y)*smoothstep(1.,.45,h.uv.y)*.13*smoothstep(0.,1.4,t)*(1.-smoothstep(8.,9.7,t));
  if(a<.003)discard;
  return vec4(mix(deep,body,.65),a);
}
`
const bed=hunt+TONES+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),in1=smoothstep(0.,1.6,t)*(1.-smoothstep(7.9,9.5,t)),s=t-${STRIKE};
  // The net of light that waves draw on a sea bed; the ball stands in it.
  vec2 w=p*.85+.25*vec2(sin(t*.7+p.y*1.7),cos(t*.6+p.x*1.5));
  vec2 c=plates(vec3(w,t*.42)),d=plates(vec3(w*1.7+4.,t*.55+3.));
  float net=pow(1.-smoothstep(0.,.34,c.y-c.x),2.4)+.55*pow(1.-smoothstep(0.,.30,d.y-d.x),2.4);
  float shade=1.-.72*exp(-r*r*.16)*smoothstep(1.4,3.,t)*(1.-smoothstep(7.4,8.6,t)),edge=smoothstep(7.6,2.5,r);
  float wave=s>0.?exp(-pow((r-s*5.)/(.20+.25*s),2.))*exp(-1.3*s):0.;
  return vec4(mix(deep,mix(body,glow,.35*net),min(1.,net))*(.45+.65*net+wave),min(1.,edge*edge*in1*shade*(.06+.24*net)+wave*.5));
}
`
// 8. A ball of silver fish and the one who breaks it.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll,direction,steep}=own
  const l=Math.hypot(1,steep,.32),aim=[direction/l,-steep/l,.32/l]
  const w=wonder(group,recipe,own,{spots:[[0,HEART,0],[0,.04,0]],uniforms:{aim:{value:aim},form:{value:own.layout},bars:{value:own.stripes}}}),{H,M,G,s,detail,uniforms,crowd}=w,base={uniforms,detail}
  // Nose at z=.5, tail at -.5: a herring, flat from side to side.
  const fish=loft([[.50,0,.008,.012,.012],[.40,.004,.034,.070,.066],[.20,.004,.050,.122,.124],[-.04,.002,.042,.112,.116],[-.25,0,.018,.046,.046],[-.33,0,.009,.026,.026],[-.42,0,.005,.085,.085],[-.52,0,.003,.165,.165]].reverse(),{sides:detail.pick(8,6,4)})
  mark(group,{name:'Light of the waves',radius:7.8,...base,paint:G+bed,order:1})
  surface(group,{name:'Light from above',columns:4,rows:6,...base,copies:copiesOf(detail.pick(7,5,3),(i,n)=>[[(i/(n-1)-.5)*8+roll.range(-.6,.6),roll.range(.8,2),roll.range(-2.4,1),0],[roll.next(),roll.next(),0,0]]),shape:H+beam,paint:H+ray,transparent:true,blending:AdditiveBlending,order:2})
  bodies(group,{name:'Shoal',geometry:fish,...base,pose:H+`#define FISH ${detail.pick('1.','1.12','1.35')}\n`+swim,paint:H+scales,copies:copiesOf(crowd(own.count,420),()=>[[roll.range(-1,1),Math.pow(roll.range(.12,1),.42),roll.range(0,6.283),0],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  surface(group,{name:'Hunter',columns:detail.pick(20,14,8),rows:detail.pick(56,36,20),closed:true,...base,shape:H+marlin,paint:H+hide})
  surface(group,{name:'Fins',columns:detail.pick(16,10,6),rows:detail.pick(8,6,3),...base,copies:copiesOf(3,i=>[[i,0,0,0],[0,0,0,0]]),shape:H+fin,paint:H+web,transparent:true,order:3})
  motes(group,{name:'Air and scales',...base,mote:M+loose,speck:grain,stretch:1.1,copies:copiesOf(crowd(1300,110),i=>{const z=roll.range(-1,1),a=roll.range(0,6.283),r=Math.sqrt(1-z*z),reach=Math.cbrt(roll.next())
    return [i%4===3?[roll.range(-1,1),roll.next(),roll.range(-1,1),0]:[Math.cos(a)*r*reach,z*reach,Math.sin(a)*r*reach,roll.next()],[roll.next(),roll.next(),roll.next(),i%4===3?2:i%4===2?1:0]]})})
  w.lights([{kind:'glow',spot:0,at:s(STRIKE),span:.6,radius:3.4,power:.45}])
  return lamp(w,[{at:.5,rise:1.6,hold:5.2,fall:1.8,power:9,place:[-1.4,5,1.6]},{at:STRIKE,rise:.05,hold:.08,fall:.9,power:24,place:[0,HEART,1]}])
}
