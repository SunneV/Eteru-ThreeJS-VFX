import {looped} from './blaze.js'
import {copiesOf,surface} from './parts.js'

// Fire of broad torn sheets, the look of a large camp fire: every sheet hangs
// on a way, folds of moving air cut tongues out of it, veins of heat run up
// inside, its rim thins out to lace. Many sheets behind one another give the
// fire its depth. The form gives GLSL
//   vec3 wayOf(float v)      the middle of a sheet, v from its foot to its end
//   float girthOf(float v)   half its width in metres
// and in `power`, which declares `uniform float life,pattern;` for both
//   float powerOf(vec4 seat,vec4 trait,float v)   how much of it is there; it
//                            may set `warm`, what this sheet is hotter by
// Seat x to z and the whole trait are free, seat w is the number of a sheet.
// climb: periods of the folds in a loop, long: folds on one sheet, tear: how
// deep they cut, foot: 1 lets a sheet begin in a point, for flames that hang
// in the air. `tone` 'dark' is a fire that is black inside.
const tones={
  bright:`
vec3 fireTone(float heat,float rim){
  float a=clamp(heat,0.,1.);
  vec3 cool=mix(deep*.3,mix(deep,body,.9)*1.12,smoothstep(.02,.72,a));
  vec3 hot=mix(body,glow,.62)*vec3(2.1,1.62,1.15);
  return mix(cool,hot,smoothstep(.66,1.08,a))*(1.+1.7*max(0.,heat-.78));
}
`,
  dark:`
vec3 fireTone(float heat,float rim){
  float a=clamp(heat,0.,1.);
  vec3 lit=mix(mix(deep,body,.8),mix(body,glow,.55)*1.5,smoothstep(.45,1.,a));
  return mix(vec3(.004,.002,.008)+deep*.03,lit*1.2,rim);
}
`}
const paintOf=tone=>looped+`
uniform vec3 deep,body,glow;
uniform vec4 fireLook;
uniform float footLook;
`+tones[tone]+`
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,y=h.uv.y,there=powerOf(h.seat,h.trait,y);
  if(there<=.004)discard;
  float id=h.seat.w*7.31+pattern,tear=fireLook.z;
  vec3 p=vec3(2.4*x+id,3.8*fireLook.y*y-life*4.*fireLook.x,id*1.7);
  // The air bends the whole sheet first, then folds it, then frays it.
  vec3 bend=vec3(ringed(p*vec3(.88,.75,.88),3.),ringed(p*vec3(.94,1.,.94)+vec3(8.1,0.,2.7),4.),ringed(p*vec3(.68,.75,.68)+vec3(21.4,0.,5.),3.))-.5;
  p+=bend*tear;
  float curls=.6*ringed(p*vec3(1.4,1.5,1.4),6.)+.4*ringed(p*vec3(3.1,3.,3.1)+vec3(3.7,0.,1.),12.),lace=ringed(p*vec3(5.7,5.75,5.7)+bend*3.3,23.),fine=.5;
#if OCTAVES>1
  fine=ringed(p*vec3(12.,11.5,12.)+bend*5.,46.);
  curls+=(fine-.5)*.1;
#endif
  float lean=x+(.32+.45*y)*(curls-.49)*tear+.11*bend.x,root=1.-smoothstep(0.,.32,y);
  float pillar=abs(lean)*(.91+.42*y),taper=.66+.1*sin(y*5.4)-.62*y-.07*root-footLook*pow(1.-smoothstep(0.,.42,y),1.6);
  float body1=taper-pillar+((curls-.49)*(.95+.25*y)+bend.x*.22+.06*(lace-.5))*tear;
  float rim=1.-smoothstep(.018,.28,abs(body1)),shreds=smoothstep(.47,.86,lace+.12*fine);
  float gap=.32+.68*smoothstep(.16,.62,curls+.08*(fine-.5)+.2*root),veil=exp(-abs(body1-.018)*9.4)*smoothstep(.34,.79,lace+.14*(fine-.5));
  float cover=smoothstep(-.17,.15,body1)*(.22+.58*gap)+rim*shreds*.23+veil*.16;
  float heat=.6+.36*body1-.44*y+.42*(curls-.5)+.2*rim+.2*shreds-.12*root+.34*(1.-smoothstep(0.,.57,y))*(1.-abs(x))+veil*.14-.1*(1.-gap)+fireLook.w+warm;
  float alpha=cover*there*(1.-smoothstep(.73,.995,abs(x)))*(1.-smoothstep(.7,1.,y))*smoothstep(0.,.05,y);
  if(alpha<.004)discard;
  vec3 col=fireTone(heat,`+(tone==='dark'?'clamp(rim*rim*.1+veil*.08,0.,1.)*smoothstep(.1,.6,y)':'rim')+`);
  col+=(body*veil*(.32+.3*shreds)+glow*.2*exp(-16.*abs(body1+.012))*shreds)`+(tone==='dark'?'*.05':'')+`;
  return vec4(col,min(1.,alpha`+(tone==='dark'?'*1.6':'*1.15')+`));
}
`
export function fires(group,{name='Fire',way,power,rows,uniforms,detail,tone='bright',climb=6,long=1,tear=.95,heat=0,foot=0,order=5,columns=[6,4,2],steps=[26,16,9]}){
  return surface(group,{name,detail,order,transparent:true,columns:detail.pick(...columns),rows:detail.pick(...steps),copies:copiesOf(rows.length,i=>rows[i]),
    uniforms:{...uniforms,fireLook:{value:[climb,long,tear,heat]},footLook:{value:foot}},
    shape:way+`
vec3 surface(vec2 u){
  vec3 p=wayOf(u.y),go=wayOf(min(1.,u.y+.02))-wayOf(max(0.,u.y-.02)),toEye=normalize(eyePoint()-p);
  vec3 side=cross(normalize(go+1e-5),toEye);
  // A sheet that points at the eye still shows its width.
  float flat1=length(side);
  side=normalize(side+cross(vec3(0.,1.,0.),toEye)*max(0.,.3-flat1)+1e-5);
  return p+side*(u.x-.5)*2.*girthOf(u.y);
}
`,paint:'float warm=0.;\n'+power+paintOf(tone)})
}
