import {Color,DataUtils,Vector2,Vector3} from 'three'
import {BIRD,FLOWN,birdFlights,birdPath,clockOf,copiesOf,detailOf,dice,fires,gainOf,mark,paletteOf,richFire,richPlumage,richPlume,sealInk,strikes,strokes,sun,surface,vanes,FIRE} from '../../core/formKit/index.js'

// The summoning, told in shots: a burning feather falls out of the sky and
// sets a circle alight. Out of the circle a bud of wings grows, feather by
// feather, each drawn by a front of golden lace, and tears open. Three heavy
// strokes throw the bird up into the night, where the fire it drags along runs into one
// point, falls in and bursts to a sun. In front of it it shows itself whole:
// the light of the sun goes over into its wings, and it cries. Then it tips over
// and falls into the circle, or into the `prey` that a combat gives it: the
// body first, the wings after it, and the sun is drawn down with them. What is
// left is ash, and out of the ash one burning feather rises to where the first
// one came from.
// All moments below are seconds of that take.
const {take:TAKE,lands:LANDS,rises:RISES,opens:OPENS,climbs:CLIMBS,soars:SOARS,bursts:BURSTS,shows:SHOWS,cries:CRIES,leaves:LEAVES,hits:HITS,reborn:REBORN}=BIRD
const at=seconds=>seconds/TAKE,S=TAKE.toFixed(1),n2=x=>x.toFixed(2)
export function plan(seed){
  const roll=dice(seed)
  return {roll,count:roll.int(2,3),layout:roll.int(0,2),shape:roll.int(0,2),tails:roll.int(5,9),signs:roll.int(8,14),star:roll.int(5,8),
    direction:roll.sign(),size:roll.range(.95,1.08),path:roll.range(.75,1.3),pattern:roll.range(0,40),debris:roll.int(22,29)*50,
    climb:roll.int(0,2),dive:roll.int(0,2),sun:roll.int(0,2)}
}
// Suns: ours on a usual day, a stormy one with many spots and high loops, one
// that hardly boils and shines far.
const storms=[[1,1,1,1],[2.1,1.75,.8,1.9],[-1,.7,1.75,.6]]
// Lift of the great pair and of the small ones when they are open.
const stands=[[1.18,.22,-.42],[.98,.1,-.5],[1.08,.02,-.6]]
export const TALL=1.1
// The wings of one bird. The great pair rules in width and in length, the
// others are its echo. slims: how long the feathers of each pair are.
export function wingsOf({count,layout,shape,size}){
  const lifts=stands[layout],scales=[2.25,count>2?1.3:1.4,.92]
  return {vane:vanes[shape],slims:[count>2?1.5:1.62,1.1,.95],reach:size*1.24,
    pairs:Array.from({length:3},(_,i)=>i<count?[count<3&&i?lifts[1]-.2:lifts[i],[1,.96,.94][i],scales[i],[1,.8,.68][i]]:[0,0,0,0])}
}
// Every feather: the first one, those that the opening wings shake off, and
// all that grow on the wings.
export function quillsOf({roll,size,count},{vane,slims},level){
  const many=[26,16,8][level],singles=[[[1,0,8,0],[roll.next(),2.7,.95,0]],...Array.from({length:many},(_,i)=>[[1,(i+roll.next())/many,9,roll.next()],[roll.next(),roll.range(.8,1.5),roll.range(.28,.46),0]])]
  return [...richPlumage({roll,vane,size,count},level,slims),...singles]
}

// How it holds itself on its way.
const flight=birdPath+`
const float HIT=${n2(HITS)};
uniform float tall;
// The bird itself is built around its shoulders.
vec3 inWorld(vec3 p,float T){return birdAt(T)+birdTurned(T,(p-vec3(0.,2.35,0.))*tall);}
// A pair swings open past its end and settles.
float openAt(float k,float T){float u=(T-${n2(OPENS)}-.13*k)/.85;return u<=0.?0.:1.-exp(-3.1*u)*cos(3.3*u);}
// The body strains towards the ground.
float diveAt(float T){return smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);}
// It draws its breath, x, and cries, y.
vec2 cryAt(float T){
  float u=T-${n2(CRIES)},v=smoothstep(-.05,.10,u)*(1.-smoothstep(.62,1.,u));
  return vec2(smoothstep(-.65,-.15,u)*(1.-smoothstep(-.12,.06,u)),v*(1.+.05*sin(u*70.)));
}
// Closed wings go round the body like a cloak and meet in front of it.
vec3 cloaked(vec3 p,float k,float T){
  // It closes them once more while it shoots up.
  float shut=max(1.-min(1.,openAt(k,T)),.62*smoothstep(${n2(SOARS)},${n2(SOARS+.6)},T)*(1.-smoothstep(${n2(SHOWS-.02)},${n2(SHOWS+.55)},T-.07*k))),c=.98*shut;
  if(c<.01)return p;
  float narrow=mix(1.,(.18+.95*pow(smoothstep(-1.6,2.1,p.y),.8))*(1.-.72*smoothstep(2.4,4.7,p.y)),shut);
  return vec3(sin(p.x*c)/c*narrow,p.y+shut*(.2-.55*k),(p.z+(1.-cos(p.x*c))/c-.9*shut)*narrow+(p.x>0.?.05:0.)*shut);
}
// The feather that falls first swings and stands in the ground on its quill.
// The one that is reborn climbs out of the ash to where that began.
vec3 dropAt(float T){
  if(T>${n2(REBORN-.2)}){
    float w=held((T-${n2(REBORN)})/${n2(TAKE-REBORN)}),up=w*w*(3.-2.*w),loose1=(1.-w)*w;
    return prey*vec3(1.,mix(1.,0.,up),1.)+vec3((2.1*sin(.5)*up+3.4*sin(w*8.)*loose1)*heading,11.*mix(up,w*w,.35),2.6*sin(w*6.+1.)*loose1);
  }
  float u=held(T/${LANDS.toFixed(2)});return vec3(2.1*sin(6.4*u+.5)*(1.-u)*heading,11.*(1.-u)+.45*cos(12.8*u+1.)*(1.-u)*u,.8*sin(5.*u)*(1.-u));}
`
// A point on a long feather, past 1 beyond its end, at any second of the take.
const quillEnd=`
uniform float slender;
vec3 quillAt(float k,float s,float side,float T,float v){
  vec4 root=wingAt(0.,k,side,s,T);
  vec3 p=root.xyz+normalize(wingAt(1.,k,side,s,T-.07*min(v,1.)).xyz-root.xyz+1e-4)*1.6*mix(.72,1.,smoothstep(.42,.66,s))*root.w*(k<.5?slender:1.05)*v;
  p.z+=k*.3;
  return inWorld(cloaked(p*vec3(side,1.,1.),k,T),T);
}
`
// Feathers: seat.z 0 to 2 grow on a wing, 8 is the first one and 9 are those
// that the opening wings shake off. They burn while they sink.
// It is built like a rose. The small feathers close to a bud while it rises.
// Out of the open wings the long ones shoot row by row, from the shoulder to
// the tip, and the last is full grown when the first stroke falls.
const budding=`float bornFor(vec4 seat,float id){
  float long1=1.-smoothstep(.02,.05,seat.w);
  return ${(RISES+.1).toFixed(2)}+1.05*seat.y+.12*seat.z+(.115-seat.w)*2.4+.2*id+long1*(.95+.15*seat.y);
}`
const growth=`
${budding}
float grownAt(vec4 seat,float id){float u=(life*${S}-bornFor(seat,id))/.7;return u<=0.?0.:1.-exp(-3.4*u)*cos(4.4*u);}
`
const feather=richPlume('uniform float life,lively;\n'+flight+growth)+`
const float SHAKEN=${(OPENS+.12).toFixed(2)};
vec3 loose(vec2 u,float T){
  float v=u.y,id=trait.x,lean,round1;
  vec3 c;
  if(seat.z<8.5){
    float k=held(T/${LANDS.toFixed(2)});
    c=dropAt(T)-vec3(0.,.12,0.);
    if(T>3.)c.y=max(.06,c.y);
    lean=1.05*cos(6.4*k+.5)*(1.-k*k)*heading;round1=1.3*sin(8.*k)*(1.-k);
    if(T>${n2(REBORN-.2)}){
      // It lies in the ash, stands up and is carried off by the warm air.
      float w=held((T-${n2(REBORN)})/${n2(TAKE-REBORN)});
      lean=(mix(1.45,.12,smoothstep(0.,.22,w))+.8*smoothstep(.7,1.,w)+.55*sin(w*11.)*(1.-w)*smoothstep(.15,.4,w))*heading;round1=2.6*sin(w*7.)*(1.-w)*w*2.;
    }
  }else{
    float s=T-(SHAKEN+.3*seat.w),a=seat.y*6.2832,swing=sin(s*3.6+id*20.),r=(3.5+7.5*id)*(1.-exp(-2.4*s));
    c=vec3(0.,6.,0.)+vec3(cos(a)*r+.5*swing*s*.5,5.*(seat.w-.25)*(1.-exp(-3.*s))-(1.+.8*id)*s-.25*s*s,sin(a)*r*.35);
    c.y=max(.05,c.y);
    lean=.9*swing+cos(a)*1.2;round1=s*2.+id*6.;
  }
  vec3 up=vec3(sin(lean),cos(lean),0.),side=vec3(cos(lean)*cos(round1),-sin(lean)*cos(round1),sin(round1));
  float vane=pow(max(0.,sin(3.1416*pow(v*.95+.03,point))),.6),x=(u.x-.5)*trait.z*(.1+.9*vane);
  vec3 lick=wander(life*27.-v*.7+id*3.,id*31.)*v*v*trait.y;
  return c+up*v*trait.y+side*(x+.12*trait.y*sin(v*2.6)+.1*lick.x)+cross(up,side)*(.12*lick.z-.5*x*x);
}
vec3 surface(vec2 u){
  float T=life*${S};
  if(seat.z>7.5)return (seat.z<8.5?T>2.7&&T<${n2(REBORN-.1)}:T<SHAKEN+.3*seat.w||T>HIT)?vec3(0.,-9.,0.):loose(u,T);
  if(T<${RISES.toFixed(2)}||T>HIT+.32)return vec3(0.,-9.,0.);
  return inWorld(cloaked(plume(u),seat.z,T),T);
}
`
const sunlit=`float sunlit(float T){return smoothstep(${n2(SHOWS)},${n2(SHOWS+.6)},T)*(1.-smoothstep(${n2(LEAVES+.2)},${n2(LEAVES+.9)},T));}`
const flame=richFire('float lagOf(float k){return 0.;}\n',strokes.length)+`
${budding}
uniform vec3 prey;
float diveAt(float T){return smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);}
${sunlit}
vec4 paint(Hit h){
  float T=life*${S},v=h.uv.y,k=h.seat.z,burnt=0.,power=1.,born=1.;
  if(k>8.5){float s=(T-${(OPENS+.12).toFixed(2)}-.3*h.seat.w)/(1.7+1.1*h.trait.x);burnt=1.9*smoothstep(.6,1.05,s+.25*v);power=1.7;}
  else if(k>7.5&&T>${n2(REBORN-.2)}){
    born=clamp((T-${n2(REBORN-.1)})/1.,0.,1.);power=2.1;
    // Alone it comes back to where the first one fell from, in a combat it burns away.
    if(dot(prey,prey)>.01)burnt=2.4*smoothstep(${n2(TAKE-.9)},${n2(TAKE)},T);
  }
  else if(k>7.5){burnt=2.4*smoothstep(0.,1.,(T-1.75)/.75-.35*v);power=2.1;}
  else if(T>${HITS.toFixed(2)}){burnt=2.9*smoothstep(0.,.3,T-${HITS.toFixed(2)}+.06*v-.05*h.trait.x);power=2.4;}
  else{born=clamp((T-bornFor(h.seat,h.trait.x))/.75,0.,1.);power=1.18+.7*exp(-pow((T-${n2(OPENS+.25)})/.3,2.))+.7*exp(-pow((T-${n2(BURSTS+.12)})/.16,2.))+.6*diveAt(T);}
  vec4 c=richly(h,burnt,born);
  // The sun behind it shines through the thin of every feather: gold along the
  // edges, the great pair bright, the others in its shadow.
  float lit=k>7.5?0.:sunlit(T);
  if(lit>0.){
    float thin=smoothstep(.42,.02,1.-abs(h.uv.x*2.-1.)),far=smoothstep(.35,1.,v),bright=dot(c.rgb,vec3(.35,.5,.15));
    c.rgb=mix(c.rgb,mix(body,glow,.36)*bright*1.2,.30*lit);
    c.rgb*=mix(vec3(1.),vec3(1.05,.90,.52)*(k<.5?.9:.5),lit);
    c.rgb+=mix(body,glow,.55)*lit*(k<.5?1.:.4)*(.58*thin+.26*far*far);
  }
  return vec4(c.rgb*power,c.a);
}
`
// Body, neck and head are one tube along a spine. On the spot the head is
// shown from the side, in flight the beak leads.
// It grows into its size when the wings open: such wings need a body.
const spine=`
float stoutAt(float T){return mix(1.,1.75,smoothstep(${n2(OPENS)},${n2(OPENS+.7)},T));}
vec3 spineAt(float v,float T){
  float aim=flies(T),bow=1.-smoothstep(${OPENS.toFixed(2)},${(OPENS+.45).toFixed(2)},T),h=heading;
  vec3 P[7];
  P[0]=vec3(0.,1.02+.75*bow,-.12);P[1]=vec3(0.,1.52+.35*bow,0.);P[2]=vec3(0.,2.14,.1);
  P[3]=mix(vec3(-.12*h,2.68,.08),vec3(0.,2.72,.05),aim);
  P[4]=mix(vec3(-.24*h,3.12,.05),vec3(0.,3.12,.03),aim)+bow*vec3(.1*h,-.3,.16);
  P[5]=mix(vec3(-.08*h,3.38,.07),vec3(0.,3.4,.03),aim)+bow*vec3(.05*h,-.62,.3);
  P[6]=mix(vec3(.3*h,3.27,.1),vec3(0.,3.76,.03),aim)+bow*vec3(-.2*h,-.9,.36);
  // The beak goes to the breast for a breath, then the head is thrown up.
  vec2 cry=cryAt(T);
  P[4]+=cry.x*vec3(-.05*h,-.06,0.)+cry.y*vec3(-.06*h,.05,.05);
  P[5]+=cry.x*vec3(-.04*h,-.16,.04)+cry.y*vec3(.02*h,.10,.06);
  P[6]+=cry.x*vec3(-.14*h,-.40,.06)+cry.y*vec3(.10*h,.46,.10);
  float f=clamp(v,0.,1.)*6.,i=min(5.,floor(f)),u=f-i;
  int n=int(i);
  vec3 a=P[max(0,n-1)],b=P[n],c=P[n+1],d=P[min(6,n+2)];
  const vec3 S=vec3(0.,2.3,0.);
  return S+(.5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u)-S)*stoutAt(T);
}
`
const body='uniform float life;\n'+flight+spine+`
vec3 surface(vec2 u){
  float T=life*${S},v=u.y,a=u.x*6.2832;
  if(T<${RISES.toFixed(2)}||T>${HITS.toFixed(2)})return vec3(0.,-9.,0.);
  float g=.12*smoothstep(-.03,.12,v)*(1.-.32*smoothstep(.5,.74,v))+.33*exp(-pow((v-.31)/.15,2.))+.058*exp(-pow((v-.815)/.055,2.));
  g=v>.87?mix(.112,.003,pow((v-.87)/.13,.8)):g;
  vec3 c=spineAt(v,T),go=normalize(spineAt(min(1.,v+.012),T)-spineAt(max(0.,v-.012),T)),x=normalize(cross(go,vec3(0.,0.,1.))),z=cross(x,go);
  // The beak opens: its halves turn away from one another.
  float gape=cryAt(T).y*pow(max(0.,v-.872)/.128,.8)*.17;
  return inWorld(c+(x*(cos(a)*g+sign(cos(a))*gape)+z*sin(a)*.86*g)*stoutAt(T),T);
}
`
const bodyPaint=`
uniform float life,pattern;
uniform vec3 deep,body,glow;
${sunlit}
float cryOf(float T){return smoothstep(${n2(CRIES-.1)},${n2(CRIES+.05)},T)*(1.-smoothstep(${n2(CRIES+.7)},${n2(CRIES+1.1)},T));}
vec4 paint(Hit h){
  float T=life*${S},v=h.uv.y;
  // Small feathers lie over one another from the head to the tail.
  vec2 g=vec2(h.uv.x*19.,v*25.);
  g.x+=.5*mod(floor(g.y),2.);
  vec2 f=fract(g)-vec2(.5,0.);
  float d=length(vec2(f.x*1.9,1.-f.y)),id=cellular(vec3(mod(floor(g.x),19.),floor(g.y),pattern));
  float n=strata(vec3(h.uv.x*5.,v*9.+T*1.9,pattern+T*.4)),rim=smoothstep(.55,.98,d)*(1.-smoothstep(1.,1.08,d)),low=smoothstep(1.,1.12,d);
  float front=(T-${(RISES+.1).toFixed(2)})*1.05-v+.6*(n-.5)+.2*(id-.5);
  if(front<0.)discard;
  float breast=exp(-pow((v-.36)/.13,2.))*smoothstep(-.2,.9,sin(h.uv.x*6.2832));
  float heat=.16+.2*id+.16*rim+.95*(n-.45)-.2*low+.34*breast+.3*smoothstep(.62,.84,v);
  vec3 col=mix(deep*.35,body*.95,smoothstep(.12,.6,heat));
  col=mix(col,glow*1.3,smoothstep(.58,1.,heat));
  col+=mix(body,glow,.4)*fresnel(h.normal,h.view,2.2)*(.7+n);
  if(v>.872)col=mix(body*.5,glow,.25+.75*keyed(h.normal))*(.75+.7*gloss(h.normal,h.view,24.));
  // Fire stands in the open beak and in the eyes.
  float cry=cryOf(T);
  if(v>.872){
    float lip=abs(cos(h.uv.x*6.2832)),throat=smoothstep(.945,.89,v);
    if(cry>.3&&lip<.36*(1.-throat*.7)&&v>.905)discard;
    col=mix(col,glow*2.2,cry*smoothstep(.62,.30,lip)*(.35+.65*throat));
  }
  float eye=length(vec2((h.uv.x-.25)*6.2832*.19,(v-.835)*2.8));
  col=mix(col,vec3(.02,.004,0.),smoothstep(.044,.035,eye));
  col+=glow*(3.+5.*cry)*smoothstep(.024+.03*cry,.013,eye);
  // Behind it stands the sun: its edges burn, its feathers turn to gold.
  float lit=sunlit(T);
  col=mix(col,mix(body,glow,.45)*dot(col,vec3(.35,.5,.15))*1.2,.35*lit)+mix(body,glow,.6)*lit*1.25*fresnel(h.normal,h.view,1.7);
  return vec4(mix(col*(1.+.9*smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T)),glow*2.1,1.-smoothstep(0.,.10,front)),1.);
}
`
// Flames of the bird. seat.x 0: plumes of the tail, 1: crest, 2: the fire
// that the dive presses round it, 3: what burns off the long feathers of
// the great pair. What flies fast leaves its end behind.
const birdFlame='uniform float life;\n'+flight+quillEnd+spine+`
vec3 wayOf(float v){
  if(seat.x>2.5){
    float T=life*${S};
    return quillAt(seat.x-3.,seat.z,seat.y,T-(.05+.08*flies(T))*v,.55+(.7+.55*trait.x)*v)+wander(life*24.-v*.8+trait.y*7.,seat.w*3.)*.55*v*v+vec3(0.,.55*v*v,0.);
  }
  float T=min(life*${S},HIT),fly=flies(T),shut=1.-min(1.,openAt(0.,T)),a=seat.y;
  vec3 sway=wander(life*21.-v*.7+trait.y*7.,seat.w*3.);
  if(seat.x<.5){
    float Tb=T-(.1+.22*fly)*v;
    vec3 p=vec3(.09*a+a*(.5+3.*v)*v*mix(1.,.12,shut)*(1.-.72*fly),2.3+(-1.22+.7*shut)*stoutAt(T)-(3.9+1.7*trait.x)*v*mix(1.,.4,shut),-.1-.3*v);
    return inWorld(p,Tb)+sway*.34*v;
  }
  if(seat.x<1.5){
    float Tb=T-.05*v,aim=flies(T);
    vec3 p=spineAt(.8+.03*a,T)+mix(vec3(-heading*(.25+.5*v)*v,(.85-.4*a)*v,-.1*a*v)*(1.+.7*cryAt(T).y),vec3(a*.5*v,-.3*v,.3*v),aim)*stoutAt(T);
    return inWorld(p,Tb)+sway*.12*v;
  }
  float r=.05+1.25*pow(v,.85),turned=a*3.1416+v*1.6*heading+T*3.;
  // Pressed air glows in a cone ahead of the beak and closes round the body.
  return inWorld(vec3(cos(turned)*r,5.2-(6.4+1.6*trait.x)*v,sin(turned)*r),T-.13*v)+sway*.3*v;
}
float girthOf(float v){return seat.x<.5?(.13+.42*smoothstep(.25,.85,v))*(.8+.4*trait.z):seat.x<1.5?.12+.10*sin(3.1416*min(1.,v)):seat.x<2.5?.34+.4*v:(.1+.4*sin(3.1416*min(1.,.05+.95*v)))*(.7+.5*trait.z);}
`
const birdPower=`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S};
  if(seat.x>2.5){
    warm=-.3+.12*v;
    return smoothstep(0.,.45,v)*.85*smoothstep(0.,.6,T-${(OPENS+.35).toFixed(2)}-1.2*seat.z)*(1.-.45*smoothstep(${n2(LEAVES+.7)},${n2(HITS-.4)},T))*(1.-.6*smoothstep(${n2(CLIMBS+.5)},${n2(SOARS-.2)},T)*(1.-smoothstep(${n2(SHOWS)},${n2(SHOWS+.6)},T)))*(1.-smoothstep(${HITS.toFixed(2)},${(HITS+.2).toFixed(2)},T));
  }
  if(T<2.6||T>${HITS.toFixed(2)})return 0.;
  if(seat.x<1.5){warm=.12*smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);return smoothstep(3.2,4.1,T);}
  warm=-.1+.32*(1.-v);
  return smoothstep(${n2(LEAVES+.75)},${n2(HITS-.3)},T)*(.80-.34*v)*smoothstep(0.,.06,v);
}
`
// Flames on the ground. seat: angle, radius, moment it catches, number.
// trait.w 1: what burns on in the crater, 2: the wave that runs out when the
// wings open and again when the bird strikes.
const circleFlame=`uniform float life,heading;
uniform vec3 prey;
vec3 wayOf(float v){
  float T=life*${S};
  if(trait.w>1.5){
    bool last=T>13.;
    float s=max(0.,T-(last?${(HITS+.06).toFixed(2)}:T>7.?${n2(CLIMBS+.12)}:${(OPENS+.14).toFixed(2)})),far1=(last?14.:10.)*(1.-exp(-2.*s))*(.92+.16*trait.x)+2.4,a=seat.x+heading*v*.12;
    return (last?prey*vec3(1.,0.,1.):vec3(0.))+vec3(cos(a)*(far1-1.2*v),.02+(last?3.:2.2)*(.6+.8*trait.y)*v*exp(-.7*s),sin(a)*(far1-1.2*v))+wander(life*20.-v+trait.y*9.,seat.w*5.)*.35*v;
  }
  // Before the bird comes the fire is drawn in and up, under the dive it reaches for it.
  float pull=smoothstep(2.05,3.2,T)*(1.-smoothstep(3.9,4.12,T)),push=smoothstep(4.,4.25,T)*(1.-smoothstep(4.7,5.7,T)),meet=trait.w>.5?0.:smoothstep(${n2(HITS-.8)},${n2(HITS-.05)},T);
  float a=seat.x+heading*(.35+push+2.2*pull+1.2*meet)*v*.5;
  float r=seat.y+push*v*1.8-(1.9*pull+1.1*meet)*v*(.5+.5*v),h=(trait.w>.5?1.5:1.25)*(.6+.8*trait.x)*(1.-.45*push+1.9*pull+1.3*meet);
  return (trait.w>.5?prey:vec3(0.))+vec3(cos(a)*r,.02+h*v,sin(a)*r)+wander(life*18.-v*.8+trait.y*9.,seat.w*5.)*.2*v;
}
float girthOf(float v){float T=life*${S};return (trait.w>1.5?.95:trait.w>.5?.5:.36-.1*smoothstep(2.1,3.2,T)*(1.-smoothstep(3.9,4.2,T))*v)*(.7+.6*trait.z);}
`
const circlePower=`uniform float life,pattern;
uniform vec3 prey;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},on=smoothstep(seat.z,seat.z+.25,T);
  if(trait.w>1.5){float s=T>13.?(T-${(HITS+.06).toFixed(2)})/1.25:T>7.?(T-${n2(CLIMBS+.12)})/1.05:(T-${(OPENS+.14).toFixed(2)})/1.05;return s<=0.||s>=1.?0.:smoothstep(0.,.08,s)*smoothstep(1.,.35,s+.2*v)*(T>13.&&dot(prey,prey)>.01?.5:1.);}
  // On top of a barrier nothing is left to burn.
  if(trait.w>.5)return prey.y>.5?0.:on*(1.-smoothstep(${n2(HITS+.8)}+.6*trait.y,${n2(HITS+1.6)}+.45*trait.y,T));
  // Drawn together it glows through instead of closing to a wall.
  float pull=smoothstep(2.1,3.2,T)*(1.-smoothstep(3.9,4.2,T));
  warm=-.24*pull;
  return T>${(HITS+.05).toFixed(2)}?0.:on*(1.-.72*smoothstep(5.2,6.4,T)+.72*smoothstep(${n2(HITS-.8)},${n2(HITS-.1)},T))*(1.-pull*(.4+.35*v));
}
`
// The incantation: fire runs out of the feather along the star, then round
// both rims. It flares when the wings open and again under the dive.
const circle=sealInk+`
uniform float life,pattern,heading,signs;
uniform vec2 star;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float T=life*${S},after=T-${HITS.toFixed(2)},n=strata(vec3(p*1.3,pattern)),on=T-${LANDS.toFixed(2)};
  if(after<0.){
    if(on<0.)return vec4(0.);
    const float R=3.35;
    vec2 q=p/R*spun(heading*(.5+T*.11));
    float w=length(q),turned=abs(atan(q.y,q.x))/3.1416,way=w<.72?.42*w/.72:.42+.58*turned,run=on*1.35-way;
    if(run<=0.)return vec4(0.);
    vec4 s=sealAt(q,signs,star,floor(pattern));
    float live=.55+.9*strata(vec3(p*2.6,pattern+T*2.2)),fresh=exp(-5.*run),e=.95+1.7*exp(-pow((T-${(OPENS+.1).toFixed(2)})/.3,2.))-.6*smoothstep(8.,8.8,T)+1.1*smoothstep(${n2(HITS-.8)},${n2(HITS-.05)},T);
    float ink1=max(s.x,s.y),light=(ink1*1.3+s.w*.75*live)*(e+2.2*fresh);
    vec3 col=mix(mix(deep,body,.55),mix(body,glow,.55+.45*min(1.,fresh+.3*e)),min(1.,ink1+.25*live*s.w))*light;
    float coal=.5*smoothstep(1.25,.4,w)*smoothstep(0.,.5,run)*(.4+n);
    col+=mix(deep,body,.4)*.3*exp(-r*.7)*e*live;
    // The ground feels it coming: it reddens and splits before the beak is there.
    float near=smoothstep(${n2(HITS-.95)},${n2(HITS)},T),split=0.;
    if(near>0.){
      near*=near;
      vec2 c=plates(vec3(p*1.05,pattern)+.3*n);
      split=smoothstep(.10*near,0.,c.y-c.x)*smoothstep(5.8*near,2.2*near,r)*near;
      col+=mix(body,glow,.55)*split*1.9+mix(deep,body,.6)*near*exp(-r*r/9.)*(.35+.7*n);
    }
    return vec4(col,max(clamp(ink1+s.w*.6*live+fresh*s.w+coal,0.,1.)*smoothstep(1.32,1.1,w),clamp(split+.7*near*exp(-r*r/9.),0.,1.)));
  }
  float leave=1.-smoothstep(2.2,3.1,after),run=6.6*(1.-exp(-after*4.4)),ray=lattice(vec3(cos(a)*4.,sin(a)*4.,pattern))+.4*lattice(vec3(cos(a)*11.,sin(a)*11.,r*.6));
  vec2 c=plates(vec3(p*1.05,pattern)+.3*n);
  float reach=smoothstep(run*.95,run*.5,r)*smoothstep(6.,2.2,r+1.8*(ray-.7)),crack=smoothstep(.13*(1.3-r/6.),0.,c.y-c.x)*reach;
  float soot=smoothstep(5.9,1.6,r+2.2*(ray-.7))*min(1.,after*12.),pool=exp(-r*r/3.4)*exp(-after*.8);
  vec3 col=mix(vec3(.012,.009,.008),vec3(.034,.023,.018),n);
  col+=mix(mix(deep,body,.55),glow,.45*exp(-after*1.6))*crack*2.1*exp(-after*(.25+.1*r));
  col+=mix(body,glow,.5*n)*pool*1.3*(.4+n)+mix(deep,body,.35)*.4*exp(-r*.6)*exp(-after*1.2)*n;
  return vec4(col,clamp(max(max(soot*(.6+.4*n),crack),pool),0.,.96)*leave);
}
`
// The sun stands behind the summit of the flight, wherever one looks from. The
// fire that the bird drags up runs into a white spark there, the spark falls in
// and bursts. Its light goes over into the open wings, its corona flares under
// the cry and everything it has left is given to the dive.
const SUN=13.5,KINDLED=BURSTS-1.15
const sky=`
uniform vec3 summit;
vec3 sunAt(vec3 eye){vec2 d=normalize(summit.xz-eye.xz+vec2(1e-4));return vec3(summit.x+d.x*27.,summit.y+4.4,summit.z+d.y*27.);}
float drained(float T){return smoothstep(${n2(LEAVES+.35)},${n2(HITS-.12)},T);}
vec4 sunLife(float t){
  float T=t*${S},u=(T-${n2(BURSTS)})/1.05,k=(T-${n2(KINDLED)})/${n2(BURSTS-KINDLED)},d=drained(T);
  if(k<=0.||T>${n2(HITS)})return vec4(0.);
  if(u<=0.)return vec4(1.5*smoothstep(0.,.72,k)*(1.-.84*smoothstep(.80,1.,k))*(1.+.10*sin(T*47.)),smoothstep(0.,.2,k),.75,0.);
  float grown=mix(.03,1.,1.-exp(-3.7*u)*cos(3.3*u))*(1.-.5*d*d)*(1.-smoothstep(.86,1.,d));
  return vec4(${n2(SUN)}*grown,1.,smoothstep(0.,.35,u)*.8+.2*smoothstep(.3,1.,u)+.8*exp(-3.*u)+.25*d,d);
}
vec4 sunMood(float t){
  float T=t*${S},c=T-${n2(CRIES)};
  return vec4(smoothstep(${n2(SHOWS-.05)},${n2(SHOWS+.65)},T)*(1.-smoothstep(${n2(LEAVES+.1)},${n2(LEAVES+.75)},T)),T<${n2(BURSTS)}?.6:exp(-(T-${n2(BURSTS)})/.2),
    c>1.4?-1.:c,smoothstep(.42,.62,c)*exp(-1.9*max(0.,c-.55)));
}
`
// Places: the bird, the ground below, the first feather and the last one, both
// wing tips, the beak.
const places=flight+quillEnd+`
vec3 spot(float k,float t){
  float T=t*${S};
  if(k<.5)return birdAt(T);
  if(k<1.5)return vec3(0.,.04,0.)+(T<${n2(HITS-.4)}?vec3(0.):prey);
  if(k<2.5)return dropAt(T)+vec3(0.,.7,0.);
  if(k>4.5)return inWorld(mix(vec3(.4*heading,4.25,.2),vec3(0.,4.9,0.),flies(T)),T);
  return quillAt(0.,.95,k<3.5?-1.:1.,T,.9);
}
`
export default function phoenix(group,recipe){
  const form=plan(recipe.seed),{roll,tails,signs,star,direction,path,debris,climb,dive}=form,detail=detailOf(recipe),clock=clockOf(recipe),cycle=recipe.duration,prey=recipe.prey??new Vector3(),wings=wingsOf(form),{vane,slims,pairs,reach}=wings
  const tall=TALL,flights=birdFlights({heading:direction,climb,dive,pairs,reach,tall},recipe.places??[prey]),first=flights.to(recipe.places?.[0]??prey)
  const own={lively:{value:path*(recipe.turbulence??1)*.6},pace:{value:4},slender:{value:slims[0]},second:{value:TAKE},torn:{value:vane.torn*.8},point:{value:vane.point},heading:{value:direction},prey:{value:prey},tall:{value:tall},
    strokes:{value:strokes.map(([a,b,c])=>new Vector3(at(a),at(b),c))},bodyMap:{value:first.bodyMap},wingMap:{value:first.wingMap},summit:{value:first.summit}}
  const uniforms={...paletteOf(recipe),...clock.uniforms,pattern:{value:form.pattern},...own}
  const quills=quillsOf(form,wings,detail.level)
  const drawing=mark(group,{name:'Incantation',radius:6.2,uniforms:{...uniforms,signs:{value:signs},star:{value:new Vector2(star,star>6?3:2)}},detail,paint:circle})
  surface(group,{name:'Body',columns:detail.pick(20,14,8),rows:detail.pick(64,40,22),closed:true,uniforms,detail,shape:body,paint:bodyPaint})
  surface(group,{name:'Feathers of fire',columns:detail.pick(4,3,2),rows:detail.pick(12,7,4),copies:copiesOf(quills.length,i=>quills[i]),uniforms,detail,shape:feather,paint:flame,transparent:true})
  const wraps=detail.pick(9,7,4),crests=3,n=tails+crests+wraps,each=detail.pick(9,6,3)
  fires(group,{name:'Flames of the bird',uniforms,detail,way:birdFlame,power:birdPower,climb:24,long:1.1,foot:.7,order:4,heat:.05,steps:[30,18,10],
    rows:[...Array.from({length:4*each},(_,i)=>[[3,i%2*2-1,.3+.7*((i>>1)+roll.range(.2,.8))/(2*each),i+31],[roll.next(),roll.next(),roll.next(),roll.next()]]),...Array.from({length:n},(_,i)=>{const kind=i<tails?0:i<tails+crests?1:2,k=kind===0?2*i/(tails-1)-1:kind===1?i-tails-1:2*(i-tails-crests)/wraps
      return [[kind,k,0,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})]})
  const ring=detail.pick(30,22,12),left=detail.pick(12,8,5),wave=detail.pick(40,28,16)
  fires(group,{name:'Flames of the circle',uniforms,detail,way:circleFlame,power:circlePower,climb:20,rows:Array.from({length:ring+left+wave},(_,i)=>{
    if(i>=ring+left)return [[(i-ring-left+roll.range(-.4,.4))/wave*6.2832,0,0,i+1],[roll.next(),roll.next(),roll.next(),2]]
    if(i>=ring)return [[roll.range(0,6.283),roll.range(.3,3.4),HITS+roll.range(.1,.5),i+1],[roll.next(),roll.next(),roll.next(),1]]
    const a=(i+roll.range(-.3,.3))/ring*6.2832,near=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/Math.PI
    return [[a,3.35*roll.range(.96,1.05),LANDS+.35+.45*near,i+1],[roll.next(),roll.next(),roll.next(),0]]
  })})
  const a=gainOf(group,recipe,form,{spots:places,style:FIRE,colors:own}),beat=strokes.slice(0,3).map(([from,long])=>from+.6*long)
  // The mist of an arena catches this light and brightens it.
  const force=recipe.prey?.3:1
  strikes(a,[{at:at(HITS),radius:13,power:.85*force},{at:at(HITS+.16),radius:16,power:.9*force}],{gather:0,bells:[[2.6,8.4,.4],[2,7.6,1.2],[1,6.4,2.3]],span:1,extra:[
    {kind:'flash',spot:1,at:at(LANDS),span:.6,radius:2.6},{kind:'glow',spot:1,at:at(LANDS),span:2.4,radius:5.4},{kind:'ring',spot:1,at:at(LANDS),span:.9,radius:4.4},
    {kind:'glow',spot:1,at:at(SHOWS-.2),span:3.4,radius:17,power:.8},{kind:'flash',spot:5,at:at(CRIES),span:.8,radius:5,power:.5},{kind:'glow',spot:1,at:at(HITS),span:.9,radius:13,power:1.1*force},
    {kind:'glow',spot:1,at:at(REBORN),span:.9,radius:3.2,power:1.2},{kind:'ring',spot:1,at:at(CLIMBS+.12),span:1.2,radius:15,power:1},{kind:'glow',spot:1,at:at(CLIMBS+.1),span:1.6,radius:12},
    {kind:'gather',spot:0,at:at(OPENS+.05),span:1,radius:3.6,power:.8},{kind:'flash',spot:0,at:at(OPENS+.12),span:.9,radius:11,power:1.3},{kind:'ring',spot:1,at:at(OPENS+.18),span:1.2,radius:13,power:.6},{kind:'glow',spot:1,at:at(OPENS+.15),span:2,radius:11},...beat.map(s=>({kind:'ring',spot:1,at:at(s),span:.9,radius:6,power:.8}))]})
  a.dome({spot:1,at:[at(OPENS+.15),at(CLIMBS+.12)],span:.85,radius:[7.6,8.5],tall:.9})
  sun(group,{roll:a.roll,where:sky,uniforms,detail,storm:storms[form.sun]})
  // Ribbons of fire. They climb round the closed wings (seat.x 0), mark the way
  // of the bird (1) and trail from its feathers (2). The climb throws broad ones
  // ahead that run into one point, where the sun bursts (4), the dive tears them
  // out of it again (3).
  a.ribbons({name:'Ribbons of fire',count:120,wide:.3,rows:[46,28,16],extra:own,way:sky+`
vec3 wayOf(float v){
  float T=life*${S};
  if(seat.x>2.5){
    float b=clamp((T-seat.y)/seat.z,0.,1.),q=clamp(b*1.7-v*.7,0.,1.),out1=step(3.5,seat.x),r=max(1.,sunLife(life).x);
    if(out1>.5){
      // Down a drain: wide where they leave the bird, in one point at the end.
      float a=trait.x*6.2832+heading*(5.5+trait.w)*q*q,wide=4.6*(1.-q)*smoothstep(.1,.55,q)*(.6+.8*trait.y);
      return mix(quillAt(0.,.9+.1*trait.z,trait.x<.5?-1.:1.,min(T,${n2(SOARS+.1)})-.2*v,1.),sunAt(eyePoint()),q*q*(3.-2.*q))+vec3(cos(a),sin(a),0.)*wide+wander(q*.6+trait.x*9.,seat.w*7.)*.4*(1.-q)*q;
    }
    // All of it turns the same way round while it is drawn in, like water in a drain.
    float a=trait.x*6.2832+heading*(1.5+trait.w)*q*q;
    vec3 edge=vec3(cos(a),sin(a),0.)*r*.93*mix(1.,.05,q*q)*(1.+.55*trait.y*sin(3.1416*q));
    return mix(sunAt(eyePoint()),birdAt(T-.16*(1.-q))+vec3(0.,1.2,0.),q*q*(1.7-.7*q))+edge+wander(q*.6+trait.x*9.,seat.w*7.)*.5*sin(3.1416*q);
  }
  if(seat.x>1.5)return quillAt(seat.y,.55+.45*trait.x,seat.z,max(${(OPENS+.1).toFixed(2)},min(T,${HITS.toFixed(2)})-(.2+.3*trait.y)*v),1.)+wander(v+trait.x*9.,seat.w*7.)*wild*.25*v;
  if(seat.x<.5){
    float u=(T-seat.y)/seat.z*1.6-.8*v,a=trait.x*6.2832+heading*(u*4.2+trait.z);
    return vec3(cos(a),0.,sin(a))*(1.05+.75*trait.y+1.5*u*u)+vec3(0.,.05+5.6*max(0.,u)*(.7+.5*trait.w),0.)+wander(u+trait.x*9.,seat.w*7.)*wild*.16;
  }
  float Tb=min(T-(.3+.75*trait.y)*v,${HITS.toFixed(2)}),a=trait.x*6.2832+heading*(Tb*4.+v),r=(.3+1.5*trait.z*trait.z)*(1.-.4*v);
  return max(birdAt(Tb)+birdTurned(Tb,vec3(cos(a)*r,-.8-trait.w,sin(a)*r))+wander(v+trait.x*9.,seat.w*7.)*wild*.3*v,vec3(-99.,.05,-99.));
}
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},u=(T-seat.y)/seat.z;
  if(seat.x>2.5)return u<0.||u>1.?0.:1.3*smoothstep(0.,.12,u)*smoothstep(1.,.75,u)*(1.-.5*v);
  // While it turns with closed wings nothing may lie across the bird.
  float calm=smoothstep(${n2(CLIMBS+.6)},${n2(SOARS)},T)*(1.-smoothstep(${n2(SHOWS+.45)},${n2(SHOWS+1)},T));
  if(seat.x>1.5)return .85*(1.-.92*calm)*smoothstep(0.,.4,T-${(OPENS+1).toFixed(2)}-.54*trait.x)*(1.-smoothstep(${(HITS-.1).toFixed(2)},${(HITS+.2).toFixed(2)},T))*(1.-v);
  if(seat.x<.5)return u<0.||u>1.?0.:smoothstep(0.,.15,u)*smoothstep(1.,.6,u);
  return smoothstep(${n2(CLIMBS)},${n2(CLIMBS+.5)},T)*(1.-.75*calm)*(1.-.8*smoothstep(${n2(SHOWS)},${n2(SHOWS+.8)},T)+.8*smoothstep(${n2(LEAVES+.2)},${n2(LEAVES+.8)},T))*(1.-smoothstep(${(HITS-.05).toFixed(2)},${(HITS+.4).toFixed(2)},T))*(1.-.6*v);
}
`,fill:i=>{
    const {roll}=a,j=i>>1,free=[roll.next(),roll.next(),roll.next(),roll.next()]
    // The third number also sets the width: those of the sun are twice as
    // broad and stand all round its edge.
    if(i%2)return [j%3===2?[4,KINDLED-.5+roll.range(0,.6),1.02,i+1]:[3,LEAVES+.1+roll.range(0,.85),roll.range(.8,1.05),i+1],[(j*.618+.12*free[0])%1,free[1],.6+2*free[2],free[3]]]
    return [j%5>2?[2,0,j%2*2-1,i+1]:[j%5%2,2.25+roll.range(0,1.2),roll.range(.8,1.1),i+1],free]
  }})
  // Dust under the first stroke of the climb, a cloud after the hit.
  a.puffs({spot:1,at:[CLIMBS+.1,HITS,HITS+.03,HITS+.08].map(at),span:2.1,count:44,push:[9.5,1.4,2.4],dark:true,dense:.5})
  // Its light stays in the colour of the flames, pure glow would turn green
  // against the night.
  if(recipe.layer)a.layer('burst',{at:prey,from:at(HITS),span:1.5,size:3.5,heavyBurst:true,megaBurst:true,colors:['#3b1509',recipe.colors[1],'#'+new Color(recipe.colors[1]).lerp(new Color(recipe.colors[2]),.4).getHexString()]})
  a.sparks([{mode:'shed',spot:2,at:[0,at(LANDS)],count:debris*.13,span:1.3},{mode:'burst',spot:1,at:at(LANDS),count:debris*.07,span:1},{mode:'rise',spot:1,at:at(1.9),count:debris*.12,span:2},
    {mode:'burst',spot:0,at:at(OPENS+.12),count:debris*.16,span:1.7},...[3,4].map(spot=>({mode:'shed',spot,at:[at(OPENS+1.5),at(HITS)],count:debris*.12,span:1.4})),{mode:'shed',spot:0,at:[at(CLIMBS),at(HITS)],count:debris*.14,span:1.4},{mode:'burst',spot:0,at:at(BURSTS),count:debris*.12,span:1.8},{mode:'burst',spot:5,at:at(CRIES),count:debris*.1,span:1.6},{mode:'shed',spot:2,at:[at(REBORN),at(TAKE-.1)],count:debris*.10,span:1.3},{mode:'rise',spot:1,at:at(REBORN-.1),count:debris*.07,span:2},
    {mode:'burst',spot:1,at:at(HITS),count:debris*.42,span:2.3},{mode:'rise',spot:1,at:at(HITS+.05),count:debris*.12,span:2.2}],
  {throwOf:[16,.85,8,.25],shedOf:[1.1,.12,1.4,.4],airOf:[3.6,4.4,1,.8],stretch:8,grain:[.014,.046]})
  const tick=a.with(t=>{
    clock.tick(t)
    // Where it strikes can change from one summoning to the next.
    if(recipe.places)for(const [key,value] of Object.entries(flights.to(prey)))own[key].value=value
    // A combat digs a crater of its own where the bird strikes.
    const struck=clock.uniforms.life.value*TAKE>=HITS
    drawing.visible=!(struck&&recipe.prey)
  }),free=tick.dispose
  return Object.assign(tick,{dispose(){free?.();flights.dispose()}})
}
// What one bird is, as plain numbers: its flight, its feathers and all that the
// seed decides. An exporter draws it in another engine from this.
phoenix.record=({seed,colors})=>{
  const form=plan(seed),wings=wingsOf(form),flights=birdFlights({heading:form.direction,climb:form.climb,dive:form.dive,pairs:wings.pairs,reach:wings.reach,tall:TALL},[]),prey=new Vector3(),{bodyMap,wingMap,summit}=flights.to(prey)
  const {data,width}=bodyMap.image,nodes=wingMap.image.data,four=(from,i)=>[...from.subarray(i*4,i*4+4)]
  flights.dispose()
  return {seed,colors,moments:{...BIRD},strokes,heading:form.direction,pairs:form.count,tails:form.tails,signs:form.signs,star:[form.star,form.star>6?3:2],storm:storms[form.sun],slender:wings.slims[0],tall:TALL,summit:summit.toArray(),
    ...FLOWN,columns:width,place:i=>[four(data,i).slice(0,3),four(data,width+i)],
    // Joint 0 to 5 of a wing, then the ends of its feathers. The fourth number of a joint is the scale of its pair.
    wing:(i,pair,side,joint)=>four(nodes,((pair*2+side)*12+joint)*width+i).map(DataUtils.fromHalfFloat),
    feathers:quillsOf(form,wings,0).map(([[side,s,pair,lift],[id,long,wide]])=>[side,s,pair,lift,id,long,wide])}
}
