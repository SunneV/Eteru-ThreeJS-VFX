import {AdditiveBlending,Vector3,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {mirrored,tested,wholeMesh,wholeView} from './wholeView.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {grit,gritTile} from './grit.js'

// Rays of the moon that fall through a torn deck of cloud into wet air. Every
// place on the way is asked where its light came through the deck: under a gap it
// shines, under a cloud it stays dark. So the rays stand in the room, go behind
// what is before them and wander with the clouds, slowly.
const plain={mid:[0,0],half:130,deck:60,dense:.0135,grain:.037,moon:'vec3(.46,.60,.88)'}
const paint=({mid,half,deck,dense,grain,moon})=>depthSource+grit+`
varying vec3 vWay,vEye;
uniform float uT,uRays;
uniform vec3 uMoonWay;
const vec2 MID=vec2(${mid.map(v=>v.toFixed(1)).join()});
const float HALF=${half.toFixed(1)},DECK=${deck.toFixed(1)};
void main(){
  float far=length(vWay);vec3 d=vWay/far;
  vec3 a=(vec3(MID.x-HALF,0.,MID.y-HALF)-vEye)/d,b=(vec3(MID.x+HALF,DECK,MID.y+HALF)-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),4.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far);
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
    sum+=lit*(.42+.58*exp(-p.y*.035))*smoothstep(3.,26.,x)*smoothstep(HALF,HALF*.72,max(abs(p.x-MID.x),abs(p.z-MID.y)))*smoothstep(DECK,DECK-14.,p.y);
  }
  // Who looks towards the moon sees them best.
  float to1=max(0.,dot(d,uMoonWay));
  float light=1.-exp(-sum*ds*${dense.toFixed(5)}*(.35+1.15*to1*to1));
  gl_FragColor=vec4(${moon}*uRays,light);
}`
// Returns shine(power, way): how bright they are and where the moon stands.
export function moonrays(group,{uniforms,detail,look={}}){
  const n={...plain,...look},depth={value:null},projection={value:new Vector4()},soft={value:0},rays={value:0},way={value:new Vector3(0,.7,-.7)}
  const material=fxMaterial({vertex:wholeView(90),fragment:paint(n),transparent:true,depthWrite:false,blending:AdditiveBlending,defines:{STEPS:detail.pick(22,14,8)},
    uniforms:{...uniforms,uGrit:{value:gritTile()},uRays:rays,uMoonWay:way,uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=wholeMesh(material)
  let now=0
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=tested(soft.value,camera)
    // The lake gives half of them back: they already hang before it.
    rays.value=now*(mirrored(camera)?.5:1)
  }
  mesh.name='Rays of the moon';mesh.renderOrder=1.6
  group.add(mesh)
  return (power,to)=>{now=power;mesh.visible=power>.004;way.value.copy(to).normalize()}
}
