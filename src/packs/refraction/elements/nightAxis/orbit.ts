import {AdditiveBlending,IcosahedronGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {grit} from '../../../../core/matter/grit.js'
import {frame,scatter} from '../matter.js'
import {shell} from '../plates.js'

// The seal, the axis and the plates share three impulses. The first lifts
// the globe into view, the second raises it to its apogee, the third splits it.
export const tremor=`
float quake(float t){
  return .54*peak((t-1.25)*8.2)+.78*peak((t-3.16)*8.4)+peak((t-uHit)*7.5);
}
float altitude(float t){
  float up=smoothstep(1.16,2.52,t),rise=smoothstep(3.08,4.28,t);
  return (.16+2.31*up+2.18*rise+.16*sin(t*4.4)*up*(1.-rise))*(1.-smoothstep(7.05,8.13,t));
}
float starRadius(float t){
  float age=t-uHit;
  float show=smoothstep(1.53,2.18,t)*(1.-smoothstep(6.93,8.07,t));
  return (1.+peak((age-.18)*4.8)*.21+.23*rush(age,3.8))*show;
}
float orbitOf(float band){
  return (band<.5?2.73:band<1.5?4.4:3.46)*uSize;
}
vec2 inclination(float band){
  float lead=uDirection*(uLayout-1.)*.26;
  float lean=band<.5?-.54:band<1.5?.06:.56;
  float tilt=uLayout<.5?-.23:uLayout<1.5?.22:-.37;
  return vec2(lead+lean*uPath,tilt-.086*band+.087*sin(uT*1.72));
}
vec3 belt(float a,float band,float r){
  vec3 p=vec3(cos(a)*r,0.,sin(a)*r);
  vec2 slope=inclination(band);
  p.xy=spun(slope.x)*p.xy;
  p.yz=spun(slope.y)*p.yz;
  return p;
}
`

// The plates spin as one body until detachment. They keep the longitude
// of their centres at separation and shear into tilted, counter-rotating bands.
const seating=`
// Recover the original latitude and column from the support normal. They
// index sockets on the seal, preserving the plate order across detail levels.
float latitude(vec3 n){
  return floor(acos(clamp(n.y,-1.,1.))*7./3.141593+.5)-1.;
}
float touchdown(float row,float noise){
  return 7.41+.088*row+.112*noise;
}
`
const drift=tremor+seating+`
vec3 pathHome(vec3 n,float row,float t,float scale){
  float step1=TAU/uCount;
  float longitude=atan(n.z+1.e-6,n.x+1.e-6);
  float tooth=floor(longitude/step1-.5*row+.5);
  float r=(1.03+.438*row)*uSize;
  float angle=(tooth+.5*row)*step1+uDirection*(t*.36+.29*quake(t));
  vec2 seat=polar(angle)*r;
  return vec3(seat.x,.033+scale*aSupport.w,seat.y);
}
vec3 levelPlate(vec3 p,vec3 n,float u){
  float lon=atan(n.z+1.e-6,n.x+1.e-6);
  float theta=acos(clamp(n.y,-1.,1.));
  p.xz=spun(-lon*u)*p.xz;
  p.xy=spun(theta*u)*p.xy;
  p.xz=spun((lon+uDirection*uT*.36)*u)*p.xz;
  return p;
}
vec3 piece(vec3 p){
  float age=uT-uHit;
  float up=smoothstep(1.23+.19*aData.y,1.98+.07*aData.z,uT);
  float burst=rush(age-.07*aData.x,4.92);
  vec3 normal=aSupport.xyz;
  float row=latitude(normal);
  float touch=touchdown(row,aData.x);
  float since=uT-touch;
  float left=smoothstep(-1.12,-.056,since);
  float fall=sat(1.+since/(.94+.14*aData.y));
  float band=step(-.29,aSupport.y)+step(.28,aSupport.y);
  float turn=uDirection*(.54*min(uHit,uT)+.34*sin(uT*1.36));
  vec3 centre1=aPivot,delta=p-aPivot;
  centre1.xz=spun(turn)*centre1.xz;
  delta.xz=spun(turn*(1.-left))*delta.xz;
  float speed=band<.5?1.83:band<1.5?-1.31:1.55;
  float t=max(0.,age)*uDirection;
  float a=atan(centre1.z+1e-6,centre1.x+1e-6)+t*(speed+.33*(aData.z-.5))+.48*uDirection*speed*left;
  if(abs(aSupport.y)>.999)a+=TAU*aData.x;
  vec3 goal=belt(a,band,orbitOf(band)+.64*(aData.y-.5));
  goal.y+=.74*(aData.z-.5);
  vec3 c=mix(centre1,goal,burst);
  c+=normalize(centre1+1e-6)*.52*peak((age-.19)*6.8)*burst;
  delta.xy=spun(t*(.7+1.23*aData.w)*(1.-left))*delta.xy;
  delta.yz=spun(t*(1.34+2.41*aData.z)*(1.-left))*delta.yz;
  delta=levelPlate(delta,normal,left);
  float scale=1.-burst*(.25+.21*aData.x);
  float settle=smoothstep(1.24,2.74,uT);
  c+=normal*1.01*(1.-settle);
  c.y+=altitude(min(uT,7.05));
  vec3 seat=pathHome(normal,row,uT,scale);
  c.xz=mix(c.xz,seat.xz,left);
  c.y=mix(c.y,seat.y,fall*fall);
  // A short hop after the face first meets its socket.
  c.y+=.093*abs(sin(max(0.,since)*21.))*exp(-max(0.,since)*9.);
  c.y-=.53*smoothstep(.22,.74,since);
  return (c+delta*scale)*up;
}
`

const shale=grit+seating+`
vec4 facet(vec3 n,vec3 v){
  if(spot.y<.024)discard;
  vec3 p=rest+uPattern;
  vec4 a=grit(p*2.52);
  vec4 b=grit(p*6.13+a.xyz*1.2);
  vec4 fine=grit(p*18.6+b.xyz*1.33);
  float vein=broken(p*1.69+.87*(a.yzw-.5)+.28*(b.xyz-.5)).x;
  float lava=exp(-19.*vein)*(.35+1.24*smoothstep(.35,.68,.62*b.y+.38*a.x));
  float rim=exp(-ridge*(17.+11.*a.y))*(.54+.46*b.z);
  float thin=fresnel(n,v,2.6);
  float flash=peak((uT-uHit)*6.);
  float age=uT-uHit;
  float light=peak((uT-3.16)*4.7)*.64+flash*.98+.47*smoothstep(3.24,4.87,uT);
  // Cooling continents leave a few deep, bright trenches. The rupture
  // reaches each old trench before it lights the edges of the new plate.
  float crust=.63*a.x+.27*b.z+.1*fine.x;
  float fault=peak((crust-.46)*27.)*(.46+.76*b.y);
  float surge=peak((age+.57-.18*rest.y+.13*(a.y-.5))*6.);
  float under=smoothstep(.22,.57,crust);
  float molten=(1.-under)*(.56+.81*lava)+fault*(.49+.71*lava);
  float glow=(.29+light*.61+.74*surge)*molten;
  glow+=lava*(.09+.31*light)+rim*(.032+.78*flash+.33*smoothstep(-.07,.08,age));
  vec3 m=normalize(n+.45*(b.xyz-.5)+.19*(fine.xyz-.5));
  vec3 rock=vec3(.021,.017,.043)*(.48+1.77*keyed(m))*(.31+a.w+b.z*.64);
  rock*=.47+under*.91;
  rock+=uDeep*(.48*thin+.26*keyed(m)*a.z)+uGlow*gloss(m,v,46.)*.14;
  vec3 fire=uBody*glow+uGlow*(.27*glow*glow+.081*thin*light);
  float ageOnSeal=-1.;
  if(uT>6.61)ageOnSeal=uT-touchdown(latitude(normalize(centre)),data.x);
  float returning=smoothstep(-.46,.01,ageOnSeal);
  float spark=peak((ageOnSeal-.03)*10.);
  float wear=smoothstep(.18,.67,ageOnSeal);
  if(wear>.11+.56*a.y+.29*crust)discard;
  vec3 metal=vec3(1.,.54,.21)*(.21*rim+.27*fault+(.16+rim)*spark);
  vec3 back=rock*.73+fire*.44+metal*(1.28+.85*thin);
  return vec4(mix(rock+fire*uPower,back,returning),1.);
}
`

// A dark star revealed by the rupture. The rim is hottest where the new
// plates turn edge-on; vein coordinates remain attached to the spinning core.
const sun=frame+tremor+`
void pose(inout vec3 p,inout vec3 n){
  float age=uT-uHit;
  float r=starRadius(uT);
  float spin=uDirection*(uT*.42+rush(age,1.27)*3.1);
  p*=r;
  p.xz=spun(spin)*p.xz;
  n.xz=spun(spin)*n.xz;
  p.y+=altitude(uT);
}
`
const eclipse=frame+grit+`
vec4 paint(Hit h){
  float sight=sat(dot(h.normal,h.view));
  vec4 a=grit(h.rest*3.91+uPattern);
  vec4 b=grit(h.rest*8.34+a.xyz*1.61);
  float edge=sight+.14*(a.x-.5)+.11*(b.x-.5);
  float ring=peak((edge-.21)*13.)+peak(edge*6.4);
  float flare=peak((uT-uHit-.1)*5.3);
  float glow=ring*(.28+1.15*a.z+.38*b.y)+peak(edge*2.51)*(.37+.64*b.y);
  vec3 c=vec3(.001,.0004,.003)+uDeep*(.035*a.z+.43*peak(edge*1.81));
  c+=(uBody*glow*1.61+uGlow*ring*glow*1.28+flare*uGlow*glow*.42)*uPower;
  return vec4(c,1.);
}
`

// A warped stream of hot matter settles into a Keplerian disc. Its
// inner edge outruns the broken crust and dives under the black core.
const fall=frame+tremor+`
vec3 surface(vec2 uv){
  float age=uT-uHit;
  float a=uv.x*TAU,x=uv.y,r=starRadius(uT);
  float b=a-uDirection*age*2.41;
  float warp=.13*sin(b*2.+uPattern)+.06*sin(3.*b-4.*x);
  float rr=r*(.84+x*(.96+.38*rush(age,3.3))+x*warp);
  vec3 p=vec3(cos(a)*rr,warp*x*r,sin(a)*rr);
  p.yz=spun(-.16+.14*sin(uT*1.46+uPattern))*p.yz;
  p.xy=spun(.21*uDirection+.18*(uLayout-1.))*p.xy;
  p.y+=altitude(uT);
  return p;
}
`
const plunge=frame+grit+`
vec4 paint(Hit h){
  float x=h.uv.y,age=uT-uHit;
  float alive=smoothstep(.06,.51,age)*(1.-smoothstep(7.21,7.99,uT));
  if(alive<=.001)discard;
  float flow=age*uDirection;
  float a=h.uv.x*TAU-4.9*flow/pow(.87+x,1.5);
  vec2 turn=polar(a);
  vec4 g=grit(vec3(turn*2.,x*7.+uPattern+age*2.7));
  vec4 b=grit(vec3(turn*3.64,x*22.+age*4.8)+g.yzw*1.49);
  float edge=x+.09*(g.x-.5)+.051*(b.z-.5);
  float line=.78*peak((edge-.184)*33.)+.33*peak((edge-.39)*39.);
  float hot=.55*g.x+.54*b.y+line;
  float fade=alive*smoothstep(.0,.11,x)*(1.-smoothstep(.31,.98,edge));
  float d=smoothstep(.33,.79,hot)*fade;
  vec3 c=uBody*hot*.78+uGlow*(.61*line+.48*hot*hot);
  return vec4(c*uPower,d);
}
`

const path=frame+tremor+`
vec3 surface(vec2 uv){
  float age=uT-uHit;
  float width=(uv.x-.5)*seat.z;
  float pace=(seat.x<.5?1.83:seat.x<1.5?-1.31:1.55)*uDirection;
  float inward=smoothstep(6.72,8.19,uT-.29*uv.y);
  float a=seat.y+pace*(age-uv.y*1.53+2.2*inward);
  float rise=smoothstep(1.71,2.52,uT-.21*trait.y);
  float span=.78+.22*rush(age-.07*trait.x,4.81);
  float r=(orbitOf(seat.x)+width)*rise*span;
  vec3 p=belt(a,seat.x,r*(1.-inward));
  p.y+=altitude(uT);
  return p;
}
`
const dust=frame+grit+`
vec4 paint(Hit h){
  float v=h.uv.y,x=abs(h.uv.x*2.-1.);
  vec3 f=vec3(h.uv.x*2.2,v*9.1-uT*2.,h.seat.y*3.);
  vec4 g=grit(f);
  vec4 s=grit(f*3.24+g.yzw*1.75);
  float grain=.53*g.x+.47*s.z;
  float thread=peak(12.*(x-.09*g.y))+.46*peak(15.*(x-.36-.08*s.x));
  float d=(smoothstep(.2,.72,grain)*.69+thread)*(1.-x*x);
  d*=smoothstep(.0,.21,v)*(1.-smoothstep(.34,.99,v));
  float wake=smoothstep(1.86,2.67,uT-.18*h.seat.x);
  d*=wake*(1.-smoothstep(6.84,8.11,uT+.26*grain));
  d*=mix(h.seat.x<.5?.22:h.seat.x<1.5?.84:.35,1.,smoothstep(4.74,5.51,uT));
  vec3 col=uDeep*.82+uBody*(.25+.84*grain)+uGlow*thread*grain*.88;
  return vec4(col*uPower,d*(.29+.48*smoothstep(-.13,.37,uT-uHit)));
}
`

const spray=frame+tremor+`
vec4 mote(float clock){
  float t=clock*uDuration,age=t-uHit-.14*trait.x;
  if(t<1.82)return vec4(0.);
  float band=floor(seat.x*3.);
  float rate=(band<.5?1.83:band<1.5?-1.31:1.55)*uDirection;
  float a=seat.y*TAU+age*(rate+.23*trait.z)+2.36*rate*smoothstep(6.74,8.39,t+.42*trait.y);
  float r=(orbitOf(band)+.64*(seat.z-.5))*(1.-smoothstep(6.74,8.39,t+.42*trait.y));
  vec3 p=belt(a,band,r*(.78+.22*rush(age,4.24)));
  p+=wander(age*.14,seat.w*29.)*.43;
  p.y+=altitude(t);
  float keep=smoothstep(1.94,2.67,t)*(.42+.58*smoothstep(-.04,.29,age))*(1.-smoothstep(6.63,8.57,t+.66*trait.y));
  return vec4(p,(.009+.037*pow(trait.w,3.))*keep);
}
`

export function planet(work){
  const {group,detail,uniforms,own,roll}=work
  const project=p=>{
    const land=Math.sin(6*p.y+5*p.x+own.pattern)+.44*Math.cos(11*p.x+7*p.z-own.pattern)
    return p.clone().multiplyScalar(1.54*own.size*(1+.058*land))
  }
  shell(work,{name:'Basalt continents',rows:6,depth:.29,project,shape:drift,paint:shale})
  bodies(group,{name:'Eclipsed heart',detail,uniforms,geometry:new IcosahedronGeometry(1,detail.pick(11,7,3)),pose:sun,paint:eclipse})
  surface(group,{name:'Accretion',detail,uniforms,closed:true,columns:detail.pick(132,82,46),rows:detail.pick(17,11,6),
    shape:fall,paint:plunge,transparent:true,flat:true,blending:AdditiveBlending,order:5})
  const rows=Array.from({length:12},(_,i)=>[[i%3,i*1.63,roll.range(.35,.76),i],[roll.next(),roll.next(),0,0]])
  surface(group,{name:'Belts of stardust',detail,uniforms,copies:copiesOf(rows.length,i=>rows[i]),
    columns:detail.pick(14,9,5),rows:detail.pick(54,34,19),shape:path,paint:dust,
    transparent:true,blending:AdditiveBlending,flat:true,order:6})
  scatter(work,'Orbital debris',[2490,1450,535],spray)
}
