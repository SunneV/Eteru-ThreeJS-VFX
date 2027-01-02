import {copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {shade} from '../../contact.js'
import {bones} from './hinges.js'
import {mound,soil} from './score.js'

export const level=frame+`
float terrain(vec2 p){
  return ${soil}+.009*sin(2.81*p.x+.52*p.y)+.011*cos(p.y*4.037-.41*p.x);
}
vec3 world(vec2 p,float y){return vec3(p.x*uDirection,y,p.y);}
`
const mud=light+shade+bones+`
uniform vec4 uMale;
uniform vec3 uRearPads[6];
float shadow(vec3 p){
  float fall=shadowAt(p);
  vec2 q=(p.xz-uMale.xz)*vec2(1.34,2.978);
  float near=.459*exp(-dot(q,q));
  for(int j=0;j<6;j++){
    vec3 e=uRearPads[j]-p;
    near+=.617*max(.0,1.-83.*dot(e,e));
  }
  for(int i=0;i<4;i++){
    vec2 a=p.xz*vec2(uDirection,1.)-uBase[i].xz;
    vec2 b=uSpar[i].xz*uSpar[i].w;
    float t=clamp(dot(a,b)/max(.036,dot(b,b)),0.,1.);
    float d=length(a-b*t);
    float y=uBase[i].y+uSpar[i].y*uSpar[i].w*t;
    float opacity=outAt(.0,1.26,y-p.y);
    float width=.069+.194*sin(3.07*t);
    near+=.453*opacity*outAt(.0,width+.057,d);
  }
  return fall*(1.-min(.842,near));
}
vec4 paint(Hit h){
  vec3 p=h.pos;
  float grain=lattice(38.*p+uPattern);
  float layer=strata(1.846*p+uPattern);
  float wet=smoothstep(.513,.706,layer+.031*grain);
  float clay=lattice(6.316*p+uPattern);
  vec2 cells=plates(p*1.737+vec3(.116*clay));
  float split=1.-smoothstep(.0,.049,cells.y-cells.x);
  float grit=ink(grain-.676,.024);
  vec3 c=mix(vec3(.021,.013,.012),vec3(.136,.067,.041),.562*layer+.339*clay+.121*grain);
  c*=.678+.323*grain+.081*grit-.539*split*(1.-wet)-.28*wet;
  float facing=keyed(h.normal);
  vec3 reflected=vec3(.021,.078,.115)*(.09+.387*wet)*(.78+.369*grain);
  vec3 result=c*(.384+.818*facing)+reflected;
  result+=vec3(.194,.337,.451)*wet*(.321*sky(h.normal,h.view)+.423*gloss(h.normal,h.view,71.));
  return vec4(result*shadow(p),1.);
}
`
function bank({group,detail,uniforms}){
  surface(group,{name:'Rain-dark earth · fissures, wet clay and footprints',detail,uniforms,closed:true,
    columns:detail.pick(157,93,43),rows:detail.pick(77,46,22),paint:mud,
    shape:level+`
vec3 surface(vec2 q){
  float t=q.y,a=q.x*turn,r=min(1.,t/.933);
  float bump=.041*sin(a*7.+uPattern)+.023*sin(a*13.-.631);
  vec2 p=unitAt(a)*vec2(5.956,4.168)*r*(1.+bump);
  float rise=.191*smoothstep(.713,.877,r)*(lattice(vec3(3.41*p,uPattern))-.391);
  rise*=smoothstep(.541,.951,abs(p.y));
  float y=terrain(p)+rise-.359*smoothstep(.913,1.,t);
  return world(p,y);
}
`})
}

function tower({group,detail,uniforms}){
  surface(group,{name:'Swarm tube · eroded rim and open throat',detail,uniforms,closed:true,
    columns:detail.pick(93,56,28),rows:detail.pick(43,27,17),paint:mud,
    shape:level+`
vec3 surface(vec2 q){
  float t=q.y,a=q.x*turn;
  float high=min(1.,t/.624),low=smoothstep(.842,1.,t);
  float rim=smoothstep(.624,.844,t);
  float radius=.939-.231*high-.487*rim;
  float lip=sin(11.*a+uPattern)*.019+.013*sin(23.*a);
  float grain=lattice(vec3(unitAt(a)*13.,t*7.31+uPattern));
  radius+=lip+.13*(grain-.54)*(1.-rim);
  vec2 center=vec2(${mound[0]},${mound[2]});
  center.x-=.21*(1.-high);
  vec2 xz=center+radius*unitAt(a);
  float y=mix(.218,${mound[1]},high)-.813*low;
  y+=.041*(grain-.5)+.043*lip;
  return world(xz,y);
}
`})
}

// Keep the walking lane and the landing zone of the four membranes clear.
// Four banks of damp gravel border the action, with a gap at the tube.
export function outskirts(roll,i){
  switch(i%4){
    case 0:return [roll.range(1.746,4.52),roll.range(.914,2.218)]
    case 1:return [roll.range(1.793,4.316),roll.range(-2.346,-.917)]
    case 2:return [roll.range(-3.913,-2.511),roll.range(1.631,2.487)]
    default:return [roll.range(-1.741,1.614),roll.range(-3.693,-3.39)]
  }
}

function stones({group,detail,uniforms,own,roll}){
  const copies=copiesOf(own.count*2,i=>{
    const a=roll.range(0,6.283),[x,z]=outskirts(roll,i)
    const size=roll.range(.063,.209)
    return [[x,z,size,a],[roll.range(.776,1.636),roll.range(.519,1.281),roll.next(),i]]
  })
  surface(group,{name:'Rounded wet gravel · yellow quartz and ironstone',detail,uniforms,copies,closed:true,
    columns:detail.pick(13,9,5),rows:detail.pick(9,6,4),
    shape:level+`
vec3 surface(vec2 q){
  float t=q.y*3.141593,a=q.x*turn;
  float bump=1.+.117*sin(4.*a+trait.w)+.113*cos(7.*t+seat.w);
  vec2 oval=unitAt(a)*seat.z*vec2(trait.x,1.)*sin(t)*bump;
  vec2 p=seat.xy+spun(seat.w)*oval;
  return world(p,terrain(seat.xy)+.019+cos(t)*seat.z*trait.y*bump);
}
`,paint:light+`
vec4 paint(Hit h){
  float dust=lattice(h.pos*vec3(73.,29.,81.)+uPattern);
  vec3 c=mix(vec3(.071,.034,.013),vec3(.306,.234,.156),h.trait.z);
  return vec4(lacquer(h,c*(.636+.524*dust),77.),1.);
}
`})
}

export function soilBank(s){
  bank(s)
  tower(s)
  stones(s)
}
