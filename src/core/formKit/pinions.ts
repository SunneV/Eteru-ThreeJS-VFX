import {AdditiveBlending,DataTexture,NormalBlending,Vector3,Vector4} from 'three'
import {wingCarry,wingFlight} from '../../shared/wings/index.js'
import {clockOf,detailOf,dice,paletteOf} from './recipe.js'
import {copiesOf,mark,motes,surface} from './parts.js'

// Pairs of feathered wings and nothing else. A form says how the arm is built,
// how its rows of feathers lie and what a feather is made of. The pairs hang on
// flights of src/shared/wings, so the body goes first and the tips come last.
export const PAIRS=3
const NODES=9,{PI,sin,cos}=Math
const held=x=>Math.min(1,Math.max(0,x)),eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u,n3=x=>x.toFixed(4)

// What the seed decides for every kind of wing: how many pairs and how they
// stand, feathers in a row, silhouette, rhythm of the strokes.
export function pinionPlan(seed,{count=[9,13],size=[.86,1.0]}={}){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(...count as Parameters<typeof roll.int>),size:roll.range(...size as Parameters<typeof roll.range>),shape:roll.next(),rhythm:roll.int(0,2),path:roll.range(.7,1.3),pattern:roll.range(0,40),direction:roll.sign()}
}

// Rows from the back to the front: the hand, the arm, three rows of coverts.
export const plumageRows=[
  {from:.56,to:1,long:2.2,wide:.17,lift:-.035,many:.62,layer:0},
  {from:.50,to:1,long:1.72,wide:.29,lift:0,many:1.15,layer:0},
  {from:.05,to:.62,long:1.24,wide:.31,lift:.03,many:1.25,layer:1},
  {from:.03,to:.99,long:.82,wide:.24,lift:.065,many:2,layer:2},
  {from:.02,to:.97,long:.52,wide:.19,lift:.10,many:2.4,layer:3},
  {from:.0,to:.95,long:.30,wide:.14,lift:.13,many:3,layer:4}
]
// The resting arm as nine points with the lie of the feathers in w.
function armOf({lift,spread=1,size=1,high=2.35},{rise=.26,bend=.9,sweep=.42,lay=[-1.72,-.1],follow=.3,ease=1,long=3.3},scale){
  const out=[],angle=s=>lift+rise*sin(PI*Math.min(1,s*1.8))-bend*eased(.32,1,s),fine=16
  let x=.1,y=high
  for(let i=0;i<NODES;i++){
    const s=i/(NODES-1)
    out.push(new Vector4(x,y,-.12-sweep*s*s*spread,mix(lay[0],lay[1]+follow*lift,eased(0,1,s**ease))))
    for(let k=0;k<fine;k++){const a=angle(s+(k+.5)/fine/(NODES-1)),l=long*spread*size*scale/fine/(NODES-1);x+=cos(a)*l;y+=sin(a)*l}
  }
  return out
}

const moments='uniform float second,opens,unfolds,leaves,fades;uniform vec3 pair['+PAIRS+'];\n'
// The flights of all pairs lie one under the other in one map, so the shader
// holds the way of a wing once. `strip` says which of them is read.
function stacked(flights){
  const maps=flights.map(f=>f.map),[first]=maps,{width,height,data}=first.image,all=new data.constructor(data.length*maps.length)
  maps.forEach((m,k)=>all.set(m.image.data,k*data.length))
  const map=new DataTexture(all,width,height*maps.length,first.format,first.type)
  for(const key of ['wrapS','wrapT','minFilter','magFilter'])map[key]=first[key]
  map.needsUpdate=true
  return {wingMap:{value:map},wingTake:flights[0].uniforms.wingTake}
}
// How a point of the resting wing gets to where the wing is: every pair on a
// flight of feathers. A form with wings of another kind gives its own three.
const feathered=`
vec3 borne(vec3 p,float k,float side,float s,float v,float t){
  vec3 own=pair[int(k+.5)];p.x*=side;strip=floor(k+.5);
  return wingCarry(p,vec3(.1*side,2.35,-.12),side,own.x,s,v,t-own.y);
}
vec3 torn(vec3 p,float k,float side,float s,float v,float t,float age){
  vec3 own=pair[int(k+.5)];p.x*=side;strip=floor(k+.5);
  return wingShed(p,vec3(.1*side,2.35,-.12),side,own.x,s,v,t-own.y,age);
}
float airOn(float k,float side,float s,float t){strip=floor(k+.5);return wingLoad(side,s,t-pair[int(k+.5)].y);}
`
const frame=(flights,fine,hung=feathered)=>{
  const carry=wingCarry('wing',fine).replace(/,line\),0\.\)/g,`,(line+strip)/${flights.length}.),0.)`)
  return 'float strip=0.;\n'+carry+`
uniform vec4 arm[${PAIRS*NODES}];
uniform float lively,life,cycle,looped;
${moments}vec4 armAt(float k,float s){
  float x=clamp(s,0.,1.)*${NODES-1}.,i=min(${NODES-2}.,floor(x)),u=x-i;
  int n=int(k+.5)*${NODES}+int(i);
  vec4 b=arm[n],c=arm[n+1],a=i>.5?arm[n-1]:2.*b-c,d=i<${NODES-2.5}?arm[n+2]:2.*c-b;
  return .5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u);
}
// borne(p,k,side,s,v,t): a point of the resting wing, x outward, at the second
// t. s: its place on the arm, v: 0 at the quill, 1 at the tip of the feather.
// torn(...,t,age) has let go of it \`age\` seconds ago. airOn(k,side,s,t): load.
`+hung}
const times=`
// A feather is drawn from the shoulder outward, and goes from the tip inward.
float bornAt(float k,float s,float id){return opens<0.?1.:clamp((second-opens-pair[int(k+.5)].y-(.62*s+.16*id)*unfolds)/(.62*unfolds+.12),0.,1.);}
float goneAt(float k,float s,float id){return leaves<0.?0.:clamp((second-leaves-(.34*(1.-s)+.22*id+.06*k)*fades)/(.44*fades),0.,1.);}
`
// `vane`: point (where it is widest), full (roundness), notch (long outer
// feathers grow narrow behind the middle), bow (they curve outward), curl (to
// the front), camber, narrow and wide halves.
const feather=({point=.72,full=.55,notch=.25,bow=.35,curl=.10,camber=.6,halves=[.78,1.2],flutter=1,taper=.6,flick=.3})=>times+`
vec3 surface(vec2 u){
  float side=seat.x,s=seat.y,k=seat.z,id=trait.x,v=u.y,outer=step(trait.w,.5),g=bornAt(k,s,id);
  g=g<1.?g*g*(3.-2.*g)*(1.+.22*sin(3.1416*g)):1.;
  vec4 a=armAt(k,s);
  float air=airOn(k,side,.2+.75*s,second-.05*v),tall=trait.y*(.16+.84*g);
  float lie=a.w+.045*wander(life*2.+id*9.,id*7.).x*lively-(1.-g)*(.8-.35*s);
  float turn=${n3(bow)}*(.35+.65*outer)*(.5+s)+.12*air;
  float flip=${n3(flick)}*(.4+.6*outer)*(.6+.8*id)*v*v,m=lie+.5*turn*v-.33*flip,e=lie+turn*v-flip;
  vec2 way=vec2(cos(m),sin(m)),across=vec2(-sin(e),cos(e));
  float vane=pow(max(0.,sin(3.1416*pow(v*.94+.03,${n3(point)}))),${n3(full)})*(1.-${n3(notch)}*outer*smoothstep(.34,.62,v)*smoothstep(1.,.8,v))*mix(1.,pow(max(0.,1.-v),.55)*1.25,${n3(taper)}*smoothstep(.45,.9,v));
  float x=(u.x-.5)*trait.z*(.1+.9*vane)*(.3+.7*g)*(u.x<.5?${n3(halves[0])}:${n3(halves[1])});
  vec3 p=vec3(a.xy+way*v*tall+across*x,a.z+seat.w+.018*id-k*.24);
  p.z+=(${n3(curl)}+.30*max(0.,air)+.55*(1.-g))*v*v*tall-(${n3(camber)})*x*x/max(.05,trait.z);
  p.xy+=across*${n3(.03*flutter)}*(.25+max(0.,air))*v*v*tall*sin(6.2832*life*floor(cycle*(1.4+.8*id)+.5)+id*41.);
  return borne(p,k,side,s,v*min(1.,tall/1.4),second-.03*v*(.5+id));
}
`
const vanes=(skin,{barbs=30,parts=.2,ragged=.12,streaks=.6,fringe=.22})=>moments+times+`
uniform vec3 deep,body,glow;
uniform vec4 strokes[5];
uniform float life,cycle,looped,pattern,hit;
struct Vane{float v,x,ax,edge,s,id,k,row,tall,lit,soft,shade,barb,flush,born,gone,near,streak;};
// Light that a stroke drives from the shoulder out to the tips.
float flushAt(float s){
  float sum=0.;
  for(int i=0;i<5;i++){float d=second-strokes[i].x;if(looped>.5)d=mod(d+.3*cycle,cycle)-.3*cycle;float u=d/max(.1,strokes[i].y)+.22-.55*s;sum+=strokes[i].z*smoothstep(-.1,.02,u)*exp(-3.6*max(0.,u));}
  return sum;
}
`+skin+`
vec4 paint(Hit h){
  Vane f;
  f.v=h.uv.y;f.x=h.uv.x*2.-1.+.12;f.ax=abs(f.x);f.edge=1.-abs(h.uv.x*2.-1.);f.s=h.seat.y;f.id=h.trait.x*47.+pattern;f.k=h.seat.z;f.row=h.trait.w;f.tall=h.trait.y;
  f.born=bornAt(f.k,f.s,h.trait.x);f.gone=goneAt(f.k,f.s,h.trait.x);
  float line=f.v*f.tall*${n3(barbs)}-f.ax*(3.+2.*f.v);
  // From far away single barbs would only flicker, so they fade into one tone.
  f.near=1.-smoothstep(.16,.5,fwidth(line));f.barb=mix(.5,.5+.5*sin(line*6.2832),f.near);
  // Bundles of barbs run obliquely off the quill, each a shade of its own; at
  // the edge they end at different lengths.
  f.streak=lattice(vec3(line*.30,f.ax*1.1,f.id))*.62+lattice(vec3(line*.74,f.ax*2.,f.id+7.))*.38;
  if(f.edge<${n3(fringe)}*smoothstep(.42,.78,f.streak)*smoothstep(.10,.55,f.v))discard;
  // Barbs part in a few places and fray at the end.
  float part=lattice(vec3(floor(line*.5),f.id,sign(f.x)*2.));
  if(f.edge<${n3(parts)}*smoothstep(.68,.95,part)*smoothstep(.12,.4,f.v)*f.near)discard;
  if(f.v>1.-${n3(ragged)}*lattice(vec3(f.x*9.,f.id,3.))*(1.4-f.edge))discard;
  float n=strata(vec3(f.x*1.3,f.v*2.2*f.tall,f.id*.37)),fine=lattice(vec3(f.x*7.,f.v*11.*f.tall,f.id));
  float front=f.born<1.?f.born*1.9-f.v*1.25-.1*f.ax+.5*(n-.5)+.2*(fine-.5)-.05:1.;
  float left=f.gone>0.?1.12-1.35*f.gone-.25*f.v+.75*(n-.5)+.3*(fine-.5):1.;
  if(min(front,left)<=0.)discard;
  f.lit=keyed(h.normal);f.soft=.5+.5*h.normal.y;f.flush=min(1.5,flushAt(f.s*.8+.3*f.v));
  // Before the heaviest stroke light gathers at the shoulders.
  float ahead=hit-second;if(looped>.5)ahead=mod(ahead,cycle);
  f.flush+=.95*smoothstep(1.15,.08,ahead)*step(0.,ahead)*exp(-3.2*f.s)*(1.-.4*f.v);
  // Each row lies in the shadow of the one above it, a feather in that of its neighbour.
  f.shade=mix(.10+.17*f.row,1.,smoothstep(.02,.66-.10*f.row,f.v))*mix(.42,1.,smoothstep(0.,.42,f.edge+.12*sign(f.x)))*(1.-.20*f.k)*(.80+.05*f.row);
  vec4 col=skin(h,f);
  col.rgb*=mix(1.,.46+1.08*smoothstep(.12,.88,f.streak),${n3(streaks)}*smoothstep(.04,.22,f.v));
  float lace=f.born<1.?1.-smoothstep(0.,.16,front):0.,burn=f.gone>0.?1.-smoothstep(0.,.15,left):0.;
  col.rgb=mix(col.rgb,mix(body,glow,.75)*1.9,max(lace,.85*burn));
  col.a=max(col.a,max(lace,burn));
  return col;
}
`
// Feathers of one wing that let go: they stay with the speed they had, slide
// from side to side and turn. trait: moment, seconds in the air, width, dice.
const shed=({fall=1,drift=1,sway=1,full=.55})=>`
float ageOf(){float d=second-trait.x;return looped>.5?mod(d,cycle):d;}
vec3 surface(vec2 u){
  float side=seat.x,s=seat.y,k=seat.z,id=trait.w*31.,age=ageOf(),q=age/trait.y,v=u.y;
  if(q<0.||q>1.)return vec3(0.);
  vec4 a=armAt(k,s);
  vec3 from=torn(vec3(a.xy+vec2(cos(a.w),sin(a.w))*seat.w*.7,a.z+.1),k,side,s,.6,second,age);
  float rock=sin(age*3.4+id)*${n3(sway)},grow=smoothstep(0.,.08,q)*(1.-smoothstep(.8,1.,q));
  vec3 c=from+vec3((.45*rock+.5*sin(id))*q*${n3(drift)},-(${n3(fall)})*(.55*age+.22*age*age)-.12*abs(rock)*q,(.5*cos(age*2.3+id)+.7)*q);
  float r=1.1*cos(age*3.4+id)+id,b=.5*rock+.4;
  vec2 way=vec2(cos(r),sin(r)*.6);
  float vane=pow(max(0.,sin(3.1416*pow(v*.94+.03,.72))),${n3(full)}),x=(u.x-.5)*trait.z*(.1+.9*vane),l=seat.w*(v-.5);
  return c+grow*vec3(way*l+vec2(-way.y,way.x)*x,.3*l*b+.35*seat.w*(v-.5)*(v-.5)+x*b);
}
`
const looseVane=(skin,look)=>vanes(skin,look).replace('f.born=bornAt(f.k,f.s,h.trait.x);f.gone=goneAt(f.k,f.s,h.trait.x);',
  'float age=second-h.trait.x;if(looped>.5)age=mod(age,cycle);f.id=h.trait.w*47.+pattern;f.tall=h.seat.w;f.row=1.;f.born=1.;f.gone=smoothstep(.55,1.,age/h.trait.y);')
// The two looks at a mote are a moment apart: that gives the way it goes.
const moving=code=>'float now;\n'+code.replace(/\bsecond\b/g,'now').replace('vec4 mote(float t){','vec4 mote(float t){now=second+(t-life)*cycle;')
const dust=({rise=.3,spread=.5})=>times+moving(`
vec4 mote(float t){
  float side=seat.x,s=seat.y,k=seat.z,q=fract(second/trait.y+trait.x),id=trait.x*31.,age=q*trait.y,then=second-age;
  float there=looped>.5?1.:smoothstep(opens+.5*unfolds*s,opens+unfolds*(s+.3),then)*(leaves<0.?1.:1.-smoothstep(leaves+.6*fades,leaves+fades,then));
  vec4 a=armAt(k,s);
  vec3 p=torn(vec3(a.xy+vec2(cos(a.w),sin(a.w))*seat.w,a.z+.15),k,side,s,min(1.,seat.w/1.4),second,age);
  p+=wander(q*.5+id,id*3.)*${n3(spread)}*q*(.5+q)+vec3(0.,${n3(rise)}*age,.25*q);
  return vec4(p,trait.z*there*smoothstep(0.,.12,q)*(1.-smoothstep(.45,1.,q)));
}
`)
// Three events. Matter comes in from all around and turns into feathers, the
// heaviest stroke beats it out of them, and at the end the feathers fall to it.
// trait: dice, which event, size, dice.
const events=({fall=2.4,lift=.6,force=1})=>times+'uniform float hit;\n'+moving(`
vec4 mote(float t){
  float side=seat.x,s=seat.y,k=seat.z,id=trait.x*31.,v=min(1.,seat.w/1.4);
  vec4 a=armAt(k,s);
  vec3 rest=vec3(a.xy+vec2(cos(a.w),sin(a.w))*seat.w,a.z+.12),p;
  if(trait.y<.5){
    float lead=.8+.6*trait.w,lands=opens+pair[int(k+.5)].y+(.62*s+.2*trait.w)*unfolds+.12,q=(second-lands+lead)/lead;
    if(q<=0.||q>=1.)return vec4(0.);
    float turn=id*6.2832+2.8*(1.-q),far=(1.-q*q)*(1.8+2.6*trait.x);
    p=borne(rest,k,side,s,v,lands)+vec3(cos(turn),.55*sin(id*5.),.8*sin(turn))*far;
    return vec4(p.x,max(.04,p.y),p.z,trait.z*smoothstep(0.,.3,q)*(1.-.5*smoothstep(.85,1.,q)));
  }
  if(trait.y<1.5){
    float age=second-hit-.10*s-.06*trait.w;if(looped>.5)age=mod(age,cycle);
    float q=age/(1.+1.3*trait.w);
    if(q<=0.||q>=1.)return vec4(0.);
    vec3 go=vec3(side*(1.2+5.*s*trait.w),-1.6-4.6*fract(id*1.7),(fract(id*3.1)-.3)*6.)*${n3(force)};
    p=borne(rest,k,side,s,v,hit+.1*s)+go*(1.-exp(-2.4*age))/2.4-vec3(0.,${n3(fall)}*.5*age*age,0.)+wander(q+id,id)*.6*q;
    return vec4(p.x,max(.04+.05*trait.w,p.y),p.z,trait.z*(1.-q*q)*smoothstep(0.,.05,q));
  }
  float age=second-leaves-(.34*(1.-s)+.22*trait.w+.06*k+.2*trait.x)*fades,q=age/(.7+.9*trait.w);
  if(looped>.5||q<=0.||q>=1.)return vec4(0.);
  p=torn(rest,k,side,s,v,second,age)+wander(q*.6+id,id)*1.2*q+vec3(0.,${n3(lift)}*age,0.);
  return vec4(p,trait.z*(1.-q)*smoothstep(0.,.1,q));
}
`)
const grain=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float c=pow(max(0.,1.-length(f)),2.);return vec4(mix(body,glow,c)*(.55+1.1*c),c);}
`

// Strands that a wing draws behind it: every piece hangs where the feather was a
// moment ago and drifts from there. seat: side, place, pair, length of the
// feather it leaves. trait: dice, width, how far off, seconds it lasts.
const strand=({drift='vec3(0.)'})=>times+`
vec3 along(float v){
  float side=seat.x,s=seat.y,k=seat.z,id=trait.x*31.;
  vec4 a=armAt(k,s);
  vec3 q=torn(vec3(a.xy+vec2(cos(a.w),sin(a.w))*seat.w,a.z+.08+trait.z),k,side,s,min(1.,seat.w/1.4),second,v*trait.w);
  return q+(${drift})*v*trait.w;
}
vec3 surface(vec2 u){
  float v=u.y,g=opens<0.?1.:smoothstep(opens+unfolds*seat.y,opens+unfolds*(seat.y+.5),second)*(1.-smoothstep(leaves+.5*fades,leaves+.9*fades,second));
  vec3 p=along(v),way=(along(v+.05)-p)*1.6;
  vec3 across=normalize(cross(way+vec3(0.,1e-4,0.),vec3(0.,0.,1.))+vec3(1e-4,0.,0.));
  // Where the wing turns round its way folds up; the band grows thin there.
  return p+across*(u.x-.5)*trait.y*g*smoothstep(-.02,.22,v)*(1.15-.55*v)*smoothstep(.0,1.6,length(way)/(.04*trait.w));
}
`
// A thin ribbon of light, brightest where it leaves the feather.
const thread=`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){float x=1.-abs(h.uv.x*2.-1.),v=h.uv.y,core=smoothstep(.25,1.,x);return vec4(mix(body,glow,core*(1.-v))*(.35+1.25*core),core*pow(1.-v,1.6));}
`
// Discharges that run along the arm and out over the feathers. They jump to a
// new way some times a second. seat: side, from, pair, to. trait: dice, width, how far out.
const arc=times+`
uniform float jumps;
vec3 surface(vec2 u){
  float side=seat.x,k=seat.z,id=trait.x*61.,step1=floor(second*jumps+id),v=u.y,s=mix(seat.y,seat.w,v),on=step(.45,cellular(vec3(step1,id,1.)));
  vec4 a=armAt(k,s);
  float out1=trait.z*v*v,j=0.,w=.13;
  for(int i=0;i<3;i++){float x=v*(5.+9.*float(i)),c=floor(x);j+=w*(mix(cellular(vec3(c,step1,id+float(i))),cellular(vec3(c+1.,step1,id+float(i))),fract(x))-.5);w*=.55;}
  float live=opens<0.?1.:step(opens+unfolds*seat.y,second)*(1.-step(leaves+.6*fades,second)),wide=trait.y*on*live*(1.-.6*v);
  vec3 p=vec3(a.xy+vec2(cos(a.w),sin(a.w))*(out1+j*1.6)+vec2(j*.7,j),a.z+.24+j*.5);
  p.y+=(u.x-.5)*wide;p.x+=(u.x-.5)*wide*.5;
  return borne(p,k,side,s,min(1.,out1),second);
}
`
const arcPaint=`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){float x=1.-abs(h.uv.x*2.-1.),core=smoothstep(.62,.95,x);return vec4(mix(body,glow,core)*(.5*x*x+2.4*core),x*x*(1.-.4*h.uv.y));}
`
// kind: {pairs(form) gives [{lift,spread,size,slim,late}], limb, rows, vane,
// look, skin, flight, take:[opens,hit,leaves] as shares, shed, dust}.
// Gives what the form needs to add its own matter to the wings.
export function pinions(group,recipe,form,kind){
  const {roll}=form,detail=detailOf(recipe),clock=clockOf(recipe),seconds=recipe.duration||5,loop=!!recipe.loop
  const [opens,hit,leaves]=kind.take??[.06,.5,.76],pairs=kind.pairs(form).slice(0,PAIRS),fine=detail.level<2
  const flights=(kind.hang?pairs.slice(0,1):pairs).map(({lift,beat=1},k)=>wingFlight({name:'wing',seed:recipe.seed,seconds,loop,beats:[2,3,4][form.rhythm],opens:loop?0:opens*seconds,hits:[(loop?.5:hit)*seconds],
    leaves:loop?null:leaves*seconds,size:4.6*form.size,lead:lift,trail:-1.6,fold:-1.42,swing:(loop?.66:.52)*beat,loose:.4,high:k||lift<1?lift+.62:1.5,...(k>1?{low:-1}:{}),...kind.flight}))
  const arms=pairs.map(p=>armOf(p,kind.limb??{},form.size)),list=v=>({value:v})
  const hung=kind.hang?.({seed:recipe.seed,seconds,loop,opens:loop?0:opens*seconds,hit:(loop?.5:hit)*seconds,leaves:loop?null:leaves*seconds}),plan={...flights[0].plan,...hung?.plan}
  const heavy=plan.strokes.reduce((a,b)=>b[2]>a[2]?b:a)[0]
  const uniforms={...paletteOf(recipe),hit:list(heavy),...clock.uniforms,...stacked(flights),...hung?.uniforms,lively:list(form.path*(recipe.turbulence??1)),pattern:list(form.pattern),second:list(0),looped:list(loop?1:0),
    opens:list(loop?-1:opens*seconds),unfolds:list(plan.unfolds),leaves:list(loop?-1:leaves*seconds),fades:list((1-leaves)*seconds),
    arm:list(Array.from({length:PAIRS*NODES},(_,i)=>arms[Math.floor(i/NODES)]?.[i%NODES]??new Vector4())),
    pair:list(Array.from({length:PAIRS},(_,k)=>pairs[k]?new Vector3((kind.limb?.long??3.3)*(pairs[k].spread??1)*(pairs[k].size??1)*form.size,pairs[k].late??.05*k,0):new Vector3())),
    strokes:list(Array.from({length:5},(_,i)=>plan.strokes[i]?new Vector4(...plan.strokes[i],0):new Vector4(-99,1,0,0))),...kind.uniforms?.(form,recipe)}
  const vane=kind.vane??{},look=kind.look??{},quills=[]
  pairs.forEach((p,k)=>{
    for(const row of kind.rows??plumageRows)for(const side of [-1,1]){
      const n=Math.max(4,Math.round(form.count*row.many*(p.many??(k?.75:1))*[1,.74,.5][detail.level])),r=row.layer??(kind.rows??plumageRows).indexOf(row)
      for(let i=n-1;i>=0;i--){
        const s=row.from+(row.to-row.from)*(i+.5+roll.range(-.12,.12))/n,tip=r?.76+.42*s:1-.24*held((s-.82)/.18)**2-.12*held((.62-s)/.12)
        const scale=(p.size??1)*form.size
        quills.push([[side,s,k,row.lift*scale],[roll.next(),scale*row.long*(p.slim??1)*tip*roll.range(.94,1.06),scale*row.wide*[1,1.25,1.7][detail.level]*roll.range(.9,1.12),r]])
      }
    }
  })
  const base=frame(flights,fine,hung?.code),cycle=seconds,soft=kind.glass?{transparent:true,...(kind.glass==='light'?{}:{blending:kind.glass}),order:3}:{}
  if(quills.length)surface(group,{name:'Feathers',columns:detail.pick(6,4,2),rows:detail.pick(14,9,5),copies:copiesOf(quills.length,i=>quills[i]),uniforms,detail,shape:base+feather(vane),paint:vanes(kind.skin,look),...soft})
  const flown=(i,n)=>loop?cycle*(i+roll.next()*.8)/n:mix(opens+.12,leaves+.05,(i+roll.next())/n)*seconds
  if(kind.shed){
    const {count=9,long=.42,wide=.13,air=2.4,...way}=kind.shed,n=detail.pick(count,Math.ceil(count*.7),Math.ceil(count*.4))
    surface(group,{name:'Shed feathers',columns:detail.pick(4,3,2),rows:detail.pick(10,6,4),uniforms,detail,shape:base+shed({full:vane.full,...way}),paint:looseVane(kind.skin,look),...soft,
      copies:copiesOf(n,i=>[[roll.sign(),roll.range(.25,.98),0,long*form.size*roll.range(.7,1.25)],[flown(i,n),Math.min(cycle*.9,air*roll.range(.75,1.2)),wide*form.size*roll.range(.8,1.2),roll.next()]])})
  }
  if(kind.dust){
    const {count=120,size:[a,b]=[.008,.022],air=2,speck=grain,blending=AdditiveBlending,stretch=1.2,...way}=kind.dust
    motes(group,{name:'Down and dust',detail,uniforms,mote:base.replace('lively,life,','lively,')+dust(way),speck,blending,stretch,
      copies:copiesOf(detail.copies(count,14),()=>[[roll.sign(),roll.next()**.7,roll.int(0,pairs.length-1),roll.range(.1,1.3)*form.size],[roll.next(),cycle/Math.max(1,Math.round(cycle/(air*roll.range(.7,1.4)))),roll.range(a,b),roll.next()]])})
  }
  if(kind.events!==false){
    const {many=[170,420,170],size:[a,b]=kind.dust?.size??[.010,.030],speck=kind.dust?.speck??grain,blending=AdditiveBlending,stretch=3.2,...way}=kind.events??{}
    const [comes,blown]=loop?[0,many[1]]:many,all=loop?blown:many.reduce((x,y)=>x+y),share=all/detail.copies(all,24)
    motes(group,{name:'Events',detail,uniforms,mote:base.replace('lively,life,','lively,')+events(way),speck,blending,stretch,
      copies:copiesOf(Math.round(all/share),i=>[[roll.sign(),roll.next()**.6,roll.int(0,pairs.length-1),roll.range(.1,1.5)*form.size],[roll.next(),i*share<comes?0:i*share<comes+blown?1:2,roll.range(a,b),roll.next()]])})
  }
  // Older pictures of the same wings, as thin light.
  const long=quills.filter(q=>q[1][3]<2)
  const echoes=detail.level>1?[]:(kind.echo??[]).map(({late,power})=>{
    const then={value:0},own={...uniforms,second:then,power:{value:power}}
    surface(group,{name:'Echo',columns:2,rows:detail.pick(8,5,4),copies:copiesOf(long.length,i=>long[i]),uniforms:own,detail,shape:base+feather(vane),
      paint:vanes(kind.echoSkin??kind.skin,look).replace('struct Vane','uniform float power;\nstruct Vane').replace('return col;','col.a*=power;return col;'),transparent:true,blending:AdditiveBlending,order:2})
    return [then,late]
  })
  if(kind.strands)for(const {count=16,long=[1,1.5],wide=[.05,.12],from=.2,lasts=[.5,.9],off=.1,paint=thread,blending=AdditiveBlending,...way} of kind.strands)
    surface(group,{name:'Strands',columns:2,rows:detail.pick(38,22,11),uniforms,detail,shape:base+strand(way),paint,flat:true,transparent:true,blending,order:4,
      copies:copiesOf(detail.pick(count,Math.ceil(count*.7),Math.ceil(count*.45)),i=>[[i%2?1:-1,roll.range(from,1),(i>>1)%pairs.length,roll.range(...long)*form.size],[roll.next(),roll.range(...wide),roll.range(-off,off),roll.range(...lasts)]])})
  if(kind.arcs){
    const {count=18,wide=.05,out=1.2}=kind.arcs
    surface(group,{name:'Discharges',columns:1,rows:detail.pick(28,18,10),uniforms:{...uniforms,jumps:list(kind.arcs.jumps??13)},detail,shape:base+arc,paint:arcPaint,flat:true,transparent:true,blending:AdditiveBlending,order:5,
      copies:copiesOf(detail.pick(count,Math.ceil(count*.7),Math.ceil(count*.4)),i=>{const s=roll.range(0,.6);return [[i%2?1:-1,s,(i>>1)%pairs.length,Math.min(1,s+roll.range(.2,.5))],[roll.next(),wide*roll.range(.6,1.5),roll.range(0,out)*form.size,0]]})})
  }
  return {form,detail,clock,uniforms,plan,pairs,arms,seconds,loop,code:base,sheets:base+times,opens:opens*seconds,hit:heavy,leaves:leaves*seconds,
    tick(t,wx,wz){clock.tick(t,wx,wz);const at=x=>loop?((x%seconds)+seconds)%seconds:Math.min(seconds,x);uniforms.second.value=at(t);for(const [then,late] of echoes)then.value=at(t-late)}}
}

// What the pair throws on the ground: its own light, stronger with every stroke,
// and the air it beats down, which runs out over the grass as thin dust. `tint`
// leads both from the body colour to the glow, for wings that shine in it.
const ground=`
uniform float second,cycle,looped,opens,unfolds,leaves,fades,light,air,tint,pattern;
uniform vec3 deep,body,glow;
uniform vec4 strokes[5];
vec4 mark(vec2 p,float r,float a){
  float there=looped>.5?1.:smoothstep(opens,opens+unfolds,second)*(1.-smoothstep(leaves,leaves+.8*fades,second)),beat=0.,gust=0.;
  float n=strata(vec3(p*1.4+pattern,second*.35)),far=strata(vec3(cos(a)*2.2,sin(a)*2.2,r*.55-second*.8)+pattern);
  for(int i=0;i<5;i++){
    float d=second-strokes[i].x;if(looped>.5)d=mod(d+.2*cycle,cycle)-.2*cycle;
    beat+=strokes[i].z*smoothstep(-.12,.04,d)*exp(-3.*max(0.,d));
    float front=.5+4.6*(1.-exp(-1.7*max(0.,d-.10))),w=.35+.35*front;
    gust+=strokes[i].z*step(.10,d)*exp(-1.9*max(0.,d-.1))*smoothstep(w,0.,abs(r-front))*smoothstep(.38,.72,far);
  }
  float soft=pow(smoothstep(4.4,.0,r),2.);
  float power=light*soft*(.30+.55*beat)*(.55+.75*n)*there+air*.34*gust*smoothstep(4.8,3.2,r);
  return vec4(mix(mix(deep,body,.35+.3*beat),glow*.6,tint)*power,min(1.,power));
}
`
// Every stroke rolls dust out over the ground. seat: angle, reach, height.
// trait: dice, which stroke, size, dice.
const puffs='uniform float second,cycle,looped;uniform vec4 strokes[5];\n'+moving(`
vec4 mote(float t){
  vec4 b=strokes[int(trait.y+.5)];
  float age=second-b.x-.05;if(looped>.5)age=mod(age,cycle);
  float q=age/(1.2+1.1*trait.w),r=.6+seat.y*(1.-exp(-1.7*age));
  if(b.x<-9.||q<=0.||q>=1.)return vec4(0.);
  return vec4(cos(seat.x)*r,.10+seat.z*q,sin(seat.x)*r*.9,trait.z*(.35+1.2*sqrt(q))*min(1.,b.z));
}
`)
const puff=`
uniform float second,cycle,looped,air,tint;uniform vec4 strokes[5];uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  vec4 b=strokes[int(vTrait.y+.5)];float age=second-b.x-.05;if(looped>.5)age=mod(age,cycle);
  float q=clamp(age/(1.2+1.1*vTrait.w),0.,1.),n=strata(vec3(f*1.15+vTrait.x*40.,vTrait.w*9.+.5*q)),fine=lattice(vec3(f*4.+n*2.,vTrait.x*20.));
  float a=smoothstep(1.,.15,length(f)+.75*(n-.5)+.25*(fine-.5))*pow(1.-q,1.5)*smoothstep(0.,.08,q)*min(1.,b.z);
  return vec4(mix(vec3(.050,.046,.044),mix(mix(deep,body,.35),glow*.5,tint)*.42,.35+.4*exp(-2.*age))*(.55+.8*n),a*.42*air);
}
`
export function shine(group,w,{light=.5,air=1,tint=0}={}){
  const {roll}=w.form,strokes=w.plan.strokes.slice(0,5),each=w.detail.pick(26,16,8)
  motes(group,{name:'Dust on the ground',detail:w.detail,uniforms:{...w.uniforms,air:{value:air},tint:{value:tint}},mote:puffs,speck:puff,blending:NormalBlending,stretch:0,order:3,
    copies:copiesOf(strokes.length*each,i=>[[roll.range(0,2*PI),roll.range(2.2,5.4),roll.range(.2,.9),0],[roll.next(),i%strokes.length,roll.range(.45,.95),roll.next()]])})
  return mark(group,{name:'Light on the ground',radius:4.8,uniforms:{...w.uniforms,light:{value:light},air:{value:air},tint:{value:tint}},detail:w.detail,paint:ground,blending:AdditiveBlending})
}
