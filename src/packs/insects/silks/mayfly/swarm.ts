import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {light} from '../../cuticle.js'
import {span} from './wings.js'

// The small dancers share the main character's wing outline. Every pair
// of wings samples its own climb, damping and descent, even on a seek.
const motion=`
uniform vec4 uChest;
vec3 dance(inout vec3 p,inout vec3 n,float wing){
  float beat=seat.x+trait.x*uT;
  float t=beat+.174*sin(beat-.313);
  float up=smoothstep(-.57,.571,cos(t));
  float power=.119+.911*up;
  float heading=trait.z+.476*sin(t*.762)+.331*cos(t*.375+seat.x);
  float phase=trait.y*uT+seat.x;
  if(wing>.5)p=vane(p.xy,trait.w,seat.w,phase,power,0.,1.,1.,vec2(0.));
  else if(part>3.5){
    float arc=clamp((-1.37-p.x)*.441,0.,1.);
    p.y+=arc*arc*(.267*sin(7.*uT+seat.x)-.227*up);
    p.z*=1.+arc*(1.-up);
  }
  float nose=.063+.479*up+.079*sin(t*3.1);
  p.xy=spun(nose)*p.xy;n.xy=spun(nose)*n.xy;
  p.xz=spun(heading)*p.xz;n.xz=spun(heading)*n.xz;
  float pulse=.51*bell((uT-uHit-.37-seat.y*.057)*2.77);
  vec3 center=vec3(seat.y+.41*sin(t*.853),2.638+seat.z*sin(t)+pulse,-2.671-.167*seat.z+.41*cos(t));
  center.z-=.83*cos(seat.y*1.72)+.62*uLayout;
  vec2 gap=center.xy-vec2(uDirection*uChest.x,uChest.y);
  float clear=exp(-.47*dot(gap,gap));
  center.y+=clear*.681;
  center.z-=clear*.654;
  float scale=(.209+.046*seat.z)*(.829+.097*cos(seat.x));
  p=center+p*scale;
  p.x*=uDirection;
  return p;
}
`

function silhouette(detail){
  const m=model(detail),sides=detail.pick(6,5,4)
  m.oval(0,[0,0,0],[.301,.21,.186],0,0,sides)
  m.oval(1,[.321,.056,0],[.14,.161,.167],0,0,sides)
  m.line(2,[[-.183,-.029,0],[-.857,-.109,0],[-1.38,.049,0]],u=>.123-.069*u,detail.pick(9,6,3),sides)
  for(const z of [-1,1]){
    for(let i=0;i<3;i++){
      const x=.197-.163*i
      m.line(3,[[x,-.069,.107*z],[x+.444-.296*i,-.192,.243*z],
        [i===0?1.427:.187-.321*i,i===0?-.239:-.617,.236*z]],u=>.032-.019*u,3,3)
    }
  }
  for(const z of [-1,0,1])m.line(4,[[-1.373,.036,.027*z],[-2.477,-.069,.339*z],
    [-3.974,-.058,.584*z]],u=>.027-.013*u,detail.pick(12,7,3),3)
  return m.finish()
}

export function swarm({group,detail,own,roll,uniforms}){
  const characters=Array.from({length:own.count},(_,i)=>{
    const x=(i+.41)/own.count*9.137-4.609
    const heading=Math.abs(x)>.31&&x>0?Math.PI:0
    return [[roll.range(0,6.283),x,roll.range(1.039,1.987),0],
      [roll.range(1.623,2.944),roll.range(32.183,41.952),heading+roll.range(-1.476,1.42),0]]
  })
  const count=detail.pick(own.count,Math.ceil(own.count*.76),Math.ceil(own.count*.471))
  const id=i=>Math.floor(i*own.count/count)
  bodies(group,{name:'Dusk swarm · dancing mayflies with long forelegs',detail,uniforms,side:DoubleSide,
    geometry:silhouette(detail),copies:copiesOf(count,i=>characters[id(i)]),
    pose:frame+span+motion+'void pose(inout vec3 p,inout vec3 n){dance(p,n,0.);}',
    paint:light+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.197,.099,.063),vec3(.939,.644,.241),.26+.37*keyed(h.normal));
  if(h.part>1.5)c+=vec3(.149,.187,.241);
  return vec4(c,.436+.116*h.seat.z);
}
`,transparent:true,order:2})
  surface(group,{name:'Dusk swarm · independently phased sails',detail,uniforms,
    columns:detail.pick(13,9,6),rows:detail.pick(7,5,3),copies:copiesOf(4*count,i=>{
      const [seat,trait]=characters[id(i>>2)]
      return [[seat[0],seat[1],seat[2],(i>>1)%2],[trait[0],trait[1],trait[2],i%2?1:-1]]
    }),transparent:true,order:2,
    shape:frame+span+'const float part=0.;'+motion+`
vec3 surface(vec2 q){
  vec3 p=vec3(q,0.),n=vec3(0.,1.,0.);
  return dance(p,n,1.);
}
`,paint:light+`
vec4 paint(Hit h){
  float edge=ink(h.uv.y,.074);
  float gold=keyed(h.normal);
  vec3 c=mix(vec3(.171,.273,.324),vec3(.971,.831,.474),.287+.626*gold);
  float vein=ink(sin(17.39*h.uv.y+3.46*h.uv.x),.097);
  return vec4(c*(.817+.317*vein),.213+.181*edge+.117*gold);
}
`})
}
