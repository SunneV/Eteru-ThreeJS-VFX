import {streamed} from './glsl.js'

// Plumage of fire on the arm of `wings.js`: every feather is a tongue of flame
// on a white-hot quill. Wings of Fire and the phoenix wear it.
// Full plumes, narrow blades, ragged flames: how many feathers, how long, how
// wide, how pointed, how much the fire eats of them.
export const vanes=[
  {many:10,long:1,wide:1,point:.72,torn:.8},
  {many:14,long:1.2,wide:.74,point:.52,torn:.62},
  {many:8,long:1.06,wide:1.5,point:.9,torn:1.25}
]
// Rows from the back to the front: share of the arm, length, width, lift.
const rows=[
  {from:.58,to:1,long:1.72,wide:.3,lift:0,many:.9},
  {from:.03,to:.62,long:1.16,wide:.32,lift:.03,many:1.1},
  {from:.02,to:.98,long:.72,wide:.25,lift:.07,many:1.6},
  {from:.02,to:.97,long:.4,wide:.2,lift:.105,many:1.7}
]
// Copies for `surface`: seat is (side, place on the arm, pair, lift of the
// row), trait (dice, length, width, 1 for the long outer row).
export function plumage({roll,shape,size,count},level,slim=1){
  const vane=vanes[shape],out=[],long=.84*size*slim
  for(let w=count-1;w>=0;w--)for(const row of rows)for(const side of [-1,1]){
    const n=Math.max(4,Math.round(vane.many*row.many*(level>1?.55:1)))
    // The outer feathers lie below the inner ones.
    for(let i=n-1;i>=0;i--){
      const s=row.from+(row.to-row.from)*(i+.5+roll.range(-.14,.14))/n
      const tip=row===rows[0]?1-.24*Math.max(0,(s-.8)/.2)**2:.76+.44*s
      out.push([[side,s,w,row.lift],[roll.next(),long*row.long*vane.long*tip*roll.range(.88,1.12),long**.6*size*row.wide*vane.wide*(level>1?1.6:1)*roll.range(.85,1.15),row===rows[0]?1:0]])
    }
  }
  return out
}
// `vec3 plume(vec2 u)`: one feather. The form gives in `pose`, after wingArm,
//   vec4 wingOf(float k,float t)   lift, spread, scale, strength of the beat
//   float lagOf(float k)           how much later a pair follows
//   vec2 foldOf(float k,float t)   how far its feathers are laid together (0
//                                  to 1) and the direction they then share
// `pace` is how many turns of the shimmer fit into the take.
export const plumeOf=pose=>pose+`
uniform float point,pace;
vec3 plume(vec2 u){
  float side=seat.x,s=seat.y,id=trait.x,v=u.y,late=lagOf(seat.z);
  vec4 w=wingOf(seat.z,life);
  vec2 fold=foldOf(seat.z,life);
  float lift=w.x,spread=w.y*w.z,beat=w.w,tall=trait.y*w.z;
  vec3 root=armAt(s,lift,spread,late,beat,side);
  // The tip follows its quill a moment later, the flame at its end later still.
  float a=mix(mix(layAt(s,lift,late,beat),layAt(s,lift,late+.045,beat),v),fold.y,fold.x)+.07*wander(life*pace+id,id*7.).x*lively;
  vec2 way=vec2(cos(a),sin(a)),across=vec2(-way.y,way.x);
  float vane=pow(max(0.,sin(3.1416*pow(v*.95+.03,point))),.6);
  float x=(u.x-.5)*trait.z*w.z*(.1+.9*vane)*(u.x<.5?.8:1.2);
  vec3 lick=wander(life*3.*pace-v*.7+id*3.,id*31.)*lively*v*v*tall;
  float curl=(.2+.55*beatAt(life-late-.04).z*beat)*v*v*tall;
  vec3 p=root+vec3(way*v*tall+across*(x+.18*tall*v*v*.5+.13*lick.x),seat.w+.02*id);
  // Heat bends the ends upwards.
  p.y+=.2*v*v*v*tall+.06*lick.y;
  p.z+=curl*.5+.1*lick.z-.6*abs(x)*abs(x)/max(.05,trait.z)-seat.z*.14;
  p.x*=side;
  return p;
}
`
// `vec4 quilled(Hit h,float burnt)`: the fire of a feather, `burnt` eats it
// from its edges. `code` gives lagOf.
export const featherFire=code=>streamed+code+`
uniform float life,torn,pattern,pace;
uniform vec3 deep,body,glow;
uniform vec3 strokes[3];
// Heat that a stroke drives from the shoulder out to the tips.
float flushAt(float s,float t){
  float sum=0.;
  for(int i=0;i<3;i++){float u=fract(t-strokes[i].x)/strokes[i].y-.55-.75*s;sum+=strokes[i].z*smoothstep(-.12,0.,u)*exp(-3.6*max(0.,u))*step(u,4.);}
  return sum;
}
vec4 quilled(Hit h,float burnt){
  float v=h.uv.y,x=h.uv.x*2.-.88,ax=abs(x),id=h.trait.x*47.,s=h.seat.y,tall=h.trait.y;
  float n=streamed(vec3(x*1.1+id,v*2.1*tall,id*.3+pattern),vec3(0.,2.6,0.),life*7.*pace+h.trait.x);
  float fine=lattice(vec3(x*5.+n*3.,v*7.*tall+n*2.,id+pattern));
  float flush=min(1.4,flushAt(s*.8+.35*v,life-lagOf(h.seat.z)));
  // Barbs of fire run obliquely off the quill.
  float barb=.5+.5*sin((v*tall*9.-ax*2.6+n*2.6+.5*fine)*6.2832),edge=1.-abs(h.uv.x*2.-1.);
  float left=.95*edge+1.25*(1.-v)+torn*(1.7*(n-.5)+.5*(fine-.5))-.52-.22*v+.25*flush-burnt;
  if(left<=0.)discard;
  float quill=smoothstep(.1*(1.-v)+.02,0.,ax)*(1.-.75*v);
  float heat=.2+.2*(1.-v)+.44*quill+.17*(barb-.5)*(1.-.5*v)+.85*(n-.5)+.12*edge+.3*flush*(1.-.3*v)+.6*min(1.,burnt)*smoothstep(.5,0.,left);
  // The row above lies in front: its shadow keeps the feathers apart.
  float shade=mix(.16,1.,smoothstep(.04,.5,v+.2*h.trait.w))*mix(.35,1.,smoothstep(0.,.36,edge));
  heat=clamp(heat,0.,1.05)*mix(.8,1.,shade);
  vec3 col=mix(deep*.2,deep*.85,smoothstep(.1,.36,heat));
  col=mix(col,body,smoothstep(.32,.64,heat));
  col=mix(col,glow*1.25,smoothstep(.62,1.,heat));
  return vec4(col*shade*(1.+.25*flush),smoothstep(0.,.34,left)*(1.-.45*v*v));
}
`
