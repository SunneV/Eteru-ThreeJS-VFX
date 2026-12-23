import {contacts} from '../../engine/events/index.js'
import {bodies,boulder,clockOf,copiesOf,detailOf,dice,emberSkin,falls,FIRE,flightBloom,flightFlames,flightHead,flightOf,flightSmoke,gainOf,mark,paletteOf,strikes,surface} from '../../core/formKit/index.js'

// A mountain of burning rock tears down through the sky. The ground gives way
// in a ragged wall of broken crust around a lake of melt that slowly closes.
export function plan(seed){
  const roll=dice(seed),layout=roll.int(0,2)
  return {roll,layout,count:layout===1?roll.int(4,6):layout===2?3:1,direction:roll.sign(),pattern:roll.range(0,40),debris:roll.int(18,30),size:roll.range(.9,1.12),ending:roll.range(-1,1)}
}
// Rocks: [across, up, back on the path, radius].
const swarms=[
  ()=>[[0,0,0,1.12]],
  // A core with a train of splinters.
  (roll,n)=>[[0,0,0,.92],...Array.from({length:n-1},(_,i)=>[roll.range(-1.3,1.3),roll.range(-.9,.9),.35+.45*i,roll.range(.24,.46)])],
  // Bursts high up and strikes with three fists.
  (roll,n)=>Array.from({length:n},(_,i)=>{const a=i*2.09+roll.range(-.3,.3);return [Math.cos(a)*.85,Math.sin(a)*.5,.12*i,roll.range(.62,.78)]})
]
// seat: offsets and radius for rocks, way for ejecta. trait.w 0: rock, 1: ejecta.
const pose=flightHead+`
uniform float apart;
void pose(inout vec3 p,inout vec3 n){
  float id=trait.z,after=clock-flight.x;
  if(trait.w<.5){
    float at=clock-.022*seat.z,open=mix(1.,smoothstep(.1,flight.x,clock),apart);
    if(at>=flight.x||at<0.){p=vec3(0.);return;}
    mat3 frame=flightFrame(at);
    p*=trait.x;
    mat2 a=spun(clock*(5.+6.*id)+id*9.),b=spun(clock*(3.-6.*id));
    p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
    p+=flightAt(at)+frame*vec3(seat.x,0.,seat.y)*open;
    return;
  }
  if(after<=0.){p=vec3(0.);return;}
  // Slabs of crust: thrown, rolling out, sinking with the end.
  vec3 slab=.5+cellular3(vec3(id*71.,id*13.,5.))*vec3(.9,.6,.8);
  p*=slab*trait.x;n=normalize(n/slab);
  float t=after*2.3,s=min(1.,t/seat.w);
  mat2 a=spun(s*(9.*id+4.)),b=spun(s*(7.-9.*id)+seat.x);
  p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
  float r=seat.y*(1.-pow(1.-s,1.7))+.75;
  p.xz+=vec2(cos(seat.x),sin(seat.x))*r;
  float hop=s<.75?s/.75:(s-.75)/.25;
  p.y+=.25*trait.x+4.*hop*(1.-hop)*(s<.75?seat.z:.12*seat.z)-trait.x*1.1*smoothstep(.86,1.,clock);
}
`
const paint=emberSkin+`
uniform float clock,pattern;
uniform vec4 flight;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float id=h.trait.z,after=max(0.,clock-flight.x),piece=h.trait.w;
  vec3 q=h.rest*h.trait.x*1.5+pattern+id*7.;
  float air=smoothstep(.0,.2,clock),n=strata(q*1.3);
  float heat=mix(air*(.72+.4*n),1.15*exp(-after*(2.4+2.*id))*(.5+.9*n),piece);
  vec3 col=emberSkin(h,q,id,heat);
  // The brow glows white in the air it presses together.
  if(piece<.5){
    float brow=smoothstep(.1,.95,dot(h.normal,normalize(vec3(0.,-1.,.15))));
    col+=mix(body,glow,.5)*brow*air*(.3+.55*n);
    col+=deep*.5*fresnel(h.normal,h.view,1.6);
  }
  return vec4(col,1.);
}
`
// The crater: a wall of crust that folds outwards round a floor of melt.
const crater=flightHead+`
uniform float pattern,size;
float lip(float a){return 1.85*size*(1.+.34*(lattice(vec3(cos(a)*1.5,sin(a)*1.5,pattern))-.5)+.14*(lattice(vec3(cos(a)*4.6,sin(a)*4.6,pattern+3.))-.5));}
vec3 surface(vec2 u){
  float a=u.x*6.2832,after=clock-flight.x;
  if(after<=0.)return vec3(0.,-.3,0.);
  float up=1.15*(1.-exp(-after*34.)*cos(after*46.))*(1.-smoothstep(.84,1.,clock)),r0=lip(a),v=u.y;
  float r=r0*(v<.55?v/.55:1.+(v-.55)*1.9),x=(r-r0)/size;
  vec3 g=vec3(cos(a)*r,sin(a)*r,pattern);
  // Slabs stand at different heights and lean out.
  vec2 c=plates(vec3(cos(a)*r0*1.5,sin(a)*r0*1.5,x*1.1+pattern));
  float slab=cellular(floor(vec3(cos(a)*r0*1.9+20.,sin(a)*r0*1.9+20.,pattern))),wall=x<0.?exp(-x*x/.045):exp(-x*x/.3);
  float high=.85*size*wall*(.42+.75*slab)*(.7+.6*lattice(g*2.6))-.16*smoothstep(.12,.0,c.y-c.x)*wall;
  float floory=.035+.05*lattice(vec3(g.xy*2.4,clock*7.))*smoothstep(0.,-.35,x);
  float grow=1.-exp(-after*26.);
  return vec3(cos(a)*r*grow,up*high+floory*step(x,.0)-.03*smoothstep(.5,.9,x)-.2*smoothstep(.85,1.,clock),sin(a)*r*grow*.92);
}
`
const craterPaint=emberSkin+`
uniform float clock,pattern,size;
uniform vec4 flight;
vec4 paint(Hit h){
  float after=max(0.,clock-flight.x),v=h.uv.y,inside=smoothstep(.56,.4,v);
  vec3 q=h.pos*1.7+pattern;
  float n=strata(q*1.2),cool=exp(-after*1.5),a=1.06-v-.5*(n-.35)*smoothstep(.6,1.,v)-1.2*smoothstep(.9,1.,clock);
  if(a<=0.||after<=0.)discard;
  vec3 col=v<.42?vec3(0.):emberSkin(h,q,1.,mix(.95*exp(-after*4.)*smoothstep(1.,.5,v),1.05*cool,inside)*(.55+.8*n));
  // Melt: bright channels between plates of crust that grow together.
  if(v<.5){
    vec3 w=vec3(h.pos.xz*1.9,pattern+after*.6)+.4*n;
    vec2 c=plates(w);
    float seam=c.y-c.x,crust=smoothstep(.02+.5*exp(-after*3.2),.1+.6*exp(-after*3.2),seam);
    vec3 melt=mix(mix(deep*1.1,body,.55),mix(body,glow,.7),smoothstep(.5,.0,seam)*cool)*(1.15*cool+.2);
    vec3 skin=mix(vec3(.02,.012,.011),deep*.35,n)*(.4+keyed(h.normal));
    col=mix(col,mix(melt,skin,crust),smoothstep(.5,.42,v));
  }
  return vec4(col*(1.-smoothstep(.9,1.,clock)*.8),1.);
}
`
// Scorched ground: light of the fall, the shock, cracks that keep their heat.
const scar=`
uniform float clock,pattern,size;
uniform vec4 flight;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float after=clock-flight.x,n=strata(vec3(p*1.3,pattern));
  if(after<0.){
    float near=clock/flight.x;
    float spot=exp(-r*r/(.5+3.*(1.-near)))*near*near;
    return vec4(mix(deep,body,.5)*spot*.75*(.5+n),spot*.5);
  }
  if(r>4.9)discard;
  float leave=1.-smoothstep(.86,1.,clock),run=5.*(1.-exp(-after*9.)),ray=lattice(vec3(cos(a)*4.,sin(a)*4.,pattern))+.4*lattice(vec3(cos(a)*11.,sin(a)*11.,r*.6));
  vec2 c=plates(vec3(p*1.25,pattern)+.3*n);
  float reach=smoothstep(run*.95,run*.5,r)*smoothstep(4.6,1.8,r+1.6*(ray-.7));
  float crack=smoothstep(.12*(1.3-r/4.6),0.,c.y-c.x)*reach;
  float soot=smoothstep(4.4,1.3,r+1.9*(ray-.7))*min(1.,after*20.);
  float shock=exp(-pow((r-run)/.28,2.))*exp(-after*7.)*(.4+n);
  vec3 col=mix(vec3(.012,.009,.008),vec3(.03,.022,.018),n);
  col+=mix(mix(deep,body,.5),glow,.35*exp(-after*4.))*crack*1.25*exp(-after*(1.2+.5*r));
  col+=mix(deep,body,.35)*.32*exp(-r*.75)*exp(-after*2.6)*n+mix(body,glow,.3)*shock*.6;
  return vec4(col,clamp(max(max(soot*(.55+.4*n),crack),shock*.7),0.,.96)*leave);
}
`

export default function giantMeteor(group,recipe){
  const {roll,layout,count,direction,pattern,debris,size,ending}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe)
  const flight=flightOf(group,recipe,{from:[-5.6*direction,8.4,-3.2],to:[0,.45,0],hit:contacts(recipe)[0]?.at??.41}),rocks=swarms[layout](roll,count)
  const uniforms={...paletteOf(recipe),...clock.uniforms,...flight.uniforms,wild:{value:recipe.turbulence??1},pattern:{value:pattern},size:{value:size},ending:{value:ending},apart:{value:layout===2?1:0}}
  const fire={uniforms,detail,roll}
  mark(group,{name:'Scar',radius:5,uniforms,detail,paint:scar})
  surface(group,{name:'Crater',columns:detail.pick(120,72,32),rows:detail.pick(34,20,10),uniforms,detail,shape:crater,paint:craterPaint})
  bodies(group,{name:'Rock',geometry:boulder(roll,{size:[2,2,2],detail:detail.pick(5,3,1),chips:16,rough:.045}),uniforms,detail,pose,paint,copies:copiesOf(rocks.length+debris,i=>{
    if(i<rocks.length){const [x,y,back,radius]=rocks[i];return [[x,y,back,0],[radius*size,0,roll.next(),0]]}
    const large=i%4===0
    return [[(i*2.4)%6.283+roll.range(-.3,.3),large?roll.range(.7,1.7):roll.range(1.2,3.6),large?roll.range(.5,1.3):roll.range(1.2,3.4),roll.range(.55,1)],[large?roll.range(.26,.44):roll.range(.07,.22),0,roll.next(),1]]
  })})
  flightFlames(group,{...fire,count:detail.pick(16,12,7),root:.85*size,long:1.25,wide:2.4})
  flightSmoke(group,{...fire,wide:2.2})
  const bloom=flightBloom(group,{flight,uniforms,detail,radii:[3.3,3.5,2.7],rise:1.95,lobes:[5,4,3],strength:5,steps:[14,10,7]})
  // The sky glows first. The hit shakes loose a real explosion, two shock
  // waves, a wall of dust and lumps of melt.
  const cycle=recipe.duration,hit=flight.hit,fall=falls([{from:[-5.6*direction,8.4,-3.2],to:[0,.45,0],at:hit,span:hit*cycle}],{ease:[.8,.2]}),a=gainOf(group,recipe,{size,direction,pattern},{spots:fall.spots,style:FIRE})
  strikes(a,[{at:hit,ground:2,radius:8,power:1.2},{at:hit+.12/cycle,ground:2,radius:9.5,power:.7}],{gather:0,bells:[[1.5,5.2,.4],[1.2,5,1.1],[.6,4.4,2.2]],span:.75,shell:.7,extra:[...fall.beads(a,{radius:3.4,power:1.3}),{kind:'glow',spot:2,at:hit-.1,span:.8,radius:5}]})
  fall.tails(a,{per:9,wide:.95,length:[.25,.6],loose:.5})
  a.layer('burst',{at:[0,.1,0],from:hit,span:2.4,size:1.5,heavyBurst:true,megaBurst:true,colors:['#3b1509',recipe.colors[1],recipe.colors[2]]})
  a.puffs({spot:2,at:[hit,hit+.02,hit+.05],span:2.4,count:26,push:[6.2,.9,1.7],dark:true,dense:.6})
  a.sparks([...fall.sheds(a,260,1),{mode:'burst',spot:0,at:hit,count:420,span:1.9},{mode:'rise',spot:2,at:hit,count:120,span:2.2}],{throwOf:[17,.8,9,.25],shedOf:[1.8,.1,1.2,.4],airOf:[3.4,3.6,1,.8],stretch:9})
  return a.with(t=>{clock.tick(t);flight.tick(t);bloom()})
}
