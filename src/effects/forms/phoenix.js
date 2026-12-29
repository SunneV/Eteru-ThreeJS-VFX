import {DataUtils,Vector2,Vector3} from 'three'
import {gritTile} from '../../core/matter/grit.js'
import {BIRD,FLOWN,birdAir,birdBody,birdBodyPaint,birdFlights,birdMantle,birdPath,birdPlace,birdSpine,clockOf,copiesOf,detailOf,dice,gainOf,groundBlow,mantleShape,mark,paletteOf,phoenixLight,phoenixPicture,richFire,richPlumage,richPlume,sealInk,strikes,strokes,sun,surface,tornFire,vanes,FIRE} from '../../core/formKit/index.js'

// The summoning, told in shots: a burning feather falls out of the sky and
// sets a circle alight. Out of the circle a bud of wings grows, feather by
// feather, each drawn by a front of golden lace, and tears open. One stroke
// throws the bird off the spot. It tears round the valley with a wing at the
// ground, shoots up with its wings laid back and stops dead: the air it brought
// along goes on as a ring, and out of the blow a sun bursts. In front of it it shows itself whole:
// the light of the sun goes over into its wings, and it cries. Then it tips over
// and falls into the circle, or into the `prey` that a combat gives it: the
// body first, the wings after it, and the sun is drawn down with them. What is
// left is ash, and out of the ash one burning feather rises to where the first
// one came from.
// All moments below are seconds of that take.
const {take:TAKE,lands:LANDS,rises:RISES,opens:OPENS,climbs:CLIMBS,soars:SOARS,stops:STOPS,bursts:BURSTS,shows:SHOWS,cries:CRIES,leaves:LEAVES,hits:HITS,reborn:REBORN}=BIRD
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
// The bird itself is built around its shoulders.
vec3 inWorld(vec3 p,float T){return birdAt(T)+birdTurned(T,(p-vec3(0.,2.35,0.))*tallAt(T));}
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
  float shut=max(1.-min(1.,openAt(k,T)),.62*smoothstep(${n2(SOARS)},${n2(SOARS+.42)},T)*(1.-smoothstep(${n2(STOPS-.07)},${n2(STOPS+.10)},T-.03*k))),c=.98*shut;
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
// What lies on the body, see birdBody.js.
const mantle='uniform float life,lively;\n'+flight+mantleShape+`
vec3 surface(vec2 u){
  float T=life*${S};
  return T<${n2(OPENS-.4)}||T>HIT?vec3(0.,-9.,0.):inWorld(mantle(u,T),T-(trait.y>1.?.10+.14*flies(T):.05*flies(T))*u.y);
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
    float front=k<.5||k>5.5?1.:0.;
    c.rgb*=mix(1.,.62+.38*front,lit);
    c.rgb+=mix(deep,body,.45+.4*far)*lit*(k>5.5?.3:.3+.7*front)*(.75*thin+.34*far*far)*(.25+.75*smoothstep(.0,.3,bright));
  }
  return vec4(c.rgb*power,c.a);
}
`
// Flames of the bird. seat.x 0: plumes of the tail, 1: crest, 2: the fire
// that the dive presses round it, 3: what burns off the long feathers of
// the great pair. What flies fast leaves its end behind.
const birdFlame='uniform float life;\n'+flight+quillEnd+birdSpine+`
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
    vec3 p=spineAt(.79+.045*a,T)+mix(vec3(-heading*(.34-.22*a+.55*v)*v,(.42+.34*a)*v,.16*sin(a*5.)*v)*(.75+.5*trait.x)*(1.+.7*cryAt(T).y),vec3(a*.5*v,-.3*v,.3*v),aim)*stoutAt(T);
    return inWorld(p,Tb)+sway*.12*v;
  }
  float r=.05+1.25*pow(v,.85),turned=a*3.1416+v*1.6*heading+T*3.;
  // Pressed air glows in a cone ahead of the beak and closes round the body.
  return inWorld(vec3(cos(turned)*r,5.2-(6.4+1.6*trait.x)*v,sin(turned)*r),T-.13*v)+sway*.3*v;
}
float girthOf(float v){return seat.x<.5?(.30+.50*smoothstep(.1,.8,v))*(.8+.4*trait.z):seat.x<1.5?.13+.15*sin(3.1416*min(1.,v)):seat.x<2.5?.34+.4*v:(.1+.4*sin(3.1416*min(1.,.05+.95*v)))*(.7+.5*trait.z);}
`
const birdPower=`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S};
  if(seat.x>2.5){
    warm=-.3+.12*v;
    return smoothstep(0.,.45,v)*.85*smoothstep(0.,.6,T-${(OPENS+.35).toFixed(2)}-1.2*seat.z)*(1.-.45*smoothstep(${n2(LEAVES+.7)},${n2(HITS-.4)},T))*(1.-.6*smoothstep(${n2(SOARS)},${n2(SOARS+.3)},T)*(1.-smoothstep(${n2(STOPS)},${n2(STOPS+.4)},T)))*(1.-smoothstep(${HITS.toFixed(2)},${(HITS+.2).toFixed(2)},T));
  }
  if(T<2.6||T>${HITS.toFixed(2)})return 0.;
  if(seat.x<1.5){warm=.12*smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);return smoothstep(3.2,4.1,T);}
  warm=-.1+.32*(1.-v);
  return max(smoothstep(${n2(LEAVES+.75)},${n2(HITS-.3)},T),.8*smoothstep(${n2(SOARS+.12)},${n2(SOARS+.4)},T)*(1.-smoothstep(${n2(STOPS-.05)},${n2(STOPS+.04)},T)))*(.80-.34*v)*smoothstep(0.,.06,v);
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
    bool last=T>${n2(HITS)};
    float s=max(0.,T-(last?${(HITS+.06).toFixed(2)}:T>${n2(CLIMBS)}?${n2(CLIMBS+.12)}:${(OPENS+.14).toFixed(2)})),far1=(last?14.:10.)*(1.-exp(-2.*s))*(.92+.16*trait.x)+2.4,a=seat.x+heading*v*.12;
    return (last?prey*vec3(1.,0.,1.):vec3(0.))+vec3(cos(a)*(far1-1.2*v),.02+(last?3.:2.2)*(.6+.8*trait.y)*v*exp(-.7*s),sin(a)*(far1-1.2*v))+wander(life*20.-v+trait.y*9.,seat.w*5.)*.35*v;
  }
  // Before the bird comes the fire is drawn in and up, under the dive it reaches for it.
  float pull=smoothstep(2.05,3.2,T)*(1.-smoothstep(3.9,4.12,T)),push=smoothstep(4.,4.25,T)*(1.-smoothstep(4.7,5.7,T)),meet=trait.w>.5?0.:smoothstep(${n2(HITS-.8)},${n2(HITS-.05)},T);
  float a=seat.x+heading*(.35+push+2.2*pull+1.2*meet)*v*.5;
  float r=seat.y+push*v*1.8-(1.9*pull+1.1*meet)*v*(.5+.5*v),h=(trait.w>.5?1.7:1.25)*(.6+.8*trait.x)*(1.-.45*push+1.9*pull+1.3*meet);
  return (trait.w>.5?prey:vec3(0.))+vec3(cos(a)*r,.02+h*v,sin(a)*r)+wander(life*18.-v*.8+trait.y*9.,seat.w*5.)*.2*v;
}
float girthOf(float v){float T=life*${S};return (trait.w>1.5?.95:trait.w>.5?.6:.36-.1*smoothstep(2.1,3.2,T)*(1.-smoothstep(3.9,4.2,T))*v)*(.7+.6*trait.z);}
`
const circlePower=`uniform float life,pattern;
uniform vec3 prey;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},on=smoothstep(seat.z,seat.z+.25,T);
  if(trait.w>1.5){float s=T>${n2(HITS)}?(T-${(HITS+.06).toFixed(2)})/1.25:T>${n2(CLIMBS)}?(T-${n2(CLIMBS+.12)})/1.05:(T-${(OPENS+.14).toFixed(2)})/1.05;return s<=0.||s>=1.?0.:smoothstep(0.,.08,s)*smoothstep(1.,.35,s+.2*v)*(T>${n2(HITS)}?dot(prey,prey)>.01?.5:0.:1.);}
  // On top of a barrier nothing is left to burn.
  if(trait.w>.5)return prey.y>.5?0.:on*(1.-smoothstep(${n2(HITS+1.5)}+.8*trait.y,${n2(HITS+2.5)}+.7*trait.y,T));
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
  float leave=1.-smoothstep(2.55,3.3,after),run=6.6*(1.-exp(-after*4.4)),ray=lattice(vec3(cos(a)*4.,sin(a)*4.,pattern))+.4*lattice(vec3(cos(a)*11.,sin(a)*11.,r*.6));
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
const SUN=13.5,KINDLED=BURSTS-.66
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
  return vec4(smoothstep(${n2(SHOWS-.05)},${n2(SHOWS+.65)},T)*(1.-smoothstep(${n2(LEAVES+.1)},${n2(LEAVES+.75)},T)),T<${n2(BURSTS)}?.6:exp(-(T-${n2(BURSTS)})/.11),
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
  const form=plan(recipe.seed),{roll,tails,signs,star,direction,path,debris,climb,dive}=form,detail=detailOf(recipe),clock=clockOf(recipe),prey=recipe.prey??new Vector3(),wings=wingsOf(form),{vane,slims,pairs,reach}=wings
  const tall=TALL,air=recipe.prey?{wide:.45,grow:0}:{wide:1,grow:.36},flights=birdFlights({heading:direction,climb,dive,...air,pairs,reach,tall},recipe.places??[prey]),first=flights.to(recipe.places?.[0]??prey)
  const own={lively:{value:path*(recipe.turbulence??1)*.6},pace:{value:4},slender:{value:slims[0]},second:{value:TAKE},torn:{value:vane.torn*.8},point:{value:vane.point},heading:{value:direction},prey:{value:prey},tall:{value:tall},grow:{value:air.grow},
    strokes:{value:strokes.map(([a,b,c])=>new Vector3(at(a),at(b),c))},bodyMap:{value:first.bodyMap},wingMap:{value:first.wingMap},summit:{value:first.summit}}
  const uniforms={...paletteOf(recipe),...clock.uniforms,pattern:{value:form.pattern},uGrit:{value:gritTile()},...own}
  const quills=quillsOf(form,wings,detail.level)
  const drawing=mark(group,{name:'Incantation',radius:6.2,uniforms:{...uniforms,signs:{value:signs},star:{value:new Vector2(star,star>6?3:2)}},detail,paint:circle})
  surface(group,{name:'Body',columns:detail.pick(28,18,10),rows:detail.pick(88,54,28),closed:true,uniforms,detail,shape:'uniform float life;\n'+flight+birdBody,paint:birdBodyPaint(sunlit)})
  const skin=birdMantle(roll,detail.level)
  surface(group,{name:'Mantle',columns:detail.pick(4,3,2),rows:detail.pick(8,5,3),copies:copiesOf(skin.length,i=>skin[i]),uniforms,detail,shape:mantle,paint:flame})
  surface(group,{name:'Feathers of fire',columns:detail.pick(4,3,2),rows:detail.pick(12,7,4),copies:copiesOf(quills.length,i=>quills[i]),uniforms,detail,shape:feather,paint:flame,transparent:true})
  const wraps=detail.pick(9,7,4),crests=detail.pick(7,5,3),n=tails+crests+wraps,each=detail.pick(9,6,3)
  tornFire(group,{name:'Flames of the bird',uniforms,detail,way:birdFlame,power:birdPower,long:2.6,run:44,soot:.6,order:4,steps:[30,18,10],
    rows:[...Array.from({length:4*each},(_,i)=>[[3,i%2*2-1,.3+.7*((i>>1)+roll.range(.2,.8))/(2*each),i+31],[roll.next(),roll.next(),roll.next(),roll.next()]]),...Array.from({length:n},(_,i)=>{const kind=i<tails?0:i<tails+crests?1:2,k=kind===0?2*i/(tails-1)-1:kind===1?2*(i-tails)/(crests-1)-1:2*(i-tails-crests)/wraps
      return [[kind,k,0,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})]})
  const ring=detail.pick(30,22,12),left=detail.pick(12,8,5),wave=detail.pick(40,28,16)
  tornFire(group,{name:'Flames of the circle',uniforms,detail,way:circleFlame,power:circlePower,long:1.7,run:46,torn:1.1,soot:.6,steps:[20,14,8],rows:Array.from({length:ring+left+wave},(_,i)=>{
    if(i>=ring+left)return [[(i-ring-left+roll.range(-.4,.4))/wave*6.2832,0,0,i+1],[roll.next(),roll.next(),roll.next(),2]]
    if(i>=ring)return [[roll.range(0,6.283),roll.range(.3,3.4),HITS+roll.range(.1,.5),i+1],[roll.next(),roll.next(),roll.next(),1]]
    const a=(i+roll.range(-.3,.3))/ring*6.2832,near=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/Math.PI
    return [[a,3.35*roll.range(.96,1.05),LANDS+.35+.45*near,i+1],[roll.next(),roll.next(),roll.next(),0]]
  })})
  const a=gainOf(group,recipe,form,{spots:places,style:FIRE,colors:own}),beat=strokes.slice(0,2).map(([from,long])=>from+.6*long)
  // The mist of an arena catches this light and brightens it.
  const force=recipe.prey?.3:1
  strikes(a,[{at:at(HITS),radius:13,power:.85*force},{at:at(HITS+.16),radius:16,power:.9*force}],{gather:0,bells:null,span:1,extra:[
    {kind:'flash',spot:1,at:at(LANDS),span:.6,radius:2.6},{kind:'glow',spot:1,at:at(LANDS),span:2.4,radius:5.4},{kind:'ring',spot:1,at:at(LANDS),span:.9,radius:4.4},
    {kind:'glow',spot:1,at:at(SHOWS-.2),span:3.4,radius:17,power:.8},{kind:'flash',spot:5,at:at(CRIES),span:.5,radius:2.6,power:.35},{kind:'glow',spot:1,at:at(HITS),span:.9,radius:13,power:1.1*force},
    {kind:'glow',spot:1,at:at(REBORN),span:.9,radius:3.2,power:1.2},{kind:'ring',spot:1,at:at(CLIMBS+.12),span:1.2,radius:15,power:1},{kind:'glow',spot:1,at:at(CLIMBS+.1),span:1.6,radius:12},
    {kind:'gather',spot:0,at:at(OPENS+.05),span:1,radius:3.6,power:.8},{kind:'flash',spot:0,at:at(OPENS+.12),span:.9,radius:11,power:1.3},{kind:'ring',spot:1,at:at(OPENS+.18),span:1.2,radius:13,power:.6},{kind:'glow',spot:1,at:at(OPENS+.15),span:2,radius:11},...beat.map(s=>({kind:'ring',spot:1,at:at(s),span:.9,radius:6,power:.8}))]})
  sun(group,{roll:a.roll,where:sky,uniforms,detail,storm:storms[form.sun]})
  // Ribbons of fire. They climb round the closed wings (seat.x 0), mark the way
  // of the bird (1) and trail from its feathers (2). The climb throws broad ones
  // ahead that run into one point, where the sun bursts (4), the dive tears them
  // out of it again (3).
  tornFire(group,{name:'Torn fire',uniforms,detail,long:4.4,run:38,torn:1.1,steps:[44,26,16],way:'uniform float life;\n'+places+sky+`
vec3 wayOf(float v){
  float T=life*${S};
  if(seat.x>2.5){
    float b=clamp((T-seat.y)/seat.z,0.,1.),q=clamp(b*1.7-v*.7,0.,1.),out1=step(3.5,seat.x),r=max(1.,sunLife(life).x);
    if(out1>.5){
      // Down a drain: wide where they leave the bird, in one point at the end.
      float a=trait.x*6.2832+heading*(5.5+trait.w)*q*q,wide=4.6*(1.-q)*smoothstep(.1,.55,q)*(.6+.8*trait.y);
      return mix(quillAt(0.,.9+.1*trait.z,trait.x<.5?-1.:1.,min(T,${n2(STOPS-.1)})-.2*v,1.),sunAt(eyePoint()),q*q*(3.-2.*q))+vec3(cos(a),sin(a),0.)*wide+wander(q*.6+trait.x*9.,seat.w*7.)*.4*(1.-q)*q;
    }
    // All of it turns the same way round while it is drawn in, like water in a drain.
    float a=trait.x*6.2832+heading*(1.5+trait.w)*q*q;
    vec3 edge=vec3(cos(a),sin(a),0.)*r*.93*mix(1.,.05,q*q)*(1.+.55*trait.y*sin(3.1416*q));
    return mix(sunAt(eyePoint()),birdAt(T-.16*(1.-q))+vec3(0.,1.2,0.),q*q*(1.7-.7*q))+edge+wander(q*.6+trait.x*9.,seat.w*7.)*.5*sin(3.1416*q);
  }
  if(seat.x>1.5)return quillAt(seat.y,.55+.45*trait.x,seat.z,max(${(OPENS+.1).toFixed(2)},min(T,${HITS.toFixed(2)})-(.2+.3*trait.y)*v),1.)+wander(v+trait.x*9.,seat.w*7.)*.3*v;
  if(seat.x<.5){
    float u=(T-seat.y)/seat.z*1.6-.8*v,a=trait.x*6.2832+heading*(u*4.2+trait.z);
    return vec3(cos(a),0.,sin(a))*(1.05+.75*trait.y+1.5*u*u)+vec3(0.,.05+5.6*max(0.,u)*(.7+.5*trait.w),0.)+wander(u+trait.x*9.,seat.w*7.)*.16;
  }
  float Tb=min(T-(.3+.75*trait.y)*v,${HITS.toFixed(2)}),a=trait.x*6.2832+heading*(Tb*4.+v),r=(.3+1.5*trait.z*trait.z)*(1.-.4*v);
  return max(birdAt(Tb)+birdTurned(Tb,vec3(cos(a)*r,-.8-trait.w,sin(a)*r))+wander(v+trait.x*9.,seat.w*7.)*.3*v,vec3(-99.,.05,-99.));
}
// Broad where it leaves what burns, a rag at its end.
// What runs into one point gets as thin as that.
float girthOf(float v){
  float q=seat.x>2.5?clamp(clamp((life*${S}-seat.y)/seat.z,0.,1.)*1.7-v*.7,0.,1.):0.;
  return (seat.x>2.5?1.15*mix(1.,.12,smoothstep(.45,.95,q)):seat.x>1.5?.85:.75)*(.55+.6*trait.z)*smoothstep(-.12,.2,v)*(1.-.45*v);
}
`,power:`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},u=(T-seat.y)/seat.z;
  if(seat.x>2.5)warm=-.26;
  if(seat.x>2.5)return u<0.||u>1.?0.:smoothstep(0.,.12,u)*smoothstep(1.,.75,u)*(1.-.5*v);
  // While it turns with closed wings nothing may lie across the bird.
  float calm=smoothstep(${n2(SOARS-.1)},${n2(SOARS+.2)},T)*(1.-smoothstep(${n2(STOPS)},${n2(STOPS+.7)},T));
  if(seat.x>1.5)return .85*(1.-.92*calm)*smoothstep(0.,.4,T-${(OPENS+1).toFixed(2)}-.54*trait.x)*(1.-smoothstep(${(HITS-.1).toFixed(2)},${(HITS+.2).toFixed(2)},T))*(1.-v);
  if(seat.x<.5)return u<0.||u>1.?0.:smoothstep(0.,.15,u)*smoothstep(1.,.6,u);
  return smoothstep(${n2(CLIMBS)},${n2(CLIMBS+.5)},T)*(1.-.75*calm)*(1.-.8*smoothstep(${n2(SHOWS)},${n2(SHOWS+.8)},T)+.8*smoothstep(${n2(LEAVES+.2)},${n2(LEAVES+.8)},T))*(1.-smoothstep(${(HITS-.05).toFixed(2)},${(HITS+.4).toFixed(2)},T))*(1.-.6*v);
}
`,rows:Array.from({length:detail.pick(84,56,28)},(_,i)=>{
    const {roll}=a,j=i>>1,free=[roll.next(),roll.next(),roll.next(),roll.next()]
    // The third number also sets the width: those of the sun are twice as
    // broad and stand all round its edge.
    if(i%2)return [j%3===2?[4,KINDLED-.25+roll.range(0,.3),.62,i+1]:[3,LEAVES+.1+roll.range(0,.85),roll.range(.8,1.05),i+1],[(j*.618+.12*free[0])%1,free[1],.6+2*free[2],free[3]]]
    return [j%5>2?[2,0,j%2*2-1,i+1]:[j%5%2,2.25+roll.range(0,1.2),roll.range(.8,1.1),i+1],free]
  })})
  // What burned along behind it does not stop with it: the fire flies on, past
  // the wings, up and to all sides, and goes out on its way.
  tornFire(group,{name:'Fire that flies on',uniforms,detail,long:5,run:30,torn:1.25,soot:.75,steps:[30,18,10],way:'uniform float life;\n'+places+`
vec3 wayOf(float v){
  float t=max(0.,life*${S}-${n2(STOPS-.03)}-.17*v),a=trait.x*6.2832,far=(1.-exp(-3.4*t))/3.4*(30.+34.*trait.z);
  vec3 out1=normalize(vec3(cos(a)*(.7+.6*trait.y),.42+.75*trait.w,sin(a)*.8+.30));
  return quillAt(0.,.12+.8*trait.y,seat.x,${n2(STOPS+.03)},.7)+out1*far+wander(t*1.4+trait.x*9.,seat.w*7.)*(.5+1.8*t)*t-vec3(0.,2.6*t*t,0.);
}
float girthOf(float v){return (.42+.75*trait.w)*smoothstep(-.1,.25,v)*(1.-.55*v);}
`,power:`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float u=(life*${S}-${n2(STOPS-.03)})/(.75+.5*trait.z);
  warm=.10-.55*u;
  return u<0.||u>1.?0.:smoothstep(0.,.07,u)*(1.-u)*(1.-.45*v)*1.15;
}
`,rows:Array.from({length:detail.pick(38,24,12)},(_,i)=>[[i%2*2-1,0,0,i+1],[(i*.618+.2*roll.next())%1,roll.next(),roll.next(),roll.next()]])})
  // Dust under the first stroke of the climb.
  a.puffs({spot:1,at:[CLIMBS+.1].map(at),span:2.1,count:20,push:[9.5,1.4,2.4],dark:true,dense:.5})
  a.sparks([{mode:'shed',spot:2,at:[0,at(LANDS)],count:debris*.13,span:1.3},{mode:'burst',spot:1,at:at(LANDS),count:debris*.07,span:1},{mode:'rise',spot:1,at:at(1.9),count:debris*.12,span:2},
    {mode:'burst',spot:0,at:at(OPENS+.12),count:debris*.16,span:1.7},...[3,4].map(spot=>({mode:'shed',spot,at:[at(OPENS+1.5),at(HITS)],count:debris*.12,span:1.4})),{mode:'shed',spot:0,at:[at(CLIMBS),at(HITS)],count:debris*.14,span:1.4},{mode:'burst',spot:0,at:at(BURSTS),count:debris*.12,span:1.8},{mode:'burst',spot:5,at:at(CRIES),count:debris*.035,span:1.6},{mode:'shed',spot:2,at:[at(REBORN),at(TAKE-.1)],count:debris*.10,span:1.3},{mode:'rise',spot:1,at:at(REBORN-.1),count:debris*.07,span:2},
    {mode:'burst',spot:1,at:at(HITS),count:debris*.42,span:2.3},{mode:'rise',spot:1,at:at(HITS+.05),count:debris*.12,span:2.2}],
  {throwOf:[16,.85,8,.25],shedOf:[1.1,.12,1.4,.4],airOf:[3.6,4.4,1,.8],stretch:8,grain:[.014,.046]})
  // In a combat the hit belongs to the combat: its smoke, its crater.
  const blow=recipe.prey?null:groundBlow(group,{roll,uniforms,detail,take:TAKE,hits:HITS,reach:13,thrown:26,mass:{reach:15.5,low:10,high:7,lasts:3.1,dark:'vec3(.0050,.0040,.0045)',pale:'vec3(.034,.028,.028)',sky:'vec3(.80,.78,.90)',cool:.62,char:1.05}}),air1=recipe.prey?null:birdAir(group,{roll,uniforms,detail,summit:own.summit.value,prey})
  const bird=new Vector3(),flown={heading:direction,climb,dive,...air}
  const tick=a.with(t=>{
    clock.tick(t)
    const T=clock.uniforms.life.value*TAKE
    blow?.(T)
    if(!recipe.prey){
      birdPlace(Math.max(FLOWN.from,Math.min(T,HITS)),flown,prey,bird)
      air1(T,bird)
      group.userData.light=phoenixLight(T,bird,own.summit.value,prey)
      group.userData.picture=phoenixPicture(T,own.summit.value,prey)
    }
    // Where it strikes can change from one summoning to the next.
    if(recipe.places)for(const [key,value] of Object.entries(flights.to(prey)))own[key].value=value
    // A combat digs a crater of its own where the bird strikes.
    const struck=T>=HITS
    drawing.visible=!(struck&&recipe.prey)
  }),free=tick.dispose
  return Object.assign(tick,{dispose(){free?.();flights.dispose()}})
}
// What one bird is, as plain numbers: its flight, its feathers and all that the
// seed decides. An exporter draws it in another engine from this.
phoenix.record=({seed,colors})=>{
  const form=plan(seed),wings=wingsOf(form),flights=birdFlights({heading:form.direction,climb:form.climb,dive:form.dive,wide:1,pairs:wings.pairs,reach:wings.reach,tall:TALL},[]),prey=new Vector3(),{bodyMap,wingMap,summit}=flights.to(prey)
  const {data,width}=bodyMap.image,nodes=wingMap.image.data,four=(from,i)=>[...from.subarray(i*4,i*4+4)]
  flights.dispose()
  return {seed,colors,moments:{...BIRD},strokes,heading:form.direction,pairs:form.count,tails:form.tails,signs:form.signs,star:[form.star,form.star>6?3:2],storm:storms[form.sun],slender:wings.slims[0],tall:TALL,summit:summit.toArray(),
    ...FLOWN,columns:width,place:i=>[four(data,i).slice(0,3),four(data,width+i)],
    // Joint 0 to 5 of a wing, then the ends of its feathers. The fourth number of a joint is the scale of its pair.
    wing:(i,pair,side,joint)=>four(nodes,((pair*2+side)*12+joint)*width+i).map(DataUtils.fromHalfFloat),
    feathers:quillsOf(form,wings,0).map(([[side,s,pair,lift],[id,long,wide]])=>[side,s,pair,lift,id,long,wide])}
}
