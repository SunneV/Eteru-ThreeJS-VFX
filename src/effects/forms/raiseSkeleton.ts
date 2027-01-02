import {Color,NormalBlending,Vector4} from 'three'
import {stone,besideTear,bodies,bone,boneSkin,clockOf,copiesOf,detailOf,dice,FIRE,gainOf,hand,jaw,joined,limb,mark,merged,motes,paletteOf,skull,skullHollows,stoneSkin,strikes,surface,tearField,tearOf,TEARS,tearUniforms} from '../../core/formKit/index.js'

// A grave splits. Its bones are thrown up one by one, hesitate in the green
// mist and snap into their joints. The dead one looks up, then the spell lets
// go and it falls back into the crack.
export function plan(seed){
  const roll=dice(seed),layout=roll.int(0,TEARS-1)
  return {roll,layout,tear:tearOf(roll,layout,1.05,.62),count:roll.int(5,8),pose:roll.int(0,3),debris:roll.int(16,30),
    order:roll.range(0,40),size:[roll.range(1.82,2.06),roll.range(.88,1.2)]}
}
// Elbow and wrist of the right and the left arm: one arm raised, both hands
// open, arms hanging, one hand on the hip and the other reaching out.
const arms=[
  [[[.5,1.52,.1],[.46,1.86,.2]],[[-.4,1.08,-.02],[-.38,.82,.16]]],
  [[[.44,1.14,.02],[.6,1.12,.32]],[[-.44,1.14,.02],[-.6,1.12,.32]]],
  [[[.36,1.08,-.02],[.35,.78,.08]],[[-.36,1.08,-.02],[-.35,.78,.08]]],
  [[[.46,1.12,-.06],[.27,.96,.14]],[[-.4,1.24,.22],[-.34,1.36,.52]]]
]
// Every entry is one bone: its geometry, the joint it turns around and how
// late it arrives (0 the feet, 1 the skull).
function skeleton({roll,count,pose},fine){
  const list=[],sides=fine>1?7:fine?5:4,rows=fine>1?10:fine?7:4,wide=.3
  const add=(geometry,joint,late,group=0)=>list.push({geometry,joint,late,group})
  const plain=(a,b,r,late,bend=0)=>add(bone(a,b,r,{sides,rows,bend}),a.map((v,k)=>(v+b[k])/2),late)
  add(skull(fine>1?26:fine?16:9).scale(.44,.44,.44).translate(0,1.74,.05),[0,1.6,0],1,1)
  add(jaw(sides,fine>1?16:8).scale(.44,.44,.44).translate(0,1.74,.05),[0,1.69,.06],.95,2)
  add(limb([[0,1.42,-.03],[0,1.5,-.02],[0,1.6,.01]],{sides,rows:rows+4,radius:v=>.036*(1+.35*Math.cos(v*31))}),[0,1.5,-.02],.86)
  add(limb([[0,.92,-.04],[0,1.1,.01],[0,1.28,-.07],[0,1.44,-.03]],{sides,rows:rows*2+4,radius:v=>.045*(1.1-.2*v)*(1+.33*Math.cos(v*76))}),[0,1.15,-.03],.52)
  for(const s of [-1,1])for(let i=0;i<count;i++){
    const v=i/(count-1),y=1.41-.34*v,w=(.13+.075*Math.sin(Math.PI*(.18+.72*v)))*wide/.3*1.12,front=v<.72?.03:.09+.1*v
    add(limb([[s*.015,y,-.07],[s*w*.8,y+.015,-.09],[s*w*1.12,y-.045,.02],[s*w*.72,y-.1,.13],[s*front,y-.115+.03*Number(v<.72),.155]],
      {sides,rows,radius:t=>.0165*(1.1-.25*t),flat:.62}),[s*w*.7,y-.03,0],.56+.24*(1-v)+roll.range(-.04,.04))
  }
  add(limb([[0,1.4,.13],[0,1.25,.165],[0,1.13,.15]],{sides,rows,radius:v=>.026*(1.2-.4*v),flat:.5}),[0,1.27,.15],.78)
  add(merged([1,-1].flatMap(s=>[
    limb([[0,.9,-.07],[s*.14,1.0,-.07],[s*.2,.94,.02],[s*.12,.84,.08],[s*.02,.8,.09]],{sides,rows:rows+2,radius:v=>.04*(1.25-.5*v),flat:.55}),
    limb([[s*.09,.84,.03],[s*.06,.74,-.01],[s*.02,.78,.07]],{sides,rows,radius:()=>.022})])),[0,.9,0],.44)
  for(const [k,s] of [[0,1],[1,-1]]){
    const shoulder=[s*.235,1.4,-.02],[elbow,wrist]=arms[pose][k],side=(p,d)=>[p[0]+d*.022,p[1],p[2]+d*.012]
    add(merged([bone([s*.02,1.42,.1],shoulder,.018,{sides,rows}),limb([[s*.22,1.4,-.05],[s*.16,1.27,-.12],[s*.09,1.38,-.11]],{sides,rows,radius:v=>.05*Math.sin(Math.PI*(.2+.7*v)),flat:.4})]),[s*.15,1.4,0],.8)
    plain(shoulder,elbow,.034,.72+.05*k)
    add(merged([bone(elbow,wrist,.021,{sides,rows}),bone(side(elbow,1.4),side(wrist,-1.2),.018,{sides,rows,bend:.015})]),elbow.map((v,i)=>(v+wrist[i])/2),.8+.05*k)
    const way=wrist.map((v,i)=>v-elbow[i]),up=new Vector4(...way,0).normalize(),g=hand(roll,{curl:[.7,.35,.5,.6][pose],sides:Math.max(4,sides-2),rows:fine>1?9:fine?6:4}).scale(.86,.86,.86)
    // The hand carries on in the direction of the forearm.
    g.rotateX(Math.atan2(up.z,Math.hypot(up.x,up.y))).rotateZ(-Math.atan2(up.x,up.y)).translate(...wrist as [number,number,number])
    add(g,wrist,.9+.05*k,s>0?3:4)
    const hip=[s*.125,.86,.01],knee=[s*.15,.48,.05],ankle=[s*.13,.09,-.02]
    plain(hip,knee,.042,.26+.06*k,.02)
    add(merged([bone(knee,ankle,.031,{sides,rows}),bone(side(knee,s*2),side(ankle,s*1.6),.017,{sides,rows})]),[s*.14,.28,.01],.14+.06*k)
    add(merged([limb([[s*.13,.07,-.07],[s*.135,.075,.05],[s*.16,.03,.2]],{sides,rows,radius:v=>.04*(1.1-.6*v),flat:.8}),
      ...(fine?[-.028,.03]:[]).map(d=>limb([[s*.135,.06,.04],[s*(.155+d),.035,.17],[s*(.16+d*1.5),.02,.235]],{sides:4,rows:5,radius:v=>.016*(1.2-.5*v)}))]),[s*.13,.05,.05],.02+.05*k)
  }
  return list
}

const pose=bones=>`
uniform float life;
uniform vec4 joint[${bones}],grave[${bones}];
uniform vec2 build;
void swing(inout vec3 p,inout vec3 n,vec3 c,vec3 axis,float a){
  float k=cos(a),s=sin(a);
  p-=c;
  p=p*k+cross(axis,p)*s+axis*dot(axis,p)*(1.-k)+c;
  n=n*k+cross(axis,n)*s+axis*dot(axis,n)*(1.-k);
}
void pose(inout vec3 p,inout vec3 n){
  int i=int(part+.5);
  vec4 c=joint[i],g=grave[i];
  float id=fract(g.w*7.13);
  float q=clamp((life-.07-c.w*.33-.05*id)/.2,0.,1.);
  if(q<=0.){p=vec3(0.);return;}
  // Alive: breath, a slow look around, a jaw that drops.
  float wake=smoothstep(.58,.66,life);
  vec3 mood=wander(life*1.6,g.w>=0.?.37:.4);
  float group=floor(g.w);
  if(group==1.||group==2.)swing(p,n,vec3(0.,1.6,0.),normalize(vec3(.45,1.,.2)),wake*(.5*mood.x)+(1.-wake)*.25);
  if(group==2.)swing(p,n,vec3(0.,1.69,.03),vec3(1.,0.,0.),.34*wake*(.55+.45*sin(life*46.))*(1.-smoothstep(.76,.8,life)));
  if(group>2.5)swing(p,n,c.xyz,normalize(vec3(1.,.3,.5)),.35*wake*mood.y);
  swing(p,n,vec3(0.),vec3(0.,0.,1.),.045*mood.y*wake*p.y);
  // Out of the grave on an arc of its own, then home with a small overshoot.
  float snap=q*q*(3.-2.*q),settle=1.+.14*sin(q*3.1416)*q;
  float away=1.-snap*settle;
  vec3 spinAxis=normalize(cellular3(vec3(id*57.,id*13.,4.))-.47);
  swing(p,n,c.xyz,spinAxis,away*(5.+7.*id));
  vec3 way=wander(q*.7+id,id*17.);
  p.xz*=build.y;
  p*=build.x;
  p+=away*(vec3(g.x,g.y,g.z)-c.xyz*build.x)+way*sin(3.1416*q)*vec3(.5,.24,.3)+vec3(0.,sin(3.1416*q)*(.25+.55*id),0.);
  // The spell lets go from the top down.
  float fall=max(0.,life-.8-.05*(1.-c.y*.5)-.05*id);
  if(fall>0.){
    vec3 heart=c.xyz*vec3(build.y,1.,build.y)*build.x;
    swing(p,n,heart,spinAxis,fall*(18.+26.*id)*(1.-smoothstep(.09,.16,fall)*.6));
    float ground=heart.y-.07,drop=min(ground,95.*fall*fall);
    float bounce=drop>=ground?.12*abs(sin((fall-sqrt(ground/95.))*70.))*exp(-(fall-sqrt(ground/95.))*42.):0.;
    p+=vec3(spinAxis.x*.55,0.,spinAxis.z*.4)*(1.-exp(-fall*16.));
    p.y+=bounce-drop;
    p.y-=1.*smoothstep(.93,1.,life+.02*id);
  }
}
`
const paint=boneSkin+skullHollows+`
uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  if(h.pos.y<.004)discard;
  float id=fract(h.part*.379),wake=smoothstep(.56,.64,life)*(1.-smoothstep(.79,.86,life));
  vec3 col=boneSkin(h,h.rest,id,deep);
  // Earth still clings to the bones, most of all below.
  float soil=smoothstep(.5,.72,strata(h.rest*9.+id*7.)+.18*(1.-h.rest.y*.6));
  col=mix(col,vec3(.024,.018,.012)*(.4+keyed(h.normal)),soil*.8);
  if(h.part<.5){
    vec3 q=(h.rest-vec3(0.,1.74,.05))/.44;
    float dark=skullHollows(q),teeth=toothGaps(q);
    col*=(1.-.96*dark)*(1.-.8*teeth);
    vec2 eye=vec2(abs(q.x)-.155,q.y+.03);
    float ember=smoothstep(.075,.0,length(eye))*step(.1,q.z)*wake;
    col+=mix(body,glow,ember)*ember*(1.1+.3*sin(life*120.));
  }
  // The mist of the grave lights it from below and between the ribs.
  float under=max(0.,.35-h.normal.y)*smoothstep(1.9,.1,h.pos.y);
  col+=body*(.17*under+.3*wake*max(0.,-h.normal.z)*smoothstep(.5,.1,abs(h.rest.y-1.2)));
  float arriving=1.-smoothstep(.0,.62,life);
  col+=body*.35*fresnel(h.normal,h.view,2.)*arriving;
  return vec4(col*mix(.35,1.,smoothstep(0.,.3,h.pos.y)),1.);
}
`

const cracks=tearField+`
uniform float life;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float open=smoothstep(.0,.13,life)*(1.-smoothstep(.93,1.,life));
  float d=tearAt(p,open)+(1.-open)*.25;
  if(d>.7)discard;
  vec2 c=plates(vec3(p*2.7,2.));
  float hair=smoothstep(.13*(1.-d/.7),0.,c.y-c.x)*smoothstep(.7,.05,d)*open;
  float deepIn=smoothstep(.02,-.22,d),mist=strata(vec3(p*2.4,life*7.));
  float lip=smoothstep(.1,0.,abs(d));
  vec3 col=vec3(.007,.006,.004)+body*(.34*deepIn*smoothstep(.45,.8,mist)+.13*lip*open*mist)+body*.2*hair*smoothstep(.14,0.,d);
  float alpha=max(smoothstep(.02,-.03,d),max(hair*.92,.7*smoothstep(.45,0.,d)))*open;
  return vec4(col,alpha);
}
`
const clod=`
uniform float life;
void pose(inout vec3 p,inout vec3 n){
  float t=life-seat.w,id=trait.z;
  if(t<=0.){p=vec3(0.);return;}
  vec3 slab=vec3(1.,.62,.82);
  p*=slab*trait.x*smoothstep(0.,.02,t);n=normalize(n/slab);
  float air=min(t/.13,1.),a=trait.y*(1.+2.5*(1.-air));
  mat2 m=spun(a),b=spun(seat.z);
  p.xy=m*p.xy;n.xy=m*n.xy;p.xz=b*p.xz;n.xz=b*n.xz;
  p.y+=.02+4.*trait.w*air*(1.-air)-trait.x*.9*smoothstep(.92,1.,life);
  p.xz+=seat.xy*mix(.6,1.,air);
}
`
const clodPaint=stoneSkin+`
uniform vec3 body;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  vec3 col=stoneSkin(h,h.rest*h.trait.x*2.4,h.trait.z,vec3(.075,.058,.042));
  return vec4(col+body*.12*max(0.,.2-h.normal.y)*smoothstep(.5,0.,h.pos.y),1.);
}
`
// Ribbons of mist climb out of the crack and carry the bones.
const veil=`
uniform float life;
vec3 surface(vec2 u){
  float id=trait.x*9.,grow=smoothstep(.04+.1*trait.y,.4,life),v=u.y*grow;
  float a=seat.z+v*trait.z*3.6+life*5.*sign(trait.z)+.7*wander(v*.8+life,id).x;
  float r=(.34+.5*sin(v*2.4+.3)+.12*wander(life+v*.6,id+3.).y)*(1.-.25*v);
  vec3 foot=vec3(seat.x,0.,seat.y);
  vec3 c=mix(foot,vec3(cos(a)*r,0.,sin(a)*r*.8),smoothstep(0.,.3,v))+vec3(0.,v*seat.w,0.);
  float wide=(.16+.34*v)*sin(3.1416*pow(u.y,.7))*trait.w;
  c.y+=(u.x-.5)*wide;
  c.xz+=(u.x-.5)*wide*.45*vec2(-sin(a),cos(a));
  return c;
}
`
const veilPaint=`
uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float across=1.-abs(h.uv.x*2.-1.),id=h.trait.x*9.;
  float n=strata(vec3(h.uv.x*2.4+id,h.uv.y*5.-life*9.,id+life*2.)),silk=strata(vec3(h.uv.x*8.+2.*n,h.uv.y*3.-life*4.,id));
  float leave=smoothstep(.62,.86,life);
  float a=smoothstep(.4+.3*leave,.78,n+.25*across-.08)*across*(1.-leave);
  return vec4(mix(deep*.35,body*.6,silk),a*.5);
}
`
const mote=`
vec4 mote(float t){
  float age=(t-seat.w)/trait.w,id=trait.z,a=trait.x*6.2832;
  if(age<=0.||age>=1.)return vec4(0.);
  bool soil=id<.55;
  vec3 p=vec3(seat.x,.03,seat.y)+vec3(cos(a),0.,sin(a))*(.15+.7*trait.y)*(1.-exp(-2.6*age))+.2*age*wander(age+id,id*21.);
  p.y+=soil?(1.4+2.2*trait.y)*age-(1.6+2.2*trait.y)*age*age:2.4*trait.y*age;
  return vec4(p,(soil?mix(.012,.04,fract(id*13.)):.013)*(1.-age*age)*step(0.,p.y));
}
`
const speck=`
uniform vec3 body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f*vec2(1.,.8)),soil=step(vTrait.z,.55);
  if(r>1.)discard;
  vec3 col=mix(mix(body,glow,1.-r)*(1.2-r),vec3(.045,.034,.024)*(1.1+f.y),soil);
  return vec4(col,mix(pow(1.-r,1.6),smoothstep(1.,.8,r),soil));
}
`

export default function raiseSkeleton(group,recipe){
  const form=plan(recipe.seed),{roll,tear,debris,size}=form,detail=detailOf(recipe),clock=clockOf(recipe)
  const list=skeleton(form,detail.pick(2,1,0)),uniforms={...paletteOf(recipe),...clock.uniforms,...tearUniforms(tear)}
  const order=dice(recipe.seed,3)
  const joint=list.map(({joint:j,late})=>new Vector4(...j,Math.min(1,Math.max(0,late+order.range(-.12,.12)))))
  const grave=list.map(({group:g},i)=>{const [x,z]=besideTear(order,tear,i);return new Vector4(x,-.35,z,g+order.range(.02,.98))})
  bodies(group,{name:'Bones',geometry:joined(list.map(b=>b.geometry)),detail,pose:pose(list.length),paint,
    uniforms:{...uniforms,joint:{value:joint},grave:{value:grave},build:{value:size}}})
  mark(group,{name:'Open grave',radius:3.4,uniforms,detail,paint:cracks})
  bodies(group,{name:'Clods',geometry:stone(roll,{detail:1,cuts:7}),uniforms,detail,pose:clod,paint:clodPaint,copies:copiesOf(debris,i=>{
    const [x,z]=besideTear(roll,tear,i,roll.sign()*roll.range(1.1,2.3),roll.next())
    return [[x,z,roll.range(0,6.28),roll.range(.01,.12)],[roll.range(.1,.34),roll.range(-.8,.8),roll.next(),roll.range(.1,.6)]]
  })})
  surface(group,{name:'Grave mist',columns:detail.pick(8,5,3),rows:detail.pick(44,26,14),uniforms,detail,shape:veil,paint:veilPaint,transparent:true,
    copies:copiesOf(detail.pick(7,5,4),i=>{const [x,z]=besideTear(roll,tear,i);return [[x,z,roll.range(0,6.28),roll.range(1.6,3.1)],[roll.next(),roll.next(),roll.sign()*roll.range(.6,1.3),roll.range(.8,1.5)]]})})
  motes(group,{name:'Soil and sparks',detail,uniforms,mote,speck,stretch:.8,blending:NormalBlending,copies:copiesOf(detail.copies(130,20),i=>{
    const [x,z]=besideTear(roll,tear,i)
    return [[x,z,0,roll.range(.01,.5)],[roll.next(),roll.next(),roll.next(),roll.range(.12,.26)]]
  })})
  // Grave fire in two colours: green tongues out of the wound, violet souls
  // that spiral up round the bones, a pulse for each part that finds its
  // place and a blow when the eyes light up.
  const cycle=recipe.duration,wake=.6,beats=[.1,.22,.33,.43],a=gainOf(group,recipe,{size:1,pattern:form.order},{spots:[[0,1.3,0],[0,.05,0],[0,2,.15]],style:FIRE})
  strikes(a,[...beats.map(at=>({at,spot:1,radius:3,power:.6})),{at:wake,spot:2,radius:6.2,power:.85}],{gather:.35,bells:[[1.45,3,.4],[.5,3,1.9]],span:.85,extra:[{kind:'gather',spot:2,at:wake,span:1,radius:3.4,power:1.3},{kind:'ring',spot:1,at:wake+.12/cycle,span:1.1,radius:7}]})
  a.dome({spot:1,at:wake,span:.8,radius:4,tall:.9})
  a.risers({name:'Grave fire',spot:1,count:20,wide:.42,radius:1.9,height:1.7,twist:.35,length:.5,speed:[1,1.6],during:[.02,.88],power:.5})
  const souls={deep:{value:new Color('#3a1494')},body:{value:new Color('#a04dff')},glow:{value:new Color('#efd2ff')}}
  a.ribbons({name:'Violet souls',count:14,wide:.32,rows:[52,30,16],extra:souls,way:`
vec3 wayOf(float v){float u=fract(life*seat.y+trait.x)*1.4-v*.4,a=trait.y*6.2832+turn*u*(6.+4.*trait.z),r=(2.1-.9*clamp(u,0.,1.)+.3*sin(u*8.))*size;return vec3(cos(a)*r,.1+3.4*u,sin(a)*r)+wander(u*2.+trait.x*9.,seat.w*7.)*wild*.2;}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*seat.y+trait.x)*1.4-v*.4;return smoothstep(0.,.14,u)*smoothstep(1.,.75,u)*smoothstep(.04,.14,life)*smoothstep(.92,.82,life);}
`,fill:i=>[[0,Math.round(cycle*a.roll.range(.5,.9)),0,i+1],[a.roll.next(),a.roll.next(),a.roll.next(),0]]})
  a.puffs({spot:1,at:[.03,.15,.3,wake],span:2.2,count:20,push:[2.4,.7,1.1],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.3})
  a.sparks([...beats.map(at=>({mode:'rise',spot:1,at,count:34,span:1.8})),{mode:'gather',spot:2,at:wake,count:50,span:.9},{mode:'burst',spot:2,at:wake,count:190,span:1.6}],{throwOf:[9,1,4,.18],pullOf:[3,.8,.8,0],airOf:[1.8,3.4,1,.4],stretch:6,grain:[.014,.05]})
  return a.with(clock.tick)
}
