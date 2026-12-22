import {AdditiveBlending} from 'three'
import {bolts} from './bolt.js'
import {streamed} from './glsl.js'
import {copiesOf,surface} from './parts.js'

// Ways a ribbon can take, v runs from its head to its end. `seat` is
// (spot, moment, span, own number), `trait` four free numbers.
const inward=`
uniform vec4 coil;
float went(vec4 seat){return 1.-ahead(life,seat.y)/seat.z;}
vec3 wayOf(float v){
  float q=clamp(went(seat)*1.3-v*.42,0.,1.),r=coil.x*(.55+.45*trait.y)*pow(1.-q,.75)*size,a=trait.x*6.2832+turn*coil.y*6.2832*q*q*(.7+.6*trait.z);
  vec3 c=spot(seat.x,life),p=c+vec3(cos(a)*r,(trait.w*2.-1.)*coil.z*r+coil.w*r+.25*sin(3.1416*q)*(trait.z-.5),sin(a)*r);
  p+=wander(q*.8*way+trait.x,seat.w*9.)*wild*.2*(1.-q);
  p.y=max(p.y,.06);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){
  float w=went(seat);
  return w<0.||w>1.?0.:smoothstep(0.,.25,w)*smoothstep(1.,.93,w)*smoothstep(.0,.12,w*1.3-v*.42);
}
`
const outward=`
uniform vec4 coil;
float went(vec4 seat){return past(life,seat.y)/seat.z;}
vec3 wayOf(float v){
  float b=clamp(went(seat),0.,1.),q=max(0.,(1.-exp(-3.6*b))*1.03-v*(.34+.3*b)),x0=trait.w*2.-1.;
  vec3 c=spot(seat.x,seat.y),x,z;square(axis,x,z);
  float a=trait.x*6.2832+turn*coil.y*q*(trait.z-.2)*3.;
  vec3 d=normalize((x*cos(a)+z*sin(a))*mix(coil.z,1.,trait.y)+axis*(coil.z>.98?x0:.35+trait.w));
  vec3 p=c+d*q*coil.x*(.5+.5*trait.z)*size+wander(q*.7*way+trait.x,seat.w*9.)*wild*.28*q;
  p.y=max(.06,p.y-coil.w*q*q);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){
  float b=went(seat);
  return b<0.||b>1.?0.:(1.-b)*(1.-b)*smoothstep(0.,.03,b);
}
`
const ways={inward,outward}
// A veil of energy: torn silk with a hot thread. Fire tears more, frost is
// finer, a soft one keeps its edge.
const veil=streamed+`
uniform vec3 deep,body,glow;
uniform float wire;
vec4 paint(Hit h){
  float p=powerOf(h.seat,h.trait,h.uv.y);
  if(p<=.004)discard;
  float v=h.uv.y,x=h.uv.x*2.-1.,id=h.seat.w*7.3+pattern,torn=style<.5?1.15:style<1.5?.8:.6;
  float run=life*cycle,n=strata(vec3(x*.8+id,v*3.2-run*1.7,id)),fine=lattice(vec3(x*4.2+n*2.,v*11.-run*4.5,id+3.));
  float side=abs(x)+torn*(n-.5)+.25*v*v,body1=smoothstep(1.,.3,side),thread=pow(max(0.,1.-abs(2.*fine-1.)),3.);
  // Fire has no hot wire in it: a broad heart that breaks into tongues. The
  // one of frost is wide and faint, wire turns it down for air and mist.
  float fire=1.-smoothstep(.4,.6,style),core=wire*(style>.5&&style<1.5?.7:1.)*exp(-pow((x+.55*(n-.5))*mix(style<1.5?3.4:5.5,2.3,fire),2.))*(1.-.7*v)*mix(1.,.35+.65*smoothstep(.3,.75,fine),fire),left=smoothstep(.12,.5,1.12-v-.55*(1.-n)-.35*(1.-p));
  float heat=clamp(core*.95+thread*.4*body1+.2*(1.-v),0.,1.);
  vec3 col=mix(mix(deep,body,smoothstep(.05,.5,heat)),glow,smoothstep(.5,1.,heat));
  return vec4(col*(.7+1.1*heat),min(1.,(body1*mix(.26,.42,fire)+thread*.5*body1+core*mix(1.,.72,fire))*left*p));
}
`
const girth='float girthOf(float v){return wide*(.35+.65*trait.z)*sin(3.1416*min(1.,.12+.88*pow(max(0.,1.-v),.8)))*size;}\n'

// options: {spot,at,span,count,wide,way,coil,fill}. `way` is 'inward',
// 'outward' or GLSL with `wayOf(v)` and `powerOf(seat,trait,v)`.
// coil for inward: radius, turns, height, lift; for outward: reach, curl,
// how flat (1 = to all sides), fall.
export function ribbons({group,uniforms,detail,at,roll},{name='Ribbons',spot=0,at:when=0,span=.8,count=8,wide=.2,way='inward',coil=[3,.6,.5,0],
  rows=[44,26,14],spread=.02,wire=1,fill,order=5,extra={}}){
  const head='uniform float life,wide;\n'+at,code=ways[way]??way,n=detail.copies(count,3)
  const shape=head+code+girth+`
vec3 surface(vec2 u){
  if(powerOf(seat,trait,0.)<=0.&&powerOf(seat,trait,.5)<=0.)return vec3(0.);
  vec3 p=wayOf(u.y),go=wayOf(min(1.,u.y+.015))-wayOf(max(0.,u.y-.015));
  vec3 side=normalize(cross(go,eyePoint()-p)+vec3(1e-5));
  return p+side*(u.x-.5)*2.*girthOf(u.y);
}
`
  // The paint needs the light along the ribbon and what stands before the way:
  // helpers there get `seat` and `trait` as arguments.
  const lit=code.slice(0,code.indexOf('vec3 wayOf'))+code.slice(code.indexOf('float powerOf'))
  return surface(group,{name,columns:detail.pick(4,2,2),rows:detail.pick(...rows),detail,order,transparent:true,blending:AdditiveBlending,
    uniforms:{...uniforms,wide:{value:wide},coil:{value:coil},wire:{value:wire},...extra},
    copies:copiesOf(n,i=>fill?fill(i,n):[[Array.isArray(spot)?spot[i%spot.length]:spot,(Array.isArray(when)?when[i%when.length]:when)+roll.range(-spread,spread),span*roll.range(.75,1),i+1],
      [(i+roll.range(.1,.9))/n,roll.next(),roll.next(),roll.next()]]),
    shape,paint:head+lit+veil})
}

// Lightning that jumps: each arc lives for a blink at its own moment.
// `way` gives wayOf(v). seat: (a,b,c,size of its kinks), trait: (own number,
// moment, seconds, free).
export function arcs({group,uniforms,detail,at,roll},{name='Arcs',count=10,way,fill,wide=.42,jag=.5,kinkOf,rows=[40,26,14],order=6,extra={}}){
  const head=at+'uniform float life,wide;\n',power=at+`uniform float life;
float powerOf(vec4 seat,vec4 trait,float v){
  float b=past(life,trait.y)/trait.z;
  if(b<0.||b>1.)return 0.;
  // It strikes, drops and comes back once before it dies.
  return 1.5*(exp(-7.*b)+.75*exp(-60.*(b-.45)*(b-.45)))*smoothstep(0.,.02,b)*(1.-b*b)*(1.-.45*v);
}
`
  const girthOf=`
float girthOf(float v){float b=past(life,trait.y)/trait.z;return b<0.||b>1.?0.:wide*(.4+.9*(1.-v))*size;}
`
  return bolts(group,{name,uniforms:{...uniforms,wide:{value:wide},...extra},detail,jag,kinkOf,rows,order,copies:copiesOf(detail.copies(count,3),(i,n)=>fill(i,n,roll)),
    way:head+way+girthOf,power})
}

// Arcs between two places. A link is {from: spot, to:[x,y,z], at, span, lift}.
export function links(kit,list,{name='Arcs',wide=.4,jag=.42,...look}={}){
  const keep=kit.detail.copies(list.length,Math.min(4,list.length)),step=list.length/keep
  return arcs({...kit,detail:{...kit.detail,copies:()=>keep}},{name,wide,jag,...look,kinkOf:'clamp(.42*distance(spot(seat.x,trait.y),seat.yzw),.25,1.7)',way:`
vec3 wayOf(float v){return mix(spot(seat.x,trait.y),seat.yzw,v)+vec3(0.,trait.w*4.*v*(1.-v),0.);}
`,fill:(i,_n,roll)=>{const {from=0,to,at,span=.3,lift=0}=list[Math.floor(i*step)];return [[from,...to],[roll.next(),at,span,lift]]}})
}
