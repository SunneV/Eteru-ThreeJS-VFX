import {Vector4} from 'three'
import {copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A red spider lily: petals that roll back on themselves and stamens longer
// than the flower. It draws fire up its stalk and shoots it out of the
// stamens. Where the sparks come down a whole field of lilies opens and burns.
const TALL=2.55,FIRE=4.9,ASH=6.9
const spread=(count,i)=>(i+.5)/count

// How the field stands round the flower: a ring, two arms, a scattered meadow.
const fields=[(k,roll)=>[k*6.283,roll.range(2.3,2.9)],(k,roll)=>[(k<.5?0:3.1416)+(k%.5)*2*2.2+roll.range(-.1,.1),1.7+(k%.5)*2*2.7],(k,roll)=>[k*6.283*3.3,roll.range(1.8,4.6)]]
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(6,9),order:roll.int(0,2),field:roll.int(14,22)}))

// seat: foot of the flower and its size. trait: way it looks round the stalk,
// angle of the part round the flower, moment it opens, own number.
const flower=gl`
uniform float fall;
vec3 lookOf(float turned,float s){float tilt=s>.6?1.24:.95;return vec3(cos(turned)*sin(tilt),cos(tilt),sin(turned)*sin(tilt));}
void around(vec3 a,out vec3 x,out vec3 z){x=normalize(cross(vec3(0.,1.,0.),a)+vec3(1e-4));z=cross(a,x);}
// Opening: it hesitates, springs open and sways after.
float opened(float t,float at){float s=(t-at)/1.25;return s<=0.?0.:s>=3.?1.:(1.-exp(-3.4*s)*(cos(4.6*s)+.5*sin(4.6*s)))*smoothstep(0.,.12,s);}
// A bud swells on its stalk before it opens.
float budding(float t,float at){return smoothstep(at-.55,at-.05,t);}
float drawn(float t){return smoothstep(${FIRE-1.0},${FIRE-.12},t)*(1.-smoothstep(${FIRE-.06},${FIRE+.18},t));}
vec3 breeze(vec3 p,float t,float id){return (wander(t*.16*way,id*2.+pattern*.1)*.055*wild+vec3(.03,0.,.02)*sin(t*1.7+p.y))*size;}
vec3 stamenAt(vec4 seat,vec4 trait,float v,float t){
  float s=seat.w*size*budding(t,trait.z),o=opened(t,trait.z+.25),pull=drawn(t),go=smoothstep(${FIRE-.05},${FIRE+.10},t)*exp(-2.6*max(0.,t-${FIRE}));
  vec3 a=lookOf(trait.x,seat.w),x,z;around(a,x,z);
  vec3 d=x*cos(trait.y)+z*sin(trait.y),dir=normalize(a*(.62-.35*pull)+d*(.78+.35*go)*o);
  float l=v*s*1.95*(.12+.88*o)*(1.-.24*pull+.16*go)*(.86+.28*trait.w);
  // They leave flat and rise towards the light, the tips sway last.
  vec3 p=seat.xyz+dir*l+vec3(0.,1.,0.)*(.62*v*v*s*o*(1.-.5*go))-a*.10*s*sin(v*3.14)*o;
  return p+breeze(p,t-v*.35,trait.w*7.)*v*v*2.4*s;
}
`
const petal=flower+gl`
vec3 surface(vec2 u){
  float t=now(),v=u.y,k=u.x*2.-1.,s=seat.w*size*budding(t,trait.z),o=opened(t,trait.z),pull=drawn(t),gust=smoothstep(${FIRE},${FIRE+.14},t)*exp(-2.2*max(0.,t-${FIRE}));
  vec3 a=lookOf(trait.x,seat.w),x,z;around(a,x,z);
  vec3 d=x*cos(trait.y)+z*sin(trait.y),e=cross(a,d);
  // The angle to the axis grows along the petal: closed it hardly turns, open
  // it rolls right round.
  float from=mix(.02,.50,o)-.24*pull+.25*gust,roll1=mix(.10,1.95+.55*trait.w,o)*(1.-.34*pull)+.8*gust,b=max(roll1,.05),l=s*1.72*(.26+.74*o)*(.9+.2*trait.w);
  float th=from+b*v;
  vec2 q=vec2(sin(th)-sin(from),cos(from)-cos(th))/b*l;
  vec3 p=seat.xyz+a*(q.x+.05*s)+d*(q.y+.03*s);
  vec3 out1=-a*sin(th)+d*cos(th);
  float wide=.118*s*pow(max(0.,sin(3.1416*pow(clamp(v,.0,1.),.62))),.75)*(.55+.45*o)+.004*s;
  float ruffle=sin(v*23.+trait.w*20.)*.040*s*k*k*o*smoothstep(.05,.4,v)*(k>0.?1.:-1.);
  p+=e*k*wide*(1.-.12*abs(ruffle))+cross(e,normalize(a*cos(th)+d*sin(th)))*(ruffle+.05*s*k*k*(1.-o));
  return p+breeze(p,t-v*.2,trait.w*7.)*v*s;
}
`
const velvet=TONES+flower.slice(0,flower.indexOf('vec3 breeze'))+gl`
// What is left of a part: fire eats it from its tip.
float leftOf(float v,float n,float t,float at){return 1.35-1.55*smoothstep(${ASH-.9}+at,${ASH+1.1}+at,t)-.42*v-.45*(n-.5);}
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,k=h.uv.x*2.-1.,id=h.trait.w,pull=drawn(t);
  float n=strata(vec3(k*2.+id*9.,v*7.,id*5.)),left=leftOf(v,n,t,.35*id);
  if(left<=0.)discard;
  float face=abs(dot(h.normal,h.view)),key=keyed(h.normal),through=pow(max(0.,dot(-h.normal,KEY)),1.3);
  float vein=pow(.5+.5*cos(k*17.),5.)*(1.-v*.6),mid=exp(-k*k*60.);
  vec3 col=mix(deep*.30,deep*1.05,smoothstep(.0,.7,v)*.7+.45*key*key);
  col=mix(col,mix(deep,body,.55),.35*pow(abs(k),3.)+.20*vein*key);
  col*=.42+.70*key+.95*through;
  col+=mix(body,glow,.45)*(.55*pow(1.-face,2.6)+.30*mid*(1.-v));
  // The petals of this flower glitter as if strewn with sugar.
  vec2 g=vec2(k*7.,v*66.);vec3 c=cellular3(vec3(floor(g),id*31.));
  col+=glow*step(.80,c.x)*smoothstep(.40,.05,length(fract(g)-.5))*pow(max(0.,sin(c.y*40.+dot(h.view,vec3(17.,23.,13.))+t*1.2)),6.)*1.6;
  float fed=pull*smoothstep(.7,.0,abs(v-1.+pull)+.3*(n-.5));
  col+=mix(deep,body,.7)*(1.1*fed+.22*pull);
  float rim=smoothstep(.16,.0,left),warm=smoothstep(.55,.0,left);
  col=mix(col,vec3(.012,.006,.006),.85*warm*step(rim,.5))+mix(body,glow,.55)*2.6*rim;
  return vec4(col*(.75+.25*force),1.);
}
`
const strand=flower+gl`
vec3 surface(vec2 u){
  float t=now(),v=u.y;
  vec3 p=stamenAt(seat,trait,v,t),go=stamenAt(seat,trait,min(1.,v+.02),t)-stamenAt(seat,trait,max(0.,v-.02),t);
  vec3 side=normalize(cross(go,eyePoint()-p)+vec3(1e-6));
  // A thread with a knob of pollen across its end.
  float knob=smoothstep(.955,.97,v)*smoothstep(1.,.985,v);
  // Never thinner than a pixel, or it falls apart into dots.
  return p+side*(u.x-.5)*max(seat.w*size*(.016*(1.-.45*v)+.036*knob),.0022*length(eyePoint()-p));
}
`
const thread=TONES+velvet.slice(velvet.indexOf('uniform float fall'),velvet.indexOf('vec4 paint'))+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,k=h.uv.x*2.-1.,id=h.trait.w,pull=drawn(t),left=leftOf(v,lattice(vec3(v*9.,id*9.,2.)),t,.35*id);
  if(left<=0.)discard;
  float knob=smoothstep(.95,.965,v),round1=sqrt(max(0.,1.-k*k)),run=smoothstep(.22,.0,abs(v-fract(t*.55+id*3.)))*(1.-knob);
  vec3 col=mix(deep*.7,mix(deep,body,.65),v)*(.35+.75*round1)+mix(body,glow,.5)*(.28*pow(round1,6.)+.35*run);
  col=mix(col,mix(body,glow,.62)*(.55+1.05*round1),knob);
  col+=mix(body,glow,.6)*pull*(1.1*smoothstep(1.-pull*1.05,1.,v)+1.5*knob);
  col+=glow*2.4*smoothstep(.12,0.,left);
  return vec4(col*(.75+.25*force),smoothstep(1.,.72,abs(k)));
}
`
// seat: foot and head height; trait: lean, moment, thickness, own number.
const stalk=gl`
vec3 surface(vec2 u){
  float t=now(),grown=smoothstep(trait.y,trait.y+.95,t),v=u.y*grown,a=u.x*6.28318,h=seat.w*size;
  vec3 c=vec3(seat.x,0.,seat.z)+vec3(sin(v*2.2)*.10*trait.x,v*seat.y,sin(v*3.+1.)*.05*trait.x);
  c+=(wander((t-v*.3)*.16*way,trait.w*7.+pattern*.1)*.05*wild)*v*v;
  if(seat.w<0.){
    // The short stalks that carry the flowers round the head.
    float r=trait.z*(1.-.3*v);vec3 foot=vec3(0.,seat.y-.16*size,0.),p=mix(foot,seat.xyz,v)+vec3(0.,.05*sin(3.14*v),0.)*size;
    vec3 out1=normalize(vec3(seat.x,0.,seat.z)+1e-4),side=vec3(-out1.z,0.,out1.x);
    return p+(side*cos(a)+vec3(0.,1.,0.)*sin(a))*r;
  }
  float r=trait.z*(1.-.35*v)*(1.+.9*smoothstep(.93,1.,u.y)*smoothstep(1.,.985,u.y));
  return c+vec3(cos(a),0.,sin(a))*r*smoothstep(1.,.995,u.y);
}
`
const bark=TONES+flower.slice(flower.indexOf('float drawn'),flower.indexOf('vec3 breeze'))+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,main=step(1.6,h.seat.y),climb=smoothstep(${FIRE-1.6},${FIRE-.6},t),fed=smoothstep(.22,.0,abs(v-climb*1.15))*main*smoothstep(0.,.08,climb)*step(t,${FIRE});
  float n=strata(vec3(h.uv.x*5.,v*9.,h.trait.w*7.)),left=1.2-1.45*smoothstep(${ASH+.2},${ASH+1.7},t)*1.05-.35*v-.4*(n-.5);
  if(left<=0.)discard;
  vec3 col=mix(vec3(.010,.022,.012),vec3(.040,.075,.026),keyed(h.normal)*(.5+.8*n))+deep*(.05+.40*smoothstep(.70,1.,v))+body*.20*fresnel(h.normal,h.view,3.);
  col+=mix(body,glow,.45)*2.*fed+mix(deep,body,.5)*drawn(t)*.35*main;
  return vec4(col+mix(body,glow,.5)*2.4*smoothstep(.14,0.,left),1.);
}
`
// Fire that leaves each stamen, falls slowly and crackles out.
const shots=`float now(){return life*cycle;}\nuniform float force;\n`+flower+gl`
uniform vec4 heads[9];
float went(vec4 seat){return (life*cycle-${FIRE}-seat.z*.16)/seat.w;}
vec3 wayOf(float v){
  float s=max(0.,went(seat)*seat.w-v*(.16+.95*clamp(went(seat),0.,1.)));
  vec4 head=heads[int(seat.x)],t4=vec4(head.w,seat.y,0.,trait.w);
  vec3 from=stamenAt(vec4(head.xyz,1.),t4,1.,${FIRE}),out1=normalize(from-vec3(0.,${(TALL-.25).toFixed(2)},0.)+vec3(0.,.35,0.));
  float q=(1.-exp(-1.9*s))/1.9,speed=(5.4+4.6*trait.y)*force;
  vec3 p=from+out1*q*speed*size+wander(s*.22*way,trait.w*30.)*.20*wild*s;
  p.y-=1.25*s*s*(.7+.5*trait.z);
  p.y=max(p.y,.03);
  return p;
}
float powerOf(vec4 seat,vec4 trait,float v){
  float b=went(seat);
  return b<0.||b>1.?0.:smoothstep(0.,.02,b)*pow(1.-b,.8)*(1.-.75*v)*(.65+.35*sin(life*cycle*(30.+20.*trait.y)+v*9.))*1.9;
}
`
const soil=TONES+gl`
uniform float fire;
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${FIRE},n=strata(vec3(p*1.6,pattern)),run=s>0.?s*5.2:0.;
  // Veins in the earth feed the flower, then the light runs back out.
  float branch=abs(sin(a*4.+2.6*n+r*.8+pattern)),vein=smoothstep(.16,.0,branch/(.6+r*.35))*smoothstep(4.6,.3,r);
  float inwards=smoothstep(.5,.0,abs(r-4.4*(1.-smoothstep(${FIRE-2.2},${FIRE-.9},t))))*step(t,${FIRE-.8});
  float ring=s>0.?exp(-pow((r-run-.4*(n-.5))/(.16+.12*s),2.))*exp(-1.1*s):0.;
  float bed=smoothstep(3.6,.0,r+1.4*(n-.5))*(.20*smoothstep(.2,2.,t)+.55*exp(-1.1*max(0.,s))*step(0.,s)+.20*step(0.,s))*(1.-smoothstep(${ASH+.6},${ASH+2.},t));
  float light=vein*(inwards*1.1+.55*bed)+ring*1.1+bed*.42;
  return vec4(mix(deep,mix(body,glow,.5*ring),clamp(ring+vein*inwards,0.,1.))*(.7+1.2*ring+vein),min(1.,light));
}
`
// Glowing scraps of petal: they leave a burning flower and climb.
const scrap=gl`
vec4 mote(float l){
  float t=l*cycle,s=t-seat.w,b=s/trait.w;
  if(b<0.||b>1.)return vec4(0.);
  vec3 p=seat.xyz+vec3(0.,1.,0.)*(.35*s+.55*s*s*(.4+trait.y)/(1.+.5*s))+wander(s*.34*way,trait.x*40.)*wild*(.18+.34*s);
  return vec4(p,(.012+.034*pow(trait.z,3.))*smoothstep(0.,.1,b)*(1.-b));
}
`
const cinder=TONES+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f*vec2(1.,1.+vTrait.x)),blink=.6+.4*sin(vTrait.y*90.+f.y*3.);
  if(r>1.)discard;
  float core=pow(1.-r,1.6);
  return vec4(mix(mix(deep,body,.5+.5*vTrait.x),glow,core*.8)*(1.+2.*core)*blink,min(1.,core*1.4));
}
`
// 3. A red spider lily that burns.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll,count}=own,k=own.size
  const w=wonder(group,recipe,own,{spots:[[0,TALL*k,0],[0,.04,0],[0,TALL*k-.35,0]],uniforms:{fire:{value:FIRE}}}),{H,M,G,s,detail,uniforms,crowd,thin}=w,base={uniforms,detail}
  // One after another round the stalk, across it, or all from one side.
  const moment=[i=>i/count,i=>((i*5)%count)/count,i=>Math.abs(i-count/2)*2/count][own.order]
  const heads=Array.from({length:count},(_,i)=>{const a=spread(count,i)*6.283+roll.range(-.12,.12);return {seat:[Math.cos(a)*.40*k,(TALL+.10)*k+roll.range(-.06,.06),Math.sin(a)*.40*k,1],look:a,at:1.15+1.5*moment(i)}})
  const plants=thin(Array.from({length:own.field},(_,i)=>{
    const [a,r]=fields[own.layout](spread(own.field,i),roll),x=Math.cos(a)*r*k,z=Math.sin(a)*r*k*.8,y=roll.range(.55,1.05)
    return {x,y,z,at:FIRE+.10+r/5.2,id:roll.next()}}))
  const bloom=plants.flatMap(p=>Array.from({length:detail.pick(5,4,3)},(_,j)=>({seat:[p.x,p.y*k,p.z,.34],look:j*1.2566+p.id*6,at:p.at+.75+.05*j})))
  const petals=[...heads.flatMap(h=>Array.from({length:6},(_,j)=>[h.seat,[h.look,(j+(j%2)*.16)*1.0472,h.at,roll.next()]])),...bloom.flatMap(h=>Array.from({length:5},(_,j)=>[h.seat,[h.look,j*1.2566,h.at,roll.next()]]))]
  const long=heads.flatMap(h=>Array.from({length:7},(_,j)=>[h.seat,[h.look,(j+.5)*.8976+roll.range(-.1,.1),h.at,roll.next()]])),short=bloom.flatMap(h=>Array.from({length:3},(_,j)=>[h.seat,[h.look,j*2.094+.5,h.at,roll.next()]]))
  const list=rows=>copiesOf(rows.length,i=>rows[i])
  mark(group,{name:'Veins in the earth',radius:7.4,...base,paint:G+soil,order:1})
  surface(group,{name:'Stalks',columns:detail.pick(9,6,5),rows:detail.pick(20,12,7),closed:true,...base,copies:list([[[0,TALL*k+.06,0,1],[1,.0,.040,.5]],...plants.map(p=>[[p.x,p.y*k,p.z,.5],[p.id-.5,p.at-.35,.014,p.id]]),...heads.map(h=>[[h.seat[0],h.seat[1],h.seat[2],-1],[h.look,.75,.030,roll.next()]])]),shape:H+stalk,paint:H+bark})
  surface(group,{name:'Petals',columns:detail.pick(4,3,2),rows:detail.pick(20,12,7),...base,copies:list(petals),shape:H+petal,paint:H+velvet})
  surface(group,{name:'Stamens',columns:2,rows:detail.pick(40,28,16),...base,copies:list([...long,...short]),shape:H+strand,paint:H+thread,transparent:true,order:3})
  const far=long.length
  w.ribbons({name:'Fire of the stamens',way:shots,count:Math.round(far*1.8),wide:.10,rows:[36,22,12],
    extra:{heads:{value:Array.from({length:9},(_,i)=>{const h=heads[i%count];return new Vector4(...h.seat.slice(0,3),h.look)})}},
    fill:i=>{const c=i%far,h=Math.floor(c/7);return [[h,long[c][1][1]+(i>=far?.4:0),roll.next(),roll.range(1.1,1.9)],[roll.next(),roll.next(),roll.next(),roll.next()]]}})
  const burning=[...heads.map(h=>[h.seat[0]*4,h.seat[1]+roll.range(-.2,.5),h.seat[2]*4]),...plants.map(p=>[p.x,p.y,p.z])]
  motes(group,{name:'Embers',...base,mote:M+scrap,speck:cinder,stretch:2.,copies:copiesOf(crowd(520,60),i=>{const p=burning[i%burning.length]
    return [[p[0]+roll.range(-.6,.6),p[1]+roll.range(-.4,.5),p[2]+roll.range(-.6,.6),i%5?roll.range(ASH-1,ASH+1.2):roll.range(1.4,FIRE)],[roll.next(),roll.next(),roll.next(),roll.range(1,2.2)]]})})
  w.lights([{kind:'gather',spot:0,at:s(FIRE),span:1.2,radius:2.6,power:.7},{kind:'flash',spot:0,at:s(FIRE),span:.6,radius:4.4,power:1.15},{kind:'ring',spot:1,at:s(FIRE+.05),span:.9,radius:5.6,power:.6}])
  w.sparks([{mode:'gather',spot:0,at:s(FIRE-.05),count:150,span:1.3},{mode:'burst',spot:0,at:s(FIRE),count:260,span:1.5}],{pullOf:[2.6,.8,.7,-.2],throwOf:[8,1,2.2,.1],grain:[.007,.026],stretch:6})
  return lamp(w,[{at:1.2,rise:1.5,hold:1.6,fall:.6,power:5,place:[0,TALL,.8]},{at:FIRE,rise:.05,hold:.3,fall:1.4,power:30,place:[0,TALL,.6]},{at:FIRE+.7,rise:.6,hold:1.4,fall:1.6,power:10,place:[0,1.4,1]}])
}
