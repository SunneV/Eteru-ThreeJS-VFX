import {BackSide,BoxGeometry,Mesh,NoBlending,Vector4} from 'three'
import {surface} from '../../../core/formKit/index.js'
import {lighting,noise3,wander} from '../../../core/formKit/glsl.js'
import {fxMaterial} from '../../../core/material.js'
import {depthSource,sampleParticleDepth} from '../../../engine/particleDepth.js'
import {gl} from '../kit.js'
import {inked,tree,WHEN} from './tree.js'

// Snow in the light of the moon, of the lamps and of the star, the same for
// the mound of the tree and for the land. p: place on the ground in metres.
const bed=inked(tree)+gl`
float melted(float n,float t){return 1.-smoothstep(${WHEN.ash+.50},${WHEN.ash+1.40},t+.4*(n-.5));}
vec3 snowAt(vec2 p,vec3 normal,vec3 view,float n,float fine,float t){
  float r=length(p),s=t-${WHEN.sink},star=t-${WHEN.star},a=atan(p.y,p.x),key=keyed(normal);
  float shade=1.-.60*exp(-r*r*.42)*smoothstep(${WHEN.grow+.6},${WHEN.grow+3.4},t);
  vec3 col=mix(vec3(.026,.055,.130),vec3(.225,.325,.520),key*key*(.45+.65*n))*shade;
  // Frost crystals catch the eye, more of them under the star.
  vec2 g=p*17.;vec3 c=cellular3(vec3(floor(g),5.));
  float spark=step(.86,c.x)*smoothstep(.34,.0,length(fract(g)-.5-.5*(c.yz-.5)))*pow(max(0.,sin(c.z*50.+dot(view,vec3(31.,27.,37.))+t*.9)),5.)*smoothstep(9.,4.,r);
  col+=mix(vec3(.6,.8,1.),glow,smoothstep(0.,.5,star))*spark*(1.1+1.6*smoothstep(0.,.4,star));
  // Cracks run out of the place where the spark went in.
  float ray1=abs(sin(a*3.5+pattern+1.7*n+r*1.1)),crack=smoothstep(.13,.02,ray1*r/(.35+r))*smoothstep(1.7*smoothstep(-.05,.5,s)+.05,.05,r);
  float wake=smoothstep(-.1,.25,s)*exp(-.75*max(0.,s-1.));
  col+=mix(body,glow,.45)*(crack*2.4+1.3*exp(-r*r*2.2))*wake;
  // Warm pools: lamps from the foot upwards, then the star.
  float lamps=smoothstep(${WHEN.light-.2},${WHEN.lit},t)*breathOf(t),on=smoothstep(0.,.12,star);
  col+=body*vec3(1.,.86,.62)*(.42*lamps*exp(-pow(max(0.,r-1.25),2.)*.42)*(.45+.7*n)*(.5+.5*key));
  col+=mix(body,glow,.45)*on*(.13+1.05*exp(-1.6*star))*exp(-r*.34)*(.35+.65*key)*(.55+.6*n);
  // The ring of the burst runs on over the land.
  float run=star>0.?10.5*(1.-exp(-.80*star)):0.,ring=star>0.?exp(-pow((r-run-.35*(n-.5))/(.10+.24*star),2.))*exp(-1.25*star):0.;
  col+=mix(body,glow,.55)*ring*(1.6+1.2*fine);
  // The night holds its breath with the lamps.
  return col*(1.-.62*hushOf(t))*(1.-.70*smoothstep(6.,14.,r));
}
`
// The mound: it heaves and cracks where the trunk breaks through.
const heap=tree+gl`
float heapAt(vec2 p,float t){
  float r=length(p),up=smoothstep(${WHEN.sink-.1},${WHEN.grow+.5},t);
  return .20*strata(vec3(p*.55,pattern))*smoothstep(.4,2.4,r)+.035*lattice(vec3(p*2.6,pattern+4.))+up*(.17*exp(-r*r*3.2)+.05*exp(-pow((r-.62)/.26,2.)));
}
vec3 surface(vec2 u){
  float t=now(),a=u.x*6.28318,r=u.y*u.y*8.;
  vec2 p=vec2(cos(a),sin(a))*r;
  return vec3(p.x,.012+heapAt(p,t)*smoothstep(7.4,3.0,r),p.y)*size;
}
`
const snow=bed+gl`
vec4 paint(Hit h){
  float t=now();
  vec2 p=h.pos.xz/size;float r=length(p),n=strata(vec3(p*1.15,pattern+2.)),fine=lattice(vec3(p*9.,1.));
  float spread=mix(.75,7.0,smoothstep(.0,${WHEN.grow+2.6},t)),drifts=strata(vec3(p*vec2(.62,.8),pattern+8.));
  float cover=smoothstep(spread,spread*.42,r+4.2*(drifts-.5)+1.1*(fine-.5)*smoothstep(1.,4.,r))*smoothstep(7.8,5.6,r)*melted(n,t);
  if(cover<=.004)discard;
  return vec4(snowAt(p,h.normal,h.view,n,fine,t),cover*.97);
}
`
// Snow on whatever stands around, stones, grass and floors: the picture of the
// scene's depth says where. What looks up turns white, what stands takes the
// cold of the night. The tree itself, near the middle, is left out.
const box=`
varying vec3 local,ray;
varying float viewZ;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  local=position;
  ray=inverse(mat3(modelViewMatrix))*p.xyz;
  viewZ=-p.z;
  gl_Position=projectionMatrix*p;
}`
const cover=depthSource+'varying vec3 local,ray;varying float viewZ;\nuniform float life;\n'+noise3+wander+lighting+gl`
uniform float again,cycle,size,wild,turn,pattern,force;
float now(){return life*cycle;}
`+bed+gl`
uniform float bare;
vec3 seen(ivec2 q){
  q=clamp(q,ivec2(0),textureSize(uParticleDepth,0)-1);
  float z=texelFetch(uParticleDepth,q,0).r;
  vec2 off=vec2(q)-floor(gl_FragCoord.xy);
  // The box is a plane at every pixel: neighbours look a little past it.
  vec3 way1=ray/viewZ+dFdx(ray/viewZ)*off.x+dFdy(ray/viewZ)*off.y;
  return local-ray+way1*particleDistance(z);
}
void main(){
  if(uSoftDistance<=0.)discard;
  ivec2 q=ivec2(gl_FragCoord.xy);
  float raw=texelFetch(uParticleDepth,q,0).r;
  #ifdef USE_REVERSED_DEPTH_BUFFER
    if(raw<=0.)discard;
  #else
    if(raw>=1.)discard;
  #endif
  vec3 c=seen(q),dx1=seen(q+ivec2(1,0))-c,dx2=c-seen(q-ivec2(1,0)),dy1=seen(q+ivec2(0,1))-c,dy2=c-seen(q-ivec2(0,1));
  vec3 dx=dot(dx1,dx1)<dot(dx2,dx2)?dx1:dx2,dy=dot(dy1,dy1)<dot(dy2,dy2)?dy1:dy2,p=c/size,view=normalize(-ray);
  float r=length(p.xz),t=now();
  if(r>17.||p.y>3.6||p.y<-2.)discard;
  vec3 normal=normalize(cross(dx,dy)+1e-9);
  normal*=dot(normal,view)<0.?-1.:1.;
  float n=strata(vec3(p.xz*1.15,pattern+2.)),fine=lattice(vec3(p.xz*9.,1.)),drifts=strata(vec3(p.xz*.42,pattern+8.));
  // The white wave starts at the spark and runs to the edge of the clearing.
  float front=17.5*pow(clamp((t-${WHEN.sink})/3.3,0.,1.),1.2),cover=smoothstep(front,front*.72-.5,r+2.6*(drifts-.5))*smoothstep(bare,bare+.8,r)*melted(n,t);
  if(cover<=.004)discard;
  float lies=smoothstep(.22,.62,normal.y+.55*(n-.5)+.25*(fine-.5)),far=smoothstep(10.,16.5,r);
  vec3 soft1=normalize(mix(normal,vec3(0.,1.,0.),.55)+.60*vec3(lattice(p*2.1+3.)-.5,0.,lattice(p*2.1+31.)-.5));
  vec3 cold=mix(vec3(.010,.020,.044),vec3(.060,.095,.170),(.25+.75*keyed(normal))*(.4+.8*fine))*(1.-.5*hushOf(t))*(1.-.55*far);
  gl_FragColor=vec4(mix(cold,snowAt(p.xz,soft1,view,n,fine,t),lies),cover*mix(.80,.96,lies)*(1.-smoothstep(13.,17.,r)*.8));
}
`
// The snow of the land lies on whatever the scene drew before it. The bodies
// of this take come after it, so they keep their colours.
export function afterSnow(group,order,lift=0){
  group.traverse(o=>{
    if(!o.isMesh)return
    if(o.material.transparent){o.renderOrder+=lift;return}
    o.material.transparent=true;o.material.blending=NoBlending;o.renderOrder=order
  })
}
// `bare`: radius round the middle in which nothing turns white.
export function land(group,{base,detail,bare=2.6}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0}
  const material=fxMaterial({vertex:box,fragment:cover,transparent:true,depthWrite:false,depthTest:false,side:BackSide,defines:{OCTAVES:detail.pick(4,3,1)},
    uniforms:{...base.uniforms,uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft,bare:{value:bare}}})
  material.onBeforeRender=(renderer,scene,camera:import('three').PerspectiveCamera)=>{soft.value=camera.isPerspectiveCamera&&sampleParticleDepth(renderer,camera,depth,projection)?1:0}
  const mesh=new Mesh(new BoxGeometry(60,60,60),material)
  mesh.name='Snow on the land';mesh.frustumCulled=false;mesh.renderOrder=.5
  group.add(mesh)
}
export function mound(group,{base,H,detail}){
  surface(group,{name:'Snow on the ground',columns:detail.pick(64,40,24),rows:detail.pick(26,16,9),closed:true,...base,transparent:true,order:1,shape:H+heap,paint:H+snow})
}
