import {AdditiveBlending,BackSide,BoxGeometry,Mesh,Vector3,Vector4} from 'three'
import {fxMaterial} from '../../core/material.js'
import {copiesOf,kinks,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {STORM,held} from './timing.js'

// The storm above the valley: one deck of cloud that is marched through, so
// that the dragon can fly in it, and lightning that lights the deck from the
// inside. What flies before a flash is seen as a black shape.
const LOW=[-110,17,-120],HIGH=[110,66,30],FLOOR=34
const cloudVertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  // Its corners reach further than the camera sees and must not be cut off.
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position.z=max(gl_Position.z,0.);
  #else
    gl_Position.z=min(gl_Position.z,gl_Position.w*.99999);
  #endif
}`
const vec=a=>`vec3(${a.map(v=>v.toFixed(1)).join()})`
const cloudPaint=depthSource+grit+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec4 uFlash,uHole;
uniform vec4 uWindow;
uniform float uT;
uniform vec3 deep,body,glow;
const vec3 LOW=${vec(LOW)},HIGH=${vec(HIGH)};
const float FLOOR=${FLOOR.toFixed(1)};
float cloud(vec3 p,bool fine){
  vec3 q=p*vec3(.036,.052,.036)+vec3(uT*.013,0.,uT*.006);
  vec4 a=grit(q),b=grit(q*2.3+(a.yzw-.5)*1.1+4.);
  float n=.56*a.x+.44*(1.-abs(2.*b.x-1.));
  // Its floor hangs down in heavy bags.
  float floor1=FLOOR+3.+13.*a.z*a.z,d=(n-.44)*4.4+smoothstep(0.,16.,p.y-floor1)*.55;
  d*=smoothstep(-1.,5.,p.y-floor1);
  // Rags hang under it, torn off by the wind.
  d=max(d,(.75*a.x+.25*b.x-.50)*2.3*smoothstep(LOW.y,LOW.y+9.,p.y)*smoothstep(FLOOR+8.,FLOOR-2.,p.y));
  if(d<=0.)return 0.;
  if(fine){vec4 c=grit(q*6.1+(b.yzw-.5)*1.5+vec3(0.,-uT*.03,0.));d-=.70*(1.-abs(2.*c.x-1.))*(1.-.35*min(1.,d));if(d>0.&&d<.9)d-=.34*grit(q*14.+c.yzw).x;}
  // The edges of the deck thin out into the sky of the place.
  vec3 e=smoothstep(vec3(0.),vec3(34.,3.,30.),p-LOW)*smoothstep(vec3(0.),vec3(34.,12.,26.),HIGH-p);
  // Something big has just come through here.
  float hole=length((p-uHole.xyz)*vec3(1.,.7,1.));
  return max(0.,d)*e.x*e.y*e.z*(uHole.w>0.?smoothstep(uHole.w*.55,uHole.w,hole):1.);
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(HIGH-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),0.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),span=min(to-from,105.),veil=1.;
  // Between the lens and the dragon the cloud thins out: it has to be seen.
  vec3 seen=uWindow.xyz-vEye;float there=length(seen),beside=smoothstep(.86,.97,dot(d,seen/there))*uWindow.w;
  vec3 light=vec3(0.),tone=mix(vec3(.62,.74,1.),glow,.3);
  for(int i=0;i<STEPS;i++){
    // Short steps near the lens, where the dragon is.
    float u=(float(i)+grain)/float(STEPS),ds=span*1.5*sqrt(u)/float(STEPS);
    vec3 p=vEye+d*(from+span*u*sqrt(u));
    float far1=distance(p,vEye),rho=cloud(p,true)*(1.-beside*.86*smoothstep(9.,-7.,far1-there))*smoothstep(5.,20.,far1);
    if(rho<=.004)continue;
    float cut=1.-exp(-rho*ds*.20);
    vec3 way=uFlash.xyz-p;
    float l2=dot(way,way),high=smoothstep(FLOOR,HIGH.y,p.y);
    // The moon over it, the dark valley under it.
    vec3 col=mix(vec3(.0115,.0170,.0280),vec3(.150,.202,.290),high*(.35+.65*smoothstep(.1,.9,1.-rho)))*(1.25-.85*min(1.,rho));
    if(uFlash.w>.003){
      float near=1.5*uFlash.w/(1.+l2/170.);near=near*7./(7.+near);
      // Folds that look away from the flash stay dark.
      float shade=exp(-3.4*cloud(p+way*(6.5/(sqrt(l2)+1.)),false))*mix(1.25,.45,min(1.,rho*1.1));
      col+=(tone*vec3(.56,.78,1.)*(.02+.98*shade)*.56+body*.03)*near;
    }
    light+=veil*cut*col;veil*=1.-cut;
    if(veil<.02)break;
  }
  float cover=1.-veil;
  if(cover<.004)discard;
  gl_FragColor=vec4(light/cover,cover);
}`
export function stormClouds(group,{uniforms,detail}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0}
  const box=new BoxGeometry(...HIGH.map((v,i)=>v-LOW[i])).translate(...HIGH.map((v,i)=>(v+LOW[i])/2))
  const material=fxMaterial({vertex:cloudVertex,fragment:cloudPaint,side:BackSide,transparent:true,depthWrite:false,defines:{STEPS:detail.pick(44,26,13)},
    uniforms:{...uniforms,uGrit:{value:gritTile()},uHole:{value:[0,0,0,0]},uWindow:{value:[0,50,-50,1]},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(box,material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  mesh.name='Storm clouds';mesh.frustumCulled=false;mesh.renderOrder=2
  group.add(mesh)
  return {hole:material.uniforms.uHole.value,seen:material.uniforms.uWindow.value}
}

// Lightning: up to so many bolts at once, each with its forks. The script puts
// their ends and their age into the slots.
export const BOLTS=9
const FORKS=4,shape=kinks+`
uniform vec4 uFrom[${BOLTS}],uTo[${BOLTS}];
varying float vPower;
vec3 trunk(float v,int k){
  float span=distance(uFrom[k].xyz,uTo[k].xyz);
  return mix(uFrom[k].xyz,uTo[k].xyz,v)+kinked(v,uTo[k].w,.12*span+.3);
}
vec3 at(float v,int k){
  if(seat.y<.5)return trunk(v,k);
  // A fork leaves the trunk and dies out on its own way.
  float from=.12+.62*trait.x,id=uTo[k].w+seat.y*7.;
  vec3 a=trunk(from,k),go=uTo[k].xyz-uFrom[k].xyz;
  float l=length(go);
  vec3 b=a+(go/l+1.3*(cellular3(vec3(id,seat.y,4.))-.5))*l*(.16+.24*trait.y);
  return mix(a,b,v)+kinked(v,id,.07*l+.2);
}
vec3 surface(vec2 u){
  int k=int(seat.x);
  float age=uFrom[k].w;
  vPower=0.;
  if(age<0.)return vec3(0.,-99.,0.);
  // It grows down in a blink, stands, flickers and is gone.
  float shown=min(1.,age/.045),beat=cellular(vec3(floor(age*34.),k,3.)),lost=exp(-age*6.5);
  float v=u.y*shown;
  vPower=lost*(.7+.9*beat)*(seat.y<.5?1.:.6*(1.-u.y))*(age<.05?1.7:1.)*1.15;
  vec3 p=at(v,k),q=at(min(1.,v+.012),k),o=at(max(0.,v-.012),k),side=normalize(cross(q-o,eyePoint()-p)+1e-5);
  float wide=(seat.y<.5?1.25:.62*(1.-.6*u.y))*(.7+.3*distance(uFrom[k].xyz,uTo[k].xyz)/20.);
  return p+side*(u.x-.5)*wide;
}
`
const paint=`
varying float vPower;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  if(vPower<=.004)discard;
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.11,.03,x),sheath=pow(1.-x,3.4),halo=pow(1.-x,1.6);
  vec3 col=mix(body,glow,.85)*core*2.6+body*sheath*.85+deep*halo*.32;
  return vec4(col*vPower,min(1.,(core+sheath+halo*.3)*vPower));
}
`
export function stormBolts(group,{roll,uniforms,detail}){
  const ends={uFrom:{value:Array.from({length:BOLTS},()=>new Vector4(0,0,0,-1))},uTo:{value:Array.from({length:BOLTS},()=>new Vector4())}}
  surface(group,{name:'Lightning',columns:2,rows:detail.pick(70,44,26),flat:true,transparent:true,blending:AdditiveBlending,order:7,uniforms:{...uniforms,...ends},detail,shape,paint,
    copies:copiesOf(BOLTS*FORKS,i=>[[i%BOLTS,Math.floor(i/BOLTS),0,0],[roll.next(),roll.next(),roll.next(),0]])})
  return ends
}

// Every flash of the take: second, place of its light, strength, and the
// bolts it throws: pairs of ends, each a point or a joint of a wing.
// It strikes once and glows out with a second, weaker pulse: a hard flicker
// over the whole picture would hurt the eyes.
const flicker=age=>age<0?0:held(age/.03)*(.72*Math.exp(-age*7)+.28*Math.exp(-age*2.1)+.30*Math.exp(-(((age-.17)/.06)**2)))
export function flashes({roll,side,flight}){
  const {seen,leaves,opens,brakes,charges,spent,lands,slams,roars,crouches,leaps,gone}=STORM,list=[],v=new Vector3()
  const tip=(w,j)=>t=>flight.joint(w,j,t,new Vector3()),ground=(x,z)=>()=>new Vector3(x,.05,z),near=(t,dx,dy,dz)=>flight.place(t,v).clone().add(new Vector3(dx,dy,dz))
  const add=(t,at,power,bolts=[],hold=1)=>list.push({t,at:at.toArray(),power,bolts:bolts.map(([a,b])=>({a,b,id:roll.range(0,90)})),hold})
  // The deck is never quite dark: far away it glimmers all the time.
  for(let t=roll.range(0,.3);t<STORM.take;t+=roll.range(.35,.8))add(t,new Vector3(roll.range(-70,70),roll.range(42,52),-roll.range(45,100)),roll.range(.5,1.1))
  // In the clouds they stand behind it.
  seen.forEach((t,i)=>add(t,near(t+.06,side*roll.range(-6,8),roll.range(1,5),-roll.range(14,20)),[2.2,2.8,3.6][i]))
  add(leaves+.18,near(leaves+.18,0,7,-12),3.2)
  // Every great pose stands before a light: the wings torn open, the roll, the
  // moment it hangs over the valley, the brake before the ground.
  for(const [t,dx,dy,dz,power] of [[3.05,4,8,-20,2.2],[3.62,8,12,-20,1.7],[4.16,2,7,-18,2.3],[4.7,6,14,-26,1.6],[5.95,-3,6,-18,2.3],[6.6,-8,9,-20,1.9],[7.75,1,14,-16,2.8],[8.35,-5,16,-20,1.7],[opens+.16,2,15,-22,3.4],[brakes-.35,-2,12,-26,2.4]])add(t,near(t,dx*side,dy,dz),power)
  // A strong stroke throws off what the wings have gathered.
  for(const t of [5.0,opens+.55])add(t,near(t,0,2,0),1.1,[0,1].flatMap(w=>[7,9].map(j=>{const end=tip(w,j)(t+.1).add(new Vector3(roll.range(-3,3),-roll.range(5,10),roll.range(-4,4)));return [tip(w,j),()=>end]})))
  const spot=(a,r)=>ground(Math.sin(a)*r,Math.cos(a)*r)
  // It breaks through the smoke of its own fire.
  add(lands-.32,new Vector3(3*side,13,-24),3.0)
  add(slams-.02,new Vector3(0,13,-5),3.4,[0,1].flatMap(w=>[7,8,9].map(j=>[tip(w,j),spot((w?1:-1)*roll.range(.5,2.3),roll.range(9,16))])))
  // While it charges the storm feeds it: strikes go into its wings.
  for(const [i,t] of [charges+.35,charges+.85,charges+1.25,charges+1.6].entries()){const w=i%2,up=new Vector3((w?1:-1)*roll.range(6,16),46,-roll.range(20,34));add(t,up.clone().setY(36),2.3+.35*i,[[()=>up.clone(),tip(w,7+roll.int(0,2))],...(i>1?[[()=>up.clone(),tip(1-w,8)]]:[])])}
  for(const [t,x] of [[spent+.5,-1],[17.35,1]])add(t,new Vector3(x*side*roll.range(18,34),46,-roll.range(50,70)),2.4,[[()=>new Vector3(x*side*26,40,-58),ground(x*side*roll.range(20,32),-52)]])
  // It roars and the storm answers: the wings draw the lightning down.
  for(let i=0;i<6;i++){
    const t=roars+.06+i*.24+roll.range(-.04,.04),w=i%2,j=7+roll.int(0,2),up=new Vector3((w?1:-1)*roll.range(8,20),44,-roll.range(6,22))
    add(t,up.clone().setY(38),3.1-.2*i,[[()=>up.clone(),tip(w,j)],[tip(w,j),spot((w?1:-1)*roll.range(.4,2.4),roll.range(11,19))],[tip(1-w,8),spot((w?-1:1)*roll.range(.4,2.4),roll.range(10,17))]])
  }
  // It gathers itself before a last light.
  add(crouches+.1,new Vector3(-6*side,15,-24),2.6)
  add(leaps+.2,new Vector3(0,6,0),1.6,[0,1].flatMap(w=>[7,9].map(j=>[tip(w,j),spot((w?1:-1)*roll.range(.6,2.2),roll.range(7,12))])))
  add(gone,near(gone,0,4,-14),3.4);add(gone+.55,near(gone+.5,6*side,6,-10),2.4)
  // The strongest one gives the light, the youngest take the slots.
  return (T,flash,ends)=>{
    let best=0
    flash[3]=0
    const live=[]
    for(const f of list){
      const age=T-f.t
      if(age<-.001||age>.7)continue
      const p=f.power*flicker(age)
      if(p>best){best=p;flash.splice(0,4,...f.at,p)}
      if(age<.5)f.bolts.forEach(b=>live.push([age,b]))
    }
    live.sort((a,b)=>a[0]-b[0])
    for(let i=0;i<BOLTS;i++){
      const from=ends.uFrom.value[i],to=ends.uTo.value[i],b=live[i]
      if(!b){from.set(0,0,0,-1);to.set(0,0,0,0);continue}
      const a=b[1].a(T),c=b[1].b(T)
      from.set(a.x,a.y,a.z,b[0]);to.set(c.x,c.y,c.z,b[1].id)
    }
    return best
  }
}
