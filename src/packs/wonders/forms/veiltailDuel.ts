import {copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,lamp,TONES,wonder} from '../kit.js'

// Two fighting fish swim through the air on one closed figure. Every point of
// a body or a fin stands where the fish was a moment ago, the later the
// further out it is, so the silk has weight: it swings wide in a turn, folds
// in a lunge and opens again when the fish brakes.
const HIGH=3.3,STRIKE=4.95
// Cut of the fins: half moon, crown with long points, heavy veil.
const cuts=[{spread:1.72,long:1.95,cut:.05,droop:.16},{spread:1.50,long:2.15,cut:.36,droop:.10},{spread:1.18,long:2.60,cut:.12,droop:.36}]

export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(22,34)}))

const way=`uniform vec4 cut;
uniform float rays;
float swell(float a,float b,float t){return smoothstep(a,b,t);}
// The figure: they come in from both sides, circle, back off, strike and end
// in a slow wheel.
vec3 swim(float fish,float t){
  float r=5.6-3.0*swell(-.4,1.9,t)-1.05*swell(1.9,3.7,t)+1.55*swell(3.5,4.5,t)-2.75*swell(4.42,5.02,t)+1.35*swell(4.98,5.9,t)+1.2*swell(7.6,9.4,t);
  float a=turn*(.62*t+.125*t*t)+fish*3.14159+.25;
  vec3 p=vec3(cos(a)*r*1.12,sin(a)*r*.86,0.);
  p.z=(fish-.5)*.55+.42*sin(a*1.+fish*2.)*min(1.,r*.6);
  p+=wander(t*.09*way,fish*3.+pattern*.1)*vec3(.16,.22,.26)*wild;
  p.y+=.55*swell(7.6,9.4,t);
  return vec3(0.,${HIGH},0.)+p*size;
}
struct Frame{vec3 at,go,up,side;};
Frame frameAt(float fish,float t){
  vec3 at=swim(fish,t),go=normalize(swim(fish,t+.03)-swim(fish,t-.03)),n=vec3(0.,.10,1.);
  vec3 up=normalize(cross(n,go))*turn;up=normalize(up-go*dot(up,go));
  // The back of the fish looks out of the circle.
  return Frame(at,go,-up,normalize(cross(go,up)));
}
// Seconds that lie between the nose and a point x metres behind it.
float behind(float fish,float t,float x){
  float speed=length(swim(fish,t+.02)-swim(fish,t-.10))/.12;
  return x/clamp(speed,2.1,5.2);
}
const float LONG=1.62;
float tall(float s){return .49*pow(max(s,0.),.52)*pow(max(0.,1.-.92*s),.92);}
float open(float t){return .62+.50*swell(1.6,2.8,t)-.62*swell(4.40,4.75,t)+.58*swell(5.0,5.5,t);}
float seen(float t){return swell(.1,1.2,t);}
float fading(float t){return swell(7.7,9.2,t);}
// Along the body it sways like a fish, more towards the tail.
vec3 along(Frame f,float t,float fish,float x){return f.side*.13*sin(x*3.3-t*7.5+fish*2.)*smoothstep(.1,2.4,x)*size;}
`
const flesh=way+`
vec3 surface(vec2 u){
  float t=now(),fish=seat.x,s=1.-u.y,x=s*LONG*size,a=u.x*6.28318;
  Frame f=frameAt(fish,t-behind(fish,t,x));
  float h=tall(s)*LONG*size,jaw=1.-.25*smoothstep(.10,.0,s)*step(0.,-sin(a));
  return f.at+along(f,t,fish,x)+f.up*sin(a)*h*jaw*(sin(a)>0.?.92:1.06)+f.side*cos(a)*h*.50;
}
`
const tones=TONES+`
vec3 hueOf(float fish){return fish<.5?deep:body;}
vec3 darkOf(float fish){vec3 c=hueOf(fish);return c*c*.55+vec3(.02,.0,.03);}
`
// What the paint of the fish needs of the way: its clock and its outline.
const measure=way.slice(0,way.indexOf('// The figure'))+way.slice(way.indexOf('const float LONG'),way.indexOf('// Along the body'))
const scales=tones+measure+`
vec4 paint(Hit h){
  float s=1.-h.uv.y,a=h.uv.x*6.28318,fish=h.seat.x,t=now(),up=sin(a);
  vec2 g=vec2(s*30.,a*4.2);g.x+=.5*mod(floor(g.y),2.);
  vec2 q=fract(g)-.5;float d=length(q*vec2(1.,.9)-vec2(.22,0.)),plate=smoothstep(.62,.30,d),lit=cellular(vec3(floor(g),fish+pattern));
  float rim=fresnel(h.normal,h.view,2.2),key=keyed(h.normal),spark=gloss(h.normal,h.view,26.);
  // The scales shift their colour with the angle: gold on fire, green and violet on water.
  vec3 hue=hueOf(fish),turned=mix(hue.gbr,hue.brg,.5+.5*sin(6.*dot(h.normal,h.view)+s*9.+lit*2.)),sheen=mix(hue,mix(turned,glow,.45),.55);
  vec3 col=darkOf(fish)*(.18+.5*key)+hue*plate*key*key*(.22+.30*lit);
  col+=sheen*plate*(.06+.62*lit*lit*lit)*(.25+.75*key)+mix(sheen,glow,.6)*spark*1.7*plate;
  col+=mix(hue,glow,.45)*rim*.80;
  col*=1.-.45*smoothstep(-.2,-.95,up);
  // Head: smooth, a gill and an eye with a ring of light.
  float head=smoothstep(.27,.20,s);
  col=mix(col,darkOf(fish)*(.3+.5*key)+hue*key*key*.30+mix(hue,glow,.5)*(rim*.8+.8*spark),head*.9);
  col*=1.-.8*exp(-pow((s-.045-.05*(up+.25))/.008,2.))*step(up,-.02)*step(s,.075);
  col*=1.-.55*exp(-pow((s-.255-.05*up*up)/.012,2.))*step(abs(up),.8);
  float eye=length(vec2((s-.115)*LONG,(up-.25)*tall(.115)*LONG))/.062;
  vec3 iris=mix(vec3(.01),mix(hue,glow,.75)*2.1,smoothstep(.55,.70,eye)*smoothstep(1.05,.9,eye));
  iris+=vec3(1.6)*smoothstep(.22,.1,length(vec2((s-.108)*LONG,(up-.36)*tall(.115)*LONG))/.062);
  col=mix(col,iris,smoothstep(1.08,.98,eye));
  float gone=strata(vec3(s*9.,h.uv.x*7.,fish*3.+pattern)),left=smoothstep(gone-.06,gone+.10,(1.-fading(t))*1.15)*smoothstep(0.,1.,seen(t)*1.5-s*.5);
  col+=mix(hue,glow,.5)*2.4*smoothstep(.2,.0,abs(left-.5))*step(.01,fading(t));
  if(left<.02)discard;
  return vec4(col,left);
}
`
// seat: fish, root along the body, length of the root, side. trait: middle
// angle, half the fan, length, own number.
const silk=way+`
vec3 surface(vec2 u){
  float t=now(),fish=seat.x,v=u.y,k=u.x*2.-1.,flare=open(t),ray=.5+.5*cos(k*rays*1.5708);
  float lone=step(.5,abs(seat.w)),s0=seat.y+seat.z*k*.5,a=trait.x+trait.y*k*mix(flare,1.,lone);
  float len=trait.z*size*(1.-cut.z*(1.-ray)*smoothstep(.45,1.,v))*(1.+.10*sin(k*7.+trait.w*9.))*(1.-.22*k*k*step(1.,trait.y));
  float l=v*len,back=l*cos(a),tall1=l*sin(a);
  // Drag: the further out, the more a ray gives way and falls behind.
  back+=.34*l*v*(1.-cos(a));tall1*=1.-.22*v*v;
  float x=s0*LONG*size+back*mix(1.,.8,lone);
  Frame f=frameAt(fish,t-behind(fish,t,x));
  float base=sign(sin(trait.x)+1e-4)*tall(clamp(s0,0.,1.))*LONG*size*.86*step(.2,abs(sin(trait.x)));
  float drag=l*(.6+.5*trait.w);
  float fold=sin(k*6.5+trait.w*11.+drag*1.7-t*3.6)*.55+sin(k*12.5-drag*2.9+t*4.7+trait.w*5.)*.26+(strata(vec3(k*1.6,drag*.9-t*.8,trait.w*9.+pattern))-.5)*1.4;
  vec3 p=f.at+along(f,t,fish,x)+f.up*(base+tall1);
  p+=f.side*fold*.42*pow(v,1.2)*len*.55+f.up*.13*len*v*v*sin(drag*2.1-t*2.7+k*3.);
  p.y-=cut.w*v*v*len*.42;
  p+=f.side*seat.w*(.085+l*.75)*size*(1.+.35*sin(t*9.+fish));
  p.y=max(p.y,.05);
  return p;
}
`
const cloth=tones+measure+`
vec4 paint(Hit h){
  float t=now(),fish=h.seat.x,v=h.uv.y,k=h.uv.x*2.-1.,id=h.trait.w;
  float line=.5+.5*cos(k*rays*6.28318*.5),fork=.5+.5*cos(k*rays*6.28318),rib=mix(pow(line,7.),pow(fork,6.),smoothstep(.35,.75,v));
  float weave=strata(vec3(k*5.+id*7.,v*3.2-t*.12,pattern+fish*5.)),face=abs(dot(h.normal,h.view)),fold=pow(1.-face,1.6);
  vec3 hue=hueOf(fish),pale=mix(hue,glow,.55);
  // Dark and full at the root, light where the silk is thin, with a rim that glows.
  vec3 col=mix(darkOf(fish)*1.3,hue*.80,smoothstep(.02,.62,v+.55*(weave-.5)));
  col=mix(col,pale*.8,.42*smoothstep(.62,1.,v)*(.3+weave));
  float thru=pow(max(0.,dot(-h.normal,KEY)),1.5)+.35*keyed(h.normal);
  col*=.55+.75*thru+.45*fold;
  col+=pale*rib*(.05+.34*v*v)+mix(hue,glow,.75)*(.95*smoothstep(.95,.995,v)+.70*fold*fold);
  float sheer=smoothstep(.30,.72,weave),body1=.56-.40*sheer*smoothstep(.1,.5,v)+.26*rib-.10*v,thick=1.-pow(1.-clamp(body1,0.,.96),1./max(.18,face));
  float torn=smoothstep(1.0,.965,v+.05*weave*(1.-line)),side=smoothstep(1.,.965,abs(k));
  float gone=strata(vec3(k*4.+id*3.,v*4.,fish*3.+pattern)),left=smoothstep(gone-.10,gone+.06,(1.-fading(t))*1.2-.12*v)*smoothstep(0.,.6,seen(t)*1.7-v*.9);
  col+=pale*2.2*smoothstep(.30,.0,abs(left-.5))*step(.01,fading(t));
  float a=thick*torn*side*left;
  if(a<.01)discard;
  return vec4(col*(.85+.3*force),a);
}
`
// Ink that the tails leave behind. In the last wheel two bands close into one
// circle of two halves.
const ink=way+`
vec3 surface(vec2 u){
  float t=now(),fish=seat.x,lag=u.y*2.35,x=u.x*2.-1.,born=t-lag;
  Frame f=frameAt(fish,born-.62);
  float wide=(.10+.62*pow(u.y,.55)*(1.-.45*u.y))*size*(1.+.8*exp(-pow((born-5.),2.)*3.));
  vec3 p=f.at+f.up*x*wide+f.side*(-.10+.20*(strata(vec3(x*1.4,born*1.3,fish*7.+pattern))-.5))*size;
  return p+wander(born*.4,fish+x)*.10*lag;
}
`
const wash=tones+way.slice(0,way.indexOf('struct Frame'))+`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,x=h.uv.x*2.-1.,born=t-v*2.35,fish=h.seat.x;
  float curl=strata(vec3(x*1.5,born*1.9,fish*7.+pattern)),fine=lattice(vec3(x*4.+curl*3.,born*6.,t*.6+fish));
  float body1=smoothstep(1.,.15,abs(x)+1.15*(curl-.5)),wisp=pow(1.-abs(2.*fine-1.),4.);
  float a=body1*(.16+.42*curl*curl+.34*wisp*body1)*smoothstep(0.,.10,v)*pow(1.-v,1.25)*swell(.3,1.4,born)*(1.-swell(7.4,8.9,t));
  a*=1.+.55*swell(5.4,6.6,t);
  if(a<.006)discard;
  vec3 hue=hueOf(fish);
  return vec4(mix(hue*.55,mix(hue,glow,.35),wisp*.8+.2*curl)*(1.+.7*wisp),min(.85,a));
}
`
const drop=way.slice(0,way.indexOf('struct Frame'))+`
vec4 mote(float l){
  float t=l*cycle,k=seat.y,s,b;vec3 p;
  if(k<.5){
    // Shed along the way.
    s=t-seat.z;b=s/trait.w;if(b<0.||b>1.)return vec4(0.);
    p=swim(seat.x,seat.z-.45)+(cellular3(vec3(trait.x*91.,trait.y*77.,3.))-.5)*vec3(.9,1.1,.7)*(1.+b)+wander(s*.3,trait.x*30.)*.22*b;
    p.y+=(.25+.5*trait.y)*b*b;
  }else{
    // Thrown out by the strike, in the plane of the wheel most of all.
    s=t-${STRIKE};b=s/trait.w;if(b<0.||b>1.)return vec4(0.);
    float a=seat.z,go=(1.4+5.4*trait.y*trait.y)*force;
    p=vec3(0.,${HIGH},0.)+vec3(cos(a),sin(a),(trait.x-.5)*1.1)*go*(1.-exp(-2.6*s))/2.*size+wander(s*.35,trait.x*30.)*.25*b;
    p.y-=1.1*s*s*(.3+trait.x);
    if(p.y<.05)p.y=.05;
  }
  float round1=.012+.030*pow(trait.z,4.);
  return vec4(p,round1*smoothstep(0.,.08,b)*(1.-b*b));
}
`
const bead=`uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  vec3 hue=vSeat.x<.5?deep:body;
  float rim=smoothstep(.55,.95,r)*smoothstep(1.,.93,r),heart=pow(1.-r,2.2),spot=smoothstep(.30,.05,length(f-vec2(-.35,.38)));
  return vec4(mix(hue,glow,.35+.5*spot)*(.9*rim+1.7*heart+2.2*spot),min(1.,.55*rim+heart+spot));
}
`
// Light that water throws on the ground under them.
const shallow=`
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float t=now(),on=rise(.6,2.2)*(1.-rise(7.6,9.2));
  // Two warped fields of light that cross: soft threads, brighter where they meet.
  vec2 q=p*1.5+1.7*vec2(lattice(vec3(p*1.1,t*.5+pattern)),lattice(vec3(p*1.1+7.,t*.5)));
  float one=1.-abs(2.*lattice(vec3(q*1.3,t*.45))-1.),two=1.-abs(2.*lattice(vec3(q.yx*1.7+5.,t*.55+3.))-1.);
  float net=pow(one,5.)*.6+pow(two,6.)*.5+1.4*pow(one*two,5.);
  float ring=0.;
  for(int i=0;i<3;i++){float s=t-${STRIKE}-float(i)*.16;if(s>0.)ring+=exp(-pow((r-s*4.2)/(.10+.10*s),2.))*exp(-1.6*s);}
  float half1=smoothstep(-.8,.8,p.x*cos(t*1.4)+p.y*sin(t*1.4));
  vec3 hue=mix(deep,body,half1);
  float light=(net*.30+.05)*on*smoothstep(4.4,.8,r)+ring*.7;
  return vec4(mix(hue,glow,.10*net+.4*ring)*(.8+.9*net+ring),min(1.,light));
}
`
// 2. Two veil-tailed fighting fish, one of fire and one of water.
export default (group,recipe)=>{
  const own=plan(recipe.seed),kind=cuts[own.layout]
  const cut={value:[kind.spread,kind.long,kind.cut,kind.droop]},rays={value:own.count}
  const w=wonder(group,recipe,own,{spots:[[0,HIGH,0],[0,.04,0]],axis:[0,.10,1],uniforms:{cut,rays}}),{H,M,s,detail,uniforms,crowd}=w
  const common2={uniforms,detail}
  mark(group,{name:'Light on the ground',radius:4.8,...common2,paint:w.G+shallow,order:1})
  surface(group,{name:'Ink',columns:detail.pick(16,10,6),rows:detail.pick(120,70,36),copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,i]]),...common2,shape:H+ink,paint:H+wash,transparent:true,order:3})
  const fins=[0,1].flatMap(i=>[[i,.95,.05,0,0,kind.spread,kind.long,.13],[i,.56,.42,0,1.02,.46,1.15,.41],[i,.66,.60,0,-1.12,.52,1.55,.72],[i,.33,.05,0,-.80,.13,1.55,.93],
    [i,.30,.05,1,-.35,.55,.50,.22],[i,.30,.05,-1,-.35,.55,.50,.27]])
  surface(group,{name:'Silk fins',columns:detail.pick(64,36,18),rows:detail.pick(26,16,8),copies:copiesOf(fins.length,i=>[fins[i].slice(0,4),fins[i].slice(4)]),...common2,shape:H+silk,paint:H+cloth,transparent:true,order:4})
  surface(group,{name:'Fish',columns:detail.pick(36,22,12),rows:detail.pick(48,30,16),closed:true,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,i]]),...common2,shape:H+flesh,paint:H+scales,transparent:true,order:5})
  const loose=crowd(620,60),thrown=Math.round(loose*.45)
  motes(group,{name:'Drops',...common2,mote:M+drop,speck:bead,stretch:2.4,copies:copiesOf(loose,i=>[[i%2,+(i<thrown),i<thrown?own.roll.range(0,6.283):own.roll.range(.8,8.2),0],
    [own.roll.next(),own.roll.next(),own.roll.next(),own.roll.range(.7,1.9)]])})
  w.lights([{kind:'flash',spot:0,at:s(STRIKE),span:.65,radius:5.2,power:1.25},{kind:'ring',spot:1,at:s(STRIKE+.08),span:.9,radius:5.4,power:.7}])
  w.ribbons({name:'Torn water',spot:0,at:s(STRIKE),span:.85,count:40,wide:.17,way:'outward',coil:[5.6,.7,.30,.9]})
  w.dome({name:'Pressed water',spot:0,at:s(STRIKE),span:.75,radius:3.6,whole:true})
  return lamp(w,[{at:.8,rise:1.5,hold:5,fall:1.5,power:7,place:[0,HIGH,1.2]},{at:STRIKE,rise:.05,fall:.7,power:30,place:[0,HIGH,.6]}])
}
