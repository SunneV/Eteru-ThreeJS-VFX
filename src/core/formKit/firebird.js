import {streamed} from './glsl.js'

// Rows from the back to the front: share of the arm, length, width, lift.
const rows=[
  {from:.46,to:1,long:1.9,wide:.36,lift:0,many:1.15},
  {from:.03,to:.6,long:1.5,wide:.4,lift:.028,many:1.15},
  {from:.02,to:1,long:1.08,wide:.34,lift:.055,many:1.5},
  {from:.02,to:.98,long:.68,wide:.28,lift:.085,many:1.7},
  {from:.02,to:.97,long:.37,wide:.21,lift:.115,many:1.9}
]
// Copies for `surface`: seat is (side, place on the arm, pair, lift of the
// row), trait (dice, length, width, 1 for the long outer row). `slims`: how
// long the feathers of each pair are. The first pair is the richest.
export function richPlumage({roll,vane,size,count},level,slims){
  const out=[]
  for(let w=0;w<count;w++)for(const row of rows)for(const side of [-1,1]){
    const n=Math.max(4,Math.round(vane.many*row.many*(w?.62:1)*[1,.72,.45][level])),long=.84*size*slims[w]
    // The outer feathers lie below the inner ones.
    for(let i=n-1;i>=0;i--){
      const s=row.from+(row.to-row.from)*(i+.5+roll.range(-.14,.14))/n
      const tip=row===rows[0]?1-.2*Math.max(0,(s-.8)/.2)**2:.8+.4*s
      out.push([[side,s,w,row.lift],[roll.next(),long*row.long*vane.long*tip*roll.range(.9,1.1),long**.6*size*row.wide*vane.wide*[1,1.35,2][level]*roll.range(.88,1.12),row===rows[0]?1:0]])
    }
  }
  return out
}
// `vec3 plume(vec2 u)`: one feather on the wings of `birdPath.js`. The form
// gives in `pose`, after that,
//   float grownAt(vec4 seat,float id)   0 not there yet, 1 full grown, may
//                                       swing past it
// A young feather is short and narrow and lies along the arm like a petal in
// its bud; it unfolds while it grows.
export const richPlume=pose=>pose+`
uniform float point,pace,second;
// From the arm to the line of the tips. The quill is ahead of the air, the
// end of the feather comes after it.
vec3 reachAt(float k,float side,float s,float T){return normalize(wingAt(1.,k,side,s,T).xyz-wingAt(0.,k,side,s,T).xyz+vec3(1e-4,0.,0.));}
vec3 plume(vec2 u){
  float side=seat.x,s=seat.y,id=trait.x,v=u.y,T=life*second,g=grownAt(seat,id);
  vec4 root=wingAt(0.,seat.z,side,s,T);
  float tall=trait.y*root.w*(.25+.75*g),press=wingAt(1.,seat.z,side,s,T-.12*v).w;
  vec3 way=normalize(mix(reachAt(seat.z,side,s,T+.05),reachAt(seat.z,side,s,T-.07-.08*id),v));
  float a=.06*wander(life*pace+id,id*7.).x*lively-(1.-g)*(1.15-.5*s);
  way.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*way.xy;
  vec3 across=normalize(cross(vec3(0.,0.,1.),way)+vec3(0.,1e-3,0.)),up=cross(way,across);
  float vane=pow(max(0.,sin(3.1416*pow(v*.95+.03,point))),.52);
  float x=(u.x-.5)*trait.z*root.w*(.3+.7*g)*(.1+.9*vane)*(u.x<.5?.8:1.2);
  vec3 lick=wander(life*3.*pace-v*.7+id*3.,id*31.)*lively*v*v*tall;
  vec3 p=root.xyz+way*v*tall+across*(x+.08*tall*v*v+.10*lick.x)+up*((seat.w+.02*id)*root.w+(.08+.25*press+.55*(1.-g))*v*v*tall+.1*lick.z-.75*x*x/max(.05,trait.z*root.w)+seat.z*.3);
  p.y+=.05*lick.y;
  p.x*=side;
  return p;
}
`
// `vec4 richly(Hit h,float burnt,float born)`: a feather with flesh on it, dark
// and full between a hot quill and a bright rim. `born` runs from 0 to 1 while
// a front of golden lace draws it from the quill to the tip, `burnt` eats it.
export const richFire=(code,beats=4)=>streamed+code+`
uniform float life,torn,pattern,pace;
uniform vec3 deep,body,glow;
uniform vec3 strokes[${beats}];
// Heat that a stroke drives from the shoulder out to the tips.
float flushAt(float s,float t){
  float sum=0.;
  for(int i=0;i<${beats};i++){float u=(t-strokes[i].x)/strokes[i].y-.5-.65*s;sum+=strokes[i].z*smoothstep(-.12,0.,u)*exp(-3.2*max(0.,u))*step(u,4.);}
  return sum;
}
vec4 richly(Hit h,float burnt,float born){
  float v=h.uv.y,x=h.uv.x*2.-.88,ax=abs(x),id=h.trait.x*47.,s=h.seat.y,tall=h.trait.y;
  float n=streamed(vec3(x*1.1+id,v*2.1*tall,id*.3+pattern),vec3(0.,2.6,0.),life*7.*pace+h.trait.x);
  float fine=lattice(vec3(x*5.+n*3.,v*7.*tall+n*2.,id+pattern));
  float flush=min(1.4,flushAt(s*.8+.35*v,life-lagOf(h.seat.z)));
  // Barbs of fire run obliquely off the quill.
  float barb=.5+.5*sin((v*tall*8.-ax*2.4+n*2.2+.5*fine)*6.2832),edge=1.-abs(h.uv.x*2.-1.);
  float left=1.1*edge+1.15*(1.-v)+torn*(1.35*(n-.5)+.5*(fine-.5))-.40-.2*v+.25*flush-burnt;
  // The lace that draws it.
  float front=born*1.75-v*1.2-.12*ax+.62*(n-.5)+.26*(fine-.5)-.10;
  if(min(left,front)<=0.)discard;
  float lace=1.-smoothstep(0.,.17,front),fresh=exp(-2.2*front);
  float quill=smoothstep(.11*(1.-v)+.02,0.,ax)*(1.-.7*v),rim=smoothstep(.40,.10,left)*smoothstep(.0,.2,v+.1);
  float heat=.24+.16*(1.-v)+.42*quill+.20*(barb-.5)*(1.-.5*v)+.95*(n-.5)+.34*rim+.28*flush*(1.-.3*v)+.6*min(1.,burnt)*smoothstep(.5,0.,left)+.35*fresh*step(born,.999);
  // Every feather is round and lies in the shadow of the one above it.
  float round1=1.-.55*ax*ax,shade=mix(.13,1.,smoothstep(.02,.42,v+.2*h.trait.w))*mix(.42,1.,smoothstep(0.,.3,edge))*round1;
  heat=clamp(heat,0.,1.1);
  vec3 col=mix(deep*.16,deep*.92,smoothstep(.06,.36,heat));
  col=mix(col,body,smoothstep(.36,.68,heat));
  col=mix(col,glow*1.25,smoothstep(.68,1.05,heat));
  col*=max(shade,.75*rim)*(1.+.3*flush);
  col+=mix(body,glow,.5)*(.32*gloss(h.normal,h.view,14.)*(1.-.6*v)+.30*rim);
  return vec4(mix(col,glow*2.1,lace),max(lace,smoothstep(0.,.2,left)*(1.-.28*v*v)));
}
`
