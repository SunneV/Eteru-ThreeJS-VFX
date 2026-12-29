import {AdditiveBlending} from 'three'
import {copiesOf,glyphs,mark,surface} from '../../../../core/formKit/index.js'
import {armature} from './meridian.js'
import {optics,points,prepare,structure} from '../light.js'

export const plan=seed=>structure(seed,6,11)

// The moving plates lie in planes. At the strike all of them align with the
// brass inlay at the foot of the column, regardless of the seed or speed.
const turn=`
float dial(float i){
  float a=uT-uHit;
  float run=min(0.,a+.13),spin=run*run/(.31-run);
  return uFlow.x+uPlan.z*(i==1.?-1.:1.)*(spin*(1.+i*.43)*uFlow.y-.19*burst(a-.11,2.4));
}
float throwUp(float i){
  float a=uT-uHit,d=max(0.,a-.022*i);
  float raise=smoothstep(.22+i*.27,1.94+i*.26,uT);
  float lock=1.-pow(smoothstep(-.46,0.,a),3.);
  return .04+(.23+.52*i)*(.84+uFlow.y*.16)*raise*lock+(1.5-i*.43)*burst(d,32.)*exp(-2.2*d);
}
`
const script=optics+glyphs+`
// Fold the dial into individual houses, with an independent letter in each.
vec3 enamel(vec2 p,float layer){
  float r=length(p),a=atan(p.y,p.x),count=uPlan.x,house=TAU/count;
  float angle=mod(a+.5*house,house)-.5*house;
  vec2 q=vec2(cos(angle),abs(sin(angle)))*r;
  float size=.355+uPlan.y*.084;
  float spoke=strokeAt(q,vec2(.085,0.),vec2(.97,0.));
  float petal=strokeAt(q,vec2(.97,0.),vec2(size,sin(.51*house)*size));
  float heart=strokeAt(q,vec2(.68,0.),vec2(size,.36*house*size));
  float star=max(ink(petal,.007),ink(heart,.003)*.8);
  float cut=abs(length(q-vec2(.68,0.))-.034);
  float point=ink(cut,.005)+ink(spoke,.003)*step(.73,r);
  float scale=count*(layer<1.5?2.:1.);
  float id=floor(a/TAU*scale+.5);
  vec2 page=vec2((fract(a/TAU*scale+.5)-.5)*1.95,(r-.797)*11.);
  float letters=ink(glyph(page,mod(id,scale)+uSeed),.081)*(1.-smoothstep(.076,.092,abs(r-.797)));
  float bands=ink(r-.713,.006)+ink(r-.88,.007)+.86*ink(r-.905,.002);
  float rule=ink(sin(a*count*9.),.11)*step(.91,r)*step(r,.93+.028*step(.86,cos(a*count*6.)));
  float fillet=ink(r-.672,.003)*step(.3,cos(a*count));
  if(layer<.5)return vec3(star+point,ink(r-.32,.009)+ink(r-.29,.003),fillet);
  if(layer<1.5)return vec3(point,letters,bands+rule+fillet);
  return vec3(star,letters,ink(r-.895,.01)+ink(r-.32,.004)+rule);
}
`
const plate=optics+turn+`
vec3 surface(vec2 v){
  float layer=seat.x;
  vec2 q=polar(v.x*TAU+dial(layer))*v.y*seat.y*uPlan.w;
  return vec3(q.x,throwUp(layer),q.y);
}
`
const chased=script+`
vec4 paint(Hit h){
  float layer=h.seat.x,r=h.uv.y;
  vec2 p=polar(h.uv.x*TAU)*r;
  vec3 pen=enamel(p,layer);
  float grain=strata(vec3(p*19.,uSeed+layer));
  float life=smoothstep(0.,.61,uT-.29*layer-r*.59);
  life*=1.-smoothstep(5.96,uDuration-.08,uT);
  float etch=grain+.33*r-.96*smoothstep(4.36,5.92,uT-.21*layer);
  float age=uT-uHit;
  float flare=peak(6.*(r-1.08*burst(age,5.)))*bell(age,.93);
  float glint=pow(.5+.5*cos(uPlan.x*h.uv.x*TAU-4.*uT),7.);
  vec3 tone=mix(uBody*.73,uGlow,(.12+pen.x*.24)*grain+glint*.62);
  vec3 color=mix(tone,uGlow*1.31,sat(flare*uPower))+pen.y*uGlow*.28;
  color+=uBody*pow(grain,3.)*2.;
  float line=sat(dot(pen,vec3(.58,.68,.49)));
  color*=1.-.33*smoothstep(-.04,.22,age)*(1.-smoothstep(.91,2.1,age));
  return vec4(color,life*line*smoothstep(.04,.31,etch)*(1.-.39*bell(age,2.4)));

}`

function corona(s,p){
  const {group,detail,uniforms,roll}=s
  surface(group,{name:'Spokes of the sundial',detail,uniforms,transparent:true,flat:true,blending:AdditiveBlending,
    copies:copiesOf(p.count*5,i=>[[i%p.count*2*Math.PI/p.count,roll.range(-.16,.16),roll.next(),roll.next()],
      [roll.next(),roll.next(),roll.next(),i<p.count?1:0]]),
    columns:detail.pick(36,20,12),rows:2,
    shape:optics+`
vec3 surface(vec2 v){
  float t=uT-uHit-.022*trait.x,go=burst(t,15.),hold=burst(t,1.9);
  float u=mix(hold,go,v.x);
  float r=mix(.18,2.1+1.48*trait.y,u);
  float y=(.045+.64*seat.w)*sin(2.6*u)*bell(t,2.)+.075;
  float width=(v.y-.5)*(.08+.17*trait.w)*sin(PI*v.x)*bell(t,1.72);
  vec2 q=spun(seat.x+uFlow.x+seat.y*u*(1.-trait.w))*vec2(r,width);
  return vec3(q.x,y,q.y);
}`,paint:optics+`
vec4 paint(Hit h){
  float b=bell(uT-uHit,2.06),k=strata(h.pos*5.+uSeed);
  float feather=1.-abs(h.uv.y*2.-1.);
  return vec4(mix(uBody,uGlow,h.trait.w),smoothstep(.42,.88,feather*k+.26*feather)*b*uPower);
}`})
}

function afterimage(s){
  const {group,detail,uniforms}=s
  mark(group,{name:'Solar imprint',detail,uniforms,radius:5.7,paint:script+`
vec4 mark(vec2 p,float r,float a){
  float age=uT-uHit,run=burst(age,5.1),reach=3.08*uPlan.w;
  vec2 q=spun(-uFlow.x)*p/reach;
  float burn=r/reach;
  float filigree=enamel(q,0.).x+enamel(q,1.).z*.76;
  float ash=strata(vec3(p*5.7,uSeed)),salt=lattice(vec3(p*16.,uSeed));
  float rim=1.-smoothstep(.88,1.31,burn-.17*ash);
  float light=step(0.,age)*smoothstep(-.11,.16,run*1.6-burn);
  float fade=1.-smoothstep(5.71,6.82,uT+(.48-ash)*.58);
  fade*=1.-smoothstep(6.39,uDuration-.04,uT);
  float rays=pow(.5+.5*cos(uPlan.x*(a-uFlow.x)),11.);
  float front=peak(4.6*(burn-run*(1.12+.32*rays)+.14*(ash-.5)))*bell(age,1.89);
  float heat=light*fade*(filigree*(.26+ash)*1.23+salt*ash*rays*1.53);
  vec3 coal=mix(uDeep*.012,uDeep*.21,ash)*(.54+salt);
  return vec4(coal+uBody*(heat*heat+front*1.25)*uPower,light*fade*sat(.79*rim+front));
}`})
  points(s,'Sun dust',1450,`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit-.013*seat.y;
  float j=seat.x>.37?1.:0.,go=max(0.,age),wind=burst(go,2.1);
  float arc=floor(seat.y*uPlan.x)*TAU/uPlan.x+uFlow.x+(trait.y-.5)*.49;
  float r=mix(.16,2.05*trait.z,seat.z)+wind*(.5+3.2*trait.x);
  float hop=sin(PI*sat(go/(.53+seat.z*1.27)));
  float h=.06+(1.+seat.x)*hop*trait.y;
  float radius=(.006+pow(seat.w,3.)*.039)*bell(age-.01,1.05)*smoothstep(0.,.09,hop);
  if(j<.5){
    float u=fract(t*.61+trait.x);
    arc=uFlow.x+seat.y*TAU+uPlan.z*u*1.04;
    r=uPlan.w*(.14+seat.x*5.4)*(.88+.12*u);
    h=.05+(u*u)*mix(1.42,5.6,smoothstep(-.1,.21,age));
    radius=(.009+.013*seat.z)*sin(PI*u)*smoothstep(.08,1.82,t)*(1.-smoothstep(1.11,2.79,age));
  }
  vec2 q=polar(arc)*r+.09*go*breeze;
  return vec4(q.x,h,q.y,radius);
}`)
}

const sun=optics+`
vec4 paint(Hit h){
  float core=1.-step(.5,h.seat.x),age=uT-uHit;
  float x=h.uv.x*TAU,y=h.uv.y;
  vec3 p=vec3(polar(x)*2.5,h.pos.y*.59+uT*5.5);
  float beam=strata(p+uFlow.x);
  float stripe=sin(x*14.+y*4.+beam*5.);
  float hair=pow(1.-abs(stripe),5.);
  float noise=lattice(p*vec3(5.,5.,1.4)+beam*2.);
  float tip=1.-smoothstep(.44,1.,y+.18*(noise-.5));
  float inner=smoothstep(.23,.66,beam+.55*hair-.3*y);
  float wash=1.-smoothstep(.58,1.82,age-.43*core+(.47-noise)*.5);
  float edge=smoothstep(0.,.12,y)+step(0.,age);
  vec3 col=mix(uDeep,uBody*1.22,inner)+uGlow*(hair*2.7+.3*noise+.34*core);
  float opacity=tip*sat(edge)*wash*(.19+inner*.44)*(.42+.18*core+.24*noise);
  float cold=peak((beam+.36*hair-.31)*6.);
  col=mix(col,uDeep*1.27+cold*uBody,.31*core);
  return vec4(col*(.85+bell(age,12.)*uPower*1.23),opacity);
}
`
export default function sunwheel(s){
  const {group,detail,uniforms,recipe}=s,p=plan(recipe.seed)
  prepare(s,p)
  surface(group,{name:'Script and star',detail,uniforms,columns:detail.pick(144,96,60),rows:2,flat:true,closed:true,
    copies:copiesOf(3,i=>[[i,[2.27,2.73,1.52][i],0,0],[0,0,0,0]]),shape:plate,paint:chased,
    blending:AdditiveBlending,transparent:true})
  const shafts=copiesOf(p.count+1,i=>[[i,i*2*Math.PI/p.count,s.roll.next(),s.roll.next()],[0,0,0,0]])
  surface(group,{name:'Lances of noon',detail,uniforms,copies:shafts,columns:detail.pick(32,18,10),rows:detail.pick(24,16,8),flat:true,closed:true,
    transparent:true,blending:AdditiveBlending,shape:optics+turn+`
vec3 surface(vec2 v){
  float age=uT-uHit,mainRay=1.-step(.5,seat.x);
  float t=age-(.012+.038*seat.z)*(1.-mainRay);
  float outTime=1.-smoothstep(.6,1.95,t);
  float y=mix(1.26+seat.w*2.,11.,mainRay)*outTime*v.y;
  y+=11.*pow(1.-smoothstep(-.28,0.,t),2.);
  float r=(.052+.194*mainRay+.18*peak(y*3.4))*outTime;
  r*=1.+.23*sin(v.x*TAU*5.+v.y*3.-uT)+.31*bell(t,3.);
  vec2 q=polar(seat.y+uFlow.x)*(1.96+.34*v.y*v.y)*uPlan.w*(1.-mainRay)+polar(v.x*TAU)*r;
  return vec3(q.x,y,q.y);
}`,paint:sun})
  armature(s,p,turn)
  corona(s,p)
  afterimage(s)
  return t=>{
    const a=t-s.hit
    s.picture.shaft+=.13*Math.exp(-Math.abs(a)*1.86)
    s.light.intensity*=.68
    s.light.intensity+=a>=0?7*Math.exp(-a*1.46)*s.power:0
  }
}
