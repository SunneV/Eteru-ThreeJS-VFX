import {bodies,clockOf,copiesOf,detailOf,dice,gainOf,limb,mark,onRing,paletteOf,serpent,SOFT,strikes,surface} from '../../core/formKit/index.js'

// Vines break out around the prey, crawl in, climb it turn by turn and pull
// tight. Leaves open behind the tips. Old vines wither as new ones arrive.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(6,10),direction:roll.sign(),order:roll.next(),size:roll.range(1.12,1.45),debris:roll.int(60,110)}
}
// Start angle and distance, sense of the turn; then turns, height, radius at the top.
const growths=[
  (roll,i,n,way)=>[[(i+roll.range(-.3,.3))/n*6.283,roll.range(1.5,2.7),way],[roll.range(1.3,2.3),roll.range(1.5,2.9),roll.range(.3,.42)]],
  // Two braids that climb against each other.
  (roll,i,n,way)=>[[(i%2)*3.1416+roll.range(-.45,.45)+.4,roll.range(1.9,2.9),i%2?way:-way],[roll.range(1.6,2.2),roll.range(2.2,3.1),.36]],
  // A cage: little turning, wide in the middle, closed above.
  (roll,i,n,way)=>[[(i+roll.range(-.2,.2))/n*6.283,roll.range(1.2,1.9),way],[roll.range(.35,.7),roll.range(2.7,3.4),.1]]
]
const vine=n=>`
uniform float life,size,cage,wild;
uniform vec4 vineA[${n}],vineB[${n}];
vec4 A,B;
void choose(float i){int k=int(i+.5);A=vineA[k];B=vineB[k];}
// Each vine has its own turn: grow, squeeze, wither.
float turnOf(){return fract(life+A.w);}
float tipOf(){float q=turnOf();return .02+1.02*(1.-pow(1.-clamp(q/.5,0.,1.),1.7));}
float tightOf(){float q=turnOf();return smoothstep(.42,.56,q)*(1.+.22*sin(q*75.)*smoothstep(.5,.56,q)*(1.-smoothstep(.68,.76,q)));}
float driedOf(){return smoothstep(.76,.95,turnOf());}
vec3 bodyAt(float k){
  float up=smoothstep(.2,1.,k),near=smoothstep(0.,.42,k),id=B.w;
  float r=mix(A.y,mix(.62,B.z,up),near)*(1.-.17*tightOf()*near)+cage*.52*sin(3.1416*up)*near;
  float a=A.x+A.z*6.2832*B.x*(.12*k+.88*pow(up,.85));
  vec3 p=vec3(cos(a)*r,.05+.05*sin(k*40.)*(1.-up)*near+B.y*pow(up,1.25),sin(a)*r);
  p+=wander(k*1.7+id,id*13.)*vec3(.16,.07,.16)*wild*(.35+k)+.035*wild*wander(life*4.+k,id*7.)*smoothstep(.0,.3,tipOf()-k+.3);
  // Where it leaves the soil, and where it sinks back.
  p.y-=.4*smoothstep(.05,0.,k)+.95*driedOf()*up*B.y*(.6+.4*k)+.16*driedOf();
  return p*size;
}
vec3 bodyOut(float k){vec3 p=bodyAt(k);return vec3(p.x,.35+.8*(1.-smoothstep(.2,.4,k)),p.z);}
`+serpent
const stem=n=>vine(n)+`
vec3 surface(vec2 u){
  choose(seat.x);
  float tip=tipOf(),k=min(u.y,tip),q=k/max(.02,tip);
  float knots=1.+.22*pow(.5+.5*sin(k*55.+B.w*30.),4.),wide=trait.y*size*(1.05-.72*k)*knots*sqrt(clamp((tip-u.y)*13.,0.,1.))*(1.-.35*driedOf());
  float a=6.2832*u.x,rib=1.+.13*sin(a*3.+k*60.);
  return bodyAt(k)+bodyFrame(k)*vec3(cos(a),sin(a),0.)*wide*rib;
}
`
const bark=`
uniform vec3 deep,body,glow;
vec3 barkOf(Hit h,float k,float young,float dry,float id){
  float a=h.uv.x*6.2832,rib=.5+.5*sin(a*3.+k*60.),n=strata(vec3(h.uv.x*5.,k*46.,id*9.)),fibre=lattice(vec3(a*4.+k*50.,k*24.,id));
  vec3 old=mix(vec3(.035,.026,.014),deep*.62,smoothstep(.35,.7,n)),fresh=mix(deep*.75,body*.6,.35+.5*n);
  vec3 col=mix(old,fresh,young)*(.4+.6*rib)*(.65+.6*fibre);
  col=mix(col,vec3(.085,.055,.028)*(.4+.8*fibre),dry);
  float lit=keyed(h.normal);
  col=col*(.28+1.15*lit)+mix(col,vec3(.4),.3)*gloss(h.normal,h.view,24.)*(.35+.5*young)*(1.-dry);
  return col+mix(deep,body,.6)*.22*fresnel(h.normal,h.view,2.6)*(1.-dry);
}
`
const stemPaint=n=>vine(n)+bark+`
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  choose(h.seat.x);
  float tip=tipOf(),k=min(h.uv.y,tip),dry=driedOf(),young=smoothstep(.34,.0,tip-k);
  if(dry>.0&&strata(h.pos*7.)-dry*1.2+.22<0.)discard;
  vec3 col=barkOf(h,k,young,dry,B.w);
  // Sap runs up in pulses while the vine pulls tight.
  float sap=pow(.5+.5*sin(k*21.-life*6.2832*9.+B.w*9.),9.);
  col+=mix(body,glow,.5)*(sap*(.12+.5*tightOf())*(1.-dry)*smoothstep(.5,.75,strata(vec3(h.uv.x*4.,k*30.,B.w)))+.4*young*young*young);
  return vec4(col*mix(.3,1.,smoothstep(0.,.22,h.pos.y)),1.);
}
`
// seat: vine, place on it, angle around it, id. trait: size, width, droop.
const leaf=n=>vine(n)+`
vec3 surface(vec2 u){
  choose(seat.x);
  float k=seat.y,tip=tipOf(),open=smoothstep(.02,.16,tip-k)*(1.-.75*driedOf()),v=u.y,id=seat.w;
  mat3 f=bodyFrame(k);
  float s=trait.x*size*open,flutter=.12*wild*sin(life*6.2832*(7.+floor(id*6.))+id*40.)*v;
  vec3 out3=f*vec3(cos(seat.z),sin(seat.z),0.),side=normalize(cross(out3,f[2]));
  vec3 way=normalize(out3+f[2]*.55*(1.-open*.5)+vec3(0.,.35-.9*driedOf(),0.));
  // Heart shaped, folded at the rib, its tip hangs down.
  float wide=trait.y*s*(pow(max(0.,sin(3.1416*pow(v*.97+.03,.55))),.85)+.12*(1.-v))*(1.-.6*driedOf()),x=u.x-.5;
  vec3 up=normalize(cross(side,way));
  return bodyAt(k)+out3*.05*size+way*v*s+side*x*wide+up*(abs(x)*wide*.42+flutter*s)-vec3(0.,trait.z*v*v*s*(1.+driedOf()),0.);
}
`
const leafPaint=n=>vine(n)+`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  choose(h.seat.x);
  float x=abs(h.uv.x*2.-1.),v=h.uv.y,dry=driedOf(),id=h.seat.w;
  float jag=.07*abs(fract(v*7.)-.5)*2.;
  if(x>1.-jag-.05||h.pos.y<0.)discard;
  if(strata(vec3(h.uv*5.,id*9.))-dry*1.15+.2<0.)discard;
  float rib=ink(x,.045),veins=ink(abs(fract(v*6.5-x*1.2)-.5),.045)*(1.-x),n=strata(vec3(h.uv*4.,id*20.));
  vec3 col=mix(deep*.55,body*.62,clamp(.15+.75*n+.25*v-.2*x,0.,1.));
  col=mix(col,mix(vec3(.2,.09,.02),vec3(.09,.05,.025),n),max(dry,smoothstep(.72,.95,n+.3*x)*.6));
  float lit=keyed(h.normal),through=max(0.,-dot(h.normal,KEY))*.6;
  col=col*(.25+1.05*lit)+body*through*.42*(1.-dry)*(.6+.4*n);
  col=mix(col,mix(body,glow,.35)*(.3+.6*lit),(rib*.8+veins*.5)*(1.-dry)*.7);
  return vec4(col+vec3(.3)*gloss(h.normal,h.view,30.)*.35*(1.-dry),1.);
}
`
const thornPose=n=>vine(n)+`
void pose(inout vec3 p,inout vec3 n){
  choose(seat.x);
  float k=seat.y,open=smoothstep(.03,.12,tipOf()-k)*(1.-.6*driedOf());
  mat3 f=bodyFrame(k);
  vec3 out3=f*vec3(cos(seat.z),sin(seat.z),0.),side=cross(out3,f[2]);
  mat3 m=mat3(side,out3,f[2]);
  p=bodyAt(k)+m*(p*trait.x*size*open)+out3*trait.y*size*(1.05-.72*k)*.8;n=m*n;
}
`
const thornPaint=n=>vine(n)+`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  choose(h.seat.x);
  if(h.pos.y<0.||driedOf()>.8)discard;
  vec3 col=mix(vec3(.06,.04,.02),mix(body,vec3(.6,.55,.4),.5)*.55,h.rest.y)*(.3+keyed(h.normal));
  return vec4(col+vec3(.5)*gloss(h.normal,h.view,30.)*.4,1.);
}
`
const soil=n=>vine(n)+`
uniform vec3 deep,body;
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.2,3.)),heap=0.,near=0.;
  vec2 c=plates(vec3(p*2.8,2.)+.3*n);
  for(int i=0;i<${n};i++){
    choose(float(i));
    float q=turnOf(),live=smoothstep(0.,.05,q)*(1.-smoothstep(.88,1.,q));
    vec3 root=bodyAt(.05);
    float d=length((p-root.xz)*vec2(1.,1.2))+.3*(n-.5);
    heap=max(heap,smoothstep(.5,.16,d)*live);
    // The part that lies on the ground throws a soft shadow.
    for(int j=1;j<5;j++){float k=.07*float(j)+.03;if(k<tipOf())near=max(near,smoothstep(.26,.05,length(p-bodyAt(k).xz))*live*smoothstep(.5,.1,bodyAt(k).y));}
  }
  float crack=smoothstep(.08,0.,c.y-c.x)*smoothstep(.06,.5,heap+.4*near),foot=smoothstep(1.05,.2,r);
  float moss=smoothstep(.5,.72,n+.25*foot)*smoothstep(2.6,.7,r);
  vec3 col=mix(mix(vec3(.04,.029,.017)*(.5+n),deep*.3*(.4+n),moss),vec3(.005,.006,.003),max(crack,.6*near));
  return vec4(col,clamp(max(heap*.9,max(crack,near*.65))+.55*moss+.35*foot,0.,.94));
}
`

export default function entanglingVines(group,recipe){
  const {roll,layout,count,direction,order,size,debris}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe),wild={value:recipe.turbulence??1}
  const grown=Array.from({length:count},(_,i)=>{const [a,b]=growths[layout](roll,i,count,direction);return [[...a,(i*.618+order)%1],[...b,roll.next()]]})
  const uniforms={...paletteOf(recipe),...clock.uniforms,size:{value:size},cage:{value:layout===2?1:0},wild,vineA:{value:new Float32Array(grown.flatMap(g=>g[0]))},vineB:{value:new Float32Array(grown.flatMap(g=>g[1]))}}
  const thick=grown.map(()=>roll.range(.075,.15))
  mark(group,{name:'Broken soil',radius:3.4,uniforms,detail,paint:soil(count)})
  surface(group,{name:'Vines',columns:detail.pick(9,6,4),rows:detail.pick(84,48,24),uniforms,detail,shape:stem(count),paint:stemPaint(count),copies:copiesOf(count,i=>[[i,0,0,0],[0,thick[i],0,0]])})
  const leaves=detail.pick(debris,Math.round(debris*.75),Math.round(debris*.5))
  surface(group,{name:'Leaves',columns:4,rows:detail.pick(7,5,3),uniforms,detail,shape:leaf(count),paint:leafPaint(count),copies:copiesOf(leaves,i=>
    [[i%count,roll.range(.14,.97),roll.range(-1.3,4.4),roll.next()],[roll.range(.2,.44),roll.range(.7,1),roll.range(.2,.7),0]])})
  bodies(group,{name:'Thorns',geometry:limb([[0,0,0],[0,.6,.1],[0,1,.42]],{sides:detail.pick(5,4,3),rows:detail.pick(4,3,1),radius:v=>.24*(1-v)+.01}),uniforms,detail,pose:thornPose(count),paint:thornPaint(count),
    copies:copiesOf(detail.pick(count*9,count*6,count*3),i=>[[i%count,roll.range(.1,.9),roll.range(0,6.283),0],[roll.range(.1,.19),thick[i%count],0,0]])})
  // Life runs up the vines in waves. Twice in a loop they pull tight: light
  // is drawn in, a ring shakes the ground and leaves fly.
  const cycle=recipe.duration,grips=[.22,.72],feet=grown.slice(0,8).map((_,i)=>onRing(i/8*6.283+order*6.283,1.9,.05)),a=gainOf(group,recipe,{size,direction,pattern:order*6},{spots:[[0,1.3,0],[0,.05,0],...feet],style:SOFT}),around=feet.map((_,i)=>i+2)
  strikes(a,grips.map(at=>({at,radius:4.6,power:.85})),{gather:.8,bells:[[1.45,3.6,.4],[.45,3.4,2]],span:.9,shell:.5,extra:grips.flatMap(at=>around.map(spot=>({kind:'glow',spot,at:at-.12,span:1.6,radius:1.3,power:1.4})))})
  a.risers({name:'Rising life',spot:[1,...around],count:20,wide:.26,radius:1.1,height:3.2,twist:.7,length:.4,speed:[.45,.8],power:.5})
  a.orbits({name:'Tightening bands',spot:0,count:6,wide:.24,radius:1.5,height:.9,tilt:.35,length:.4,speed:[.5,.9]})
  a.ribbons({name:'Light in the roots',count:26,wide:.16,rows:[30,18,10],way:`
vec3 wayOf(float v){float a=trait.x*6.2832,r=(4.-3.2*v)*size;vec3 k=wander(v*3.+trait.x*30.,seat.w*7.)*wild*.7*(1.-v);return vec3(cos(a+turn*.7*v)*r+k.x,.07,sin(a+turn*.7*v)*r*.85+k.z);}
float powerOf(vec4 seat,vec4 trait,float v){return 1.4*exp(-pow((fract(life*seat.y+trait.y)*1.6-.3-v)/.16,2.))*smoothstep(0.,.1,v);}
`,fill:(i,m)=>[[1,a.roll.int(3,6),0,i+1],[(i+a.roll.next())/m,a.roll.next(),a.roll.next(),0]]})
  a.puffs({spot:1,at:grips,span:2.2,count:16,push:[3,.6,1.2],shade:a.uniforms.deep,lit:a.uniforms.body,dense:.3})
  a.sparks([...grips.flatMap(at=>[{mode:'gather',at,count:50,span:.8},{mode:'burst',at,count:150,span:2}]),{mode:'drift',spot:1,count:120,span:4}],{throwOf:[8,1,3,.11],pullOf:[3,.9,.8,0],airOf:[2.8,3.4,1,.6],stretch:2,grain:[.016,.065]})
  return a.with(clock.tick)
}
