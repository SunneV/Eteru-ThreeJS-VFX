import {copiesOf,surface} from './parts.js'

// Small moths that rise from the wings of a big one: some are thrown off by its
// hardest flap, the rest are what it falls apart into. Each has two wings that
// flap in bouts of their own and a crooked way of its own.
// seat: side and row of the big wing, place across and out on it. trait: dice,
// 0 thrown off or 1 at the end, half of its span, which of its two wings.
const shape=place=>`
vec3 wayOf(float t,float from,float id,float late){
  float age=max(0.,t-from),k=seat.y,side=seat.x;
  vec3 rest=${place},p=borne(rest,k,side,seat.w,seat.w,min(t,from)),was=borne(rest,k,side,seat.w,seat.w,min(t,from)-.05);
  // It keeps the push of the wing for a moment, then it climbs in crooked turns.
  p+=(p-was)*5.*(1.-exp(-3.*age))+vec3(side*(.55+.8*fract(id*1.7)),.70+.75*fract(id*2.3),.5*(fract(id*3.9)-.2))*mix(.72,1.25,late)*age;
  return p+(wander(age*.55+id,id*3.)*1.5+wander(age*1.7+id,id*7.)*.30)*smoothstep(0.,.8,age);
}
vec3 surface(vec2 u){
  float id=trait.x*31.,late=step(.5,trait.y),from=late>.5?leaves+(.10+.50*fract(id*.77))*fades*.7:hit+.04+.22*fract(id*.77),age=second-from;
  if(looped>.5){from=hit+.04+.22*fract(id*.77);age=second-from;}
  float stays=late>.5?9.:1.7+1.1*fract(id*5.3),there=smoothstep(0.,.22,age)*(1.-smoothstep(stays-.5,stays,age))*(looped>.5?1.:1.-smoothstep(cycle-.42,cycle-.06,second));
  if(there<=0.)return vec3(0.);
  vec3 c=wayOf(second,from,id,late),go=normalize(wayOf(second+.05,from,id,late)-c+vec3(0.,.02,0.));
  // Its back is turned to the eye, a little to the side it banks to.
  vec3 back=normalize(vec3(.7*sin(id*4.+age*1.3),.25+.4*cos(id*2.),1.)),across=normalize(cross(go,back));back=cross(across,go);
  float beat=6.2832*((6.5+3.*fract(id*1.3))*age+id),bout=smoothstep(-.35,.25,sin(age*(2.6+fract(id))+id)),fold=mix(.32+.10*sin(age*5.+id),.50+.95*sin(beat-.35*u.y),bout);
  float b=mix(1.15,-1.45,u.x),rim=max(1.06*exp(-pow((b-.52)*1.75,2.)),.80*exp(-pow((b+.72)*1.65,2.)))+.05*cos(b*22.),r=trait.z*rim*u.y*there;
  float x=(.05*trait.z+cos(b)*r)*trait.w;
  return c+across*x*cos(fold)+back*abs(x)*sin(fold)+go*sin(b)*r;
}
`
const paint=`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float v=h.uv.y,b=mix(1.15,-1.45,h.uv.x),vein=smoothstep(.16,.0,abs(fract(h.uv.x*7.)-.5)),lit=keyed(h.normal)*.6+.4;
  float moon=smoothstep(.17,.12,length(vec2((b-(b>-.1?.52:-.72))*.62,v-.60)));
  vec3 col=mix(mix(deep*2.4,body*.75,smoothstep(.1,.6,v)),mix(glow,vec3(.8,.9,1.),.4)*.95,smoothstep(.70,.92,v));
  return vec4(col*lit*(.8+.5*vein)+mix(glow,vec3(1.),.5)*moon*1.5+glow*.35*fresnel(h.normal,h.view,2.),1.);
}
`
// `place`: GLSL for the resting point of the big wing that seat names. `many`:
// how many the flap throws off and how many it falls apart into.
export function flutters(group,w,{place,wings=[0,1,2],many=[14,30],size=[.15,.32],uniforms={},code=''}){
  const {roll}=w.form,{detail}=w,[first,last]=w.loop?[many[0]+8,0]:many,share=detail.copies(first+last,8)/(first+last),moths=[]
  for(let i=0;i<first+last;i++){
    const moth=[[roll.sign(),roll.pick(wings),roll.range(.15,.85),roll.range(.35,.95)],[roll.next(),i<first?0:1,roll.range(...size)]]
    if((i*share)%1<share)moths.push(moth)
  }
  return surface(group,{name:'Small moths',columns:detail.pick(12,8,6),rows:detail.pick(4,3,2),uniforms:{...w.uniforms,...uniforms},detail,shape:w.sheets+'uniform float hit;\n'+code+shape(place),paint,
    copies:copiesOf(moths.length*2,i=>{const [seat,trait]=moths[i>>1];return [seat,[...trait,i%2?1:-1]]})})
}
