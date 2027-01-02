import {NormalBlending} from 'three'
import {copiesOf,motes,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {ripple} from './mirror.js'

const sheet=frame+ripple+`
uniform vec4 uChest;
vec3 surface(vec2 q){
  vec2 p=(q*2.-1.)*basin;
  float wind=lattice(vec3(p*2.83+uT*vec2(.121,-.089),uT*.427+uPattern));
  float h=.008*sin(13.9*p.x-9.78*p.y+uT*1.83+wind*4.82);
  h+=.007*cos(6.31*p.x+9.36*p.y-uT*2.97+wind*2.71);
  float near=outAt(1.,2.94,uChest.y);
  float d=length(p-uChest.xz);
  h+=near*(.014*sin(21.*d-11.*uT)*bell((d-.77)*2.1)-.027*bell(d*1.329));
  return vec3(p.x,water+h+.044*wake(p),p.y);
}
`
const gloss=frame+ripple+`
uniform vec4 uChest;
vec4 paint(Hit h){
  vec2 p=h.pos.xz;
  float r=shore(p);
  if(r>1.)discard;
  float streak=lattice(vec3(p*vec2(.913,1.883),.213*uT+uPattern));
  float fine=lattice(vec3(p*vec2(6.77,14.61),.763*uT+uPattern));
  vec3 facets=normalize(h.normal+vec3(.143*(fine-.5),0.,.157*(streak-.5)+.091*(fine-.5)));
  vec3 ray=reflect(-h.view,facets);
  float sky=fresnel(facets,h.view,2.1);
  float glimmer=pow(max(0.,dot(ray,normalize(vec3(.33*uDirection,.416,-.827)))),119.);
  float fractal=pow(.5+.5*cos(31.3*streak+2.127*fine+5.183*h.normal.z),13.);
  float edge=smoothstep(.71,.99,r+.098*(streak-.417));
  float flash=gloss(facets,h.view,119.)+.181*gloss(facets,h.view,21.);
  float rings=wake(p);
  vec3 rayBlue=mix(vec3(.004,.024,.049),vec3(.023,.124,.171),.57*streak+.38*fine);
  vec3 color=rayBlue+sky*vec3(.072,.129,.211);
  color+=vec3(.036,.122,.163)*(.24*fractal+.981*flash);
  color+=vec3(.81,.496,.219)*glimmer*(.247+.558*fine+.421*fractal);
  float crest=smoothstep(.089,.841,rings)*(.517+.511*fine);
  float trough=smoothstep(.116,.694,-rings);
  color*=1.-.463*trough;
  color+=(crest+.107*trough)*mix(vec3(.119,.459,.694),uGlow,.53*fine);
  color+=vec3(.22,.534,.67)*crest*fractal;
  float shine=.613+.073*streak+.276*crest;
  return vec4(color,shine*(1.-edge)*outAt(.91,1.,r));
}
`

export function pond({group,detail,roll,loose,uniforms}){
  surface(group,{name:'Dusk pond · two propagating capillary crests',detail,uniforms,transparent:true,
    columns:detail.pick(157,93,42),rows:detail.pick(112,67,31),shape:sheet,paint:gloss,order:4})
  const copies=copiesOf(loose(36,9),i=>[[roll.range(0,6.283),roll.range(.021,.116),roll.next(),i%2],
    [roll.range(.341,1.143),roll.next(),roll.next(),0]])
  motes(group,{name:'Meniscus · beads released by the middle filament',detail,uniforms,copies,
    blending:NormalBlending,stretch:.93,fit:true,order:6,
    mote:frame+ripple+`
vec4 mote(float clock){
  float t=max(.0,clock*uDuration-uHit-contactTime*seat.w-seat.y);
  vec2 tow=uTrace.zw-uTrace.xy;
  vec2 q=mix(uTrace.xy,uTrace.zw,seat.w)+t*(trait.x*unitAt(seat.x)+tow*(.39+.73*seat.w));
  float up=t*(.534+trait.y*1.144+.526*uPower)-3.157*t*t;
  float size=(.012+.016*trait.z)*smoothstep(.0,.018,up);
  return vec4(q.x,water+up,q.y,size);
}
`,speck:frame+`
vec4 speck(vec2 f,float speed){
  float glow=bell(length(f+vec2(.279,.33))*2.549);
  return vec4(mix(vec3(.083,.471,.66),uGlow,glow),outAt(.671,1.,length(f)));
}
`})
}
