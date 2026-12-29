import {Vector3} from 'three'
import {bodies,copiesOf,groundBlow,mark,motes} from '../../core/formKit/index.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../core/matter/stone.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {light} from './light.js'
import {STORM,TARGET} from './timing.js'
import {dustWave} from '../../core/matter/dustWave.js'

// What the dragon does to the ground: its shadow, the ball of light that its
// breath feeds until it goes off with black smoke and flying rock, the bowl and
// the web that lightning burns into the earth, the broken rock that stands
// around it when it lands there, and the dust it drives away.
const {take,opens,brakes,widens,spent,slams,roars,leaps,lands}=STORM
// A ball of the storm: its middle is white, black clouds boil over it, and
// lightning crawls over its dark rim. It is dense: nothing is seen through it.
const stormBall={grain:2.3,black:true,look:`
        vec3 q=s*1.5+(a2.yzw-.5)*1.6;
        vec4 b1=grit(q),b2=grit(q*2.3+(b1.yzw-.5)*1.4+t*1.3),b3=grit(q*5.1+(b2.yzw-.5)*1.5);
        float c1=broken(q*.62+(b2.xyz-.5)*.55+b3.yzw*.16).x,c2=broken(q*1.7+(b3.xyz-.5)*.5+4.).x,l1=.020/(.020+c1),l2=.020/(.020+c2);
        float web=l1*l1*smoothstep(.22,.55,b1.w)*1.15+.55*l2*l2*smoothstep(.38,.65,b2.w),off=smoothstep(.0,.03,after)*exp(-after*13.);
        // Where the clouds are thin the middle burns through them.
        float cell=(1.-fold)*.46+(1.-small)*.32+(1.-fine)*.14+(b3.x-.5)*.22,hot=smoothstep(-.02,.86,face*1.16-1.12*cell+.10*sin(t*43.)*b2.z+.30*off);
        light=mix(uShade*.10,uBody*.42,smoothstep(.62,.18,cell));
        light=mix(light,uBody*.6+uEdge*.55,smoothstep(.05,.42,hot));
        light=mix(light,uEdge*.8+uCore*1.1,smoothstep(.36,.80,hot));
        light+=uCore*1.1*smoothstep(.72,1.,hot)+uEdge*rim*(.22+.5*b2.x);
        light+=(uEdge*.95+uCore*.75*web)*web*(.50+.40*power+.8*off)*(1.-.75*smoothstep(.3,.7,hot));
        alpha=smoothstep(0.,.20,face);light*=alpha;`}
// Under the roof of a cloud this big the sky hardly reaches, so its folds are
// what lights it: they go on burning deep inside, lowest down the longest.
const underRoof=`
            lit+=smoke*vec3(.62,.76,1.)*.95*crease*(.3+.7*crumb)*(1.-.8*sun);
            float ember=1.-min(1.,fold*2.1);
            lit+=mix(uBody,uEdge*1.2,ember*ember*.8)*heat*2.3*ember*ember*(.25+.75*(1.-small))*smoothstep(1.05,.2,q.y)*smoothstep(.0,.25,age);`
// The blow of the storm as one body: black cloud that is torn open from the
// inside, and lightning that crawls through its folds.
const stormMass={reach:13.5,low:9,high:7,lasts:3.5,rise:.66,lift:.95,cool:1.5,char:3.4,keeps:.22,power:.80,cover:16,dark:'vec3(.0042,.0052,.0078)',pale:'vec3(.026,.034,.048)',sky:'vec3(.62,.78,1.)',extra:`
      vec4 v1=grit(q*2.6+uBlow.z),v2=grit(q*6.8+(v1.yzw-.5)*.7+floor(uBoil.x*7.)*.37);
      float vein=.014/(.014+abs(2.*v2.x-1.)),strikes=smoothstep(.50,.62,v1.y)*exp(-max(0.,t-.3)*1.15);
      lit+=mix(body,glow,.7)*vein*vein*strikes*(1.5+2.*uBlow.y);`}
const shadow=`
uniform vec4 uUnder,uSpan;
uniform float uT;
vec4 mark(vec2 p,float r,float a){
  // One soft mass under the body, a wider and weaker one under its wings.
  vec2 q=p-uUnder.xy,go=uSpan.xy,q1=vec2(dot(q,go),dot(q,vec2(-go.y,go.x)));
  float high=uUnder.z,near=exp(-high*.22),body1=exp(-dot(q1*vec2(.30,.62),q1*vec2(.30,.62))/(1.+high*.25)),wing=exp(-dot(q1*vec2(.24,.085),q1*vec2(.24,.085))/(1.+high*.1));
  float dark=(.62*body1+.34*wing*uSpan.z)*near;
  return vec4(vec3(.002,.003,.006),clamp(dark,0.,.86)*smoothstep(24.,17.,r));
}
`
// Lightning that runs through the earth leaves a tree of glass.
const scar=grit+`
uniform float uT;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float t=uT-${(widens+.06).toFixed(2)},t2=uT-${slams.toFixed(2)};
  if(t<0.)discard;
  vec4 w=grit(vec3(p*.16,3.)),w2=grit(vec3(p*.5+w.xy,7.));
  // Branches run outwards: the noise is long along the way and short across it.
  vec2 way=vec2(cos(a),sin(a));
  vec4 b1=grit(vec3(way*(2.6+.16*r)+(w.xy-.5)*.9,r*.16)),b2=grit(vec3(way*(6.5+.5*r)+(w2.xy-.5)*1.1,r*.34+5.));
  float vein=abs(2.*b1.x-1.),fine=abs(2.*b2.x-1.),grown=14.*(1.-exp(-t*9.))*(.6+.6*w.y),fork=a;
  float line=max(smoothstep(.055,.0,vein),smoothstep(.06,.0,fine)*smoothstep(.5,.1,vein)*.7)*smoothstep(grown,grown-3.,r)*smoothstep(.8,2.4,r);
  float roar=smoothstep(${roars.toFixed(2)},${(roars+.2).toFixed(2)},uT)*(1.-smoothstep(${(roars+2).toFixed(2)},${(roars+3).toFixed(2)},uT));
  float run=grit(vec3(r*.8-uT*4.,fork,2.)).x,fed=1.-smoothstep(${(spent-.05).toFixed(2)},${(spent+.9).toFixed(2)},uT),hot=fed*(.5+1.5*run)+step(0.,t2)*1.3*exp(-t2*1.8)+.16*exp(-t*.14)+roar*(.12+1.0*run*run);
  hot*=line*(1.-smoothstep(${(leaps+.6).toFixed(2)},${(leaps+2.4).toFixed(2)},uT));
  // Burnt earth around it.
  // The bowl that the breath has cut: its near wall lies in the dark, its far
  // rim catches the moon.
  float away1=1.-smoothstep(${(take-1.5).toFixed(2)},${take.toFixed(2)},uT),deepAt=smoothstep(8.6+1.6*(w.z-.5),4.2,r)*smoothstep(0.,.5,t),burnt=max(.34*smoothstep(12.,1.,r)*smoothstep(0.,.1,t)*(.5+.5*w2.y),.80*deepAt)*away1;
  vec3 col=mix(mix(deep,body,.6),glow,clamp(hot*.8-.1,0.,1.))*hot*1.7;
  return vec4(col/max(.02,max(burnt,min(1.,hot))),max(burnt,min(1.,hot)));
}
`
// Slabs that the landing breaks out of the ground and tips outwards. seat:
// angle, distance, size, number.
const slab=`
uniform float uT;
varying float vHot;
void pose(inout vec3 p,inout vec3 n){
  // Two of three stand up where the breath strikes, the rest where it lands.
  float t=uT-(mod(floor(seat.w),3.)<1.5?${(widens+.10).toFixed(2)}:${slams.toFixed(2)})-seat.y*.018;
  vHot=max(0.,t);
  float up=t<0.?0.:1.-exp(-t*15.)*cos(t*19.),sinks=smoothstep(${(take-2.6).toFixed(2)},${(take-.4).toFixed(2)},uT+trait.x*.6);
  if(up<=0.||sinks>=1.){p=vec3(0.);return;}
  vec3 cut=vec3(.75+.9*trait.x,.34+.30*trait.y,.8+.7*trait.z);
  p*=cut;n/=cut;
  mat2 lean=spun(-(.35+.75*trait.w)*up),face=spun(trait.x*6.3),round1=spun(seat.x);
  p.xz=face*p.xz;n.xz=face*n.xz;p.yz=lean*p.yz;n.yz=lean*n.yz;
  p*=seat.z;p.z+=seat.y;p.y+=seat.z*(mix(-1.1,.12+.18*trait.y,up)-1.3*sinks);
  p.xz=round1*p.xz;n.xz=round1*n.xz;n=normalize(n);
  // Everything jumps once more under its weight.
  float again=uT-${slams.toFixed(2)};
  if(again>0.)p.y+=.5*trait.w*exp(-again*5.)*abs(sin(again*13.));
}
`
const slabPaint=stoneSurface+light+`
varying float vHot;
vec4 paint(Hit h){
  vec3 at=h.rest*h.seat.z*1.1;
  vec3 col=.45*stoneLight(at,fract(h.seat.w*.37),h.pos,h.normal,h.seat.z,exp(-vHot*2.2),vec3(0.,2.,0.)-h.pos,2.4*exp(-vHot*2.6),deep,body,glow);
  vec3 f=normalize(uFlash.xyz-h.pos),g=normalize(uLamp.xyz-h.pos);
  col+=vec3(.014,.019,.028)*(.4+.9*grit(at*3.).x)*(vec3(.6,.75,1.)*reaches(uFlash,h.pos,26.)*1.3*max(0.,dot(h.normal,f))+mix(body,glow,.4)*reaches(uLamp,h.pos,5.)*2.*max(0.,dot(h.normal,g)));
  return vec4(col*vec3(.74,.80,.88)*(.55+.9*grit(at*2.1+3.).y),1.);
}
`
// Dust that is driven out along the ground. seat: angle, distance, start,
// number; trait x size, y pace, z height.
const dust=`
uniform float uT;
vec4 mote(float x){
  float t=uT+(x-life)*${take.toFixed(1)}-seat.z;
  if(t<0.||t>2.6)return vec4(0.);
  float far=seat.y+(9.+13.*trait.y)*(1.-exp(-t*(1.3+trait.y)));
  vec3 p=vec3(sin(seat.x)*far,.25+trait.z*(1.6*(1.-exp(-t*2.))+.35*t),cos(seat.x)*far+trait.w)+wander(t*.16+seat.w,seat.w)*.5*t;
  return vec4(p,(.35+1.15*trait.x)*(.35+1.5*(1.-exp(-t*1.6))));
}
`
const speck=grit+`
uniform float uT;
uniform vec4 uFlash;
uniform vec3 body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  vec4 a=grit(vec3(f*1.1+vSeat.w*3.,vSeat.w+uT*.25)),b=grit(vec3(f*2.6+a.xy,vSeat.w*2.+uT*.4));
  float thick=smoothstep(1.,.15,r+.75*(a.x-.5)+.5*(b.x-.5)),t=uT-vSeat.z;
  float cover=thick*smoothstep(0.,.12,t)*(1.-smoothstep(.7,2.4,t))*.34;
  vec3 col=mix(vec3(.010,.016,.030),vec3(.034,.050,.086),.5+.5*f.y*.6+.6*(b.y-.5));
  col+=mix(body,glow,.4)*uFlash.w/(1.+dot(uFlash.xyz,uFlash.xyz)/900.)*.055*(.4+b.z);
  return vec4(col,cover);
}
`
export function dragonGround(group,{roll,uniforms,detail,recipe}){
  const own={...uniforms,uGrit:{value:gritTile()},uUnder:{value:[0,0,0,0]},uSpan:{value:[0,1,1,0]}},prey={value:new Vector3(TARGET[0],.05,TARGET[2])}
  mark(group,{name:'Shadow of the dragon',radius:24,uniforms:own,detail,paint:shadow,order:1,y:.03})
  mark(group,{name:'Burnt by lightning',radius:15,uniforms:own,detail,paint:scar,order:1,y:.035})
  const blow=groundBlow(group,{roll,uniforms:{...uniforms,prey},detail,take,hits:widens+.03,hold:spent-widens,ends:take-1,smoke:roars-.4,reach:15,wall:false,pace:.80,skin:'storm',
    mass:stormMass,swept:lands-.3,thrown:22,matter:{dome:stormBall,wait:-.12,plume:{rolled:false,full:.50,extra:underRoof,freq:5.6,rise:.86,spread:1.06,cap:1.7,tall:.84,puffs:10,power:3.4,lamp:1.1,cool:.85,char:2.5,throw:1.08,cover:1.45,late:.66,most:15,dark:'vec3(.005,.006,.009)',pale:'vec3(.018,.025,.038)'},rubble:{count:120}}})
  const wave=dustWave(group,{roll,uniforms:own,detail,take,blows:[[opens+.22,.55,17],[widens+.06,.85,30],[spent+.03,1.1,34],[slams-.01,1.15,30],[leaps+.12,.62,20]],look:{fine:1.7,dense:1.5,tall:.66}})
  const slabs=detail.copies(30,9)
  bodies(group,{name:'Broken slabs',geometry:stoneGeometry(detail.pick(3,2,1),31),uniforms:{...own,...stoneTones('storm')},detail,pose:slab,paint:slabPaint,
    copies:copiesOf(slabs,i=>[[i/slabs*6.2832+roll.range(-.16,.16),i%3?roll.range(5.6,8.4):roll.range(3.6,5.2),i%3?roll.range(.7,1.6):roll.range(.35,.75),i+roll.next()],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const waves=[[brakes-.5,1.6,22,-17],[brakes+.5,1.4,14,-16],[widens+.1,1.4,30,1],[spent+.1,1.6,24,1],[slams,1,26,0],[roars+.05,.8,18,0],[roars+.9,.6,10,0],[leaps+.15,1,20,0]],rows=waves.flatMap(([t,wide,n,z])=>Array.from({length:detail.copies(Math.round(n*detail.pick(1,.6,.3)),4)},(_,i)=>[[i/n*6.2832+roll.range(-.2,.2)+wide,roll.range(1.5,4.5)*wide,t+roll.range(0,.14),roll.range(0,9)],[roll.next(),roll.next(),roll.next(),z]]))
  motes(group,{name:'Driven dust',uniforms:own,detail,mote:dust,speck,stretch:.5,blending:1,order:4,copies:copiesOf(rows.length,i=>rows[i])})
  return {under:own.uUnder.value,span:own.uSpan.value,blow:(T,force)=>{blow(T);wave(T,force)}}
}
