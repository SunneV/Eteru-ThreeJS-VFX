import {bodies,copiesOf,mark,metalSkin,motes,surface,turned} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// Chladni's figures: a bell sounds over a plate of sand, the grains jump away
// from where the ground moves and lie down along the lines where it is still.
// Each stroke is higher than the last and its figure is finer.
const STROKES=[1.1,3.0,4.9,6.8],LAST=6.8,WIDE=3.7
export const plan=seed=>common(seed,roll=>{
  const layout=roll.int(0,2),shift=roll.int(0,2)
  // Two waves cross in every figure: their numbers rise from stroke to stroke.
  const pairs=[[[1,2],[2,3],[3,5],[4,7]],[[1,3],[2,5],[4,5],[5,8]],[[2,3],[1,4],[3,6],[5,7]]][layout].map(([a,b])=>shift===1?[b,a]:shift===2?[a,b+1]:[a,b])
  return {layout,count:roll.int(5,8),pairs,twist:roll.chance(.5)?1:-1}
})

const figure=gl`
uniform vec4 tones[4];
uniform float twist;
// Amplitude of the ground at p in the unit disc. Its zeros are the figure.
float sound(vec2 p,vec4 k){
  vec2 q=p*1.5708;
  float square1=cos(k.x*q.x)*cos(k.y*q.y)+twist*cos(k.y*q.x)*cos(k.x*q.y);
  float r=length(p),a=atan(p.y,p.x),round1=cos(k.y*1.5*r*2.2-.6)*cos(k.z*a+k.w);
  return mix(square1,round1*1.3,.38);
}
int strokeOf(float t){return t<${STROKES[1]}?0:t<${STROKES[2]}?1:t<${STROKES[3]}?2:3;}
float since(float t){int i=strokeOf(t);return t-(i==0?${STROKES[0]}:i==1?${STROKES[1]}:i==2?${STROKES[2]}:${STROKES[3]});}
`
// Each grain walks down the slope of the sound to the nearest still line.
const walk=figure+gl`
vec2 slope(vec2 p,vec4 k){vec2 e=vec2(.012,0.);float f=sound(p,k);vec2 g=vec2(sound(p+e.xy,k)-sound(p-e.xy,k),sound(p+e.yx,k)-sound(p-e.yx,k))/(2.*e.x);return -f*g/(dot(g,g)+.9);}
vec2 settle(vec2 p,vec4 k){for(int i=0;i<WALK;i++){p+=clamp(slope(p,k),-.09,.09);float r=length(p);if(r>.985)p*=.985/r;}return p;}
vec4 mote(float l){
  float t=l*cycle,id=trait.x;int n=strokeOf(t);
  vec2 home=seat.xy,loose=(cellular3(vec3(seat.xy*61.,seat.z*7.)).xy-.5);
  // It starts from where the stroke before had laid it.
  vec2 from=n==0?home:settle(home+loose*.02,tones[n-1]),to=settle(home+loose*.02,tones[n]);
  float s=since(t)-.04-length(from)*.20-.08*seat.w,b=clamp(s/(.42+.30*trait.y),0.,1.),go=1.-pow(1.-b,2.2);
  vec2 p=mix(from,to,go);
  float loud=abs(sound(from,tones[n])),hop=4.*b*(1.-b)*(.12+.95*loud*trait.z*trait.z)*force;
  // Small hops on the way, and the line itself keeps trembling.
  float ring=s>0.?exp(-3.2*s):0.;
  hop+=abs(sin(s*21.+id*30.))*.05*ring*loud+.016*ring*abs(sin(s*47.+id*9.));
  // Most lie in a narrow ridge, a few stay strewn about it.
  p+=loose*(.021+.05*pow(trait.z,7.)+.05*(1.-go)*step(0.,s))+vec2(-p.y,p.x)*turn*.10*sin(3.1416*b);
  vec3 at=vec3(p.x,0.,p.y)*${WIDE}*size;at.y=.035+hop*size;
  // The last stroke lifts the whole figure off the ground and blows it away.
  float up=t-${LAST+1.15}-.55*length(p)-.25*id;
  if(up>0.){at.y+=(.85*up+.75*up*up)*(.6+.7*trait.y);at.xz*=1.+.16*up;at+=wander(up*.30*way,id*40.)*wild*.42*up;float a=turn*.55*up;at.xz=spun(a)*at.xz;}
  float born=smoothstep(.0,.9,t-.55*length(home)),left=1.-smoothstep(.55,1.55,up);
  return vec4(at,GRAIN*(.0098+.0085*pow(trait.w,6.))*born*left*(1.+.35*ring));
}
`
const grain=TONES+`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float facet=fract(vTrait.x*17.),shine=pow(1.-r,1.4),hot=smoothstep(.02,.16,speed);
  float round1=sqrt(max(0.,1.-r*r)),lit=.35+.65*max(0.,dot(normalize(vec3(f,round1)),normalize(vec3(-.4,.7,.55))));
  vec3 col=mix(deep,body,.20+.65*facet)*lit*(.42+.42*facet)+mix(body,glow,.55)*(hot*.55*shine+pow(facet,14.)*1.6*shine);
  return vec4(col,smoothstep(1.,.75,r));
}
`
const plate=figure+TONES+gl`
vec4 mark(vec2 p,float r,float a){
  vec2 u=p/(${WIDE}*size);float d=length(u),t=now(),s=since(t),on=smoothstep(0.,.8,t)*(1.-smoothstep(${LAST+1.6},${LAST+2.9},t));
  if(d>1.12)return vec4(0.);
  vec4 k=tones[strokeOf(t)];
  float f=sound(u,k),wide=fwidth(f)+.002,ring=s>0.?exp(-1.15*s)*smoothstep(0.,.05,s-d*.22):0.;
  // Dark lacquer that shows the standing wave: crests glow, lines stay dark.
  float beat=abs(f)*(.62+.38*sin(s*38.)),crest=pow(clamp(beat*.62,0.,1.),1.6);
  float still=smoothstep(.10,.0,abs(f)),disc1=smoothstep(1.,.985,d),rim=smoothstep(.011,.0,abs(d-1.))+.4*smoothstep(.006,.0,abs(d-.968));
  float n=strata(vec3(p*2.2,pattern)),run=s>0.?exp(-pow((d-s*2.3)/.07,2.))*exp(-1.8*s):0.;
  vec3 col=vec3(.010,.009,.012)+deep*.05*n+deep*crest*ring*.75+mix(deep,body,.6)*still*ring*.55+body*run*1.2+mix(body,glow,.4)*rim*(.28+.9*ring);
  float cover=(disc1*(.80+.1*n)+rim)*on;
  return vec4(col,min(1.,cover+run*.5));
}
`
// The sound in the air: a skin over the plate that shows the wave itself.
const skin=figure+gl`
vec3 surface(vec2 u){
  float r=u.y*.98,a=u.x*6.28318,t=now(),s=since(t);vec2 p=vec2(cos(a),sin(a))*r;
  float ring=t<${STROKES[0]}?0.:exp(-1.5*s)*smoothstep(0.,.06,s-r*.22);
  return vec3(p.x*${WIDE}*size,.10+(sound(p,tones[strokeOf(t)])*sin(s*19.)*.17*ring+.06*ring)*smoothstep(1.,.7,r)*force,p.y*${WIDE}*size);
}
`
const air=figure+TONES+gl`
vec4 paint(Hit h){
  float t=now(),s=since(t),r=h.uv.y,ring=t<${STROKES[0]}?0.:exp(-1.9*s)*smoothstep(0.,.06,s-r*.22);
  float edge=pow(1.-abs(dot(h.normal,h.view)),2.4),top=smoothstep(.12,.34,h.pos.y);
  float a=ring*(.05+.30*edge+.42*top)*smoothstep(.98,.75,r);
  if(a<.006)discard;
  return vec4(mix(body,glow,.35+.5*top)*(.8+top),a);
}
`
// The bell and its strokes.
const hung=figure+gl`
void pose(inout vec3 p,inout vec3 n){
  float t=now(),s=t<${STROKES[0]}?9.:since(t),a=turn*(.20*exp(-.8*s)*sin(s*5.2)+.015*sin(t*1.3)),c=cos(a),d=sin(a);
  p*=1.+.012*exp(-3.*s)*sin(s*70.)*vec3(1.,0.,1.);
  p.y-=1.45;p.xy=mat2(c,d,-d,c)*p.xy;n.xy=mat2(c,d,-d,c)*n.xy;p.y+=1.45;
  float grow=smoothstep(.0,.7,t)*(1.-smoothstep(${LAST+1.6},${LAST+2.5},t));
  p=p*size*mix(.6,1.,grow)+vec3(0.,3.15,0.);
}
`
const bronze=TONES+metalSkin+figure+gl`
vec4 paint(Hit h){
  float t=now(),s=t<${STROKES[0]}?9.:since(t),y=h.rest.y,a=atan(h.rest.z,h.rest.x);
  float bands=smoothstep(.022,.0,abs(y-.30))+smoothstep(.022,.0,abs(y-.36))+smoothstep(.02,.0,abs(y-1.04)),knob=smoothstep(.10,.05,length(vec2((fract(a*1.9099)-.5)*.62,y-.70+.0*a)))+smoothstep(.10,.05,length(vec2((fract(a*1.9099+.5)-.5)*.62,y-.88)));
  float carve=clamp(.7*bands,0.,1.);
  // Old bronze: green in the hollows, worn bright where hands and ropes touch.
  float old=strata(h.rest*vec3(5.,3.,5.)+pattern),worn=smoothstep(.45,.75,old+.35*knob+.4*smoothstep(.10,.0,y));
  vec3 tone=mix(vec3(.050,.085,.070),vec3(.34,.19,.075),worn),col=metalSkin(h,h.rest,pattern,tone,carve)*.8+tone*.7*knob*keyed(h.normal);
  col*=.55+.75*keyed(h.normal);
  float hum=exp(-1.6*s),run=exp(-pow((y-1.3+s*5.)/.16,2.))*exp(-2.*s);
  col+=mix(body,glow,.5)*(hum*(.10+.75*bands+.55*fresnel(h.normal,h.view,2.5))+run*1.5+hum*1.1*smoothstep(.09,.0,y));
  float there=smoothstep(0.,.7,t)*(1.-smoothstep(${LAST+1.6},${LAST+2.5},t)),n=strata(h.rest*4.+pattern),left=there*1.2-.1-n*.9*(1.-there);
  if(left<=0.)discard;
  return vec4(col+glow*2.*smoothstep(.12,0.,left)*step(there,.98),1.);
}
`
// 7. A bell draws in sand.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll}=own,tones={value:own.pairs.flatMap(([a,b],i)=>[a,b,own.count-2+i,roll.range(0,6.283)])}
  const w=wonder(group,recipe,own,{spots:[[0,3.4,0],[0,.06,0],[0,2.95,0]],uniforms:{tones,twist:{value:own.twist}}}),{H,M,G,s,detail,uniforms,crowd}=w,base={uniforms,detail}
  const grains=crowd(15000,1600)
  mark(group,{name:'Lacquer plate',radius:4.6,...base,paint:G+plate,order:1})
  motes(group,{name:'Sand',...base,mote:`#define WALK ${detail.pick('9','7','6')}\n#define GRAIN ${detail.pick('1.','1.2','1.7')}\n`+M+walk,speck:grain,stretch:1.6,blending:undefined,order:2,
    copies:copiesOf(grains,()=>{const r=Math.sqrt(roll.next())*.97,a=roll.range(0,6.283);return [[Math.cos(a)*r,Math.sin(a)*r,roll.next(),roll.next()],[roll.next(),roll.next(),roll.next(),roll.next()]]})})
  surface(group,{name:'Skin of sound',columns:detail.pick(128,72,36),rows:detail.pick(44,26,14),closed:true,...base,shape:H+skin,paint:H+air,transparent:true,order:3})
  // A temple bell: thick lip, straight wall, round shoulder and a loop to hang.
  const outline=[[.40,0],[.52,-.01],[.545,.05],[.50,.16],[.475,.34],[.455,.62],[.43,.88],[.37,1.06],[.25,1.18],[.10,1.23],[.09,1.30],[.07,1.36],[0,1.38]]
  bodies(group,{name:'Bell',geometry:turned(outline,detail.pick(48,28,16)),...base,pose:H+hung,paint:H+bronze,side:2})
  w.lights(STROKES.flatMap((t,i)=>[{kind:'flash',spot:2,at:s(t),span:.42,radius:1.5+.25*i,power:.6+.1*i},{kind:'ring',spot:2,at:s(t),span:.8,radius:2+.5*i,power:.4+.1*i},{kind:'ring',spot:1,at:s(t+.1),span:.95,radius:4.6+.4*i,power:.35+.12*i}]))

  return lamp(w,STROKES.map((t,i)=>({at:t,rise:.05,hold:.05,fall:1.7,power:9+4*i,place:[0,2.4,1]})))
}
