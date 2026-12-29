import {BackSide,BoxGeometry,Mesh,Vector4} from 'three'
import {fxMaterial} from '../material.js'
import {grit,gritTile} from './grit.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'

// The wet air of a valley. It lies on the ground, thins out with the height
// and makes everything the paler the further away it is: that is what tells the
// eye how big something is. How much of it lies between the lens and a place is
// worked out at once, only its wisps are looked up in three places on the way.
// `uniforms` holds uFlash, the strongest light (place, power), uT and glow. With
// `two` in its look a second one shines in it as well: uOther and uOtherTint.
const HALF=130,HIGH=30
const plain={tone:'mix(vec3(.62,.74,1.),glow,.3)*vec3(.74,.86,1.)',near:'vec3(.040,.050,.060)',away:'vec3(.104,.130,.146)',dense:.021,shine:.066}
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
const paint=n=>depthSource+grit+`
varying vec3 vAt,vEye;
varying float vDeep;
uniform vec4 uFlash;${n.two?'uniform vec4 uOther;uniform vec3 uOtherTint;':''}
uniform float uT;
uniform vec3 body,glow;
const vec3 LOW=vec3(${(-HALF).toFixed(1)},-2.,${(-HALF).toFixed(1)}),TOP=vec3(${HALF.toFixed(1)},${HIGH.toFixed(1)},${HALF.toFixed(1)});
const float THIN=.13;
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  vec3 a=(LOW-vEye)/d,b=(TOP-vEye)/d,lo=min(a,b),hi=max(a,b);
  float from=max(max(lo.x,max(lo.y,lo.z)),9.),to=min(hi.x,min(hi.y,hi.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float y0=max(0.,vEye.y+d.y*from),y1=max(0.,vEye.y+d.y*to),up=(y1-y0)*THIN,way=to-from;
  float deep1=${n.dense.toFixed(4)}*way*(abs(up)<.02?exp(-y0*THIN):(exp(-y0*THIN)-exp(-y1*THIN))/up);
  vec3 tone=${n.tone},light=vec3(0.);
  float wisps=0.;
  for(int i=0;i<3;i++){
    float u=(float(i)+.5)/3.;
    vec3 p=vEye+d*(from+way*u*u),to1=uFlash.xyz-p;
    vec4 g=grit(p*vec3(.021,.060,.021)+vec3(uT*.021,0.,uT*.009)),h=grit(p*vec3(.066,.15,.066)+(g.yzw-.5)*.9+vec3(uT*.05,0.,0.));
    wisps+=smoothstep(.22,.78,.62*g.x+.38*h.x)/3.;
    float near=uFlash.w/(1.+dot(to1,to1)/700.);
    light+=tone*${n.shine.toFixed(4)}*near/(1.+.10*near)/3.;${n.two?`
    vec3 to2=uOther.xyz-p;float also=uOther.w/(1.+dot(to2,to2)/700.);light+=uOtherTint*${n.shine.toFixed(4)}*also/(1.+.10*also)/3.;`:''}
  }
  float cover=.90*(1.-exp(-deep1*(.30+1.55*wisps)));
  if(cover<.004)discard;
  // It holds the grey of the moon, not the blue of the lightning.
  // Under the deck of cloud a strip of pale sky is left, and the far air is
  // full of its light: black things stand before it as black shapes.
  float away1=smoothstep(14.,75.,to),strip=exp(-pow((d.y-.05)/.20,2.));
  vec3 col=mix(${n.near},${n.away},away1*(.35+.65*strip))*(.62+.76*wisps)+light;
  gl_FragColor=vec4(col,cover);
}`
export function valleyHaze(group,{uniforms,look={}}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0}
  const material=fxMaterial({vertex,fragment:paint({...plain,...look}),side:BackSide,transparent:true,depthWrite:false,
    uniforms:{...uniforms,uGrit:{value:gritTile()},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(HALF*2,HIGH+2,HALF*2).translate(0,HIGH/2-1,0),material)
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    material.depthTest=!soft.value
  }
  mesh.name='Wet air of the valley';mesh.frustumCulled=false;mesh.renderOrder=1.5
  group.add(mesh)
}
