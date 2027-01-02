import {surface} from './parts.js'
import {burning} from './skins.js'

// Tongues of a standing fire. Each one grows out of its root, licks, tears
// off and dies higher up, then starts again. The form says where they stand:
// `root` declares its uniforms and gives `vec3 rootOf(vec4 seat,vec4 trait)`
// and `vec3 riseOf(vec4 seat,vec4 trait)`. Copies: seat x and y are free for
// the form, z the phase, w an id; trait: width, height, whole lives a loop,
// free. `tone` may replace the colour: `vec3 toneOf(float heat,float left,
// float v)`, where left is 0 at the torn rim.
export const riseUp='vec3 riseOf(vec4 seat,vec4 trait){return vec3(0.,1.,0.);}\n'
export const fireTone='vec3 toneOf(float heat,float left,float v){return burning(heat,deep,body,glow);}\n'
export function tongues(group,{name='Flames',root,tone=fireTone,copies,uniforms,detail,order=5,curl=.24,rows=[22,14,8],paint=''}){
  return surface(group,{name,copies,uniforms,detail,columns:detail.pick(5,4,2),rows:detail.pick(...rows),transparent:true,order,
    shape:'uniform float life,wild;\n'+root+`
vec3 surface(vec2 u){
  float v=u.y,id=seat.w,t=fract(life*trait.z+seat.z),grow=smoothstep(0.,.34,t),free=smoothstep(.48,1.,t),tall=trait.y*(.3+.7*grow)*(1.-.4*free);
  vec3 up=riseOf(seat,trait),lick=wander(t*.9+id-v*.55,id*23.)*wild;
  vec3 p=rootOf(seat,trait)+up*(tall*v+trait.y*free*free)+lick*vec3(1.,.4,1.)*trait.y*${curl.toFixed(2)}*v*(.5+v);
  p=mix(p,p+vec3(0.,1.,0.)*trait.y*.25*v*v,step(up.y,.8));
  float wide=trait.x*pow(max(0.,sin(3.1416*pow(.05+.95*v,.6))),1.15)*smoothstep(0.,.14,t)*(1.-smoothstep(.7,1.,t));
  return p+normalize(cross(up,eyePoint()-p)+1e-5)*(u.x-.5)*wide;
}
`,paint:burning+`
uniform float life;
uniform vec3 deep,body,glow;
`+tone+`
vec4 paint(Hit h){
  float v=h.uv.y,id=h.seat.w,t=fract(life*h.trait.z+h.seat.z),x=1.-abs(h.uv.x*2.-1.),free=smoothstep(.48,1.,t);
  vec3 q=vec3(h.uv.x*1.9+id*17.,v*3.1-t*6.,id*5.);
  float n=strata(q+.6*lattice(q*.8+5.)),left=x*1.1+1.1*(n-.5)-.27-.42*v*v-.4*free;
  if(left<=0.)discard;
  vec4 c=vec4(toneOf(clamp(left*1.1+.32*(1.-v)-.28*free+.04,0.,.97),left,v),smoothstep(0.,.24,left)*(1.-.4*v)*smoothstep(0.,.08,v+.04));
  ${paint}
  return c;
}
`})
}

// Fire that streams along a way: drawn in, thrown out, wound round a body.
// `root` declares its uniforms and gives `vec3 wayOf(vec4 seat,vec4 trait,
// float q)`, the way from 0 to 1, and `vec2 spanOf(vec4 seat,vec4 trait)`, the
// places of the tail and the head on it (equal when there is nothing to
// see). Copies: seat w is an id, trait x the width and y the speed of the
// flow in the stream, the rest is free. `tone` as for the tongues.
export function currents(group,{name='Currents',root,tone=fireTone,copies,uniforms,detail,order=5,curl=.2,rows=[34,22,12],columns=[5,4,2]}){
  return surface(group,{name,copies,uniforms,detail,columns:detail.pick(...columns),rows:detail.pick(...rows),transparent:true,order,
    shape:'uniform float life,wild;\n'+root+`
vec3 surface(vec2 u){
  float v=u.y,id=seat.w;vec2 span=spanOf(seat,trait);
  if(span.y-span.x<.004)return vec3(0.,-9.,0.);
  float q=mix(span.x,span.y,v);
  vec3 p=wayOf(seat,trait,q),go=wayOf(seat,trait,min(1.,q+.01))-wayOf(seat,trait,max(0.,q-.01));
  p+=wander(q*5.+life*7.+id,id*23.)*${curl.toFixed(2)}*wild*sin(3.1416*min(1.,q*1.02))*(1.-.6*v);
  float wide=trait.x*pow(max(0.,sin(3.1416*pow(.03+.95*v,1.5))),.8);
  return p+normalize(cross(go+1e-5,eyePoint()-p)+1e-5)*(u.x-.5)*wide;
}
`,paint:burning+`
uniform float life;
uniform vec3 deep,body,glow;
`+tone+`
vec4 paint(Hit h){
  float v=h.uv.y,id=h.seat.w,x=1.-abs(h.uv.x*2.-1.);
  vec3 q=vec3(h.uv.x*1.8+id*17.,v*4.6-life*h.trait.y,id*5.);
  float n=strata(q+.6*lattice(q*.8+5.)),left=x*1.1+1.15*(n-.5)-.3-.5*pow(1.-v,2.);
  if(left<=0.)discard;
  return vec4(toneOf(clamp(left*1.05+.3*v+.02,0.,.97),left,v),smoothstep(0.,.24,left)*(.35+.65*v));
}
`})
}
