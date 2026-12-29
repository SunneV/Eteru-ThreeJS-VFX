import {AdditiveBlending} from 'three'
import {copiesOf} from '../../../../core/formKit/index.js'
import {sheet} from '../cutKit.js'
import {duel,timing} from './steel.js'

// Sample the actual blade at each instant in its wake. The arc compresses
// in the bind and widens with tip speed through the two changes of lead.
const sweep=duel+`
vec3 surface(vec2 uv){
  float red=seat.x,ago=uv.y*mix(.192,.148,red);
  float q=mix(.036,1.,uv.x);
  return edgeOf(red,q,uT-ago);
}`

const leaveEdge=duel+`
// Keep the red silhouette legible through the recoil, even from an
// oblique camera. Measure in the plane perpendicular to the actual ray.
float clearSteel(Hit h){
  Sword arm=weapon(1.,uT);
  vec3 o=arm.root-h.pos,d=arm.basis[1];
  o-=h.view*dot(o,h.view);d-=h.view*dot(d,h.view);
  float s=clamp(-dot(d,o)/max(.001,dot(d,d)),-.92,3.04);
  float distanceToEdge=length(o+s*d);
  float open=live(answerAt-.09,answerAt-.024,answerAt+.22,answerAt+.41,uT);
  return 1.-.91*open*(1.-smoothstep(.15,.43,distanceToEdge));
}`
const fire=leaveEdge+`
vec4 paint(Hit h){
  float k=h.seat.x,s=h.uv.x,v=h.uv.y;
  float t=uT-v*mix(.192,.148,k);
  float wind=live(.04,.31,.52,.76,t);
  float block=live(.75,1.08,clashAt,unbind,t);
  float recover=live(unbind,1.44,1.6,1.9,t);
  float cut=live(1.69,2.01,2.38,2.81,t);
  float second=live(2.42,2.9,3.01,3.42,t);
  float tumble=live(answerAt,answerAt+.17,2.68,uFloor.w+.09,t);
  float power=.58*wind+block*(.81+.41*k)+.69*recover;
  power+=mix(cut+.43*second,.44*tumble+.51*cut,k);
  float n=strata(vec3(s*16.,v*4.+uT*5.,brush_pattern+k));
  float spark=lattice(vec3(s*77.,v*2.+4.*uT,n*2.7));
  float crest=bell((s-.962+.024*n)*47.);
  float rip=bell(32.*(s-.78+.145*n))+.47*bell(49.*(s-.53+.061*spark));
  float blade=smoothstep(.04,.88,s)*(.46+.66*n+.27*spark);
  float tongue=smoothstep(.085,.29,n-.49*v+.14*spark+.48*crest);
  float hot=live(1.56,1.97,2.65,3.28,uT);
  vec3 cold=mix(vec3(.051,.29,.86),vec3(.67,.07,.009),k);
  vec3 light=mix(mix(vec3(.25,.83,1.52),uBody,hot),vec3(1.,.092,.014),k);
  vec3 c=mix(cold,light,unit(.4+.61*spark));
  c*=blade+.36*rip;
  c+=(uGlow*.86+light*.67)*crest;
  float alpha=unit(power*outAt(.0,1.,v)*(.87*blade+.95*crest+.56*rip)*tongue);
  return vec4(c*(.64+.55*uPower),alpha*mix(clearSteel(h),1.,k));
}`

// The leading foil is drawn with the tip, then separates at impact. Thin
// loose filaments inherit the same curve and tear along its direction.
const cut=duel+`
vec3 surface(vec2 uv){
  float s=uv.x,w=uv.y-.5;
  float pass=mix(1.887,2.48,s);
  float t=min(uT,pass);
  float age=max(uT-max(pass,answerAt),0.);
  float flight=pickUp(age,3.4);
  float fringe=seat.y;
  vec3 base=edgeOf(0.,0.,t);
  vec3 reach=edgeOf(0.,1.,t)-base;
  vec3 direction=normalize(reach);
  float width=(.12+sin(3.14159*s))*(.64+.47*brush_size);
  float widthAt=(w-.13)*width*seat.x;
  vec3 p=base+reach+direction*(widthAt+fringe+flight*(.48+.38*seat.z));
  p.z+=(.24*w+.48*seat.z)*width*(.69+flight);
  p+=orient(vec3(flight*(1.14+.27*s),-1.42*flight*flight,.51*flight));
  p.y=max(.034,p.y);
  return p;
}`
const gilding=leaveEdge+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y;
  float pass=mix(1.887,2.48,s),elapsed=uT-pass;
  float age=max(0.,uT-max(pass,answerAt));
  float n=strata(vec3(s*11.-age*2.1,v*6.,brush_pattern+h.trait.z*11.));
  float l=lattice(vec3(s*64.,v*13.,n*1.46+h.seat.z));
  float ridge=bell((v-.67+.047*n)*31.);
  float wake=bell((v-.65)*4.);
  float ripple=bell((v-.32+.12*n)*23.)*l;
  float thread=bell((v-.47+.082*sin(9.*s+2.*uT))*26.);
  float left=.56*n+.44*l+.49*wake-.26-1.76*age-.13*h.seat.z;
  float life=live(.0,.026,.16,.71,elapsed)*live(.0,.094,.88,1.,s);
  float clear=clearSteel(h)*(1.-.73*bell(length(h.pos-answer)*1.17));
  float opacity=clear*live(.0,.19,.85,1.,v)*life*smoothstep(-.075,.07,left);
  float groove=bell((v-.55-.051*sin(11.*s))*14.);
  vec3 gold=mix(uDeep*.22,uBody*1.21,unit(wake*.63+n*.52-.52*groove));
  vec3 light=uGlow*(ridge*1.61+wake*.33+.43*ripple+.26*pow(l,3.)+.39*thread);
  float crack=bell((n+.29*l-.65)*26.)*wake;
  return vec4((gold+light+uBody*.57*crack)*(.41+.36*uPower),opacity);
}`

// The run of gold travels from the bind toward the point before the
// answering stroke, even when the wrist rolls the blade toward the eye.
const spark=duel+`
vec3 surface(vec2 v){
  float t=v.x;
  float coil=seat.x+9.*t-uT*9.4;
  float charge=live(unbind-.09,1.63,2.01,2.26,uT);
  float r=(.21+.28*seat.y+.094*sin(12.*t+seat.x))*charge;
  float shift=.49*seat.z+.41;
  float w=(v.y-.5)*.084*sin(3.14159*t)*charge;
  vec3 grip=edgeOf(0.,-.07,uT);
  vec3 tip=edgeOf(0.,1.,uT);
  vec3 axis=normalize(tip-grip);
  vec3 x=normalize(cross(axis,vec3(0.,0.,1.))),z=cross(axis,x);
  return mix(grip,tip,t)+(cos(coil)*x+sin(coil)*z)*(r*shift+w);
}`
const charge=timing+`
vec4 paint(Hit h){
  float t=h.uv.x,w=h.uv.y-.5;
  float wave=bell(3.9*(t-(uT-unbind)*1.71+.28*h.seat.y));
  float power=live(unbind-.09,1.63,2.01,2.26,uT);
  vec3 tint=mix(vec3(.24,.76,1.61),uBody,smoothstep(1.47,1.82,uT));
  return vec4(tint+uGlow*wave,power*bell(w*5.)*(.25+.94*wave)*sin(3.14159*t));
}`

export function trails(s){
  const paths=copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])
  const swing=sheet(s,'Wakes behind the steel',[52,28,14],[32,19,10],sweep,fire,
    {copies:paths,blending:AdditiveBlending})
  const {roll,own}=s
  const lines=copiesOf(own.count+4,i=>[
    i?[roll.range(.05,.17),roll.range(-.42,.51),roll.range(-.74,.91),i]:[.98,0,0,i],
    [0,0,roll.next(),0]])
  const crescent=sheet(s,'Gilt arc from the returning edge',[134,73,38],[17,9,5],cut,gilding,{copies:lines})
  const coils=copiesOf(own.count*2,i=>[[i*2.39,roll.next(),roll.next(),0],[0,0,0,0]])
  const sparkles=sheet(s,'The guard takes charge',[62,41,21],[4,2,1],spark,charge,
    {copies:coils,blending:AdditiveBlending})
  return t=>{
    swing.visible=t>.035&&t<3.72
    crescent.visible=t>1.875&&t<3.41
    sparkles.visible=t>1.26&&t<2.26
  }
}
