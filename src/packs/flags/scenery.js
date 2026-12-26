import {AdditiveBlending,Vector3} from 'three'
import {copiesOf,mark,surface} from '../../core/formKit/index.js'
import {gl} from '../../shared/showKit.js'
import {lights3} from './climb.js'
import {MIDDLE,SHOW,STAFF} from './timing.js'

// What a flag does to the place around it: light on the land, the flash of
// both blows, and smoke that takes their colours.
// Light that is added: its root as alpha, so that nothing faint is cut off.
const thin=lights3+gl`
vec4 faint(vec3 c){float a=sqrt(clamp(max(c.r,max(c.g,c.b)),1e-8,1.));return vec4(c/a,a);}
`
const field=thin+gl`
uniform float size1;
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${SHOW.blow},s2=t-${SHOW.rip},n=strata(vec3(p*.9,pattern)),fine=lattice(vec3(p*8.,2.));
  float stand=smoothstep(.5,1.4,s)*(1.-smoothstep(0.,.3,s2));
  float shine=(s>0.?1.2*exp(-3.1*s)*(1.-exp(-40.*s)):.22*smoothstep(.2,1.2,t))+.40*stand*(.92+.08*sin(t*5.))+(s2>0.?1.5*exp(-2.3*s2)*(1.-exp(-40.*s2))+.42*smoothstep(.3,1.,s2)*(1.-smoothstep(1.5,2.58,s2)):0.);
  // The light of a waving flag is not still: broad bands of it run downwind.
  float band=.75+.25*sin(p.x*1.1-t*3.2+pattern+n*2.);
  vec3 col=softLight(clamp(.5+p.x*.095+.35*(n-.5),0.,1.))*exp(-dot(p*vec2(.85,1.2),p*vec2(.85,1.2))*.045)*shine*mix(1.,band,stand)*(.07+.62*n*fine);
  vec2 q=p*14.;vec3 c=cellular3(vec3(floor(q),3.));
  float grit=smoothstep(.40,.1,length(fract(q)-.5+(c.xy-.5)*.5))*step(.80,c.z)*pow(.5+.5*sin(t*9.+c.x*40.),4.),landed=smoothstep(.7,1.3,s2)*(1.-smoothstep(2.0,2.6,s2));
  col+=softLight(c.x)*grit*(.5*shine+.55*landed)*exp(-r*r*.03);
  // Around the foot of the staff the fountain lights the grass.
  vec2 to=p-vec2(${STAFF}*size1,0.);
  col+=vec3(1.,.50,.13)*smoothstep(-.2,.3,s)*(1.-smoothstep(.2,1.,s2))*exp(-dot(to,to)*.9)*(.35+fine)*(.8+.2*sin(t*23.+3.*sin(t*7.)))*.75;
  col*=smoothstep(9.3,3.,r)*force;
  return faint(col);
}
`
// seat: the place of the blow and its moment. trait: how strong it is, a free
// number, 1 for the second blow.
const burst=gl`
vec3 surface(vec2 u){
  float s=now()-seat.w;
  if(s<0.||s>(max(trait.z,trait.w)>.5?.62:.30))return vec3(0.,-9.,0.);
  vec3 toEye=normalize(eyePoint()-seat.xyz),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return seat.xyz+(right*(u.x*2.-1.)+up*(u.y*2.-1.))*mix(5.6,9.5,max(trait.z,.75*trait.w))*size-toEye*.3;
}
`
const rays=thin+gl`
vec4 paint(Hit h){
  float s=now()-h.seat.w;vec2 p=h.uv*2.-1.;float r=length(p);
  if(r>1.||s<0.)discard;
  vec2 d=p/max(r,1e-4);vec3 e=vec3(d,h.trait.y*20.);
  float hit=exp(-mix(11.,8.,h.trait.z)*s)*h.trait.x,grow=1.-exp(-30.*s),broad=lattice(e*vec3(4.,4.,1.)+pattern),needle=pow(lattice(e*vec3(15.,15.,1.)+pattern+3.),3.),hair=pow(lattice(e*vec3(41.,41.,1.)+pattern),5.);
  float far=grow*(.22+.62*broad*broad+.45*needle),ray1=pow(smoothstep(far,0.,r),1.6)*(.18+2.2*needle+2.6*hair)*(.4+broad);
  vec3 rim=softLight(clamp(.5+.62*p.x+.2*(broad-.5),0.,1.)),pale=mix(rim,vec3(1.),.75);
  // The rays leave the heart behind them and tear: nothing hangs in the air.
  float from=smoothstep(.02,mix(.24,.40,h.trait.z),s),torn=smoothstep(from*.95-.05,from*.95+.10,r+.25*(broad-.5))*smoothstep(from*1.1-.30,from*1.1+.05,needle+.4*broad);
  ray1*=mix(1.,torn,smoothstep(.02,.07,s));
  float heart1=exp(-r*r*mix(200.,1500.,min(1.,s*9.)))*exp(-14.*s);
  // The second blow drives a torn front of fine needles through the air.
  float ring=(r-(1.-exp(-5.*s))*(.55+.60*broad))/(.05+.10*s),wave=max(h.trait.z,h.trait.w)*exp(-ring*ring)*exp(-9.*s)*smoothstep(.02,.08,s)*(2.6*hair+1.2*needle*needle);
  vec3 col=rim*(ray1*hit*1.7+exp(-r*4.)*(1.-r)*(1.-r)*.45*hit+wave*.9)+pale*(heart1*1.8*h.trait.x+ray1*ray1*hit*.45);
  return faint(col*smoothstep(1.,.8,r)*smoothstep(0.,.012,s)*force);
}
`
// seat: angle, how far it is thrown, its size, its life. trait.w: 0 and 1 for
// the two blows, 2 for what creeps over the ground when the rain is down.
const puff=gl`
uniform vec3 core1;
float sinceBlow(float which){return now()-(which<.5?${SHOW.blow+.03}:which<1.5?${SHOW.rip+.03}:${SHOW.rip+.65});}
vec3 surface(vec2 u){
  float s=sinceBlow(trait.w),b=s/seat.w;
  if(b<0.||b>1.)return vec3(0.,-9.,0.);
  float q=1.-exp(-2.6*s),r=seat.z*(.45+.75*q+.28*s);
  vec3 c=(trait.w<.5?core1:vec3(0.,${MIDDLE},0.))+vec3(cos(seat.x)*(trait.w>.5?2.3:1.35),(trait.y*2.-1.)*.85,sin(seat.x)*.6)*seat.y*q+vec3(turn*.10*s+.38*s*s*.5,-.10*s*s,-.9);
  if(trait.w>1.5)c=vec3((seat.x/3.1416-1.)*6.+.6*s,.30+.34*s,trait.x*2.4-1.6);
  c+=wander(s*.2+trait.x,trait.y*20.)*.4*q;
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return c+(right*(u.x*2.-1.)+up*(u.y*2.-1.))*r;
}
`
const lit=thin+gl`
vec4 paint(Hit h){
  float s=now()-(h.trait.w<.5?${SHOW.blow+.03}:h.trait.w<1.5?${SHOW.rip+.03}:${SHOW.rip+.65}),b=s/h.seat.w;vec2 p=h.uv*2.-1.;float r=length(p);
  if(r>1.||b<0.||b>1.)discard;
  mat2 spin=spun(h.trait.x*6.+.4*s*turn);vec2 q=p*spin,way1=normalize(vec2(-h.pos.x,${MIDDLE}-h.pos.y)+1e-4)*spin;
  float id=h.trait.y*30.,n=strata(vec3(q*1.7,id+s*.4)),near=strata(vec3((q+way1*.22)*1.7,id+s*.4));
  float cover=smoothstep(.20,.85,(1.-r)*1.2+(n-.5)*1.7-.25*b)*(1.-b)*smoothstep(0.,.08,b),far=length(h.pos-vec3(0.,${MIDDLE},0.));
  float side=clamp(.30+4.2*(n-near),0.,1.8),glow1=.75*exp(-3.6*s)+.75*exp(-.9*s);
  // Behind the second blow it is dark at first: the sparks are the light.
  if(h.trait.w>.5)glow1*=.15+.85*smoothstep(.1,.8,s);
  // Low smoke takes its light from the embers under it.
  if(h.trait.w>1.5){far=0.;glow1=1.1*exp(-1.1*s)*smoothstep(0.,.3,s);side=.25+1.1*smoothstep(1.6,0.,h.pos.y);cover*=.34*smoothstep(0.,.35,h.pos.y);}
  return vec4(vec3(.014,.016,.025)+softLight(clamp(.5+h.pos.x*.09,0.,1.))*glow1*side*exp(-.05*far*far)*n,cover*(h.trait.w<.5?.34:.62));
}
`
export function scenery(w){
  const {group,own,H,G,uniforms,detail,roll,heart,high}=w,base={uniforms:{...uniforms,size1:{value:own.size},core1:{value:new Vector3(...heart)}},detail},puffs=detail.pick(12,8,4),low=high?0:detail.pick(7,5,3),last=[1.05,1.35,1.15][own.ending]
  if(!high)mark(group,{name:'Lit ground',radius:10,...base,blending:AdditiveBlending,paint:G+field,order:1})
  surface(group,{name:'Both blows',columns:1,rows:1,...base,transparent:true,blending:AdditiveBlending,order:4,shape:H+burst,paint:H+rays,
    copies:copiesOf(2,i=>[i?[0,MIDDLE,0,SHOW.rip]:[...heart,SHOW.blow],[i?last:own.forming>2?.62:.85,roll.next(),i,own.forming>2?1:0]])})
  surface(group,{name:'Smoke',columns:1,rows:1,...base,transparent:true,order:3,shape:H+puff,paint:H+lit,copies:copiesOf(puffs*2+low,i=>
    [[(i%puffs+roll.range(.1,.9))/puffs*6.283,roll.range(.6,2.6),roll.range(1.1,1.9),i<puffs?roll.range(.9,1.5):i<puffs*2?roll.range(1.4,2.2):roll.range(1.5,1.95)],[roll.next(),roll.next(),roll.next(),i<puffs?0:i<puffs*2?1:2]])})
}
