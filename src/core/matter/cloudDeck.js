import {BackSide,BoxGeometry,Mesh,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {grit,gritTile} from './grit.js'

// One deck of cloud above a valley that is marched through, so that something
// big can fly in it and what shines lights it from the inside. What flies before
// a flash is seen as a black shape. `tops`: metres its upper side goes up and
// down, for a take that also looks at it from above. `uniforms` holds uFlash, the strongest light
// (place, power), uT in seconds and the colours of the effect. `second`: a light
// beside it, uOther with its colour uOtherTint, so two never take turns. `full`:
// the less, the more of the sky is covered. `grain`: how fine its heaps are, by
// the metre. `quiet`: how much a weak light is kept from colouring it: a grey that
// is a little orange is brown.
const plain={low:[-110,17,-120],high:[110,66,30],floor:34,tone:'mix(vec3(.62,.74,1.),glow,.3)*vec3(.56,.78,1.)',dark:'vec3(.0115,.0170,.0280)',pale:'vec3(.150,.202,.290)',far:170,full:.40,grain:.036,quiet:0}
const vertex=`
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
const paint=({low:LOW,high:HIGH,floor:FLOOR,tone,dark,pale,far,tops,full,second,grain,quiet})=>depthSource+grit+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec4 uFlash,uHole;
uniform vec4 uWindow;
uniform float uT;
uniform vec3 deep,body,glow;
${second?'uniform vec4 uOther;\nuniform vec3 uOtherTint;\n':''}const vec3 LOW=${vec(LOW)},HIGH=${vec(HIGH)};
const float FLOOR=${FLOOR.toFixed(1)},FULL=${full.toFixed(3)};
float cloud(vec3 p,bool fine){
  vec3 aside=(p-uHole.xyz)*vec3(1.,.7,1.);
  float hole=length(aside)+1e-3,open=uHole.w;
  if(open>0.){
    if(hole<open*.5)return 0.;
    // Where something burst through, the cloud is pushed aside.
    p-=aside/hole*open*.62*exp(-hole/open);
  }
  vec3 q=p*vec3(${grain.toFixed(4)},${(grain*1.44).toFixed(4)},${grain.toFixed(4)})+vec3(uT*.013,0.,uT*.006);
  vec4 a=grit(q),b=grit(q*2.3+(a.yzw-.5)*1.1+4.);
  // Round heaps with creases between them, not a marble of thin veins.
  float n=.56*a.x+.44*min(1.,abs(2.*b.x-1.)*1.7);
  // Its floor hangs down in heavy bags.
  float floor1=FLOOR+3.+13.*a.z*a.z,d=(n-FULL)*3.6+smoothstep(0.,16.,p.y-floor1)*.55;
  d*=smoothstep(-1.,5.,p.y-floor1);
  // Rags hang under it, torn off by the wind.
  d=max(d,(.45*a.x+.55*min(1.,abs(2.*b.x-1.)*1.7)-.52)*1.5*smoothstep(LOW.y,LOW.y+9.,p.y)*smoothstep(FLOOR+8.,FLOOR-2.,p.y));
  if(d<=0.)return 0.;
  if(fine){vec4 c=grit(q*6.1+(b.yzw-.5)*1.5+vec3(0.,-uT*.03,0.));d-=.62*(1.-min(1.,abs(2.*c.x-1.)*1.7))*(1.-.35*min(1.,d));if(d>0.&&d<.9)d-=.34*grit(q*14.+c.yzw).x;}
${tops?`  // Its top is a sea of towers and valleys.
  vec4 t1=grit(vec3(p.xz*.0085,uT*.002)),t2=grit(vec3(p.xz*.027+t1.yz*.5,uT*.005));
  float top1=HIGH.y-5.-${tops.toFixed(1)}*smoothstep(.56,.26,.68*t1.x+.32*t2.x);
  d*=1.-smoothstep(top1-7.,top1,p.y);
  if(d<=0.)return 0.;
`:''}  // The edges of the deck thin out into the sky of the place.
  vec3 e=smoothstep(vec3(0.),vec3(34.,3.,30.),p-LOW)*smoothstep(vec3(0.),vec3(34.,12.,26.),HIGH-p);
  // It piles up around the hole.
  return max(0.,d)*e.x*e.y*e.z*(open>0.?smoothstep(open*.55,open,hole)*(1.+.9*exp(-pow((hole/open-1.05)/.2,2.))):1.);
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(HIGH-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),0.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))+uT*37.7),span=min(to-from,105.),veil=1.;
  // Between the lens and the dragon the cloud thins out: it has to be seen.
  vec3 seen=uWindow.xyz-vEye;float there=length(seen),beside=smoothstep(.86,.97,dot(d,seen/there))*uWindow.w;
  vec3 light=vec3(0.),tone=${tone};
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
    // What lies above it takes the moon away: bright rims, black bellies.
    float over1=exp(-2.1*cloud(p+vec3(-1.9,5.4,-2.6),false));
    vec3 col=mix(${dark},${pale}*1.75,over1*(.30+.70*high)*(.35+.65*smoothstep(.1,.9,1.-rho)))*(1.25-.85*min(1.,rho));
${tops?`    // From above its towers stand in the light of the moon.
    if(vEye.y>FLOOR+6.){const vec3 MOON=vec3(0.,.36,-.933);float shade=exp(-1.5*cloud(p+MOON*5.,false)-1.1*cloud(p+MOON*13.,false));col=mix(vec3(.010,.014,.024),vec3(.215,.262,.350),shade*high)*(1.15-.35*min(1.,rho));}
`:''}    if(uFlash.w>.003){
      float near=1.5*uFlash.w/(1.+l2/${far.toFixed(1)});near=near*7./(7.+near)${quiet?`*near/(near+${quiet.toFixed(2)})`:''};
      // Folds that look away from the flash stay dark.
      float shade=exp(-3.4*cloud(p+way*(6.5/(sqrt(l2)+1.)),false))*mix(1.25,.45,min(1.,rho*1.1));
      col+=(tone*(.02+.98*shade)*.56+body*.03)*near;
    }
${second?`    // A second light with a place of its own: each comes and goes by itself.
    if(uOther.w>.003){
      vec3 way2=uOther.xyz-p;float m2=dot(way2,way2),near2=1.5*uOther.w/(1.+m2/${far.toFixed(1)});near2=near2*7./(7.+near2);
      col+=uOtherTint*(.02+.98*exp(-3.4*cloud(p+way2*(6.5/(sqrt(m2)+1.)),false))*mix(1.25,.45,min(1.,rho*1.1)))*.56*near2;
    }
`:''}    light+=veil*cut*col;veil*=1.-cut;
    if(veil<.02)break;
  }
  float cover=1.-veil;
  if(cover<.004)discard;
  gl_FragColor=vec4(light/cover,cover);
}`
export function cloudDeck(group,{uniforms,detail,look={}}){
  const n={...plain,...look},{low:LOW,high:HIGH}=n
  const depth={value:null},projection={value:new Vector4()},soft={value:0}
  const box=new BoxGeometry(...HIGH.map((v,i)=>v-LOW[i])).translate(...HIGH.map((v,i)=>(v+LOW[i])/2))
  const material=fxMaterial({vertex,fragment:paint(n),side:BackSide,transparent:true,depthWrite:false,defines:{STEPS:detail.pick(54,28,13)},
    uniforms:{...uniforms,uGrit:{value:gritTile()},uHole:{value:[0,0,0,0]},uWindow:{value:[0,50,-50,1]},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(box,material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  mesh.name='Deck of cloud';mesh.frustumCulled=false;mesh.renderOrder=2
  group.add(mesh)
  return {hole:material.uniforms.uHole.value,seen:material.uniforms.uWindow.value}
}
