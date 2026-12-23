import {dice,gainOf,gaze,mark,strikes,SOFT} from '../../core/formKit/index.js'

// A great eye of light opens in the air and searches the ground. Its look
// falls down as a fan of light, runs from place to place and draws the shape
// of the land it has seen. What it finds, it marks.
export function plan(seed){
  const roll=dice(seed)
  return {roll,count:roll.int(3,6),layout:roll.int(0,2),shape:roll.int(0,3),order:roll.int(0,2),direction:roll.sign(),size:roll.range(.92,1.1),path:roll.range(.7,1.3),pattern:roll.range(0,6.2832),debris:roll.int(360,520)}
}
const ground=n=>`
uniform float life,cycle,pattern;
uniform vec3 deep,body,glow;
uniform vec4 finds[6];
vec4 mark(vec2 p,float r,float a){
  // The land as lines of equal height, only where the eye has looked.
  float hill=2.2*lattice(vec3(p*.55,pattern))+.7*lattice(vec3(p*1.4,pattern+4.)),w=hill*6.,line=smoothstep(.16,.02,abs(fract(w)-.5)*1.1/(fwidth(w)*4.+.5)),cell=0.;
  vec2 g=abs(fract(p*1.6)-.5);cell=smoothstep(.47,.5,max(g.x,g.y));
  vec3 col=vec3(0.);float cover=0.;
  for(int i=0;i<${n};i++){
    vec4 f=finds[i];
    float s=fract(life-f.z)*cycle,left=smoothstep(cycle*.62,cycle*.2,s),d=length(p-f.xy),wave=2.6*(1.-exp(-2.6*s)),seen=smoothstep(wave,wave-.5,d)*left*exp(-.35*d),front=exp(-pow((d-wave)*5.,2.))*exp(-1.6*s);
    float sign1=exp(-pow((d-.52)*22.,2.))+exp(-pow((d-.7)*30.,2.))*step(.3,fract(atan(p.y-f.y,p.x-f.x)*1.9099+life*2.));
    vec2 q=abs(p-f.xy);sign1+=smoothstep(.025,.0,min(q.x,q.y))*smoothstep(1.,.95,max(q.x,q.y))*smoothstep(.62,.68,max(q.x,q.y));
    col+=mix(body,glow,.25)*(line*seen*.9+cell*seen*.22+front*.9)+mix(body,glow,.7)*sign1*left*smoothstep(0.,.12,s)*1.2;
    cover+=line*seen+cell*seen*.3+front*.6+sign1*left+seen*.3;
  }
  return vec4(col,min(.92,cover)*smoothstep(5.6,4.4,r));
}
`
export default function scoutingEye(group,recipe){
  const form=plan(recipe.seed),{roll,count:n,layout,direction:way,size}=form,f=x=>x.toFixed(4),turn=form.pattern,cycle=recipe.duration
  // It searches in a round, from side to side, or in leaps.
  const finds=Array.from({length:n},(_,i)=>{const g=turn+way*i/n*6.2832;return [[Math.cos(g)*3.3,Math.sin(g)*1.3+.9],[(i/(n-1)*2-1)*4*way,1+.9*Math.cos(i*2.1)],[Math.cos(turn+i*2.4)*(1.6+2.2*(i*3%n)/n),Math.sin(turn+i*2.4)*1.4+.9]][form.order]})
  const list=finds.map((p,i)=>`${i<n-1?`k<${i}.5?`:''}vec2(${p.map(f)})`).join(':'),at=finds.map((_,i)=>(i+.06)/n)
  // One great eye, one with a ring of small ones, a group of three.
  const eyes=[[[0,2.95,0,1.5]],[[0,2.95,0,1.2],...Array.from({length:5},()=>[0,0,0,.36])],[[0,3.35,0,1.15],[-2.75,2.4,-.3,.72],[2.75,2.4,-.3,.72]]][layout],m=eyes.length
  const spots=`
vec2 findOf(float k){return ${list};}
vec3 lookAt1(float t,float late){float u=fract(t-late)*${n}.,k=floor(u);vec2 p=mix(findOf(k),findOf(mod(k+1.,${n}.)),smoothstep(.62,1.,fract(u)));return vec3(p.x,.05,p.y);}
vec3 eyeOf(float k,float t){
  vec3 c=${eyes.map((e,i)=>`${i<m-1?`k<${i}.5?`:''}vec3(${e.slice(0,3).map(f)})`).join(':')};
  ${layout===1?`if(k>.5){float g=turn*6.2832*t+k*1.2566;c=vec3(cos(g)*3.,2.95+sin(g)*1.6,-.25+.5*sin(g));}`:''}
  return c+vec3(0.,.09*sin(6.2832*(t*2.+k*.37)),0.);
}
vec3 spot(float k,float t){
  if(k<.5)return eyeOf(0.,t);
  if(k<1.5)return vec3(0.,.05,0.);
  if(k<2.5)return lookAt1(t,0.);
  if(k<${2+n}.5){vec2 p=findOf(k-3.);return vec3(p.x,.05,p.y);}
  return eyeOf(k-${3+n}.,t);
}
`
  const a=gainOf(group,recipe,form,{spots,style:SOFT})
  mark(group,{name:'Seen land',radius:5.8,detail:a.detail,paint:ground(n),uniforms:{...a.uniforms,finds:{value:Array.from({length:6},(_,i)=>i<n?[...finds[i],at[i],0]:[0,0,0,0]).flat()}}})
  const look=`
vec3 aimAt(float k,float t){return lookAt1(t,k*.012);}
// It blinks when it lets go of a place, and opens wide when it finds one.
float openAt(float k,float t){float u=fract((t-k*.012)*${n}.);float shut=exp(-pow((u-.74)*22.,2.));return (.82+.24*exp(-7.*fract(u-.06)))*(1.-.96*shut);}
`
  gaze(group,a,eyes.map((e,i)=>({spot:3+n+i,size:e[3],shape:i&&layout===1?1:form.shape})),{look})
  a.ribbons({name:'Look',count:34,wide:.42,wire:.5,rows:[16,10,6],extra:{},way:`
vec3 wayOf(float v){
  vec3 e=spot(seat.x,life),g=lookAt1(life-.02*trait.y,seat.y*.012);
  float q=trait.x*6.2832+turn*life*12.5664,r=(.35+.75*trait.z)*size;
  g+=vec3(cos(q)*r*1.25,0.,sin(q)*r);
  return mix(e+normalize(g-e)*.35,g,v);
}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*${n}.);return (.16+.42*pow(.5+.5*sin(life*18.8496+trait.y*20.),4.))*(1.2-.6*v)*smoothstep(0.,.08,v)*(1.-.9*exp(-pow((u-.74)*12.,2.)));}
`,fill:(i,all)=>{const k=i%3&&m===3?i%m:0;return [[3+n+k,k,0,i+1],[i/all,roll.next(),roll.next(),0]]}})
  // Lashes of light on the lids, they close with them.
  a.ribbons({name:'Lashes',count:44,wide:.2,rows:[14,9,6],way:look+`
vec3 wayOf(float v){
  vec3 c=spot(3.+${n}.,life),f=normalize(vec3(0.,.12,1.)),x=vec3(1.,0.,0.);
  float s=seat.x,up=seat.y,lid=openAt(0.,life)*(up>0.?.98*pow(1.-s*s,.72):-.62*pow(1.-s*s,.9))*${f(eyes[0][3])}*size*.95;
  vec2 d=normalize(vec2(s*1.5,up));
  float q=max(0.,1.-v*1.25)*seat.z*(1.+.25*sin(6.2832*(life*seat.w+trait.x)));
  return c+vec3(s*1.72*${f(eyes[0][3])}*size,lid,.1)+vec3(d*q,0.)+vec3(.35*turn*q*q,.2*q*q*up,0.);
}
float powerOf(vec4 seat,vec4 trait,float v){return .95*smoothstep(0.,.45,v)*(.6+.4*sin(6.2832*(life*seat.w+trait.y)));}
`,fill:(i,all)=>{const up=i%3?1:-1;return [[((i+.5)/all*2-1)*.9,up,roll.range(.45,1.15)*(up>0?1:.6),roll.int(1,3)],[roll.next(),roll.next(),roll.next(),0]]}})
  strikes(a,at.map((when,i)=>({at:when,spot:i+3,ground:i+3,radius:2.5,power:.9})),{gather:.3,bells:[[.5,1.6,1.8]],span:.7,extra:[{kind:'bead',spot:2,at:0,span:cycle*.9999,radius:1.05,power:1.3},...at.flatMap(when=>[{kind:'flash',spot:0,at:when,span:.45,radius:2.6,power:.5}]),{kind:'ring',spot:1,at:at[0],span:1.4,radius:4.4,power:.5}]})
  a.sparks([{mode:'shed',spot:2,at:[0,1],count:form.debris*.4,span:1},...at.map((when,i)=>({mode:'burst',spot:i+3,at:when,count:form.debris*.6/n,span:1}))],{throwOf:[5.5,.9,6,.16],shedOf:[.9,.3,-1.8,.3],stretch:5,grain:[.013,.045]})
  return a.tick
}
