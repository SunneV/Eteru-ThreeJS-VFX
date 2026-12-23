import * as T from 'three'

// A tear in the ground: up to three segments [ax, az, bx, bz] with a half
// width, distorted by noise. The same data places bodies along its lips.
const shapes=[
  roll=>{const b=roll.range(-.5,.5);return {wide:.52,lines:[[-1.9,-b*.5,-.6,b],[-.6,b,.7,-b*.6],[.7,-b*.6,1.9,b*.7]]}},
  roll=>{const t=roll.range(0,6.28);return {wide:.46,lines:[0,1,2].map(i=>{const a=t+i*2.09+roll.range(-.3,.3),l=roll.range(1.1,1.8);return [0,0,Math.cos(a)*l,Math.sin(a)*l*.7]})}},
  roll=>{const s=roll.sign(),at=a=>[1.75*Math.cos(a),s*(1.15*Math.sin(a)-.6)];return {wide:.42,lines:[.25,1.13,2.01].map(a=>[...at(a),...at(a+.88)])}},
  roll=>({wide:.98,lines:[[-.55,0,.5,roll.range(-.3,.3)],[.5,0,.62,.1],[-.55,0,-.6,-.12]]})
]
export const TEARS=shapes.length // gash, three arms, crescent, pool
export function tearOf(roll,layout,scale=1,wide=1){
  const tear=shapes[layout](roll)
  return {wide:tear.wide*wide*scale,lines:tear.lines.map(line=>line.map(v=>v*scale))}
}
export const tearUniforms=tear=>({lines:{value:tear.lines.map(l=>new T.Vector4(...l))},gape:{value:tear.wide}})

// A place inside the tear (`out` below 1) or on its lip (`out` near 1).
export function besideTear(roll,{lines,wide},i,out=roll.range(-.45,.45),h=roll.range(.08,.8)){
  const [ax,az,bx,bz]=lines[i%3],long=Math.hypot(bx-ax,bz-az)||1,off=wide*out*(1-.55*h*h)
  return [ax+(bx-ax)*h-(bz-az)/long*off,az+(bz-az)*h+(bx-ax)/long*off]
}
// Negative inside. Needs `noise3`, which the parts already bring.
export const tearField=`
uniform vec4 lines[3];
uniform float gape;
float tearAt(vec2 p,float open){
  float d=9.;
  for(int i=0;i<3;i++){
    vec2 a=lines[i].xy,b=lines[i].zw-a;
    float h=clamp(dot(p-a,b)/max(dot(b,b),.001),0.,1.);
    d=min(d,length(p-a-b*h)-gape*open*(1.-.55*h*h));
  }
  return d+(.34*(strata(vec3(p*2.1,3.))-.5)+.1*(lattice(vec3(p*8.,7.))-.5))*min(1.,gape*2.2);
}
`
