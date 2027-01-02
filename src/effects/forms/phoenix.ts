import {DataUtils,Vector2,Vector3} from 'three'
import {gritTile} from '../../core/matter/grit.js'
import {BIRD,FLOWN,TALL,birdAir,birdFigure,birdFlights,birdPlace,clockOf,detailOf,dice,gainOf,groundBlow,mark,paletteOf,phoenixFigure,phoenixLight,phoenixPicture,quillsOf,sealInk,strikes,strokes,sun,tornFire,wingsOf,FIRE} from '../../core/formKit/index.js'

// The summoning, told in shots: a burning feather falls out of the sky and
// sets a circle alight. Out of the circle a bud of wings grows, feather by
// feather, each drawn by a front of golden lace, and tears open. One stroke
// throws the bird off the spot. It tears round the valley with a wing at the
// ground, shoots up with its wings laid back and stops dead: the air it brought
// along goes on as a ring, and out of the blow a sun bursts. In front of it it shows itself whole:
// the light of the sun goes over into its wings, and it cries. Then it tips over
// and falls into the circle, or into the `prey` that a combat gives it: the
// body first, the wings after it, and the sun is drawn down with them. What is
// left is ash, and out of the ash one burning feather rises to where the first
// one came from.
// All moments below are seconds of that take.
const {take:TAKE,lands:LANDS,opens:OPENS,climbs:CLIMBS,soars:SOARS,stops:STOPS,bursts:BURSTS,shows:SHOWS,cries:CRIES,leaves:LEAVES,hits:HITS,reborn:REBORN}=BIRD
const at=seconds=>seconds/TAKE,S=TAKE.toFixed(1),n2=x=>x.toFixed(2)
export function plan(seed){
  const roll=dice(seed)
  return {roll,count:roll.int(2,3),layout:roll.int(0,2),shape:roll.int(0,2),tails:roll.int(5,9),signs:roll.int(8,14),star:roll.int(5,8),
    direction:roll.sign(),size:roll.range(.95,1.08),path:roll.range(.75,1.3),pattern:roll.range(0,40),debris:roll.int(22,29)*50,
    climb:roll.int(0,2),dive:roll.int(0,2),sun:roll.int(0,2)}
}
// Suns: ours on a usual day, a stormy one with many spots and high loops, one
// that hardly boils and shines far.
const storms=[[1,1,1,1],[2.1,1.75,.8,1.9],[-1,.7,1.75,.6]]
const {flight,quillEnd}=phoenixFigure

// Flames on the ground. seat: angle, radius, moment it catches, number.
// trait.w 1: what burns on in the crater, 2: the wave that runs out when the
// wings open and again when the bird strikes.
const circleFlame=`uniform float life,heading;
uniform vec3 prey;
vec3 wayOf(float v){
  float T=life*${S};
  if(trait.w>1.5){
    bool last=T>${n2(HITS)};
    float s=max(0.,T-(last?${(HITS+.06).toFixed(2)}:T>${n2(CLIMBS)}?${n2(CLIMBS+.12)}:${(OPENS+.14).toFixed(2)})),far1=(last?14.:10.)*(1.-exp(-2.*s))*(.92+.16*trait.x)+2.4,a=seat.x+heading*v*.12;
    return (last?prey*vec3(1.,0.,1.):vec3(0.))+vec3(cos(a)*(far1-1.2*v),.02+(last?3.:2.2)*(.6+.8*trait.y)*v*exp(-.7*s),sin(a)*(far1-1.2*v))+wander(life*20.-v+trait.y*9.,seat.w*5.)*.35*v;
  }
  // Before the bird comes the fire is drawn in and up, under the dive it reaches for it.
  float pull=smoothstep(2.05,3.2,T)*(1.-smoothstep(3.9,4.12,T)),push=smoothstep(4.,4.25,T)*(1.-smoothstep(4.7,5.7,T)),meet=trait.w>.5?0.:smoothstep(${n2(HITS-.8)},${n2(HITS-.05)},T);
  float a=seat.x+heading*(.35+push+2.2*pull+1.2*meet)*v*.5;
  float r=seat.y+push*v*1.8-(1.9*pull+1.1*meet)*v*(.5+.5*v),h=(trait.w>.5?1.7:1.25)*(.6+.8*trait.x)*(1.-.45*push+1.9*pull+1.3*meet);
  return (trait.w>.5?prey:vec3(0.))+vec3(cos(a)*r,.02+h*v,sin(a)*r)+wander(life*18.-v*.8+trait.y*9.,seat.w*5.)*.2*v;
}
float girthOf(float v){float T=life*${S};return (trait.w>1.5?.95:trait.w>.5?.6:.36-.1*smoothstep(2.1,3.2,T)*(1.-smoothstep(3.9,4.2,T))*v)*(.7+.6*trait.z);}
`
const circlePower=`uniform float life,pattern;
uniform vec3 prey;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},on=smoothstep(seat.z,seat.z+.25,T);
  if(trait.w>1.5){float s=T>${n2(HITS)}?(T-${(HITS+.06).toFixed(2)})/1.25:T>${n2(CLIMBS)}?(T-${n2(CLIMBS+.12)})/1.05:(T-${(OPENS+.14).toFixed(2)})/1.05;return s<=0.||s>=1.?0.:smoothstep(0.,.08,s)*smoothstep(1.,.35,s+.2*v)*(T>${n2(HITS)}?dot(prey,prey)>.01?.5:0.:1.);}
  // On top of a barrier nothing is left to burn.
  if(trait.w>.5)return prey.y>.5?0.:on*(1.-smoothstep(${n2(HITS+1.5)}+.8*trait.y,${n2(HITS+2.5)}+.7*trait.y,T));
  // Drawn together it glows through instead of closing to a wall.
  float pull=smoothstep(2.1,3.2,T)*(1.-smoothstep(3.9,4.2,T));
  warm=-.24*pull;
  return T>${(HITS+.05).toFixed(2)}?0.:on*(1.-.72*smoothstep(5.2,6.4,T)+.72*smoothstep(${n2(HITS-.8)},${n2(HITS-.1)},T))*(1.-pull*(.4+.35*v));
}
`
// The incantation: fire runs out of the feather along the star, then round
// both rims. It flares when the wings open and again under the dive.
const circle=sealInk+`
uniform float life,pattern,heading,signs;
uniform vec2 star;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float T=life*${S},after=T-${HITS.toFixed(2)},n=strata(vec3(p*1.3,pattern)),on=T-${LANDS.toFixed(2)};
  if(after<0.){
    if(on<0.)return vec4(0.);
    const float R=3.35;
    vec2 q=p/R*spun(heading*(.5+T*.11));
    float w=length(q),turned=abs(atan(q.y,q.x))/3.1416,way=w<.72?.42*w/.72:.42+.58*turned,run=on*1.35-way;
    if(run<=0.)return vec4(0.);
    vec4 s=sealAt(q,signs,star,floor(pattern));
    float live=.55+.9*strata(vec3(p*2.6,pattern+T*2.2)),fresh=exp(-5.*run),e=.95+1.7*exp(-pow((T-${(OPENS+.1).toFixed(2)})/.3,2.))-.6*smoothstep(8.,8.8,T)+1.1*smoothstep(${n2(HITS-.8)},${n2(HITS-.05)},T);
    float ink1=max(s.x,s.y),light=(ink1*1.3+s.w*.75*live)*(e+2.2*fresh);
    vec3 col=mix(mix(deep,body,.55),mix(body,glow,.55+.45*min(1.,fresh+.3*e)),min(1.,ink1+.25*live*s.w))*light;
    float coal=.5*smoothstep(1.25,.4,w)*smoothstep(0.,.5,run)*(.4+n);
    col+=mix(deep,body,.4)*.3*exp(-r*.7)*e*live;
    // The ground feels it coming: it reddens and splits before the beak is there.
    float near=smoothstep(${n2(HITS-.95)},${n2(HITS)},T),split=0.;
    if(near>0.){
      near*=near;
      vec2 c=plates(vec3(p*1.05,pattern)+.3*n);
      split=smoothstep(.10*near,0.,c.y-c.x)*smoothstep(5.8*near,2.2*near,r)*near;
      col+=mix(body,glow,.55)*split*1.9+mix(deep,body,.6)*near*exp(-r*r/9.)*(.35+.7*n);
    }
    return vec4(col,max(clamp(ink1+s.w*.6*live+fresh*s.w+coal,0.,1.)*smoothstep(1.32,1.1,w),clamp(split+.7*near*exp(-r*r/9.),0.,1.)));
  }
  float leave=1.-smoothstep(2.55,3.3,after),run=6.6*(1.-exp(-after*4.4)),ray=lattice(vec3(cos(a)*4.,sin(a)*4.,pattern))+.4*lattice(vec3(cos(a)*11.,sin(a)*11.,r*.6));
  vec2 c=plates(vec3(p*1.05,pattern)+.3*n);
  float reach=smoothstep(run*.95,run*.5,r)*smoothstep(6.,2.2,r+1.8*(ray-.7)),crack=smoothstep(.13*(1.3-r/6.),0.,c.y-c.x)*reach;
  float soot=smoothstep(5.9,1.6,r+2.2*(ray-.7))*min(1.,after*12.),pool=exp(-r*r/3.4)*exp(-after*.8);
  vec3 col=mix(vec3(.012,.009,.008),vec3(.034,.023,.018),n);
  col+=mix(mix(deep,body,.55),glow,.45*exp(-after*1.6))*crack*2.1*exp(-after*(.25+.1*r));
  col+=mix(body,glow,.5*n)*pool*1.3*(.4+n)+mix(deep,body,.35)*.4*exp(-r*.6)*exp(-after*1.2)*n;
  return vec4(col,clamp(max(max(soot*(.6+.4*n),crack),pool),0.,.96)*leave);
}
`
// The sun stands behind the summit of the flight, wherever one looks from. The
// fire that the bird drags up runs into a white spark there, the spark falls in
// and bursts. Its light goes over into the open wings, its corona flares under
// the cry and everything it has left is given to the dive.
const SUN=13.5,KINDLED=BURSTS-.66
const sky=`
uniform vec3 summit;
vec3 sunAt(vec3 eye){vec2 d=normalize(summit.xz-eye.xz+vec2(1e-4));return vec3(summit.x+d.x*27.,summit.y+4.4,summit.z+d.y*27.);}
float drained(float T){return smoothstep(${n2(LEAVES+.35)},${n2(HITS-.12)},T);}
vec4 sunLife(float t){
  float T=t*${S},u=(T-${n2(BURSTS)})/1.05,k=(T-${n2(KINDLED)})/${n2(BURSTS-KINDLED)},d=drained(T);
  if(k<=0.||T>${n2(HITS)})return vec4(0.);
  if(u<=0.)return vec4(1.5*smoothstep(0.,.72,k)*(1.-.84*smoothstep(.80,1.,k))*(1.+.10*sin(T*47.)),smoothstep(0.,.2,k),.75,0.);
  float grown=mix(.03,1.,1.-exp(-3.7*u)*cos(3.3*u))*(1.-.5*d*d)*(1.-smoothstep(.86,1.,d));
  return vec4(${n2(SUN)}*grown,1.,smoothstep(0.,.35,u)*.8+.2*smoothstep(.3,1.,u)+.8*exp(-3.*u)+.25*d,d);
}
vec4 sunMood(float t){
  float T=t*${S},c=T-${n2(CRIES)};
  return vec4(smoothstep(${n2(SHOWS-.05)},${n2(SHOWS+.65)},T)*(1.-smoothstep(${n2(LEAVES+.1)},${n2(LEAVES+.75)},T)),T<${n2(BURSTS)}?.6:exp(-(T-${n2(BURSTS)})/.11),
    c>1.4?-1.:c,smoothstep(.42,.62,c)*exp(-1.9*max(0.,c-.55)));
}
`
// Places: the bird, the ground below, the first feather and the last one, both
// wing tips, the beak.
const places=flight+quillEnd+`
vec3 spot(float k,float t){
  float T=t*${S};
  if(k<.5)return birdAt(T);
  if(k<1.5)return vec3(0.,.04,0.)+(T<${n2(HITS-.4)}?vec3(0.):prey);
  if(k<2.5)return dropAt(T)+vec3(0.,.7,0.);
  if(k>4.5)return inWorld(mix(vec3(.4*heading,4.25,.2),vec3(0.,4.9,0.),flies(T)),T);
  return quillAt(0.,.95,k<3.5?-1.:1.,T,.9);
}
`
export default function phoenix(group,recipe){
  const form=plan(recipe.seed),{roll,tails,signs,star,direction,path,debris,climb,dive}=form,detail=detailOf(recipe),clock=clockOf(recipe),prey=recipe.prey??new Vector3(),wings=wingsOf(form),{vane,slims,pairs,reach}=wings
  const tall=TALL,air=recipe.prey?{wide:.45,grow:0}:{wide:1,grow:.36},flights=birdFlights({heading:direction,climb,dive,...air,pairs,reach,tall},recipe.places??[prey]),first=flights.to(recipe.places?.[0]??prey)
  const own={lively:{value:path*(recipe.turbulence??1)*.6},pace:{value:4},slender:{value:slims[0]},second:{value:TAKE},torn:{value:vane.torn*.8},point:{value:vane.point},heading:{value:direction},prey:{value:prey},tall:{value:tall},grow:{value:air.grow},
    strokes:{value:strokes.map(([a,b,c])=>new Vector3(at(a),at(b),c))},bodyMap:{value:first.bodyMap},wingMap:{value:first.wingMap},summit:{value:first.summit}}
  const uniforms={...paletteOf(recipe),...clock.uniforms,pattern:{value:form.pattern},uGrit:{value:gritTile()},...own}
  const quills=quillsOf(form,wings,detail.level)
  const drawing=mark(group,{name:'Incantation',radius:6.2,uniforms:{...uniforms,signs:{value:signs},star:{value:new Vector2(star,star>6?3:2)}},detail,paint:circle})
  birdFigure(group,{roll,uniforms,detail,quills,tails})
  const ring=detail.pick(30,22,12),left=detail.pick(12,8,5),wave=detail.pick(40,28,16)
  tornFire(group,{name:'Flames of the circle',uniforms,detail,way:circleFlame,power:circlePower,long:1.7,run:46,torn:1.1,soot:.6,steps:[20,14,8],rows:Array.from({length:ring+left+wave},(_,i)=>{
    if(i>=ring+left)return [[(i-ring-left+roll.range(-.4,.4))/wave*6.2832,0,0,i+1],[roll.next(),roll.next(),roll.next(),2]]
    if(i>=ring)return [[roll.range(0,6.283),roll.range(.3,3.4),HITS+roll.range(.1,.5),i+1],[roll.next(),roll.next(),roll.next(),1]]
    const a=(i+roll.range(-.3,.3))/ring*6.2832,near=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/Math.PI
    return [[a,3.35*roll.range(.96,1.05),LANDS+.35+.45*near,i+1],[roll.next(),roll.next(),roll.next(),0]]
  })})
  const a=gainOf(group,recipe,form,{spots:places,style:FIRE,colors:own}),beat=strokes.slice(0,2).map(([from,long])=>from+.6*long)
  // The mist of an arena catches this light and brightens it.
  const force=recipe.prey?.3:1
  strikes(a,[{at:at(HITS),radius:13,power:.85*force},{at:at(HITS+.16),radius:16,power:.9*force}],{gather:0,bells:null,span:1,extra:[
    {kind:'flash',spot:1,at:at(LANDS),span:.6,radius:2.6},{kind:'glow',spot:1,at:at(LANDS),span:2.4,radius:5.4},{kind:'ring',spot:1,at:at(LANDS),span:.9,radius:4.4},
    {kind:'glow',spot:1,at:at(SHOWS-.2),span:3.4,radius:17,power:.8},{kind:'flash',spot:5,at:at(CRIES),span:.5,radius:2.6,power:.35},{kind:'glow',spot:1,at:at(HITS),span:.9,radius:13,power:1.1*force},
    {kind:'glow',spot:1,at:at(REBORN),span:.9,radius:3.2,power:1.2},{kind:'ring',spot:1,at:at(CLIMBS+.12),span:1.2,radius:15,power:1},{kind:'glow',spot:1,at:at(CLIMBS+.1),span:1.6,radius:12},
    {kind:'gather',spot:0,at:at(OPENS+.05),span:1,radius:3.6,power:.8},{kind:'flash',spot:0,at:at(OPENS+.12),span:.9,radius:11,power:1.3},{kind:'ring',spot:1,at:at(OPENS+.18),span:1.2,radius:13,power:.6},{kind:'glow',spot:1,at:at(OPENS+.15),span:2,radius:11},...beat.map(s=>({kind:'ring',spot:1,at:at(s),span:.9,radius:6,power:.8}))]})
  sun(group,{roll:a.roll,where:sky,uniforms,detail,storm:storms[form.sun]})
  // Ribbons of fire. They climb round the closed wings (seat.x 0), mark the way
  // of the bird (1) and trail from its feathers (2). The climb throws broad ones
  // ahead that run into one point, where the sun bursts (4), the dive tears them
  // out of it again (3).
  tornFire(group,{name:'Torn fire',uniforms,detail,long:4.4,run:38,torn:1.1,steps:[44,26,16],way:'uniform float life;\n'+places+sky+`
vec3 wayOf(float v){
  float T=life*${S};
  if(seat.x>2.5){
    float b=clamp((T-seat.y)/seat.z,0.,1.),q=clamp(b*1.7-v*.7,0.,1.),out1=step(3.5,seat.x),r=max(1.,sunLife(life).x);
    if(out1>.5){
      // Down a drain: wide where they leave the bird, in one point at the end.
      float a=trait.x*6.2832+heading*(5.5+trait.w)*q*q,wide=4.6*(1.-q)*smoothstep(.1,.55,q)*(.6+.8*trait.y);
      return mix(quillAt(0.,.9+.1*trait.z,trait.x<.5?-1.:1.,min(T,${n2(STOPS-.1)})-.2*v,1.),sunAt(eyePoint()),q*q*(3.-2.*q))+vec3(cos(a),sin(a),0.)*wide+wander(q*.6+trait.x*9.,seat.w*7.)*.4*(1.-q)*q;
    }
    // All of it turns the same way round while it is drawn in, like water in a drain.
    float a=trait.x*6.2832+heading*(1.5+trait.w)*q*q;
    vec3 edge=vec3(cos(a),sin(a),0.)*r*.93*mix(1.,.05,q*q)*(1.+.55*trait.y*sin(3.1416*q));
    return mix(sunAt(eyePoint()),birdAt(T-.16*(1.-q))+vec3(0.,1.2,0.),q*q*(1.7-.7*q))+edge+wander(q*.6+trait.x*9.,seat.w*7.)*.5*sin(3.1416*q);
  }
  if(seat.x>1.5)return quillAt(seat.y,.55+.45*trait.x,seat.z,max(${(OPENS+.1).toFixed(2)},min(T,${HITS.toFixed(2)})-(.2+.3*trait.y)*v),1.)+wander(v+trait.x*9.,seat.w*7.)*.3*v;
  if(seat.x<.5){
    float u=(T-seat.y)/seat.z*1.6-.8*v,a=trait.x*6.2832+heading*(u*4.2+trait.z);
    return vec3(cos(a),0.,sin(a))*(1.05+.75*trait.y+1.5*u*u)+vec3(0.,.05+5.6*max(0.,u)*(.7+.5*trait.w),0.)+wander(u+trait.x*9.,seat.w*7.)*.16;
  }
  float Tb=min(T-(.3+.75*trait.y)*v,${HITS.toFixed(2)}),a=trait.x*6.2832+heading*(Tb*4.+v),r=(.3+1.5*trait.z*trait.z)*(1.-.4*v);
  return max(birdAt(Tb)+birdTurned(Tb,vec3(cos(a)*r,-.8-trait.w,sin(a)*r))+wander(v+trait.x*9.,seat.w*7.)*.3*v,vec3(-99.,.05,-99.));
}
// Broad where it leaves what burns, a rag at its end.
// What runs into one point gets as thin as that.
float girthOf(float v){
  float q=seat.x>2.5?clamp(clamp((life*${S}-seat.y)/seat.z,0.,1.)*1.7-v*.7,0.,1.):0.;
  return (seat.x>2.5?1.15*mix(1.,.12,smoothstep(.45,.95,q)):seat.x>1.5?.85:.75)*(.55+.6*trait.z)*smoothstep(-.12,.2,v)*(1.-.45*v);
}
`,power:`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float T=life*${S},u=(T-seat.y)/seat.z;
  if(seat.x>2.5)warm=-.26;
  if(seat.x>2.5)return u<0.||u>1.?0.:smoothstep(0.,.12,u)*smoothstep(1.,.75,u)*(1.-.5*v);
  // While it turns with closed wings nothing may lie across the bird.
  float calm=smoothstep(${n2(SOARS-.1)},${n2(SOARS+.2)},T)*(1.-smoothstep(${n2(STOPS)},${n2(STOPS+.7)},T));
  if(seat.x>1.5)return .85*(1.-.92*calm)*smoothstep(0.,.4,T-${(OPENS+1).toFixed(2)}-.54*trait.x)*(1.-smoothstep(${(HITS-.1).toFixed(2)},${(HITS+.2).toFixed(2)},T))*(1.-v);
  if(seat.x<.5)return u<0.||u>1.?0.:smoothstep(0.,.15,u)*smoothstep(1.,.6,u);
  return smoothstep(${n2(CLIMBS)},${n2(CLIMBS+.5)},T)*(1.-.75*calm)*(1.-.8*smoothstep(${n2(SHOWS)},${n2(SHOWS+.8)},T)+.8*smoothstep(${n2(LEAVES+.2)},${n2(LEAVES+.8)},T))*(1.-smoothstep(${(HITS-.05).toFixed(2)},${(HITS+.4).toFixed(2)},T))*(1.-.6*v);
}
`,rows:Array.from({length:detail.pick(84,56,28)},(_,i)=>{
    const {roll}=a,j=i>>1,free=[roll.next(),roll.next(),roll.next(),roll.next()]
    // The third number also sets the width: those of the sun are twice as
    // broad and stand all round its edge.
    if(i%2)return [j%3===2?[4,KINDLED-.25+roll.range(0,.3),.62,i+1]:[3,LEAVES+.1+roll.range(0,.85),roll.range(.8,1.05),i+1],[(j*.618+.12*free[0])%1,free[1],.6+2*free[2],free[3]]]
    return [j%5>2?[2,0,j%2*2-1,i+1]:[j%5%2,2.25+roll.range(0,1.2),roll.range(.8,1.1),i+1],free]
  })})
  // What burned along behind it does not stop with it: the fire flies on, past
  // the wings, up and to all sides, and goes out on its way.
  tornFire(group,{name:'Fire that flies on',uniforms,detail,long:5,run:30,torn:1.25,soot:.75,steps:[30,18,10],way:'uniform float life;\n'+places+`
vec3 wayOf(float v){
  float t=max(0.,life*${S}-${n2(STOPS-.03)}-.17*v),a=trait.x*6.2832,far=(1.-exp(-3.4*t))/3.4*(30.+34.*trait.z);
  vec3 out1=normalize(vec3(cos(a)*(.7+.6*trait.y),.42+.75*trait.w,sin(a)*.8+.30));
  return quillAt(0.,.12+.8*trait.y,seat.x,${n2(STOPS+.03)},.7)+out1*far+wander(t*1.4+trait.x*9.,seat.w*7.)*(.5+1.8*t)*t-vec3(0.,2.6*t*t,0.);
}
float girthOf(float v){return (.42+.75*trait.w)*smoothstep(-.1,.25,v)*(1.-.55*v);}
`,power:`uniform float life,pattern;
float powerOf(vec4 seat,vec4 trait,float v){
  float u=(life*${S}-${n2(STOPS-.03)})/(.75+.5*trait.z);
  warm=.10-.55*u;
  return u<0.||u>1.?0.:smoothstep(0.,.07,u)*(1.-u)*(1.-.45*v)*1.15;
}
`,rows:Array.from({length:detail.pick(38,24,12)},(_,i)=>[[i%2*2-1,0,0,i+1],[(i*.618+.2*roll.next())%1,roll.next(),roll.next(),roll.next()]])})
  // Dust under the first stroke of the climb.
  a.puffs({spot:1,at:[CLIMBS+.1].map(at),span:2.1,count:20,push:[9.5,1.4,2.4],dark:true,dense:.5})
  a.sparks([{mode:'shed',spot:2,at:[0,at(LANDS)],count:debris*.13,span:1.3},{mode:'burst',spot:1,at:at(LANDS),count:debris*.07,span:1},{mode:'rise',spot:1,at:at(1.9),count:debris*.12,span:2},
    {mode:'burst',spot:0,at:at(OPENS+.12),count:debris*.16,span:1.7},...[3,4].map(spot=>({mode:'shed',spot,at:[at(OPENS+1.5),at(HITS)],count:debris*.12,span:1.4})),{mode:'shed',spot:0,at:[at(CLIMBS),at(HITS)],count:debris*.14,span:1.4},{mode:'burst',spot:0,at:at(BURSTS),count:debris*.12,span:1.8},{mode:'burst',spot:5,at:at(CRIES),count:debris*.035,span:1.6},{mode:'shed',spot:2,at:[at(REBORN),at(TAKE-.1)],count:debris*.10,span:1.3},{mode:'rise',spot:1,at:at(REBORN-.1),count:debris*.07,span:2},
    {mode:'burst',spot:1,at:at(HITS),count:debris*.42,span:2.3},{mode:'rise',spot:1,at:at(HITS+.05),count:debris*.12,span:2.2}],
  {throwOf:[16,.85,8,.25],shedOf:[1.1,.12,1.4,.4],airOf:[3.6,4.4,1,.8],stretch:8,grain:[.014,.046]})
  // In a combat the hit belongs to the combat: its smoke, its crater.
  const blow=recipe.prey?null:groundBlow(group,{roll,uniforms,detail,take:TAKE,hits:HITS,reach:13,thrown:26,mass:{reach:15.5,low:10,high:7,lasts:3.1,dark:'vec3(.0050,.0040,.0045)',pale:'vec3(.034,.028,.028)',sky:'vec3(.80,.78,.90)',cool:.62,char:1.05}}),air1=recipe.prey?null:birdAir(group,{roll,uniforms,detail,summit:own.summit.value,prey})
  const bird=new Vector3(),flown={heading:direction,climb,dive,...air}
  const tick=a.with(t=>{
    clock.tick(t)
    const T=clock.uniforms.life.value*TAKE
    blow?.(T)
    if(!recipe.prey){
      birdPlace(Math.max(FLOWN.from,Math.min(T,HITS)),flown,prey,bird)
      air1(T,bird)
      group.userData.light=phoenixLight(T,bird,own.summit.value,prey)
      group.userData.picture=phoenixPicture(T,own.summit.value,prey)
    }
    // Where it strikes can change from one summoning to the next.
    if(recipe.places)for(const [key,value] of Object.entries(flights.to(prey)))own[key].value=value
    // A combat digs a crater of its own where the bird strikes.
    const struck=T>=HITS
    drawing.visible=!(struck&&recipe.prey)
  }),free=tick.dispose
  return Object.assign(tick,{dispose(){free?.();flights.dispose()}})
}
// What one bird is, as plain numbers: its flight, its feathers and all that the
// seed decides. An exporter draws it in another engine from this.
phoenix.record=({seed,colors})=>{
  const form=plan(seed),wings=wingsOf(form),flights=birdFlights({heading:form.direction,climb:form.climb,dive:form.dive,wide:1,pairs:wings.pairs,reach:wings.reach,tall:TALL},[]),prey=new Vector3(),{bodyMap,wingMap,summit}=flights.to(prey)
  const {data,width}=bodyMap.image,nodes=wingMap.image.data,four=(from,i)=>[...from.subarray(i*4,i*4+4)]
  flights.dispose()
  return {seed,colors,moments:{...BIRD},strokes,heading:form.direction,pairs:form.count,tails:form.tails,signs:form.signs,star:[form.star,form.star>6?3:2],storm:storms[form.sun],slender:wings.slims[0],tall:TALL,summit:summit.toArray(),
    ...FLOWN,columns:width,place:i=>[four(data,i).slice(0,3),four(data,width+i)],
    // Joint 0 to 5 of a wing, then the ends of its feathers. The fourth number of a joint is the scale of its pair.
    wing:(i,pair,side,joint)=>four(nodes,((pair*2+side)*12+joint)*width+i).map(DataUtils.fromHalfFloat),
    feathers:quillsOf(form,wings,0).map(([[side,s,pair,lift],[id,long,wide]])=>[side,s,pair,lift,id,long,wide])}
}
