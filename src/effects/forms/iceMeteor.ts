import {NormalBlending} from 'three'
import {contacts} from '../../engine/events/index.js'
import {bodies,boulder,clockOf,copiesOf,crystal,detailOf,dice,falls,flightHead,flightOf,flightPast,flightRibbons,FROST,gainOf,iceSkin,joined,mark,merged,motes,paletteOf,strewn,strikes,surface} from '../../core/formKit/index.js'

// A dirty snowball from the edge of the sky: a core of ice bristling with
// crystals, wrapped in boiling cold. It splashes into the ground, and the
// splash freezes where it stands, as a crown.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(9,16),direction:roll.sign(),pattern:roll.int(7,12),debris:roll.int(18,30),path:roll.range(.6,1.3),size:roll.range(.92,1.12)}
}
// seat: kind (0 comet, 1 lump), size, id, delay. trait: way xyz, spin.
const pose=flightHead+strewn+`
uniform float way,size;
void pose(inout vec3 p,inout vec3 n){
  float id=seat.z,after=(clock-flight.x)*flight.w;
  if(seat.x<.5){
    float grow=smoothstep(0.,.1,clock)*step(after,0.);
    if(grow<=0.){p=vec3(0.);return;}
    p*=seat.y*size;
    mat2 a=spun(way*clock*13.),b=spun(clock*9.);
    p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
    p+=flightAt(headAt(clock));
    return;
  }
  // The lumps are cut from the same body, so the comet seems to burst.
  float t=after-seat.w;
  if(t<=0.||part>.5){p=vec3(0.);return;}
  vec3 slab=.6+cellular3(vec3(id*71.,id*13.,5.))*vec3(.8,.7,.7);
  p*=slab*seat.y*size*(1.-smoothstep(.72,1.,clock+.1*(id-.5)));n=normalize(n/slab);
  vec3 from=vec3(0.,.35,0.);
  float land=landing(from.y,trait.y,seat.y*.5),s=min(t,land)+.25*(1.-exp(-4.*max(0.,t-land)));
  mat2 a=spun(s*trait.w),b=spun(s*trait.w*.7+id*9.);
  p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
  p+=strewnAt(from,trait.xyz,t,seat.y*.5);
}
`
const paint=iceSkin+`
uniform float clock,order;
uniform vec4 flight;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float id=h.seat.z,scale=h.seat.y,after=max(0.,clock-flight.x);
  vec3 q=h.rest*scale;
  vec3 col=iceSkin(h,q*1.3,id*9.+order);
  float dirt=smoothstep(.5,.72,strata(q*3.2+order+id*7.)),lit=keyed(h.normal);
  if(h.part<.5){
    // Old ice: grey crust with blue light in the cracks, rime at the brow.
    vec2 c=plates(q*3.1+order);
    col=mix(col,mix(vec3(.02,.028,.04),vec3(.3,.36,.42),lit)*(.5+.7*strata(q*9.)),dirt*.8);
    col+=mix(deep,body,.6)*smoothstep(.1,.0,c.y-c.x)*(.5+.6*step(h.seat.x,.5));
  }
  col+=mix(body,glow,.4)*(1.-min(1.,h.seat.x))*(.12+.45*max(0.,-h.normal.y));
  col+=body*.6*exp(-after*14.)*h.seat.x;
  return vec4(col*mix(.45,1.,smoothstep(0.,.3,h.pos.y)),1.);
}
`
// The crown: the splash wall shoots up and freezes in the middle of it.
const crown=flightHead+`
uniform float way,size,order,arms;
vec3 surface(vec2 u){
  float a=u.x*6.2832,v=u.y,after=(clock-flight.x)*flight.w;
  if(after<=0.)return vec3(0.,-.3,0.);
  float grow=1.-exp(-min(after,.2)*17.),n=lattice(vec3(cos(a)*1.8,sin(a)*1.8,order));
  float w=6.2832/arms,k=a+.35*(n-.5),spike=pow(abs(cos(k*arms*.5)),1.6),turn=floor((k*arms*.5+1.5708)/3.1416);
  float tall=(.45+1.25*spike*(.45+.8*cellular(vec3(turn,order,2.))))*size*(.8+.4*n);
  float lean=.35+.55*v*v,r=size*(.62+lean*(.75+.35*spike)*1.05)*mix(.5,1.,grow);
  // Curls over at the lip, drops hang from it.
  float y=tall*(v-.22*v*v*v)*grow;
  r+=.09*sin(a*arms*2.+v*5.)*v+.12*(strata(vec3(cos(a)*2.6,sin(a)*2.6,v*2.+order))-.5);
  float sink=smoothstep(.8,1.,clock);
  return vec3(cos(a)*r,y-.05-sink*tall*1.1,sin(a)*r*.92);
}
`
const crownPaint=iceSkin+`
uniform float clock,order;
uniform vec4 flight;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float after=(clock-flight.x)*flight.w,v=h.uv.y;
  vec3 col=iceSkin(h,h.pos*.9+vec3(0.,order,0.),order);
  float thin=smoothstep(.5,1.,v),freeze=smoothstep(.1,.3,after),flow=strata(vec3(cos(h.uv.x*6.2832)*7.,v*2.-after*4.*(1.-freeze),sin(h.uv.x*6.2832)*7.));
  // Water first: streaks and foam at the lip. Then rime.
  vec3 wet=mix(deep*.3,mix(body,glow,.5)*.7,smoothstep(.45,.8,flow+.3*thin));
  col=mix(wet,col+mix(deep,body,.6)*.3*thin+body*.18*pow(flow,3.),freeze);
  col+=mix(body,glow,.7)*.9*exp(-pow((v-after*3.)/.16,2.))*(1.-freeze*.5)*step(after,.6);
  float hole=smoothstep(.72,1.,v)*smoothstep(.52,.62,flow);
  if(hole>.5)discard;
  return vec4(col*mix(.45,1.,smoothstep(0.,.3,h.pos.y)),1.);
}
`
// Boiling cold: torn white veils and a dark lining.
const wake=`
uniform float clock;
uniform vec4 flight;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float v=h.uv.y,id=h.seat.w,x=1.-abs(h.uv.x*2.-1.);
  vec3 q=vec3(h.uv.x*2.4+id*17.,v*5.-clock*14.,id*5.);
  float n=strata(q+1.*lattice(q*1.2+3.)),fold=1.-abs(2.*lattice(q*2.1+n)-1.);
  float a=smoothstep(.34,.74,n+.4*x-.1)*pow(x,.6)*pow(1.-v,1.1);
  if(a<.01)discard;
  vec3 col=mix(deep*.22,mix(body,vec3(.62,.7,.78),.55)*.75,clamp(fold*.8+.35*(1.-h.uv.x)-.1,0.,1.));
  return vec4(col+mix(body,glow,.5)*.5*pow(1.-v,5.)*fold,a*.8);
}
`
const frost=`
uniform float clock,order,arms;
uniform vec4 flight;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float after=(clock-flight.x)*flight.w,n=strata(vec3(p*2.2,order));
  if(after<0.){float u=clock/flight.x,s=exp(-r*r*mix(.6,2.,u))*u*u;return vec4(mix(deep,body,.4)*s*.5*n,s*.4);}
  float ray=lattice(vec3(cos(a)*arms*.5,sin(a)*arms*.5,order)),reach=4.*(1.-exp(-after*5.))*(.45+.7*ray);
  float cover=smoothstep(reach,reach*.45,r+.6*(n-.5)),streak=pow(lattice(vec3(cos(a)*16.,sin(a)*16.,r*.7+order)),2.);
  vec2 c=plates(vec3(p*1.5,order)+.3*n);
  float crack=smoothstep(.07,.01,c.y-c.x)*smoothstep(2.6,.6,r);
  vec3 col=mix(deep*.3,mix(body,vec3(.62,.7,.78),.6)*.5,clamp(.25+.9*streak+.5*(n-.5),0.,1.));
  col=mix(col,deep*.1,crack*.8)+mix(body,glow,.5)*crack*exp(-after*4.)*.9;
  float ring=exp(-pow((r-4.4*(1.-exp(-after*6.)))/.2,2.))*exp(-after*5.)*n;
  return vec4(col+mix(body,glow,.5)*ring,clamp(cover*(.45+.5*streak)+cover*crack*.5+ring*.7,0.,.94)*(1.-smoothstep(.86,1.,clock)));
}
`
const mote=flightPast+`
vec4 mote(float t){
  float id=trait.z,a=trait.x*6.2832,kind=seat.w,born=kind<.5?seat.x*flight.x:flight.x+.03*seat.x,age=(t-born)/trait.w;
  if(age<=0.||age>=1.)return vec4(0.);
  if(kind>1.5){
    vec3 p=vec3(cos(a),0.,sin(a))*(.6+2.4*trait.y*(1.-exp(-3.*age)))+wander(age*.7+id,id*13.)*.3*age;
    p.y=.2+1.1*age*(.3+id);
    return vec4(p,(.2+.6*age)*(.6+.6*id));
  }
  vec3 p=(kind<.5?flightAt(headAt(born)):vec3(0.,.3,0.))+vec3(cos(a),abs(sin(a*3.))*(kind<.5?.2:1.7),sin(a))*(kind<.5?.6:2.3)*(.3+trait.y)*(1.-exp(-2.6*age))+wander(age+id,id*23.)*.25*age*wild;
  p.y=max(.02,p.y-(kind<.5?.3:1.8)*age*age);
  return vec4(p,(.012+.018*id)*(1.-age));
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
  return vec4(mix(deep*.3,vec3(.45,.53,.61),clamp(.4+.5*f.y+.7*(n-.5),0.,1.)),a*.45);
}
`

export default function iceMeteor(group,recipe){
  const {roll,layout,count,direction,pattern,debris,path,size}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe),order=roll.range(0,30)
  const flight=flightOf(group,recipe,{from:[-5.2*direction,7.4,-2.6],to:[0,.4,0],hit:contacts(recipe)[0]?.at??.41})
  const uniforms={...paletteOf(recipe),...clock.uniforms,...flight.uniforms,wild:{value:path*(recipe.turbulence??1)},way:{value:direction},size:{value:size},order:{value:order},arms:{value:pattern}}
  // Crystals all round, a mace with few long ones, or a brush at the back.
  const core=boulder(roll,{size:[1.5,1.5,1.5],detail:detail.pick(4,2,1),chips:13,rough:.04}),spines=Array.from({length:detail.pick(count,count,Math.ceil(count/2))},(_,i)=>{
    const y=1-2*(i+.5)/count,a=i*2.4,long=[roll.range(.5,.85),roll.range(.9,1.35),y>0?roll.range(.8,1.5):.4][layout]
    const c=crystal(roll,{sides:5,radius:.15,shoulder:.6,rings:detail.pick(2,1,1)}).scale(1.2,long,1.2).translate(0,.52,0)
    return c.rotateZ(Math.acos(y)).rotateY(a)
  })
  const comet=joined([core,merged(spines,()=>1)])
  mark(group,{name:'Frost',radius:4.6,uniforms,detail,paint:frost})
  bodies(group,{name:'Ice',geometry:comet,uniforms,detail,pose,paint,copies:copiesOf(1+detail.pick(Math.min(debris,18),12,5),i=>{
    if(!i)return [[0,.86,roll.next(),0],[0,0,0,0]]
    const a=roll.range(0,6.28),out=roll.range(1.2,3.8)
    return [[1,i%4?roll.range(.07,.15):roll.range(.2,.34),roll.next(),roll.range(0,.02)],[Math.cos(a)*out+direction*1.3,roll.range(1.2,4.6),Math.sin(a)*out*.8,roll.range(-13,13)]]
  })})
  surface(group,{name:'Frozen splash',columns:detail.pick(110,66,32),rows:detail.pick(18,12,6),uniforms,detail,shape:crown,paint:crownPaint})
  flightRibbons(group,{uniforms,detail,roll,paint:wake,blending:NormalBlending,name:'Cold',count:detail.pick(11,8,5),distance:.62*size,long:.17,wide:1.05,turns:direction*.8,drift:.55})
  motes(group,{name:'Ice dust',detail,uniforms,mote,speck,stretch:1.6,blending:NormalBlending,order:5,copies:copiesOf(detail.copies(200,30),i=>[[roll.range(.2,1),0,0,i%6===0?2:i%2],[roll.next(),roll.next(),roll.next(),i%6===0?roll.range(.3,.5):roll.range(.12,.34)]])})
  // Cold gathers in the sky, the comet drags a veil, the hit throws needles
  // of ice and a wall of frozen air over the ground.
  const cycle=recipe.duration,hit=flight.hit,fall=falls([{from:[-5.2*direction,7.4,-2.6],to:[0,.4,0],at:hit,span:hit*cycle}],{ease:[.8,.2]}),a=gainOf(group,recipe,{size,path,direction,pattern},{spots:fall.spots,style:FROST})
  strikes(a,[{at:hit,ground:2,radius:7,power:1.2},{at:hit+.14/cycle,ground:2,radius:8.4,power:.7}],{gather:0,bells:[[1.5,4.6,.3],[1.1,4.6,1.1],[.5,4,2.1]],span:1,shell:.7,extra:[...fall.beads(a,{radius:3,power:1.2}),{kind:'glow',spot:2,at:hit-.1,span:.8,radius:4.6}]})
  fall.tails(a,{per:8,wide:.7,length:[.25,.6],loose:.45})
  a.ribbons({name:'Frozen air',spot:2,at:[hit,hit+.02],span:1.3,count:22,wide:.5,way:'outward',coil:[5.4,.5,.94,1.1]})
  a.puffs({spot:2,at:[hit,hit+.02,hit+.05],span:2.4,count:22,push:[5.6,.7,1.5],shade:a.uniforms.deep,lit:a.uniforms.glow,dense:.36})
  a.sparks([...fall.sheds(a,160,1),{mode:'burst',spot:0,at:hit,count:360,span:1.8},{mode:'rise',spot:2,at:hit,count:120,span:2.4}],{throwOf:[15,.8,9,.25],shedOf:[1.6,.1,1.2,.4],airOf:[3.4,3,1,.6],stretch:8,grain:[.014,.045]})
  return a.with(t=>{clock.tick(t);flight.tick(t)})
}
