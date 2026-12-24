import {AdditiveBlending,Color,Vector3} from 'three'
import {bodies,copiesOf,crystal,iceSkin,mark,motes,surface,VOLT} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// Lightning strikes and the cold is quicker: ice climbs along the bolt and
// shuts the light in. It runs to and fro in there, cracks the ice and bursts
// out of it.
const STRIKE=1.35,BREAK=5.0,SKY=6.6
// The trunk of the tree: a fork, a crown, a leaning spear.
const trunks=[{lean:.18,forks:3,wide:1.5},{lean:.05,forks:5,wide:1.15},{lean:.55,forks:3,wide:1.25}]
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(22,32)}))

// The bolt as a list of straight pieces {a,b,r,at}: `at` counts metres from
// the ground along the branch.
export function boltOf(own){
  const {roll,layout,direction}=own,{lean,forks,wide}=trunks[layout],pieces=[]
  const grow=(from,to,r,steps,start,jag)=>{
    let a=from.clone(),run=start
    const nodes=[a]
    for(let i=1;i<=steps;i++){
      const b=from.clone().lerp(to,i/steps),loose=i===steps?.3:1
      b.add(new Vector3(roll.range(-1,1)*jag*loose,roll.range(-.5,.5)*jag*.4,roll.range(-1,1)*jag*.6*loose))
      const at=run,long=a.distanceTo(b)
      run+=long
      pieces.push({a,b,r:r*(1-.55*(i-1)/steps),at})
      nodes.push(b);a=b
    }
    return {nodes,run}
  }
  const top=new Vector3(direction*lean*2.2,SKY*own.size,-.3),trunk=grow(new Vector3(0,0,0),top,.20*own.size,8,0,.34)
  for(let i=0;i<forks;i++){
    const n=2+Math.floor(i*4/forks)+roll.int(0,1),from=trunk.nodes[n],side=(i%2?-1:1)*direction,h=n/8
    const to=from.clone().add(new Vector3(side*roll.range(1.1,1.9)*wide,roll.range(.7,1.7),roll.range(-.8,.8)))
    const arm=grow(from,to,.115*own.size*(1.2-.5*h),4,n*SKY/8,.22)
    if(roll.chance(.75)){const m=arm.nodes[2];grow(m,m.clone().add(new Vector3(side*roll.range(.2,.8),roll.range(.7,1.2),roll.range(-.7,.7))),.065*own.size,3,n*SKY/8+1,.14)}
  }
  return pieces
}

// seat: foot of the piece and its thickness. trait: its head and own number;
// spikes give their direction instead.
const piece=gl`
uniform float tall;
vec3 heart(vec4 seat,vec4 trait){return mix(seat.xyz,trait.xyz,.5);}
float idOf(vec4 trait){return fract(trait.w);}
float farOf(vec4 trait){return floor(trait.w)*.01;}
float grownOf(vec4 trait){float s=(now()-${STRIKE}-.10-farOf(trait)*.12)/.34;return s<=0.?0.:1.+.10*exp(-3.5*s)*sin(9.*s)-exp(-5.*s);}
`
const pose=piece+gl`
void pose(inout vec3 p,inout vec3 n){
  float t=now(),g=grownOf(trait),id=idOf(trait),s=t-${BREAK}-id*.05;
  if(g<=.001){p=vec3(0.);return;}
  vec3 along=trait.xyz-seat.xyz;float l=length(along);vec3 y=along/l,x,z;square(y,x,z);
  float over=min(.16,.7*seat.w/l);
  p.y=mix(-over,1.+over,p.y)*mix(.4,1.,min(1.,g));
  p=x*p.x*seat.w*g+z*p.z*seat.w*g+y*p.y*l;n=normalize(x*n.x/seat.w+z*n.z/seat.w+y*n.y/l);
  // It trembles more and more before it breaks.
  float shake=smoothstep(${BREAK-1.1},${BREAK},t)*step(s,0.);
  p+=wander(t*9.,id*9.)*.018*shake;
  if(s>0.){
    vec3 c=.5*along,out1=normalize(vec3(seat.x+c.x,.0,seat.z+c.z)+wander(id*3.,id*20.)*.7+vec3(1e-3)),axisOf=normalize(vec3(id-.5,fract(id*7.)-.5,fract(id*13.)-.5)+1e-3);
    float speed=(3.2+4.2*fract(id*17.))*force,low=min(seat.w*.7,.12),h0=seat.y+c.y,up=1.6+3.*fract(id*5.);
    float land=(up+sqrt(up*up+2.*8.6*max(0.,h0-low)))/8.6,u=min(s,land),spin1=(4.+7.*fract(id*3.))*u;
    vec3 q=p-c;float ca=cos(spin1),sa=sin(spin1);
    q=q*ca+cross(axisOf,q)*sa+axisOf*dot(axisOf,q)*(1.-ca);n=normalize(n*ca+cross(axisOf,n)*sa+axisOf*dot(axisOf,n)*(1.-ca));
    float shrink=.62*(1.-smoothstep(${8.0-BREAK-1.3},${8.0-BREAK-.1},s-id*.4));
    vec3 to=c+out1*speed*(1.-exp(-1.1*u))/1.1;to.y=h0-seat.y+up*u-4.3*u*u;
    p=q*shrink+to;
    p+=seat.xyz;p.y=max(p.y,.01);return;
  }
  p+=seat.xyz;
}
`
const ice=spike=>iceSkin+piece+gl`
const float spike=${spike};
vec4 paint(Hit h){
  float t=now(),id=idOf(h.trait),far=farOf(h.trait),s=t-${BREAK};
  vec3 q=h.rest*vec3(h.seat.w*3.4,1.2,h.seat.w*3.4);
  vec3 col=iceSkin(h,q,id*9.);
  // Clear old ice: the milk turns blue, the thick places go dark.
  col=mix(col,col*mix(deep,body,.35)*1.5,.62)*(.55+.6*keyed(h.normal));
  // The light sits in the heart of the ice: strongest where the eye looks deep.
  float depth=pow(max(0.,dot(h.normal,h.view)),1.6),beat=0.;
  for(int i=0;i<3;i++){float f=fract(t*(.42+.13*float(i))+float(i)*.37+pattern);beat+=exp(-pow((far-f*9.)/.55,2.));}
  float held1=smoothstep(${STRIKE},${STRIKE+.3},t)*(1.-smoothstep(0.,.35,s)),strain=smoothstep(${BREAK-1.6},${BREAK},t);
  float flicker=.75+.25*sin(t*31.+far*3.)*sin(t*17.+id*9.);
  vec3 bolt=mix(body,glow,.45);
  // Seen through the walls the bolt is a crooked wire with a faint sheath.
  float x=abs(h.rest.x*h.view.z-h.rest.z*h.view.x)+.35*(lattice(vec3(h.rest.y*5.,id*9.,floor(t*20.)*.4))-.5)*(1.-spike),wire=smoothstep(.17,.03,x)*(1.-spike);
  col+=bolt*held1*(depth*(.05+.34*beat*flicker+.20*strain*flicker)+wire*(.7+1.7*beat+1.1*strain)*flicker+.10*beat*fresnel(h.normal,h.view,2.));
  // Cracks run through it and let the light out.
  vec2 c=plates(q*vec3(1.5,1.7,1.5)+id*13.);
  float wideOf=c.y-c.x,crack=smoothstep(.05+1.5*fwidth(wideOf),.0,wideOf)*smoothstep(0.,1.,strain*1.7-fract(id*5.)*.6);
  col+=glow*crack*held1*(.45+.75*flicker);
  float fresh=exp(-2.6*max(0.,t-${STRIKE}-far*.12-.1));
  col+=bolt*fresh*.55;
  col+=mix(deep,body,.6)*.5*step(0.,s)*exp(-1.4*s);
  return vec4(col*(.8+.2*force),1.);
}
`
// The bolt itself, shown along the same pieces: white at the strike, faint in
// the ice, and once more when it leaves.
const core=piece+gl`
vec3 surface(vec2 u){
  float t=now(),far=farOf(trait),on=step(${STRIKE}-(tall-far)*.018,t);
  vec3 a=seat.xyz,b=trait.xyz;
  a+=(cellular3(a*7.)-.5)*.07;b+=(cellular3(b*7.)-.5)*.07;
  vec3 p=mix(a,b,u.y),side=normalize(cross(b-a,eyePoint()-p)+1e-5),toEye=normalize(eyePoint()-p);
  float mid=sin(3.1416*u.y),kinkd=(lattice(vec3(p.xy*5.,floor(t*24.)))-.5)*.22*mid;
  p+=side*kinkd+toEye*seat.w*.4;
  return p+side*(u.x-.5)*seat.w*4.4*on;
}
`
const plasma=TONES+piece+gl`
vec4 paint(Hit h){
  float t=now(),x=abs(h.uv.x*2.-1.),s=t-${STRIKE},b=t-${BREAK},far=farOf(h.trait);
  float strike=s>-.2?exp(-5.5*max(0.,s))*(.7+.3*sin(t*90.)):0.,freed=b>-.05?exp(-9.*max(0.,b)):0.,inner=.03*smoothstep(${STRIKE+.2},${STRIKE+.6},t)*(1.-smoothstep(${BREAK-.05},${BREAK+.05},t))*(.6+.4*sin(t*23.+far*4.));
  float p=1.6*strike+1.9*freed+inner;
  if(p<.01)discard;
  float line=smoothstep(.16,.02,x),sheath=pow(1.-x,3.);
  return vec4((mix(body,glow,.8)*line*1.7+body*sheath*.8+deep*pow(1.-x,1.5)*.3)*p,min(1.,(line+sheath)*p));
}
`
const frost=TONES+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${STRIKE},n=strata(vec3(p*1.5,pattern)),reach=3.7*(1.-exp(-1.5*max(0.,s)));
  float fern=0.;
  // Feathers of frost: ribs at a fixed angle to rays that branch.
  for(int i=0;i<2;i++){
    float k=float(i)*2.+5.,sector=6.28318/k,b=mod(a+.5*n+pattern+float(i),sector)-sector*.5,x=r*cos(b),y=abs(r*sin(b));
    float rib=abs(fract((x-y*1.1)*3.4+.6*n)-.5);
    fern=max(fern,smoothstep(.020,.0,y/(1.+r*.3))+smoothstep(.22,.03,rib)*smoothstep(.85*x*.42,.0,y)*.75);
  }
  float edge=smoothstep(reach,reach-.7,r+1.1*(n-.5)),gone=1.-smoothstep(6.6,7.9,t);
  float b=t-${BREAK},ring=b>0.?exp(-pow((r-b*6.4)/(.16+.2*b),2.))*exp(-2.*b):0.,charge=(.25+.9*smoothstep(${BREAK-1.5},${BREAK},t))*step(b,.05);
  float light=edge*gone*(.10+.42*fern*(.4+n));
  vec3 col=mix(mix(deep,body,.4)*.7,mix(body,glow,.65),fern)*(.35+.75*fern*charge+.2*keyed(vec3(n-.5,.8,.2)));
  return vec4(col+mix(body,glow,.6)*ring*2.,min(1.,light+ring));
}
`
const flake=gl`
vec4 mote(float l){
  float t=l*cycle,k=seat.w,b,s;
  if(k<.5){
    // Cold air pours off the tree.
    s=t-trait.x;b=s/trait.w;if(b<0.||b>1.)return vec4(0.);
    vec3 p=seat.xyz+wander(s*.21*way,trait.y*40.)*wild*(.15+.35*s);p.y-=.42*s+.18*s*s;p.xz*=1.+.12*s;
    return vec4(max(p,vec3(-99.,.03,-99.)),.010*(.5+trait.z)*smoothstep(0.,.1,b)*(1.-b));
  }
  s=t-${BREAK};b=s/trait.w;if(b<0.||b>1.)return vec4(0.);
  vec3 go=normalize(vec3(seat.x+(trait.x-.5)*2.4,trait.y*1.6-.35,seat.z+(trait.z-.5)*2.4)+1e-3)*(1.5+8.*trait.y*trait.x)*force;
  vec3 p=seat.xyz+go*(1.-exp(-2.2*s))/2.2+wander(s*.3,trait.z*50.)*.2*s;p.y-=1.4*s*s*(.4+.6*trait.z);
  if(p.y<.03)p.y=.03;
  return vec4(p,(.008+.028*pow(trait.x,4.))*(1.-b*b)*(.55+.45*sin(t*14.+trait.y*60.)));
}
`
const glint=TONES+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float cross1=max(exp(-16.*abs(f.x))*(1.-abs(f.y)),exp(-16.*abs(f.y))*(1.-abs(f.x))),core=pow(1.-r,2.4);
  return vec4(mix(body,glow,.4+.6*core)*(1.+2.*core+cross1),min(1.,core+cross1*.8));
}
`
// 4. Lightning that freezes in mid strike.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll}=own,pieces=boltOf(own),top=Math.max(...pieces.map(p=>p.at+p.a.distanceTo(p.b)))
  const nodes=[0,2,4,6,7].map(i=>pieces[i].b),w=wonder(group,recipe,own,{style:VOLT,spots:[[pieces[7].b.x,pieces[7].b.y+.4,pieces[7].b.z],[0,.04,0],...nodes.map(v=>v.toArray())],uniforms:{tall:{value:top}}}),{H,M,G,s,detail,uniforms,crowd,thin}=w,base={uniforms,detail}
  const code=(at,id)=>Math.min(1500,Math.round(at*100))+Math.min(.98,Math.max(.02,id))
  const tree=pieces.map(p=>[[...p.a.toArray(),p.r],[...p.b.toArray(),code(p.at,roll.next())]])
  // Spikes that grow out of the joints, longer near the ground.
  const spikes=Array.from({length:own.count*4},(_,i)=>{
    const p=pieces[i%3?roll.int(0,7):roll.int(0,pieces.length-1)],u=roll.next(),foot=p.a.clone().lerp(p.b,u),a=roll.range(0,6.283),long=roll.range(.22,.82)*(p.r/.2)**.7
    const go=new Vector3(Math.cos(a),roll.range(.25,1.5),Math.sin(a)).normalize()
    return [[...foot.toArray(),long*roll.range(.09,.15)],[...foot.clone().addScaledVector(go,long).toArray(),code(p.at+u+.8,roll.next())]]})
  // A crown of long crystals where the bolt went into the ground.
  const crown=Array.from({length:own.count},(_,i)=>{
    const a=(i+roll.next())/own.count*6.283,r=roll.range(.12,.75),long=roll.range(.6,1.75)*(1.15-r*.6)
    const foot=new Vector3(Math.cos(a)*r,-.08,Math.sin(a)*r),go=new Vector3(Math.cos(a)*(.25+r),roll.range(.8,1.5),Math.sin(a)*(.25+r)).normalize()
    return [[...foot.toArray(),long*roll.range(.09,.14)],[...foot.clone().addScaledVector(go,long).toArray(),code(r*2.2,roll.next())]]})
  const thorns=[...thin(spikes),...crown],shapeOf=crystal(roll,{sides:detail.pick(7,6,5),radius:1,shoulder:.80,rings:detail.pick(2,1,1)}),thorn=crystal(roll,{sides:detail.pick(6,5,4),radius:1,shoulder:.42})
  mark(group,{name:'Frost',radius:7,...base,paint:G+frost,order:1})
  bodies(group,{name:'Ice tree',geometry:shapeOf,...base,copies:copiesOf(tree.length,i=>tree[i]),pose:H+pose,paint:H+ice(0)})
  bodies(group,{name:'Ice spikes',geometry:thorn,...base,copies:copiesOf(thorns.length,i=>thorns[i]),pose:H+pose,paint:H+ice(1)})
  surface(group,{name:'Bolt',columns:2,rows:detail.pick(6,4,2),...base,copies:copiesOf(tree.length,i=>tree[i]),shape:H+core,paint:H+plasma,transparent:true,blending:AdditiveBlending,order:6})
  motes(group,{name:'Ice dust',...base,mote:M+flake,speck:glint,stretch:1.4,copies:copiesOf(crowd(900,80),i=>{
    const p=pieces[i%pieces.length],c=p.a.clone().lerp(p.b,roll.next()),cold=i%3===0
    return [[c.x,c.y,c.z,+!cold],[cold?roll.range(STRIKE+.3,BREAK):roll.next(),roll.next(),roll.next(),roll.range(.9,2.4)]]})})
  w.puffs({name:'Storm cloud',spot:0,at:[0,.25,.5].map(s),span:3.4,count:30,push:[3.6,.35,1.7],shade:{value:new Color('#070b16')},lit:{value:new Color('#182238')},dense:.6,flow:[.15,0,0]})
  w.puffs({name:'Cold mist',spot:1,at:[STRIKE+.1,STRIKE+1.2,BREAK+.05].map(s),span:3.0,count:26,push:[2.8,.22,.85],dense:.26})
  const reach=(n,at,span,down)=>Array.from({length:n},(_,i)=>{const a=(i+roll.next())/n*6.283,r=roll.range(1.8,4.2);return {from:2+i%5,to:down?[Math.cos(a)*r,.05,Math.sin(a)*r]:[Math.cos(a)*r,roll.range(4.5,8),Math.sin(a)*r*.6-.5],at:s(at+roll.range(0,.30)),span,lift:roll.range(-.2,.3)}})
  const flickers=Array.from({length:7},(_,i)=>({from:0,to:[roll.range(-2,2),SKY+roll.range(-.2,.9),roll.range(-.8,.6)],at:s(.15+i*.17),span:.22}))
  w.links([...flickers,...reach(6,STRIKE-.02,.35,true),...reach(6,BREAK-1.1,.25,true),...reach(16,BREAK,.55,false),...reach(14,BREAK+.02,.5,true)],{name:'Freed lightning',wide:.30})
  w.lights([{kind:'flash',spot:1,at:s(STRIKE),span:.5,radius:4.2,power:1.2},{kind:'flash',spot:3,at:s(BREAK),span:.7,radius:6.2,power:1.3},{kind:'ring',spot:1,at:s(STRIKE+.02),span:.7,radius:4.4,power:.8},{kind:'ring',spot:1,at:s(BREAK),span:.9,radius:7,power:1},{kind:'glow',spot:1,at:s(BREAK),span:2.2,radius:4.2,power:.8}])
  return lamp(w,[{at:STRIKE-.05,rise:.05,fall:.7,power:34,place:[0,2.6,.8]},{at:STRIKE+.4,rise:.4,hold:2.8,fall:.5,power:8,place:[0,2.4,1.2]},{at:BREAK,rise:.05,hold:.08,fall:1.2,power:42,place:[0,2.6,.8]}])
}
