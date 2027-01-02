import {DoubleSide} from 'three'
import {heat} from '../matter/fire.js'
import {BIRD,birdPath,strokes} from './birdPath.js'
import {birdBodyOf,birdMantle} from './birdBody.js'
import {birdHood,birdSkull,headPaint,headPose,hoodShape} from './birdHead.js'
import {richFire,richPlumage,richPlume} from './firebird.js'
import {bodies,copiesOf,surface} from './parts.js'
import {vanes} from './flameWings.js'
import {tornFire} from './tornFire.js'

// The bird of fire itself: its body, the feathers that lie on it, the wings and
// the flames it leaves behind, without the place it flies in. `birdFigureOf`
// writes it for a score, the moments of a take: the summoning of the phoenix is
// one, a duel is another.
// Lift of the great pair and of the small ones when they are open.
const stands=[[1.18,.22,-.42],[.98,.1,-.5],[1.08,.02,-.6]]
export const TALL=1.1
// The wings of one bird. The great pair rules in width and in length, the
// others are its echo: each is as wide as the one before it over 1.618. slims: how long the feathers of each pair are.
export function wingsOf({count,layout,shape,size}){
  const lifts=stands[layout],scales=[2.36,1.46,.90]
  return {vane:vanes[shape],slims:[1.62,1.1,.9],reach:size*1.24,
    pairs:Array.from({length:3},(_,i)=>i<count?[count<3&&i?lifts[1]-.2:lifts[i],[1,.96,.94][i],scales[i],[1,.8,.68][i]]:[0,0,0,0])}
}
// Every feather: the first one, those that the opening wings shake off, and
// all that grow on the wings.
export function quillsOf({roll,size,count},{vane,slims},level){
  const many=[26,16,8][level],singles=[[[1,0,8,0],[roll.next(),2.7,.95,0]],...Array.from({length:many},(_,i)=>[[1,(i+roll.next())/many,9,roll.next()],[roll.next(),roll.range(.8,1.5),roll.range(.28,.46),0]])]
  return [...richPlumage({roll,vane,size,count},level,slims),...singles]
}

// marks: the moments, see BIRD. way: its flight, see birdPathOf. beats: how many
// strokes there are. acts: what it does when that is not told by the marks, with
// GLSL for its head (looks), its cries (cryOf), how it strains (strain) and the
// light of a sun behind it (sunlit).
export function birdFigureOf(marks,{way=birdPath,beats=strokes.length,acts}:{way?:typeof birdPath,beats?:number,acts?:Record<string,string>}={}){
const {take:TAKE,lands:LANDS,rises:RISES,opens:OPENS,soars:SOARS,stops:STOPS,bursts:BURSTS,shows:SHOWS,cries:CRIES,leaves:LEAVES,hits:HITS,reborn:REBORN}=marks
// From second a to second b of the take. A moment that never comes gives no
// light: `smoothstep` turned round would give all of it, always.
const S=TAKE.toFixed(1),n2=x=>x.toFixed(2),from=(a,b)=>b>a?`smoothstep(${n2(a)},${n2(b)},T)`:'0.',{birdSpine,birdBodyPaint,mantleShape,cryOf}=birdBodyOf(marks,acts)
// How it holds itself on its way.
const flight=way+`
const float HIT=${n2(HITS)};
// The bird itself is built around its shoulders.
vec3 inWorld(vec3 p,float T){return birdAt(T)+birdTurned(T,(p-vec3(0.,2.35,0.))*tallAt(T));}
// The end of a feather comes later than its root. But the skin it lies on, with
// the way out1 out of it, does not let it in: it slides along it.
vec3 laid(vec3 p,vec3 out1,float T,float late){
  vec3 now=inWorld(p,T),was=inWorld(p,T-late),n=normalize(birdTurned(T,out1));
  return was-n*min(0.,dot(was-now,n));
}
// A pair swings open past its end and settles.
float openAt(float k,float T){float u=(T-${n2(OPENS)}-.04*k)/.85;return u<=0.?0.:1.-exp(-3.1*u)*cos(3.3*u);}
// The body strains towards the ground.
${acts?'float diveAt(float T){return bodyAt(T,2).y;}':`float diveAt(float T){return smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);}`}
// It draws its breath, x, and cries, y.
${acts?'vec2 cryAt(float T){vec2 c=bodyAt(T,2).zw;return vec2(c.x,c.y*(1.+.05*sin(T*70.)));}':`vec2 cryAt(float T){
  float u=T-${n2(CRIES)},v=smoothstep(-.05,.10,u)*(1.-smoothstep(.62,1.,u));
  return vec2(smoothstep(-.65,-.15,u)*(1.-smoothstep(-.12,.06,u)),v*(1.+.05*sin(u*70.)));
}`}
// Closed wings go round the body like a cloak and meet in front of it.
vec3 cloaked(vec3 p,float k,float T){
  // It closes them once more while it shoots up.
  float shut=max(1.-min(1.,openAt(k,T)),${acts?'bodyAt(T-.03*k,3).x':`.62*smoothstep(${n2(SOARS)},${n2(SOARS+.42)},T)*(1.-smoothstep(${n2(STOPS-.07)},${n2(STOPS+.10)},T-.03*k))`}),c=.98*shut;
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
const mantle='uniform float life,lively;\n'+flight+mantleShape+hoodShape+`
vec3 surface(vec2 u){
  float T=life*${S};
  if(T<${n2(OPENS-.4)}||T>HIT)return vec3(0.,-9.,0.);
  if(seat.z>6.5)return hood(u,T);
  vec3 p=mantle(u,T);
  return laid(p,outside,T,(trait.y>1.?.10+.14*flies(T):.05*flies(T))*u.y);
}
`
const sunlit=acts?.sunlit??`float sunlit(float T){return smoothstep(${n2(SHOWS)},${n2(SHOWS+.6)},T)*(1.-smoothstep(${n2(LEAVES+.2)},${n2(LEAVES+.9)},T));}`
const flame=richFire('float lagOf(float k){return 0.;}\n',beats)+`
${budding}
uniform vec3 prey;
${acts?.strain??`float diveAt(float T){return smoothstep(${n2(LEAVES+.6)},${n2(HITS-.35)},T);}`}
${sunlit}${acts?.graded??''}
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
  return vec4(${acts?.graded?'graded(c.rgb,h)':'c.rgb'}*power,c.a);
}
`
// Flames of the bird. seat.x 0: plumes of the tail, 1: crest, 2: the fire
// that the dive presses round it, 3: what burns off the long feathers of
// the great pair. What flies fast leaves its end behind.
const birdFlame='uniform float life;\n'+flight+quillEnd+birdSpine+`
vec3 wayOf(float v){
  if(seat.x>2.5){
    float T=life*${S};
    return quillAt(seat.x-3.,seat.z,seat.y,T-(.05+.08*flies(T))*v,${acts?.catches?'.12+(.5+1.25*trait.x*trait.x':'.55+(.7+.55*trait.x'})*v)+wander(life*24.-v*.8+trait.y*7.,seat.w*3.)*${acts?.catches?'1.25*v*sqrt(v)':'.55*v*v'}+vec3(0.,.55*v*v,0.);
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
float girthOf(float v){return seat.x<.5?(.30+.50*smoothstep(.1,.8,v))*(.8+.4*trait.z):seat.x<1.5?.13+.15*sin(3.1416*min(1.,v)):seat.x<2.5?.34+.4*v:${acts?.catches?'(.05+.36*sin(3.1416*pow(min(1.,.04+.96*v),.8)))*(.4+1.0*trait.z*trait.z)':'(.1+.4*sin(3.1416*min(1.,.05+.95*v)))*(.7+.5*trait.z)'};}
`
const birdPower=`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S};
  if(seat.x>2.5){
    warm=-.3+.12*v;
    return smoothstep(0.,${acts?.catches??'.45'},v)*${acts?.trails??'.62'}*smoothstep(0.,.6,T-${(OPENS+.35).toFixed(2)}-1.2*seat.z)*(1.-.45*${from(LEAVES+.7,HITS-.4)})*(1.-.6*smoothstep(${n2(SOARS)},${n2(SOARS+.3)},T)*(1.-smoothstep(${n2(STOPS)},${n2(STOPS+.4)},T)))*(1.-smoothstep(${HITS.toFixed(2)},${(HITS+.2).toFixed(2)},T));
  }
  if(T<2.6||T>${HITS.toFixed(2)})return 0.;
  // The crest leaves the skull before it burns, so it never lies over the face.
  if(seat.x<1.5){warm=.12*${from(LEAVES+.6,HITS-.35)};return smoothstep(3.2,4.1,T)*(seat.x<.5?1.:.62*smoothstep(.12,.42,v));}
  warm=-.1+.32*(1.-v);
  return max(${from(LEAVES+.75,HITS-.3)},.8*smoothstep(${n2(SOARS+.12)},${n2(SOARS+.4)},T)*(1.-smoothstep(${n2(STOPS-.05)},${n2(STOPS+.04)},T)))*(.56-.30*v)*smoothstep(0.,.06,v);
}
`
return {flight,quillEnd,birdFlame,birdPower,sunlit,feather,mantle,flame,head:headPose(flight+birdSpine,{...marks,acted:!!acts}),headPaint:headPaint({...marks,sunlit,cryOf,trunk:birdBodyPaint})}
}
export const phoenixFigure=birdFigureOf(BIRD)

// Puts a figure into a group. tails: how many plumes hang from it.
// hides: whether what flies behind its feathers is covered by them.
export function birdFigure(group,{figure=phoenixFigure,roll,uniforms,detail,quills,tails,hides=false}){
  bodies(group,{name:'Body and head',side:DoubleSide,geometry:birdSkull(detail.level).clone(),uniforms,detail,pose:figure.head,paint:figure.headPaint})
  const skin=[...birdMantle(roll,detail.level),...birdHood(roll,detail.level)]
  surface(group,{name:'Mantle',columns:detail.pick(4,3,2),rows:detail.pick(8,5,3),copies:copiesOf(skin.length,i=>skin[i]),uniforms,detail,shape:figure.mantle,paint:figure.flame})
  surface(group,{name:'Feathers of fire',columns:detail.pick(4,3,2),rows:detail.pick(12,7,4),copies:copiesOf(quills.length,i=>quills[i]),uniforms,detail,shape:figure.feather,paint:figure.flame,transparent:true,hides})
  const wraps=detail.pick(6,5,3),crests=detail.pick(6,4,3),n=tails+crests+wraps,each=detail.pick(6,4,2)
  tornFire(group,{name:'Flames of the bird',uniforms,detail,way:figure.birdFlame,power:figure.birdPower,long:2.6,run:44,soot:.28,order:4,steps:[30,18,10],
    rows:[...Array.from({length:4*each},(_,i)=>[[3,i%2*2-1,.3+.7*((i>>1)+roll.range(.2,.8))/(2*each),i+31],[roll.next(),roll.next(),roll.next(),roll.next()]]),...Array.from({length:n},(_,i)=>{const kind=i<tails?0:i<tails+crests?1:2,k=kind===0?2*i/(tails-1)-1:kind===1?2*(i-tails)/(crests-1)-1:2*(i-tails-crests)/wraps
      return [[kind,k,0,i+1],[roll.next(),roll.next(),roll.next(),roll.next()]]})]})
}
