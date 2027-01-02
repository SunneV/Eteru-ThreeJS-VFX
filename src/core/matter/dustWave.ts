import {BackSide,BoxGeometry,Mesh,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {copiesOf,motes} from '../formKit/parts.js'
import {grit,gritTile} from './grit.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'

// What a great weight or a blow drives out over a valley: one roll of torn dust
// that runs away from the place on all sides, turns over itself, passes the
// lens and thins out. It is marched through, so something can stand in it, and
// a flash lights it from the inside. `blows` in seconds of the take: when one
// starts, how strong it is, how far it runs.
const HALF=34,HIGH=8,LASTS=2.7
const plain={tone:'mix(vec3(.62,.74,1.),glow,.3)*vec3(.66,.80,1.)',dark:'vec3(.0150,.0185,.0230)',pale:'vec3(.082,.098,.116)',shine:.095,ends:'vec3(.92,1.,1.08)',burn:1.5,wet:true,fine:1,dense:1.9,tall:1,near:3}
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const paint=n=>depthSource+grit+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec4 uFlash,uWave;
uniform vec3 deep,body,glow;
uniform float pattern;
const vec3 LOW=vec3(${(-HALF).toFixed(1)},0.,${(-HALF).toFixed(1)}),TOP=vec3(${HALF.toFixed(1)},${HIGH.toFixed(1)},${HALF.toFixed(1)});
// Where the front is and how thick the roll has become.
float front(){return 4.6+uWave.z*(1.-exp(-uWave.x*1.45));}
float thick(){return 1.1+2.9*(1.-exp(-uWave.x*3.4));}
float dust(vec3 p,bool fine){
  float r=length(p.xz)+1e-3,w=thick();
  vec2 way=p.xz/r;
  // It breaks out further in some directions than in others
  // and jets of earth stand higher than the rest.
  vec4 g=grit(vec3(way*.9,pattern)),j=grit(vec3(way*2.6,pattern+3.));
  float R=front()*(.66+.70*g.x),jet=smoothstep(.45,.85,j.x)*exp(-uWave.x*1.3);
  vec2 q=vec2((r-R+jet*.9)/w,p.y/(w*(.72+.7*g.y+1.5*jet)*${n.tall.toFixed(2)}));
  float x=q.x>0.?q.x*1.25:q.x*.72,core=length(vec2(x,q.y-.42));
  if(core>1.75)return 0.;
  // The roll turns over: its top runs ahead of its foot.
  float spin=(1.6+uWave.x*3.4)*exp(-core*core*1.1),c=cos(spin),s=sin(spin);
  vec2 k=mat2(c,-s,s,c)*vec2(q.x,q.y-.42);
  vec3 at=vec3(way*1.7+way*k.x*.26,k.y*.42+pattern)*vec3(${n.fine.toFixed(2)},${n.fine.toFixed(2)},${Math.sqrt(n.fine).toFixed(2)});
  // Billows of its own height break the wall that a ring alone would be.
  vec4 e=grit(vec3(p.x,p.y*1.25-uWave.x*1.6,p.z)*.115+pattern);
  vec4 a=grit(at+(e.xyz-.5)*.45),b=grit(at*vec3(2.3,2.3,2.6)+(a.yzw-.5)*.9);
  float d=.92-core+1.7*(a.x-.5)+2.6*(e.y-.5)+1.4*(.5-abs(2.*b.x-1.));
  if(fine&&d>-.1){
    // Torn into clods and threads on its way.
    vec4 c1=grit(at*vec3(5.6,5.6,4.6)+(b.yzw-.5)*1.3);
    d-=.80*(1.-abs(2.*c1.x-1.))-.16;
    if(d>0.&&d<1.)d-=.46*grit(at*13.+c1.yzw*1.2).x;
  }
  return max(0.,d)*smoothstep(0.,.35,p.y+.12)*smoothstep(${HIGH.toFixed(1)},${(HIGH*.55).toFixed(1)},p.y+2.*(e.z-.5));
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(TOP-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),0.),to=min(hi.x,min(hi.y,hi.z));
  // Nothing of it lies outside the furthest finger.
  float R=front()*1.34+thick()*1.6,h=dot(vEye.xz,d.xz),m=dot(d.xz,d.xz),e=h*h-m*(dot(vEye.xz,vEye.xz)-R*R);
  if(e<=0.)discard;
  e=sqrt(e);from=max(from,(-h-e)/m);to=min(to,(-h+e)/m);
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),ds=(to-from)/float(STEPS),veil=1.,age=uWave.x;
  float lives=uWave.y*(1.-smoothstep(.9,${LASTS.toFixed(1)},age))*smoothstep(0.,.03,age),burns=exp(-age*5.5)*uWave.y;
  vec3 light=vec3(0.),tone=${n.tone};
  for(int i=0;i<STEPS;i++){
    vec3 p=vEye+d*(from+ds*(float(i)+grain));
    float rho=dust(p,true)*lives*smoothstep(${n.near.toFixed(1)},${(n.near*4+1).toFixed(1)},distance(p,vEye));
    if(rho<=.004)continue;
    float cut=1.-exp(-rho*ds*${n.dense.toFixed(2)});
    vec3 to1=uFlash.xyz-p;
    float l2=dot(to1,to1),shade=exp(-2.1*dust(p+to1*(.9/(sqrt(l2)+.1)),false)),top=exp(-1.9*dust(p+vec3(-.35,.75,.3),false));
    vec3 col=mix(${n.dark},${n.pale},top*(.35+.65*clamp(p.y/4.5,0.,1.)));
    float near=uFlash.w/(1.+l2/420.);
    col+=tone*(.01+.99*shade*shade)*${n.shine.toFixed(4)}*near/(1.+.22*near);
    // The first moment the ground itself shines through it.
    col+=mix(body,glow,.35)*burns*${n.burn.toFixed(2)}*exp(-p.y*.9)*(.3+.7*top);
    light+=veil*cut*col;veil*=1.-cut;
    if(veil<.03)break;
  }
  float cover=1.-veil;
  if(cover<.004)discard;
  gl_FragColor=vec4(light/cover*${n.ends},cover);
}`
// Drops and crumbs of earth that leap up where it struck. seat: angle, speed out,
// speed up, start; trait x size, y pace, z distance of its start.
const drop=take=>`
uniform float uT;
vec4 mote(float x){
  float t=uT+(x-life)*${take.toFixed(1)}-seat.w;
  if(t<0.||t>1.5)return vec4(0.);
  float far=1.6+trait.z*5.+seat.y*(1.-exp(-t*1.5))/1.5,y=.1+seat.z*t-9.*t*t;
  if(y<0.)return vec4(0.);
  return vec4(sin(seat.x)*far,y,cos(seat.x)*far,(.012+.024*trait.x)*smoothstep(1.5,.9,t));
}
`
const shine=`
uniform vec4 uFlash;
uniform vec3 body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f*vec2(1.,.75)),lit=.14+min(2.2,uFlash.w*.5);
  if(r>1.)discard;
  return vec4(mix(body,glow,.7)*lit*(.35+.65*smoothstep(.7,0.,r)),smoothstep(1.,.35,r)*min(.85,.3+lit*.3));
}
`
export function dustWave(group,{roll,uniforms,detail,take,blows,look={}}){
  const n={...plain,...look}
  const depth={value:null},projection={value:new Vector4()},soft={value:0},wave=[0,0,0,0]
  const material=fxMaterial({vertex,fragment:paint(n),side:BackSide,transparent:true,depthWrite:false,defines:{STEPS:detail.pick(34,20,11)},
    uniforms:{...uniforms,uGrit:{value:gritTile()},uWave:{value:wave},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(HALF*2,HIGH,HALF*2).translate(0,HIGH/2,0),material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  // Before it stands what threw it up.
  mesh.name='Wave of dust';mesh.frustumCulled=false;mesh.renderOrder=4.8
  group.add(mesh)
  // A strong one throws up more.
  const count=detail.copies(190,40),turns=blows.flatMap(b=>Array(Math.max(1,Math.round(b[1]*1.4))).fill(b))
  const drops=motes(group,{name:'Thrown up by the wave',uniforms,detail,mote:drop(take),speck:shine,stretch:5,order:6,
    copies:copiesOf(count,i=>{const [at,power]=turns[i%turns.length];return [[roll.range(0,6.2832),roll.range(5,19)*power,roll.range(4,15)*power,at+roll.range(0,.09)],[roll.next(),roll.next(),roll.next(),0]]})})
  // T: second of the take, strength: how hard this recipe hits.
  return (T,strength=1)=>{
    // The next one takes over from the last.
    const i=blows.findLastIndex(([at])=>T>=at),now=i>=0&&T<blows[i][0]+LASTS?blows[i]:null,next=blows[i+1]?.[0]??99
    mesh.visible=!!now;wave.fill(0)
    if(drops)drops.visible=blows.some(([at])=>T>=at&&T<at+1.6)
    if(now)wave.splice(0,3,T-now[0],now[1]*Math.min(1.4,strength)*Math.min(1,Math.max(0,(next-T)/.35)),now[2])
  }
}
