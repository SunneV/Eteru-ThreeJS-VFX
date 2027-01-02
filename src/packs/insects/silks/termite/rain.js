import {NormalBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {dice} from '../../../../core/formKit/recipe.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../cuticle.js'
import {ground} from './motion.js'
import {level,outskirts} from './soil.js'

function blades({group,detail,own,uniforms,recipe}){
  const roll=dice(recipe.seed,392)
  const bases=Array.from({length:own.count},(_,i)=>{
    return [...outskirts(roll,i),roll.range(.176,.489),roll.range(0,6.283)]
  })
  const n=detail.pick(13,8,4)
  const copies=copiesOf(bases.length*n,i=>{
    const row=bases[Math.floor(i/n)]
    return [row,[roll.range(0,6.283),roll.range(.371,1.311),roll.range(.361,1.139),roll.next()]]
  })
  surface(group,{name:'Soil edge · clumps of rain-laden moss',detail,uniforms,copies,
    columns:detail.pick(9,6,4),rows:detail.pick(3,2,1),shape:level+`
vec3 surface(vec2 q){
  float t=q.x,v=q.y*2.-1.,a=trait.x;
  vec2 root=seat.xy+.116*trait.w*unitAt(a);
  float drift=.026*sin(2.739*uT+seat.w)+.031*bell((uT-1.383)*4.241);
  float curl=(.137*t+.124*t*t)*trait.z;
  vec2 spread=spun(a)*vec2(curl,.022*v*sin(t*3.141593));
  vec2 p=root+spread+vec2(drift*t,0.);
  float rise=t*seat.z*trait.y-.039*abs(v)*t;
  return world(p,terrain(root)+rise-.021);
}
`,paint:light+`
vec4 paint(Hit h){
  float t=h.uv.x;
  vec3 c=mix(vec3(.021,.048,.011),vec3(.243,.437,.069),t*h.trait.w);
  c+=vec3(.037,.129,.019)*ink(h.uv.y-.5,.112);
  return vec4(lacquer(h,c,41.)+.086*uGlow*t*backlit(h.normal),1.);
}
`})
}

function beads({group,detail,uniforms,roll,own}){
  const copies=copiesOf(own.count,i=>{
    const a=roll.range(0,6.283)
    const x=roll.range(.713,3.719),z=(i%2?1:-1)*roll.range(.741,2.209)
    return [[x,z,roll.range(.039,.098),a],[i,0,0,0]]
  })
  surface(group,{name:'Water beads · reflected sky and meniscus',detail,uniforms,copies,closed:true,
    columns:detail.pick(13,8,5),rows:detail.pick(9,5,4),
    shape:level+`
vec3 surface(vec2 q){
  float a=q.x*turn,r=q.y*1.871;
  float t=1.+.041*sin(uT*9.671+seat.w)*outAt(.49,1.863,uT);
  vec2 point=seat.xy+unitAt(a)*seat.z*sin(r);
  return world(point,terrain(seat.xy)+.716*t*seat.z*cos(r));
}
`,paint:light+`
vec4 paint(Hit h){
  float rim=fresnel(h.normal,h.view,3.);
  vec3 ray=reflect(-h.view,h.normal);
  vec3 c=mix(vec3(.147,.079,.031),vec3(.126,.219,.251),smoothstep(.0,.36,ray.y));
  c+=uGlow*(gloss(h.normal,h.view,117.)+.29*rim);
  return vec4(c+vec3(.414,.561,.746)*sky(h.normal,h.view),.767);
}
`,transparent:true,order:4})
}

export function rain(s){
  const {group,detail,uniforms,roll,loose}=s
  blades(s)
  beads(s)
  const copies=copiesOf(loose(101,16),i=>{
    const a=roll.range(0,6.283),r=roll.range(.283,.889)
    const x=4.931*r*Math.cos(a),z=3.128*r*Math.sin(a)
    return [[x,ground(x,z),z,roll.range(.168,1.163)],
      [roll.range(-1,1),roll.range(0,1.179),roll.range(-1,1),roll.next()]]
  })
  motes(group,{name:'Last rain · drops breaking on clay',uniforms,detail,copies,
    blending:NormalBlending,stretch:3.71,fit:true,order:6,
    mote:frame+`
vec4 mote(float clock){
  float t=clock*uDuration-seat.w;
  vec3 p=seat.xyz;
  p.y+=t<.0?-11.132*t:t*(.71+trait.y)-6.871*t*t;
  p.xz+=t<.0?vec2(1.271*t,.469*t):trait.xz*t;
  p.x*=uDirection;
  float size=(.013+.018*trait.w)*smoothstep(.0,.027,p.y-seat.y+.009)*outAt(.971,1.457,uT);
  return vec4(p,size);
}
`,speck:frame+`
vec4 speck(vec2 f,float speed){
  return vec4(mix(vec3(.079,.217,.289),uGlow,.58*bell(length(f+vec2(.31)))),.713*outAt(.337,1.,length(f)));
}
`})
}
