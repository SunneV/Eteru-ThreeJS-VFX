import {Vector3} from 'three'
import {bodies,copiesOf,mark,volume} from '../../../core/formKit/parts.js'
import {crystal} from '../../../core/formKit/solids.js'
import {grit} from '../../../core/matter/grit.js'
import {eased,frame,lamp,matter,scatter,structure} from './matter.js'
import {shell} from './plates.js'

export const plan=seed=>structure(seed,157,7,11)

function cocoon({size,direction,layout,path,pattern}){
  const high=[1.57,1.8,1.67][layout]*size
  return p=>{
    const a=Math.atan2(p.z,p.x)
    const shoulder=1-.39*Math.max(0,p.y)-.23*Math.max(0,-p.y)
    const r=shoulder*[1.12,.91,1.03][layout]+.18*Math.cos(a*4+pattern)
    const h=(p.y+1)*high+.38*Math.max(0,p.y)**9-.036
    return new Vector3(p.x*r+direction*.31*path*p.y*p.y,h,p.z*r*(.91+.21*Math.cos(pattern)))
  }
}

// A piece loosens along a fault from the heart. Its angular travel ends with
// its outside face up, and the second hop spends the last of its momentum.
const flight=`
vec3 piece(vec3 p){
  float t=uT-uHit-.042*data.x-.028*abs(centre.y-1.52);
  if(t<=0.)return p;
  float ablate=1.-(.17+.39*data.w)*smoothstep(.05,.94,t);
  float floorY=aSupport.w*ablate+.017;
  float up=(1.68+3.26*data.y)*(.74+.26*uPower);
  float fall=(up+sqrt(up*up+19.62*max(0.,centre.y-floorY)))/9.81;
  float s=min(fall,t),land=max(0.,t-fall);
  vec2 dir=normalize(centre.xz+(data.zw-.5)*.49+1e-4);
  dir=spun(uDirection*(data.z-.5)*uPath)*dir;
  float spread=(1.13+2.31*data.w)*(.78+.22*uPower);
  vec3 c=centre;
  c.xz+=dir*spread*(rush(s,2.52)+.1*rush(land,4.1));
  c.y=centre.y+s*(up-4.905*s)+max(0.,land*(.28*up-4.905*land));
  vec3 axis=normalize(cross(aSupport.xyz,vec3(0.,1.,0.))+vec3(.00001,0.,0.));
  float spin=acos(clamp(aSupport.y,-1.,1.))+TAU*(1.+floor(data.z*1.41));
  float angle=spin*(s/fall)*(1.47-.47*s/fall);
  vec3 q=(p-centre)*ablate;
  q=q*cos(angle)+cross(axis,q)*sin(angle)+axis*dot(axis,q)*(1.-cos(angle));
  return q+c;
}
`

// Two layers at different depths inside the ice. The second sample moves
// with the viewing ray while the sharp fracture stays on its original face.
const frost=grit+`
vec3 frozen(vec3 p,vec3 n,vec3 v,float edge,float strain,float seed){
  vec3 through=refract(-v,n,.758);
  vec4 q=grit((p+.19*through)*vec3(3.6,2.,4.)+uPattern);
  vec4 fleck=grit(p*16.+q.yzw*2.7+seed*3.);
  vec2 block=broken((p+.072*through)*vec3(3.8,1.6,4.8)+(q.yzw-.5)*.72+uPattern);
  float hair=exp(-block.x*33.)*smoothstep(.34,.8,fleck.z);
  float milk=.54*q.y+.32*fleck.x+.14*block.y;
  vec3 ray=reflect(-v,normalize(n+.063*(fleck.xyz-.5)));
  float sky=smoothstep(-.6,.6,ray.y),rim=fresnel(n,v,2.3);
  float sheen=gloss(n,v,52.)+.42*peak((ray.y+.09)*12.)*pow(sat(.5+.5*ray.x),2.);
  vec3 base=mix(uDeep*.18,mix(uBody,uGlow,.14),.18*sky+.11*keyed(n)+.32*smoothstep(.49,.81,milk));
  base=mix(base,uGlow,.29*smoothstep(.51,.89,milk)*sky);
  // Light through a second, deeper fracture plane. In contact the front
  // races through the inclusions, leaving the body of the crystal dark.
  vec3 gland=p+.58*through;
  vec4 fold=grit(gland*vec3(3.2,1.66,4.23)+uPattern+.91*q.xyz);
  float seam=abs(fold.z-.49-.1*fleck.y);
  float vein=exp(-19.*seam)*smoothstep(.41,.84,fold.w);
  float split=exp(-29.*abs(q.y-.5+.12*(fleck.x-.5)))*q.z;
  float band=sky*.29+.18*seed+.37*fold.x+.16*q.z;
  float angle=dot(n,v);
  // A thin sky reflection skirts each lit bevel. Under the glancing
  // reflection, long paths through the ice absorb the most green light.
  float facet=smoothstep(.43,.69,band);
  vec3 absorption=mix(vec3(.21,.41,.81),vec3(.87,1.,1.),facet);
  base*=absorption*(.54+.51*fold.x+.17*seed);
  base+=uBody*.19*peak((angle-.43)*12.)*q.z;
  base+=uGlow*.43*peak((ray.y-.36+.11*q.y)*31.)*fold.z;
  base+=mix(uBody,uGlow,.61)*(.91*sheen+rim*.18+(.25+.62*strain)*hair);
  base+=mix(uDeep,uBody,.62)*(vein*.69+split*.52)*(1.+strain);
  base+=uGlow*(edge*(.035+.45*strain)+.025*strain)*uPower;
  return base;
}
`

const shellPaint=frost+`
// The buried point of light shifts at each change of normal. A tracer
// races along the original fissure and forks as it passes each plate.
vec3 pressure(vec3 n,vec3 v,vec4 q,float age,float strain){
  float h=rest.y-1.52;
  float r=length(rest.xz);
  float nearHeart=age+.71-.29*abs(h)-.16*r-.045*(q.y-.5);
  vec3 through=refract(-v,n,.758);
  vec3 centreRay=rest-vec3(0.,1.52,0.);
  float depth=clamp(dot(-centreRay,through),0.,1.75);
  vec3 ray=centreRay+depth*through;
  vec4 feather=grit(rest*vec3(16.,13.,17.)+q.xyw*1.52+uPattern);
  float core=peak(length(ray)*2.65)*smoothstep(-.83,-.47,age);
  float tracer=peak(nearHeart*16.);
  float a=atan(rest.z+1e-5,rest.x+1e-5);
  float slot=TAU/(2.+floor(uCount*.34));
  float bow=uDirection*(.24*h+.17*sin(5.*h+uPattern));
  float bend=.22*(q.z-.5)+.086*(feather.y-.5);
  float x=mod(a+bow+uPattern+bend,slot)-slot*.5;
  float offset=x*max(.24,r);
  float line=ink(offset,.015+.02*feather.y);
  float tooth=abs(fract(h*3.86-abs(offset)*2.65+.46*q.y)-.5);
  float fern=peak(tooth*13.)*peak(offset*5.7);
  float crack=(line+fern*.69+peak(offset*13.)*.48)*(.34+.68*q.y+.72*tracer);
  vec3 flash=uBody*.39*core+uGlow*.48*core*core;
  flash+=mix(uBody,uGlow,.73)*crack*(strain+1.24*tracer);
  flash+=uBody*tracer*(.06+.31*feather.y);
  return flash*(1.-smoothstep(.0,.19,age))*uPower;
}
vec4 facet(vec3 n,vec3 v){
  float age=uT-uHit;
  vec4 q=grit(rest*4.62+uPattern);
  float front=4.84*smoothstep(.32,2.09,uT)-rest.y+.93*(q.x-.5)+.46*(data.y-.5);
  float waning=uT+.38*q.z+.32*data.y+.12*(rest.y-2.);
  waning=max(waning,uT-.081);
  if(front<=.0||waning>6.04)discard;
  float split=abs(rest.y-1.52)*.26+.12*length(rest.xz);
  float strain=smoothstep(-.74,-.49,age-split)*(1.-smoothstep(.0,.28,age));
  float edge=(1.-smoothstep(.01,.055+fwidth(ridge),ridge))*(.38+.78*q.z);
  float burst=peak((age-.04)*27.);
  vec3 col=frozen(rest,n,v,edge,strain,data.z);
  col+=uBody*(.85*peak(front*4.)+.028*strain+.27*burst);
  col+=pressure(n,v,q,age,strain);
  col*=1.-.73*smoothstep(.83,2.33,age);
  float a=(.73+.18*edge+.09*strain)*smoothstep(.06,.32,uT);
  return vec4(col,a*smoothstep(.0,.12,front)*(1.-smoothstep(5.55,6.04,waning)));
}
`

const rise=frame+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-trait.y,age=uT-uHit;
  float grow=rush(t,16.)*(1.-smoothstep(3.7,5.84,uT+.55*trait.x));
  if(grow<.001){p=vec3(0.);return;}
  float height=seat.z*grow;
  float lean=trait.z+.55*rush(age,8.);
  float a=seat.x;
  vec2 d=polar(a);
  p*=vec3(seat.w,height,seat.w)*vec3(grow,1.,grow);
  p.xy=spun(-lean)*p.xy;
  p.xz=spun(a)*p.xz+d*seat.y;
  p.y-=.055;
}
`
const thorn=frame+frost+`
vec4 paint(Hit h){
  float grow=peak((uT-h.trait.y)*5.);
  float pulse=peak((uT-uHit-.06)*6.);
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-8);
  float run=peak((uT-uHit-.081-.24*h.rest.y-.046*h.trait.w)*14.);
  vec3 c=frozen(h.rest*1.54,n,h.view,h.edge,.1+pulse*.41,h.trait.x);
  c+=mix(uBody,uGlow,.56)*run*(.17+.59*h.edge);
  return vec4((c+uBody*(pulse+grow)*.54)*(.56+.55*h.rest.y+.17*grow),1.);
}
`

function petals({group,detail,own,roll,uniforms}){
  const rows=[]
  for(let i=0;i<own.count;i++){
    const a=6.283*(i+roll.range(-.21,.21))/own.count
    const base=roll.range(.86,1.24),t=roll.range(.37,.95)
    const h=roll.range(1.53,2.39)*(1-.45*Math.sin(a))
    // Draw every seat before thinning the secondary petals. This keeps the
    // crown and the next bank of needles in place when the camera recedes.
    for(let j=0;j<8;j++){
      const s=j===0?1:roll.range(.14,.66)
      const row=[[a+roll.range(-.28,.28),base+roll.range(-.12,.29),h*s,.32*s],
        [roll.next(),t+.34*roll.next(),roll.range(.12,.77)+.47*(1-s),roll.next()]]
      if(j<detail.pick(8,5,3))rows.push(row)
    }
  }
  bodies(group,{name:'Crystal petals',detail,uniforms,
    geometry:crystal(roll,{sides:detail.pick(7,6,5),radius:1,shoulder:.63,rings:detail.pick(4,2,1)}),
    copies:copiesOf(rows.length,i=>rows[i]),pose:rise,paint:thorn})
}

// Ferns of hoarfrost grow along the pressure grooves. They stay after the
// burst and disappear at their thin tips first.
const bed=frame+grit+`
vec4 mark(vec2 p,float r,float a){
  float age=uT-uHit;
  vec4 q=grit(vec3(p*2.8,uPattern)),b=grit(vec3(p*13.+q.xz,uPattern));
  float spread=1.81*rush(uT,2.7)+1.88*rush(age,5.6);
  float lines=cos((a+.14*(q.x-.5))*uCount+uPattern);
  float reach=spread-r+.91*(q.x-.5)+.47*(b.y-.5)+.58*lines;
  if(reach<=0.)discard;
  float branch=0.;
  for(int j=0;j<2;j++){
    float k=float(j),step1=TAU/(uCount+6.*k);
    float phi=mod(a+.19*(q.y-.5)+.047*(b.w-.5)+uPattern/uCount+k,step1)-.5*step1;
    float x=cos(phi)*r,y=abs(sin(phi)*r);
    float lobes=abs(fract((x-y*.84)*5.+.14*b.x)-.5);
    float needle=abs(fract((x+y*.6)*15.-.53*b.z)-.5);
    float fern=peak(y*29.)+(.8*peak(lobes*7.)+.64*peak(needle*8.)*peak(lobes*4.))*(1.-smoothstep(.01,.51,y));
    branch=max(branch,fern);
  }
  float pulse=peak(reach*6.8);
  float stay=1.-smoothstep(5.57,6.3,uT+.42*q.w+.1*r-.16);
  stay*=1.-smoothstep(5.94,uDuration-.04,uT);
  vec3 c=mix(uDeep*.36,uBody,.38+.39*b.x)*(.63+.45*branch)+uGlow*pulse;
  float a1=sat(.06+.16*q.z+.77*branch+.15*pulse);
  return vec4(c,a1*stay*smoothstep(0.,.21,reach)*smoothstep(0.,.23,uT));
}
`

const flurry=frame+`
vec4 mote(float clock){
  float t=clock*uDuration;
  bool thrown=seat.x<.7;
  float birth=thrown?uHit+seat.z*.18:.32+seat.z*3.93;
  float s=t-birth;
  float f=s/min(.65+trait.x*1.32,uDuration-.055-birth);
  if(f<0.||f>=1.)return vec4(0.);
  vec2 d=polar(TAU*seat.y);
  vec3 p=vec3(d.x,1.4*trait.w+1.,d.y);
  if(thrown){
    p.xz+=d*rush(s,3.8)*(1.28+3.44*trait.y);
    p.y+=(3.6*trait.z-.3)*s-3.34*s*s;
  }else{
    p.y+=1.46*trait.z-.74*s;
    p.xz*=.61+1.25*seat.w;
    p+=wander(s*.43,trait.w*31.)*.31;
  }
  p.xz+=breeze*s*.12;p.y=max(.034,p.y);
  float spark=peak(sin(t*8.+seat.x*34.)*3.);
  return vec4(p,(.01+.041*seat.w*seat.w)*(.65+.54*spark)*(1.-f*f)*smoothstep(0.,.066,s));
}
`
const powder=frame+grit+`
float density(vec3 p){
  float t=uT-uHit;
  vec4 g=grit(vec3(p.xz*4.5,p.y*2.-uT*.71)+uPattern);
  vec4 b=grit(p*11.+g.xyz*2.2-uT*.53);
  float reach=.36+.55*rush(t,5.3);
  float d=length(vec3(p.x,p.y*.82+.5,p.z));
  float roll=length(p.xz)-reach+.16*(g.y-.5);
  float curl=peak((roll+.11)*8.4)*peak((p.y+.39)*2.8);
  float wave=rush(t,16.)*(1.-smoothstep(.29,1.35,t));
  float body=reach-d-.32*(g.y-.5)-.18*(b.x-.5);
  body+=wave*(.45*curl-.87*peak((roll+.59)*2.93));
  float fade=smoothstep(.1,.8,uT)*(1.-smoothstep(3.35,5.86,uT));
  return fade*smoothstep(-.05,.26,body)*(1.-smoothstep(.73,.97,length(p)));
}
vec3 tint(vec3 p,float d,float depth){
  float light=peak((uT-uHit)*7.65);
  return (uDeep*.26+uBody*(.07+.19*d)+uGlow*light*uPower*.54)*(1.-.53*depth);
}
`

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{detail,group,own,uniforms,hit,picture}=work
  shell(work,{name:'Faceted ice shell',rows:5,project:cocoon(own),depth:.17,shape:flight,paint:shellPaint,transparent:true})
  petals(work)
  mark(group,{name:'Frost ferns',uniforms,detail,radius:5.1,paint:bed})
  scatter(work,'Ice splinters',[2710,1450,650],flurry)
  volume(group,{name:'Cold ground fog',uniforms,detail,centre:[0,.54,0],radii:[4,1.15,4],
    density:powder,tint:'',strength:2.4,steps:[19,13,9],sunk:true,order:4})
  return t=>{
    const rise=eased(.13,2.22,t),burst=Math.exp(-Math.pow((t-hit)*6.,2))
    picture.blur=0
    lamp(work,0,.24+rise*1.28,0,(rise*7+burst*32)*(1-eased(hit,5.65,t)),12)
  }
}
