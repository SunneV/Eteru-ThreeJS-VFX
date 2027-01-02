import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface,volume} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A soap bubble as tall as a door, filled with mist. Its colours are those of
// a real film: they follow its thickness, and it drains until the crown turns
// black. Then it tears in slow motion and for a moment the mist stands alone.
const PINCH=2.3,POP=5.7,TEAR=.95,HIGH=2.75,WIDE=1.62
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(8,15),folds:roll.int(5,11),tear:[roll.range(-.8,.8),roll.range(.35,1),roll.range(.3,.9)]}))

const film=gl`
// Colour of a film of soap d nanometres thick: what one side throws back
// meets what the other side throws back.
vec3 sheen(float d,float c){
  float path=2.66*d*sqrt(1.-(1.-c*c)*.565);
  vec3 wave1=.5-.5*cos(6.28318*path/vec3(640.,532.,452.));
  return wave1*wave1*(1.5-.5*wave1);
}
`
const place=gl`
uniform vec4 small[16];
uniform vec3 tear;
uniform float folds;
// who 0 is the great one. small: angle, distance, radius, moment it bursts.
float radiusOf(float who,float t){
  if(who<.5)return ${WIDE}*size*smoothstep(.15,${PINCH},t);
  vec4 k=small[int(who-.5)];return k.z*size*smoothstep(0.,.5,t-.9-who*.11);
}
float burstOf(float who){return who<.5?${POP}:small[int(who-.5)].w;}
vec3 centreOf(float who,float t){
  if(who<.5){
    float r=radiusOf(0.,t),s=max(0.,t-${PINCH}-.05);
    return vec3(.14*sin(s*.8)*turn,mix(r*.42,${HIGH}*size,1.-exp(-1.15*s)*(1.+1.15*s))+.07*sin(s*1.25),.08*sin(s*.6));
  }
  vec4 k=small[int(who-.5)];float s=max(0.,t-.9-who*.11),a=k.x+turn*s*.16*way;
  // The great one's burst throws the little ones aside.
  float push=t>${POP}?(1.-exp(-1.8*(t-${POP}-.1*k.y)))*.55*step(.1*k.y,t-${POP}):0.;
  return vec3(cos(a)*(k.y+push),.10+.52*s*(.7+.6*fract(who*.618))-.018*s*s,sin(a)*(k.y+push)*.8)*size+wander(s*.13*way,who*3.)*.30*min(1.,s);
}
// Angle from the place where it tears, and how far the tear has run.
vec3 poleOf(float who){return who<.5?normalize(tear):normalize(wander(who*2.7,who*5.)+vec3(0.,.4,.2));}
float tornTo(float who,float t){float s=(t-burstOf(who))/(who<.5?${TEAR}:.22);return s<=0.?-1.:3.5*pow(s,.82);}
vec3 dirOf(vec2 u){float a=u.x*6.28318,h=u.y*3.14159;return vec3(sin(h)*cos(a),cos(h),sin(h)*sin(a));}
`
const skin=place+gl`
vec3 surface(vec2 u){
  float t=now(),who=seat.x,r=radiusOf(who,t);
  vec3 n=dirOf(u),c=centreOf(who,t),p=n;
  float s=t-(who<.5?${PINCH}:.9+who*.11);
  // It swings between a tall and a flat egg after it comes free.
  float free1=s>0.?exp(-.55*s):0.,p2=.5*(3.*n.y*n.y-1.),p3=n.y*(2.5*n.y*n.y-1.5);
  float w1=.19*free1*cos(s*5.6)+.018*sin(t*2.1+who),w2=.09*free1*sin(s*8.7);
  float held=who<.5?smoothstep(${PINCH-1.4},${PINCH},t)*(1.-smoothstep(0.,.12,s)):0.;
  p*=1.+w1*p2+w2*p3+held*(.34*p2-.10)+.020*sin(n.x*3.+t*1.7)*sin(n.z*3.-t*1.3);
  float torn1=tornTo(who,t);
  if(torn1>0.){
    // The skin next to the tear goes slack, flutters and is thrown outwards.
    float ang=acos(clamp(dot(n,poleOf(who)),-1.,1.)),near=exp(-max(0.,ang-torn1)*4.5);
    p*=1.+near*(.10+.07*sin(ang*26.-t*30.)+.05*sin(u.x*6.28318*folds));
  }
  p=c+p*r;
  if(who<.5&&t<${PINCH}+.1)p.y=max(p.y,.012);
  return p;
}
`
const soap=TONES+film+place+gl`
vec4 paint(Hit h){
  float t=now(),who=h.seat.x,age=clamp((t-.3)/(burstOf(who)-.3),0.,1.);
  vec3 dir=dirOf(h.uv);float c=abs(dot(h.normal,h.view)),fres=pow(1.-c,2.6);
  float torn1=tornTo(who,t),rim=0.;
  if(torn1>0.){
    vec3 pole=poleOf(who),x=normalize(cross(pole,vec3(.3,.9,.2)));float ang=acos(clamp(dot(dir,pole),-1.,1.)),b=atan(dot(cross(pole,x),dir),dot(x,dir));
    // The edge breaks into fingers.
    float edge=torn1-(.16*lattice(vec3(cos(b)*folds*.7,sin(b)*folds*.7,torn1*1.4))+.10*abs(sin(b*folds*.5+torn1)))*min(1.,torn1);
    if(ang<edge)discard;
    rim=exp(-pow((ang-edge)*26.,2.))+.28*exp(-(ang-edge)*7.);
  }
  // It drains: thin at the crown, thick at the foot, stirred all the time.
  vec3 q=dir*vec3(1.5,1.,1.5);float ta=t*.20*way;
  float stir=strata(q*1.1+vec3(ta,-t*.10,pattern+who)),swirl=strata(vec3(q.x*1.6+stir*2.4,q.y*2.6-t*.22+stir*1.8,q.z*1.6+pattern));
  float low=pow(.5-.5*dir.y,1.15),d=mix(330.,60.,age)*(.35+low)+780.*low*(1.-.35*age)+(230.-60.*age)*(swirl-.45)*(.4+low);
  d=max(0.,d-150.*age*smoothstep(.75,1.,dir.y));
  vec3 col=sheen(d,c);
  float level1=max(col.r,max(col.g,col.b));
  col=mix(col,col*(.55+body*.9),.22)*(.34+1.55*fres);
  // The night behind the eye stands in it twice: upright and head down.
  vec3 r=reflect(-h.view,h.normal);float inner=h.side<0.?1.:0.;
  vec3 e=inner>.5?-r:r;vec2 q2=vec2(dot(e,normalize(vec3(.82,0.,.57))),dot(e,normalize(vec3(-.36,.80,.48))));
  vec2 pane=smoothstep(vec2(.17,.20),vec2(.13,.16),abs(q2-vec2(-.42,.52)));
  float bar=smoothstep(.010,.022,abs(q2.x+.42))*smoothstep(.010,.022,abs(q2.y-.52)),window1=pane.x*pane.y*bar;
  col+=mix(vec3(1.),glow,.5)*window1*(inner>.5?.22:.60)+glow*.9*pow(max(0.,dot(r,KEY)),160.);
  col+=mix(body,glow,.5)*.34*pow(1.-c,5.);
  col+=mix(glow,sheen(260.+300.*swirl,.6),.55)*rim*1.7;
  float a=min(1.,.030+.42*level1*(.25+fres)+.85*fres*.6+.6*window1+rim);
  a*=smoothstep(.0,.35,t-.12)*(who<.5?1.:smoothstep(0.,.3,t-.9-who*.11));
  return vec4(col*(.85+.15*force),a);
}
`
// Every drop leaves the edge of the tear at the moment it passes.
const drops=place+gl`
vec4 mote(float l){
  float t=l*cycle,who=trait.w;vec3 n=normalize(seat.xyz),pole=poleOf(who);
  float ang=acos(clamp(dot(n,pole),-1.,1.)),at=burstOf(who)+(who<.5?${TEAR}:.22)*pow(max(ang-.03,0.)/3.5,1.2195),s=t-at,b=s/seat.w;
  if(b<0.||b>1.)return vec4(0.);
  float r=radiusOf(who,at)*1.03;
  vec3 along=normalize(n-pole*dot(n,pole)*1.0+pole*-.25+1e-4),v=along*(1.6+1.9*trait.x)+n*(.7+1.5*trait.y);
  float great=who<.5?1.:.34,q=(1.-exp(-2.1*s))/2.1;
  vec3 p=centreOf(who,at)+n*r+v*q*force*great+wander(s*.4*way,trait.x*50.)*.16*s;p.y-=.34*s*s*(.4+trait.z);
  p.y=max(p.y,.03);
  return vec4(p,(.0065+.024*pow(trait.z,5.))*(.45+.55*great)*(1.+1.4*exp(-9.*s))*(1.-b*b));
}
`
const bead=TONES+film+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float skin1=smoothstep(.35,.9,r)*smoothstep(1.,.9,r),spot=smoothstep(.42,.0,length(f-vec2(-.3,.35)));
  vec3 col=sheen(180.+520.*vTrait.x+140.*r,.7)*(.5+1.3*skin1)+glow*spot*1.9;
  return vec4(col,min(1.,.35+.5*skin1+spot)*smoothstep(1.,.8,r));
}
`
// The mist inside: a ball while the skin holds it, then a sigh.
const REACH=2.9
const mist=gl`
float held(float t){return smoothstep(${PINCH-1.5},${PINCH+.3},t);}
float density(vec3 p){
  float t=now(),s=max(0.,t-${POP}-.10);vec3 q=p*${REACH}+vec3(0.,${HIGH},0.);
  float ground=smoothstep(.0,.75,q.y+.25*sin(q.x*2.+t)*min(1.,s));q-=centreOf(0.,min(t,${POP}));
  q.y+=.20*s*s*(1.-.25*s)+.10*s;
  float grow=1.+.30*(1.-exp(-1.5*s))+.10*s;
  vec3 k=q/(radiusOf(0.,t)*.93*grow+.01);
  // Once the skin is gone it curls at its edge.
  float curl1=min(1.,s*1.6);vec3 swirl=wander(k.y*.7+t*.16*way,2.)*.5+wander(k.x*.8-t*.12,5.)*.4;
  float n=strata(k*vec3(1.5,1.9,1.5)+swirl*(.7+.9*curl1)+vec3(0.,t*.16,pattern)),fine=strata(k*4.2+swirl*2.+n*2.+vec3(0.,t*.3,3.));
  float edge=length(k)+(.10+.62*curl1)*(n-.5)*1.5+.35*curl1*(fine-.5),ball=smoothstep(1.,.80-.30*curl1,edge);
  float low=.55+.55*smoothstep(.7,-.8,k.y);
  return ball*(.06+1.15*smoothstep(.36,.74,n))*low*held(t)*ground*.62*exp(-.62*s)*(1.+.55*exp(-5.*s)*step(.001,s));
}
vec3 tint(vec3 p,float d,float depth){
  float t=now(),s=max(0.,t-${POP}-.1),h=p.y*.5+.5,lit=.42+.75*smoothstep(-.7,.9,dot(normalize(p+1e-3),vec3(-.459,.788,.410)));
  vec3 hue=mix(mix(deep,body,smoothstep(.25,.62,h+.25*sin(p.x*2.3+pattern))),glow,smoothstep(.45,.95,h+.2*sin(p.z*2.+p.x*1.4)));
  return hue*(.55+.65*lit)*(1.-.40*depth)*(1.+1.5*exp(-4.*s)*step(.001,s));
}
`
const puddle=film+place+TONES+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${POP}-.25,f=t-${PINCH},n=strata(vec3(p*1.1,t*.10+pattern)),m=strata(vec3(p*2.3+n*2.,t*.16));
  float shore=1.75+.75*(n-.5)*2.,wet=smoothstep(shore,shore-.22,r)*smoothstep(0.,1.1,t-.3*r)*(1.-smoothstep(8.2,9.6,t));
  float ring=0.;
  if(f>0.)ring+=.55*exp(-pow((r-f*2.3)/.13,2.))*exp(-1.5*f);
  if(s>0.)ring+=exp(-pow((r-s*4.6)/(.18+.2*s),2.))*exp(-1.35*s);
  vec3 col=sheen(150.+620.*m+260.*ring,.9);
  col=mix(vec3(dot(col,vec3(.33))),col,.55)*mix(vec3(1.),body*1.6,.45);
  float shine=.06+.30*pow(m,2.);
  return vec4(col*(.45+1.1*ring)+glow*ring*.5,min(1.,wet*shine+.62*ring+.34*wet*smoothstep(.10,.0,abs(r-shore+.10))));
}
`
// 9. A soap bubble and the breath in it.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll}=own
  // The little ones: a ring round it, a swarm to one side, or a loose crowd.
  const small=Array.from({length:15},(_,i)=>i<own.count?[[i/own.count*6.283,roll.range(-.5,.9)*own.direction+(own.direction<0?3.1416:0),roll.range(0,6.283)][own.layout],roll.range(1.95,3.2),roll.range(.10,.40)*(i%4?.8:1.15),POP+.75+i*.15+roll.range(0,.1)]:[0,0,0,0]).concat([[0,0,0,0]])
  const w=wonder(group,recipe,own,{spots:[[0,HIGH,0],[0,.04,0]],uniforms:{small:{value:small.flat()},tear:{value:own.tear},folds:{value:own.folds}}}),{H,M,G,s,detail,uniforms,crowd}=w,base={uniforms,detail}
  const many=Math.max(4,Math.round(own.count*detail.pick(1,.8,.5)))
  mark(group,{name:'Pool of soap',radius:7,...base,paint:G+puddle,order:1})
  volume(group,{name:'Mist',centre:[0,HIGH,0],radii:[REACH,REACH,REACH],...base,density:H+place+mist.slice(0,mist.indexOf('vec3 tint')),tint:TONES+mist.slice(mist.indexOf('vec3 tint')),strength:4.2,steps:[26,16,9],order:3,sunk:true})
  surface(group,{name:'Skin of soap',columns:detail.pick(96,56,28),rows:detail.pick(64,36,18),closed:true,...base,shape:H+skin,paint:H+soap,transparent:true,blending:AdditiveBlending,order:5})
  surface(group,{name:'Little ones',columns:detail.pick(28,20,12),rows:detail.pick(18,12,8),closed:true,...base,copies:copiesOf(many,i=>[[i+1,0,0,0],[0,0,0,0]]),shape:H+skin,paint:H+soap,transparent:true,blending:AdditiveBlending,order:5})
  motes(group,{name:'Drops',...base,mote:M+drops,speck:bead,stretch:3.4,copies:copiesOf(crowd(1700,150),i=>{const z=roll.range(-1,1),a=roll.range(0,6.283),r=Math.sqrt(1-z*z)
    return [[Math.cos(a)*r,z,Math.sin(a)*r,roll.range(.7,2.3)],[roll.next(),roll.next(),roll.next(),i%4?0:1+i%many]]})})
  w.lights([{kind:'glow',spot:0,at:s(POP+.1),span:1.1,radius:3.2,power:.5}])
  return lamp(w,[{at:.6,rise:1.6,hold:3.2,fall:.6,power:7,place:[0,HIGH,.6]},{at:POP,rise:.12,hold:.35,fall:1.7,power:22,place:[0,HIGH,.4]}])
}
