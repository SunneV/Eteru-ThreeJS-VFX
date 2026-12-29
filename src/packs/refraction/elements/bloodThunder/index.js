import {mark,volume} from '../../../../core/formKit/parts.js'
import {grit} from '../../../../core/matter/grit.js'
import {eased,lamp,matter,scatter,structure} from '../matter.js'
import {forks,storm} from './forks.js'
import {spall} from '../spall.js'

export const plan=seed=>structure(seed,261,7,14)

// Two winds at different depths roll the underside into heavy lobes. The
// storm lights from within, through the thinner parts of the cloud bank.
const squall=storm+grit+`
float fold,lightAt,bank,shade,internal;
vec2 chargeCentre(float t){
  return origin()/7.8+polar(2.18*uDirection*t+uPattern)*.41;
}
float density(vec3 p){
  float t=uT-uHit;
  float roll=uT*.41*uDirection;
  vec3 q=p;
  q.xz=spun(roll*(.91-.69*length(p.xz)))*p.xz;
  float r=length(p.xz);
  q.y+=.104*uT+.14*sin(r*8.+uT*1.41);
  q.xz+=.033*breeze*uT;
  vec4 a=grit(q*4.38+uPattern);
  vec3 shear=p;
  shear.xz=spun(.21*uT*uDirection)*shear.xz+.028*breeze*uT;
  shear.y+=.13*uT;
  #if OCTAVES > 1
    vec3 grain=shear*vec3(13.2,5.7,13.2)+(a.yzw-.5)*2.41;
  #else
    vec3 grain=shear*vec3(7.2,4.7,7.2)+(a.yzw-.5)*1.74;
  #endif
  vec4 b=grit(grain);
  float small=b.x-.5;
  #if OCTAVES > 1
    vec4 c=grit(grain*2.39+(b.xyz-.5)*2.7);
    small+=.47*(c.x-.5);
  #endif
  float turn=atan(q.z+1e-5,q.x+1e-5)*uCount+uPattern;
  float lobes=sin(turn+1.6*(a.x-.5));
  // Wind shears the convective lobes as they hang below the anvils.
  float sector=sin(turn*.5+1.23*(a.z-.5));
  float ridge=peak((r-.45+.19*(a.y-.5))*6.1);
  float pile=peak(1.43*sector)*ridge;
  float h=p.y+.135*lobes+.35*pile-.1*ridge;
  float rise=smoothstep(.04,.97,uT);
  float fall=smoothstep(.25,2.52,t);
  float core=.31+.44*rise+.16*fall;
  float clip=length(vec2(r/core,h+.17*(1.-rise)-fall*.4));
  float eye=peak(length(p.xz-origin()/7.8)*4.);
  float body=.89-clip-.34*eye-.28*fall+.23*ridge+.08*pile;
  body+=.89*(a.x-.52)+.58*small-.092*lobes;
  bank=smoothstep(-.13,.14,body)*(1.-smoothstep(.81,.998,length(p)));
  if(bank<=.001)return 0.;
  // The deep side of each billow sits in the shadow of the next lobe.
  vec3 ray=vec3(-.69,.61,.38);
  vec4 sun=grit(q*4.38+uPattern+.67*ray);
  vec4 fine=grit(grain+.84*ray);
  float shadow=.77*(a.x-sun.x)+1.08*(b.x-fine.x);
  #if OCTAVES == 1
    shadow*=.76;
  #endif
  float edge=sat(.58+shadow+.41*small-.36*body);
  fold=sat(.35*b.z+.25*a.w+.49*small+.51*edge);
  shade=sat(.39*(a.z-.5)+.31*(b.y-.5)+.57*(1.-bank)+.11*(p.y+.86)+.83*shadow);
  float envelope=peak((p.y+.33)*2.7);
  float along=length(p.xz-chargeCentre(uT));
  internal=peak((along+.21*(b.y-.5))*4.2)*envelope*(.1+.9*edge);
  lightAt=eye+.18*peak(h*3.1)+.11*peak((r-.62)*4.)+.36*internal;
  lightAt*=.48+.92*edge;
  return bank*rise*(1.-fall);
}
vec3 tint(vec3 p,float d,float depth){
  float t=uT-uHit;
  float pulse=rumble(uT)+1.4*strike(t)+.14*smoothstep(-1.36,-.28,t)+.18*peak((t+.24)*2.);
  pulse+=.18*peak((uT-.42)*6.8)+.12*peak((uT-1.29)*9.1);
  float veil=(1.-depth*.67)*(.21+.8*fold);
  vec3 ash=vec3(.006,.004,.014)*(.46+1.24*fold)+vec3(.24,.18,.32)*shade*shade;
  vec3 bruise=uDeep*(.33+.86*fold)*(1.-.83*bank);
  vec3 flash=(uBody*1.23+uGlow*.064*lightAt)*pulse*lightAt*(.24+shade);
  flash+=(uBody+uDeep*.79)*internal*(.34+2.6*rumble(uT));
  return ash+bruise*veil+flash*veil*uPower;
}
`

// A negative-pressure skirt first draws dust into the leader. On contact
// the same skirt rolls away along the level of the strike.
const ring=storm+grit+`
float lightAt,ash;
float density(vec3 p){
  float t=uT-uHit;
  float out1=rush(t,3.8);
  float r=length(p.xz),h=p.y+.58;
  vec3 q=p;
  q.xz=spun(uT*.68*uDirection)*q.xz*(1.15-.21*out1);
  q.y-=uT*.42;
  vec4 g=grit(q*4.2+uPattern);
  vec4 s=grit(q*11.3+g.xyz*2.35);
  float scatter=.74*(g.x-.5)+.47*(s.x-.5);
  float squeeze=smoothstep(.42,2.75,uT);
  float front=.69-.56*squeeze+.51*out1;
  float y=h-.34*out1;
  float roll=length(vec2((r-front)*1.78,y*.77))-.23-.21*out1;
  float fall=smoothstep(.42,2.71,t);
  roll+=scatter*.81+fall*.34;
  lightAt=peak((r-.45*front)*3.)*(.46+.61*g.z);
  ash=.61*g.w+.39*s.z;
  return smoothstep(-.08,.12,h)*(1.-smoothstep(-.19,.18,roll))*squeeze*(.42+.58*out1)
    *(1.-smoothstep(.72,.99,length(p)))*(1.-fall);
}
vec3 tint(vec3 p,float d,float depth){
  float t=uT-uHit;
  float heat=(.46*peak(t*2.5)+strike(t))*lightAt;
  vec3 soot=vec3(.028,.021,.036)*(.51+1.36*ash)*(.54+d*1.13);
  return soot+(uBody*heat*.91+uDeep*.22)*(1.-depth*.67)*uPower;
}
`

const scorch=storm+grit+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  vec4 g=grit(vec3(p*2.21,uPattern));
  vec4 s=grit(vec3(p*5.42+g.zy,13.+uPattern));
  float q=r+.31*(g.x-.5)+.19*(s.z-.5);
  float fringe=1.-smoothstep(3.84,5.67,q+.92*(g.w-.5));
  // Ground leaders split into a fine Lichtenberg figure. The charge
  // follows the hot corridors long after the raised arcs have died.
  float sector=TAU/uCount;
  float centre=mod(a-rootAngle(0.)+.5*sector,sector)-.5*sector;
  float x=cos(centre)*r,y=sin(centre)*r+.63*(g.z-.5)+.24*(s.w-.5);
  float branch=abs(y);
  float finger=abs(fract((x-.98*branch)*.87+.37*g.y+.18*s.w)-.5);
  float strike1=peak(branch*9.3)+peak(14.*finger)*peak(branch*1.51)*(.27+.89*g.y);
  float cracks=exp(-19.*broken2(p*1.67+.94*g.xy+.26*s.zw).x);
  float hot=max(cracks*.57,strike1)*(.59+.64*s.x);
  float age=t-.056*q,fire=smoothstep(-.023,.035,age)*exp(-.84*max(0.,age));
  float ember=hot*fire*(1.+s.w+.57*strike(t));
  float wash=peak((q-rush(t,5.)*5.2)*4.4)*step(0.,t)*exp(-2.31*max(0.,t));
  float leader=peak((q-.38)*2.76)*peak((t+.1)*4.2);
  float return1=peak((age-.45-.14*s.z)*8.6);
  float light=ember+wash+leader+return1*hot*.56;
  vec3 c=vec3(.008,.003,.012)*(.68+s.x)+(uDeep+uBody*(.81+light)+uGlow*pow(light,3.)*.52)*light*uPower;
  float fade=1.-smoothstep(5.1,uDuration-.04,uT);
  float cover=light+smoothstep(-.15,.12,age)*(.66+hot*.5)*(.61+g.z);
  return vec4(c,fringe*sat(cover)*fade);
}
`

const gritStorm=storm+`
vec4 mote(float clock){
  float t=clock*uDuration-uHit;
  float age=t+.19+seat.w*2.26,after=max(0.,t);
  if(age<0.)return vec4(0.);
  float f=smoothstep(.0,.68+seat.z,age);
  float r=.25+(.86+seat.y*4.61)*(1.-.74*f);
  float a=seat.x*TAU+uDirection*uPath*f*f*3.37;
  float loft=f*(.15+1.58*trait.x*trait.x);
  float eject=smoothstep(.0,.16,after);
  r+=rush(after,3.15)*(.72+4.*trait.w);
  vec2 q=polar(a)*r+.31*wander(age*.5,trait.y*39.).xz;
  float y=loft+after*(2.5+4.42*seat.z-4.9*after);
  float hot=.48+eject*.39+.31*strike(t);
  float keep=smoothstep(.0,.19,age)*smoothstep(-.08,.05,y)*(1.-smoothstep(.26,1.52,after));
  return vec4(q.x,max(.03,y),q.y,(.01+.036*pow(trait.z,3.))*hot*keep);
}
`

const flecks=storm+`
vec4 speck(vec2 f,float speed){
  float r=dot(f,f);
  if(r>1.)discard;
  float hot=exp(-6.*r),thin=1.-r;
  float flash=strike(uT-uHit);
  vec3 c=mix(uDeep,uBody,.27+thin*.63)+mix(uBody,uGlow,vTrait.y*.47)*hot*(.42+.76*flash);
  return vec4(c*uPower,min(1.,hot*1.7+.35*thin*thin));
}
`

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{detail,group,own,uniforms,picture,hit}=work
  const sky=volume(group,{name:'Thunderhead',detail,uniforms,density:squall,tint:'',steps:[39,26,19],
    centre:[0,9.12,0],radii:[7.8,3.23,7.8],strength:6.7,order:3})
  const dust=volume(group,{name:'Charged dust',detail,uniforms,density:ring,tint:'',steps:[29,18,11],
    centre:[0,.98,0],radii:[6.44,1.68,6.44],strength:5.11,order:5,sunk:true})
  const bolts=forks(work)
  mark(group,{name:'Burnt paths',radius:6.8,detail,uniforms,paint:scorch})
  spall(work,{skin:'storm',drive:[5.31*own.size,7.53,.39*own.direction]})
  scatter(work,'Suspended grit',[1780,930,442],gritStorm,flecks)
  return t=>{
    const f=t-hit,peak=x=>Math.exp(-x*x)
    const flash=peak(17*f)+.76*peak((f-.186)*26)+.55*peak((f-.424)*24)
    sky.visible=t<5.29
    dust.visible=t>.42&&t<5.49
    bolts.visible=t>.28&&t<4.64
    picture.shaft=.27*flash
    const light=4*eased(.25,2.26,t)+17*peak(f*2.86)+49*flash
    lamp(work,0,.62+(1-eased(-.85,-.06,f))*7.7,0,light*(1-eased(.58,3.55,f)),15)
  }
}
