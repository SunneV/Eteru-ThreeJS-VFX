import {COLUMNS,J,ROWS} from './flight.js'

// How a renderer puts its wing on a flight. Keep the resting shape as it is and
// carry its points, in the vertex shader:
//
//   uniforms: {...,...flight.uniforms}        // from wingFlight() in index.js
//   vertex:   wingCarry()+`... p=wingCarry(p,shoulder,side,reach,t);`
//
//   p         a point of the resting wing, x to the side, y up, z to the front
//   shoulder  where that wing hangs, with its x on the same side as p
//   side      -1 left, 1 right. Between them it turns less: a feather in the
//             middle of a fan belongs to neither wing
//   reach     from the shoulder to the tip, in the units of p
//   t         seconds of the flight. Feathers further back come a little later:
//             t-.04*back. Moments before 0 are the closed wing.
//
//   wingCarry(p,shoulder,side,reach,s,v,t) for one that knows its feathers: s is
//             the place on the arm, v runs from the quill (0) to the tip (1).
//             The short form reads s from the distance and v from the angle. Give
//             them where feathers bow far out: a bow reaches the end of the arm
//             too soon and what lies beyond it stays behind in one stiff piece.
//   wingLoad(side,s,t)    air under one place of the wing: 1 in a hard stroke,
//             a little below 0 on the way up. Spread or bend feathers with it.
//   wingFlush(s,t)        0 to about 1.3: heat that a stroke drives from the
//             shoulder (s 0) out to the tips (s 1) and that cools behind.
//   wingBody(t)           height as a share of reach, lean, push of the air, tilt
//   wingLife(t)           opened 0 to 1, gone 0 to 1, speed up, arm up 1 or down -1
//   wingHold(p,shoulder,reach,t)   only the body: for what hangs on the chest
//   wingShed(p,shoulder,side,reach,t,age)   a mote that let go of the resting
//             point p `age` seconds before t: it keeps the speed of the feather
//             it left and the air stops it. Without that speed dust hangs on
//             the wing like paint. It takes s and v after reach as well.
//
// Another `name` gives a second flight in one shader: wingCarry('late') writes
// lateCarry(), lateMap and so on. `fine` false reads the map once, not four
// times: cheap and good enough where a wing is small or far.
const number=x=>x.toFixed(4),row=n=>number((n+.5)/ROWS)
export const wingCarry=(name='wing',fine=true)=>`
uniform sampler2D ${name}Map;
uniform vec4 ${name}Take;
vec4 ${name}Row(float line,float t){
  float x=${name}Take.y>.5?t/${name}Take.x*${COLUMNS}.:clamp(t/${name}Take.x,0.,1.)*${COLUMNS-1}.,i=floor(x),u=x-i;
  ${fine?`vec4 a=textureLod(${name}Map,vec2((i-.5)/${COLUMNS}.,line),0.),b=textureLod(${name}Map,vec2((i+.5)/${COLUMNS}.,line),0.);
  vec4 c=textureLod(${name}Map,vec2((i+1.5)/${COLUMNS}.,line),0.),d=textureLod(${name}Map,vec2((i+2.5)/${COLUMNS}.,line),0.);
  return .5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);`:
  `return textureLod(${name}Map,vec2((x+.5)/${COLUMNS}.,line),0.);`}
}
vec4 ${name}At(float side,float s,float v,float t){
  float line=(side<0.?0.:${2*J}.)+clamp(s*${J}.-1.,0.,${J-1}.)+.5;
  return mix(${name}Row(line/${ROWS}.,t),${name}Row((line+${J}.)/${ROWS}.,t),v);
}
vec4 ${name}Body(float t){return ${name}Row(${row(4*J)},t);}
vec4 ${name}Life(float t){return ${name}Row(${row(4*J+1)},t);}
float ${name}Load(float side,float s,float t){return ${name}At(side,s,.45,t).w;}
float ${name}Flush(float s,float t){
  float late=t-.17*s;
  return max(0.,max(${name}Body(late).z,.62*${name}Body(late-.10).z));
}
vec3 ${name}Hold(vec3 p,vec3 shoulder,float reach,float t){
  vec4 b=${name}Body(t);
  vec3 q=p-shoulder;
  q.yz+=b.y*vec2(-q.z,q.y);
  q.xy+=b.w*vec2(-q.y,q.x);
  return shoulder+q+vec3(0.,b.x*reach,0.);
}
vec3 ${name}Carry(vec3 p,vec3 shoulder,float side,float reach,float s,float v,float t){
  vec4 w=${name}At(side,s,v,t);
  vec3 q=p-shoulder;
  float a=w.x*side,l=length(q.xy);
  q.xy=(1.+w.z)*vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
  q.z+=w.y*l;
  return ${name}Hold(shoulder+q,shoulder,reach,t);
}
vec2 ${name}Place(vec3 p,vec3 shoulder,float side,float reach){
  vec2 q=p.xy-shoulder.xy;
  return vec2(min(1.,length(q)/reach),clamp((${name}Take.z-atan(q.y,q.x*(side<0.?-1.:1.)+1e-5))/${name}Take.w,0.,1.));
}
vec3 ${name}Carry(vec3 p,vec3 shoulder,float side,float reach,float t){
  vec2 a=${name}Place(p,shoulder,side,reach);
  return ${name}Carry(p,shoulder,side,reach,a.x,a.y,t);
}
vec3 ${name}Shed(vec3 p,vec3 shoulder,float side,float reach,float s,float v,float t,float age){
  vec3 at=${name}Carry(p,shoulder,side,reach,s,v,t-age),was=${name}Carry(p,shoulder,side,reach,s,v,t-age-.04);
  return at+(at-was)*7.*(1.-exp(-3.4*age));
}
vec3 ${name}Shed(vec3 p,vec3 shoulder,float side,float reach,float t,float age){
  vec2 a=${name}Place(p,shoulder,side,reach);
  return ${name}Shed(p,shoulder,side,reach,a.x,a.y,t,age);
}
`
