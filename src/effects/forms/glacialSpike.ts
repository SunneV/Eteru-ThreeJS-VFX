import {NormalBlending} from 'three'
import {contacts} from '../../engine/events/index.js'
import {bodies,clockOf,copiesOf,crystal,detailOf,dice,falls,FROST,gainOf,iceSkin,mark,motes,paletteOf,strikes,volume} from '../../core/formKit/index.js'

// Cold runs together under a snow cloud and a cluster of icicles grows down
// from it. Its root cracks, the mass drops point first, and the ground answers
// with a wave of spikes. At last the mass splits and slides apart.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(4,8),direction:roll.sign(),pattern:roll.int(11,19),debris:roll.int(14,26),order:roll.range(0,30),size:roll.range(.94,1.1)}
}
// seat: angle, distance, lean, kind (0 mass, 1 answering spike, 2 shard).
// trait: length, thickness, id, delay.
const pose=`
uniform float life,hit,way,size;
float tipOf(float t){
  float grow=smoothstep(0.,hit*.55,t),drop=clamp((t-hit*.62)/(hit*.38),0.,1.);
  return mix(3.7-1.35*grow+.015*sin(t*400.)*smoothstep(hit*.45,hit*.62,t)*(1.-drop),-.34,drop*drop);
}
void tilt(inout vec3 p,inout vec3 n,float a,float b){
  mat2 m=spun(b),k=spun(a);
  p.xy=m*p.xy;n.xy=m*n.xy;p.xz=k*p.xz;n.xz=k*n.xz;
}
void pose(inout vec3 p,inout vec3 n){
  float kind=seat.w,id=trait.z,after=life-hit;
  vec3 wide=vec3(trait.y*trait.x,trait.x,trait.y*trait.x)*size;
  if(kind<.5){
    // Icicles hang: the point looks down, the root is worn thin.
    float grow=smoothstep(.02+.05*trait.w,hit*(.4+.12*trait.w),life-.03*trait.w);
    p.xz*=mix(.62,1.,smoothstep(0.,.3,p.y));
    p*=wide*vec3(mix(.3,1.,grow),grow,mix(.3,1.,grow));
    p.yz=vec2(wide.y-p.y,-p.z);n.yz=-n.yz;
    vec3 heart=vec3(0.,wide.y*.5,0.);
    // The end: every icicle leans out of the cluster, slides down and is gone.
    float part0=smoothstep(.55,.95,(after/(1.-hit))+.16*(id-.5));
    p-=heart;p*=1.-.55*part0;
    tilt(p,n,seat.x,-seat.z*way*.0-seat.z-part0*(.5+.8*id));
    p+=heart;
    p.xz+=vec2(cos(seat.x),sin(seat.x))*(seat.y*size+part0*(.5+.5*id));
    p.y+=tipOf(life)+(trait.w>0.?.85*trait.w*size:0.)-part0*part0*2.3;
    mat2 turn=spun(way*(.5*life+.02*sin(max(0.,after)*300.)*exp(-max(0.,after)*22.)));
    p.xz=turn*p.xz;n.xz=turn*n.xz;
    return;
  }
  if(after<=0.){p=vec3(0.);return;}
  if(kind<1.5){
    float t=after-trait.w,up=t<=0.?0.:1.-exp(-t*60.)*cos(t*55.);
    if(up<=0.){p=vec3(0.);return;}
    p*=wide*vec3(1.,up,1.);
    tilt(p,n,seat.x,-seat.z);
    p.xz+=vec2(cos(seat.x),sin(seat.x))*seat.y*size;
    p.y-=.08+1.5*wide.y*smoothstep(.72,1.,(after/(1.-hit))+.12*(id-.5));
    return;
  }
  float t=after*3.1;
  p=(p-vec3(0.,.5,0.))*wide*(1.-smoothstep(.6,.95,after/(1.-hit)));
  float s=min(t,.75);
  mat2 a=spun(s*(16.*id-5.)),b=spun(s*(9.-15.*id)+id*9.);
  p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
  vec3 c=vec3(cos(seat.x),0.,sin(seat.x))*(.3+seat.y*(1.-exp(-2.6*t)));
  c.y=max(.05,.2+seat.z*t*3.2-4.6*t*t);
  p+=c;
}
`
const paint=iceSkin+`
uniform float life,hit,order;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float id=h.trait.z,after=max(0.,life-hit),kind=h.seat.w;
  vec3 col=iceSkin(h,h.rest*vec3(h.trait.x*h.trait.y,h.trait.x,h.trait.x*h.trait.y),id+order);
  // Fresh cracks run up from the point after the blow and let light through.
  if(kind<.5){
    vec2 c=plates(vec3(h.rest.xz*7.*h.trait.y,h.rest.y*3.2)+order+id*7.);
    float run=smoothstep(1.2,.9,h.rest.y+after*5.)*0.+smoothstep(0.,.12,after-.05*(1.-h.rest.y));
    float seam=smoothstep(.05,.0,c.y-c.x)*run;
    col+=mix(body,glow,.7)*seam*(.35+1.1*exp(-after*7.));
    col+=mix(deep,body,.6)*.35*exp(-after*6.)*step(.0001,after)*smoothstep(.4,1.,h.rest.y);
  }else col+=mix(deep,body,.5)*.55*exp(-max(0.,after-h.trait.w)*12.)*(1.-h.rest.y);
  // Snow lies on what looks up.
  float snow=smoothstep(.35,.8,h.normal.y+.5*(strata(h.pos*5.)-.5))*(kind<.5?smoothstep(.5,.1,h.rest.y):.6);
  col=mix(col,mix(deep*.35,vec3(.62,.7,.78),keyed(h.normal)),snow*.85);
  return vec4(col*mix(.4,1.,smoothstep(0.,.3,h.pos.y)),1.);
}
`
const density=`
uniform float life,hit,order;
float density(vec3 p){
  float rim=1.9*(1.-length(p*vec3(1.,1.1,1.)))-.62;
  if(rim<-1.1)return 0.;
  vec3 q=vec3(p.x*3.4,p.y*1.6,p.z*2.2)+vec3(life*1.1,order,life*.8);
  float n=strata(q+.8*lattice(q*.9)),puff=1.-abs(2.*lattice(q*2.2+n)-1.);
  float gather=smoothstep(-.1,hit*.4,life)*(1.-smoothstep(hit+.05,hit+.42,life));
  return max(0.,rim+3.*(n-.5)+.8*(puff-.5)-1.6*(1.-gather));
}
`
const tint=`
uniform vec3 deep,body,glow;
vec3 tint(vec3 p,float d,float depth){
  float top=clamp(.5+.6*p.y,0.,1.);
  vec3 col=mix(deep*.12+vec3(.02,.025,.035),vec3(.2,.24,.3),top)*(1.-.5*depth);
  return col+mix(deep,body,.5)*.4*exp(-6.*dot(p.xz,p.xz))*smoothstep(.3,-.6,p.y)*(1.-depth);
}
`
const frost=`
uniform float life,hit,order;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float after=life-hit,n=strata(vec3(p*2.6,order));
  if(after<0.){
    // Its shadow, and rime where the cold already touches the ground.
    float near=life/hit,shade=exp(-r*r*mix(.8,3.5,near))*near;
    return vec4(vec3(.004,.007,.012),shade*.75);
  }
  float reach=3.4*(1.-exp(-after*11.))*(.72+.5*lattice(vec3(cos(a)*2.4,sin(a)*2.4,order)));
  if(r+.5*(n-.5)>reach+.45)discard;
  // Fern frost: feathers that branch away from the wound.
  float w=.5236,b=abs(mod(a+.5*(n-.5),w)-w*.5)*r,barb=abs(fract(r*3.4-b*4.4+.4*n)-.5),fern=max(smoothstep(.035,0.,b),smoothstep(.17,.03,barb)*smoothstep(.42*r,.05*r,b));
  float cover=smoothstep(reach,reach*.55,r+.5*(n-.5)),leave=1.-smoothstep(.86,1.,life);
  vec2 c=plates(vec3(p*1.6,order)+.25*n);
  float crack=smoothstep(.08,.01,c.y-c.x)*smoothstep(2.2,.4,r+.7*(n-.5));
  float edge=exp(-pow((r-reach)/.18,2.))*exp(-after*7.);
  vec3 col=mix(deep*.35,mix(body,vec3(.6,.7,.8),.6)*.42,.35*n+.65*fern);
  col=mix(col,deep*.12,crack)+mix(body,glow,.6)*(edge*.9+crack*exp(-after*8.)*.9);
  return vec4(col,clamp(cover*(.5+.42*fern)+crack*.6*cover+edge*.6,0.,.94)*leave);
}
`
const mote=`
uniform float hit;
vec4 mote(float t){
  float id=trait.z,a=trait.x*6.2832,kind=seat.w,born=kind<.5?seat.x*hit*.8:hit+.05*seat.x+(kind>1.5?0.:.25*seat.x),age=(t-born)/trait.w;
  if(age<=0.||age>=1.)return vec4(0.);
  vec3 p;
  if(kind<.5){
    // Flakes are drawn in under the cloud.
    float r=(.5+1.7*trait.y)*(1.-.75*age);
    p=vec3(cos(a+2.4*age)*r,3.9-1.1*id-.7*age,sin(a+2.4*age)*r*.7)+wander(age+id,id*19.)*.2;
    return vec4(p,(.014+.016*id)*sin(3.1416*age));
  }
  if(kind<1.5){
    p=vec3(cos(a),0.,sin(a))*(.3+2.4*trait.y*(1.-exp(-2.5*age)))+wander(age+id,id*23.)*.2*age;
    p.y=.1+(1.2+2.2*id)*age-(.9+2.2*id)*age*age;
    return vec4(p,p.y<0.?0.:(.012+.02*id)*(1.-age));
  }
  p=vec3(cos(a),0.,sin(a))*(.5+2.5*trait.y*(1.-exp(-3.2*age)))+wander(age*.7+id,id*13.)*.3*age;
  p.y=.18+.7*age*(.3+id);
  return vec4(p,(.17+.55*age)*(.6+.6*id));
}
`
const speck=`
uniform float life;
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  if(vSeat.w<1.5){float c=pow(1.-r,1.5),s=.4+1.2*pow(abs(sin(life*60.+vTrait.z*40.)),4.);return vec4(mix(body,glow,.4+.6*c)*s*(.5+c),c);}
  vec3 q=vec3(f*1.3+vTrait.z*40.,life*3.);
  float n=strata(q+.7*lattice(q*1.6)),a=smoothstep(1.,.1,r+.9*(n-.5))*(1.-smoothstep(.75,1.,life));
  return vec4(mix(deep*.3,vec3(.42,.5,.58),clamp(.4+.5*f.y+.7*(n-.5),0.,1.)),a*.4);
}
`

export default function glacialSpike(group,recipe){
  const {roll,layout,count,direction,pattern,debris,order,size}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe)
  const hit=contacts(recipe)[0]?.at??.41
  const uniforms={...paletteOf(recipe),...clock.uniforms,hit:{value:hit},way:{value:direction},size:{value:size},order:{value:order}}
  // One heavy icicle with a skirt, three of a kind, or a wide comb.
  const main=[[[0,0,0,0],[3.1,.95,roll.next(),0]]]
  if(layout===1)main[0]=[[0,.26,.05,0],[2.9,.85,roll.next(),0]],main.push([[2.1,.3,.08,0],[2.5,.85,roll.next(),.2]],[[4.2,.3,.08,0],[2.15,.9,roll.next(),.4]])
  const skirt=Array.from({length:count},(_,i)=>{const a=i/count*6.283+roll.range(-.25,.25),far=layout===2?roll.range(.45,1.05):roll.range(.32,.62);return [[a,far,roll.range(.02,.16),0],[roll.range(.8,2.1)*(layout===2?1.1:1),roll.range(.75,1.1),roll.next(),roll.range(.55,1.9)]]})
  const answer=Array.from({length:pattern},(_,i)=>{const a=i*2.4+order,r=.75+1.75*Math.sqrt((i+.5)/pattern);return [[a,r,.25+.18*r+roll.range(-.1,.1),1],[roll.range(.6,1.5)*(1.5-.35*r),roll.range(.85,1.3),roll.next(),r*.03]]})
  const shards=Array.from({length:detail.copies(debris,6)},()=>[[roll.range(0,6.28),roll.range(.6,2.4),roll.range(.3,1.3),2],[roll.range(.12,.34),roll.range(1.5,3),roll.next(),0]])
  const all=[...main,...skirt,...answer,...shards]
  mark(group,{name:'Frost',radius:4,uniforms,detail,paint:frost})
  bodies(group,{name:'Ice',geometry:crystal(roll,{sides:7,radius:.16,shoulder:.55,rings:detail.pick(4,2,1)}),uniforms,detail,pose,paint,copies:copiesOf(all.length,i=>all[i])})
  const cloud=volume(group,{name:'Snow cloud',centre:[0,4.35,-.3],radii:[2.4,.85,1.3],uniforms,detail,density,tint,strength:6,steps:[13,9,6],order:3})
  motes(group,{name:'Flakes and cold',detail,uniforms,mote,speck,stretch:1.2,blending:NormalBlending,order:5,copies:copiesOf(detail.copies(190,30),i=>[[roll.next(),0,0,i%6===0?2:i%2],[roll.next(),roll.next(),roll.next(),i%6===0?roll.range(.3,.5):roll.range(.14,.36)]])})
  // The sky pulls its cold together, the spike comes down on a trail of
  // vapour and the ground answers with needles, a shell and a white wave.
  const cycle=recipe.duration,fall=falls([{from:[0,7.5,-.4],to:[0,.3,0],at:hit,span:Math.min(.55,hit*cycle)}],{ease:[.4,.6],more:[[0,.04,0],[0,4.6,-.3]]}),a=gainOf(group,recipe,{size,direction,pattern:order},{spots:fall.spots,style:FROST})
  strikes(a,[{at:hit,ground:2,radius:7.4,power:1.3},{at:hit+.14/cycle,ground:2,radius:8.6,power:.7}],{gather:0,bells:[[1.5,4.8,.3],[1,4.4,1.3],[.4,3.6,2.4]],span:1,shell:.66,extra:[...fall.beads(a,{radius:2.6,power:1.3}),{kind:'gather',spot:3,at:hit-.5/cycle,span:.6,radius:3.6,power:1.4}]})
  fall.tails(a,{per:9,wide:.7,length:[.2,.5],loose:.5})
  a.ribbons({name:'Frozen air',spot:2,at:[hit,hit+.02],span:1.2,count:22,wide:.42,way:'outward',coil:[5.6,.4,.95,1.1]})
  a.rime([{spot:2,at:hit,span:2,radius:5.6,grow:.6}])
  a.puffs({spot:2,at:[hit,hit+.02,hit+.05],span:2,count:22,push:[4.6,.8,1.3],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.4})
  a.sparks([...fall.sheds(a,120,.9),{mode:'burst',spot:0,at:hit,count:300,span:1.7},{mode:'rise',spot:2,at:hit,count:100,span:2}],{throwOf:[14,.85,9,.25],shedOf:[1.4,.1,1.2,.4],airOf:[3.4,2.6,1,.6],stretch:8,grain:[.014,.055]})
  return a.with(t=>{clock.tick(t);cloud.visible=clock.uniforms.life.value<hit+.46})
}
