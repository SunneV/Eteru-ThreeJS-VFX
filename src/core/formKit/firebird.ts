import {heat} from '../matter/fire.js'
import {grit} from '../matter/grit.js'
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
  float x=(u.x-.5)*trait.z*root.w*(.3+.7*g)*(.1+.9*vane)*mix(.22,1.,sqrt(min(1.,v*6.5)))*(u.x<.5?.8:1.2);
  vec3 lick=wander(life*3.*pace-v*.7+id*3.,id*31.)*lively*v*v*tall;
  vec3 p=root.xyz+way*v*tall+across*(x+.08*tall*v*v+.10*lick.x)+up*((seat.w+.02*id)*root.w+(.08+.25*press+.55*(1.-g))*v*v*tall+.1*lick.z-.75*x*x/max(.05,trait.z*root.w)+seat.z*.3);
  p.y+=.05*lick.y;
  p.x*=side;
  return p;
}
`
// `vec4 richly(Hit h,float burnt,float born)`: a feather that burns. A white
// quill feeds it, the flesh beside it is dark red, soot closes over the flesh
// and tears open again, and its edge is eaten: a line of embers with a black
// border behind it. What another feather lies on is black. `born` runs from 0
// to 1 while a front of golden lace draws it from the quill to the tip, `burnt`
// eats it. Needs the uniform `uGrit`.
export const richFire=(code,beats=4)=>streamed+grit+heat+code+`
uniform float life,torn,pattern,pace;
uniform vec3 strokes[${beats}];
// Heat that a stroke drives from the shoulder out to the tips.
float flushAt(float s,float t){
  float sum=0.;
  for(int i=0;i<${beats};i++){float u=(t-strokes[i].x)/strokes[i].y-.5-.65*s;sum+=strokes[i].z*smoothstep(-.12,0.,u)*exp(-3.2*max(0.,u))*step(u,4.);}
  return sum;
}
vec4 richly(Hit h,float burnt,float born){
  float v=h.uv.y,x=h.uv.x*2.-.88,ax=abs(x),id=h.trait.x*47.,s=h.seat.y,tall=h.trait.y,small=smoothstep(.02,.1,h.seat.w);
  float n=streamed(vec3(x*1.1+id,v*2.1*tall,id*.3+pattern),vec3(0.,2.6,0.),life*7.*pace+h.trait.x);
  // Barbs run obliquely off the quill, and the fire runs along them.
  vec3 q=vec3((v*tall-ax*.34)*3.1,ax*1.3+x*.2,id+pattern);
  q.x-=life*8.*pace;
  vec4 a=grit(q),b=grit(q*vec3(3.4,1.5,1.)+a.xyz*vec3(1.2,.8,.8)),c=grit(vec3(q.x*7.5,q.y*2.6,q.z+4.)+b.yzw*.9);
  float flush=min(1.4,flushAt(s*.8+.35*v,life-lagOf(h.seat.z))),edge=1.-abs(h.uv.x*2.-1.);
  // Barbs stand apart towards the tip and burn away one by one.
  float barb=1.-abs(2.*c.x-1.),fray=torn*(1.35*(n-.5)+.8*(b.x-.5)+.16*(c.y-.5)*(.4+v));
  float left=1.1*edge+1.15*(1.-v)+fray-.40-.2*v+.25*flush-burnt;
  // The lace that draws it.
  float front=born*1.75-v*1.2-.12*ax+.62*(n-.5)+.10*(b.y-.5)-.10;
  if(min(left,front)<=0.)discard;
  float lace=1.-smoothstep(0.,.17,front),fresh=exp(-2.2*front);
  float quill=smoothstep(.085*(1.-v)+.016,0.,ax),line=smoothstep(.17,.05,left)*smoothstep(.02,.2,v+.12)*min(1.,.05/max(.02,fwidth(left))),border=smoothstep(.08,.2,left)*smoothstep(.62,.26,left);
  // Soot closes over the fire and is torn open by it.
  float soot=smoothstep(.40,.62,.62*a.y+.38*b.z+.10*small-.22*quill-.12*flush);
  // The arm is burnt black, the heat stands where the long feathers leave it
  // and is used up on the way to their ends.
  float fed=mix(.62*smoothstep(.10,.30,v)*smoothstep(1.02,.30,v),.10*(1.-v),small);
  float heat=.26+fed+.44*quill*(1.-.55*v)+.30*(barb-.5)+.62*(n-.5)+.20*flush*(1.-.3*v)+.5*min(1.,burnt)*smoothstep(.5,0.,left)+.35*fresh*step(born,.999)-.06*small;
  // Single barbs, seen from near by.
  float comb=.5+.5*sin((v*tall-ax*.36+.02*b.y)*150.),near=smoothstep(.022,.006,fwidth(v*tall-ax*.36));
  comb=mix(.5,comb,smoothstep(.30,.75,.6*a.z+.4*b.w));
  heat+=.12*(comb-.5)*near*(1.-quill);
  heat-=.21*soot+.16*border*(1.-quill);
  // It lies under the row above it and under the feather beside it.
  float under=smoothstep(.03,.40+.1*small,v+.25*h.trait.w*(1.-v)),beside=1.-.45*smoothstep(-.05,.85,x)*(1.-.5*v),round1=1.-.35*ax*ax;
  float shade=mix(.16,1.,under)*beside*round1;
  heat=mix(heat*.72,heat,.25+.75*under)+.62*line;
  vec3 col=heated(heat)*max(mix(.20,1.,shade),line);
  // A dull shine on what is burnt black, or it would be a hole.
  // and the light of the fire behind it that comes through.
  col+=mix(deep,body,.4)*(.16*gloss(h.normal,h.view,9.)*soot*shade+.10*fresnel(h.normal,h.view,2.5)*shade)+mix(deep,body,.55)*(.10+.12*comb*near)*(.35+.65*under)*(1.-.5*soot);
  col*=1.+.22*flush;
  return vec4(mix(col,glow*2.1,lace),max(lace,smoothstep(0.,.10,left)*(1.-.22*v*v*(1.-soot))));
}
`
