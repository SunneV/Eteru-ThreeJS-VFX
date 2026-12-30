import {AdditiveBlending,BackSide,BoxGeometry,Mesh,Vector3,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {grit,gritTile} from './grit.js'

// Rays of the moon that fall through a torn deck of cloud into wet air. Every
// place on the way is asked where its light came through the deck: under a gap it
// shines, under a cloud it stays dark. So the rays stand in the room, go behind
// what is before them and wander with the clouds, slowly.
const plain={half:130,deck:60,dense:.0135,grain:.037,moon:'vec3(.46,.60,.88)'}
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position.z=max(gl_Position.z,0.);
  #else
    gl_Position.z=min(gl_Position.z,gl_Position.w*.99999);
  #endif
}`
const paint=({half,deck,dense,grain,moon})=>depthSource+grit+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform float uT,uRays;
uniform vec3 uMoonWay;
const float HALF=${half.toFixed(1)},DECK=${deck.toFixed(1)};
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(vec3(-HALF,0.,-HALF)-vEye)/d,b=(vec3(HALF,DECK,HALF)-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),4.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from||uRays<.004)discard;
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))+uT*1777.08),span=min(to-from,190.),ds=span/float(STEPS),sum=0.;
  for(int i=0;i<STEPS;i++){
    float x=from+span*(float(i)+grain)/float(STEPS);
    vec3 p=vEye+d*x;
    // Back along the light to where it came through the deck.
    vec2 q=p.xz+uMoonWay.xz*((DECK-p.y)/uMoonWay.y);
    vec4 g=grit(vec3(q*${grain.toFixed(4)}+vec2(uT*.0055,0.),1.7+uT*.006)),h=grit(vec3(q*${(grain*3.1).toFixed(4)}+(g.yz-.5)*.4,4.1));
    float gap=.66*g.x+.34*h.x,lit=smoothstep(.605,.68,gap);
    // The air is thicker low over the water, and nothing begins at the lens.
    sum+=lit*(.42+.58*exp(-p.y*.035))*smoothstep(3.,26.,x)*smoothstep(HALF,HALF*.72,max(abs(p.x),abs(p.z)))*smoothstep(DECK,DECK-14.,p.y);
  }
  // Who looks towards the moon sees them best.
  float to1=max(0.,dot(d,uMoonWay));
  float light=1.-exp(-sum*ds*${dense.toFixed(5)}*(.35+1.15*to1*to1));
  gl_FragColor=vec4(${moon}*uRays,light);
}`
// Returns shine(power, way): how bright they are and where the moon stands.
export function moonrays(group,{uniforms,detail,look={}}){
  const n={...plain,...look},depth={value:null},projection={value:new Vector4()},soft={value:0},rays={value:0},way={value:new Vector3(0,.7,-.7)}
  const material=fxMaterial({vertex,fragment:paint(n),side:BackSide,transparent:true,depthWrite:false,blending:AdditiveBlending,defines:{STEPS:detail.pick(22,14,8)},
    uniforms:{...uniforms,uGrit:{value:gritTile()},uRays:rays,uMoonWay:way,uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(n.half*2,n.deck,n.half*2).translate(0,n.deck/2,0),material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  mesh.name='Rays of the moon';mesh.frustumCulled=false;mesh.renderOrder=1.6
  group.add(mesh)
  return (power,to)=>{rays.value=power;mesh.visible=power>.004;way.value.copy(to).normalize()}
}
