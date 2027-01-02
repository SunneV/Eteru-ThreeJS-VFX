import * as T from 'three'
import {fxMaterial} from '../material.js'
import {instancedFromOwned} from '../geometry/index.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {lighting,noise3,wander} from './glsl.js'

// The five building parts of an authored form. A form supplies GLSL functions
// for shape, place and paint. The parts own the plumbing: copies, normals,
// eye position, soft depth, render order and level of detail.
const eyePoint='vec3 eyePoint(){return (inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;}\n'
const hit=`
// 'rest' is the untouched body: draw patterns there, light with 'pos'.
// 'edge' draws the creases of a faceted body, one pixel and a half wide.
struct Hit{vec3 pos,rest,normal,view;vec2 uv;vec4 seat,trait;float part,side,edge;};
`
const seated=`
attribute vec4 seat;
attribute vec4 trait;
`
const varyings='varying vec3 vPos,vRest,vNormal,vEye;varying vec2 vUv;varying vec4 vSeat,vTrait;varying float vPart;varying vec3 vRim;\n'
const paintMain=`
void main(){
  // A hair under one: rounding must not push dot(normal,view) past 1, or
  // pow(1.-dot,k) in a paint gives NaN and bloom spreads it to a white spot.
  vec3 view=normalize(vEye-vPos)*.99999,n=normalize(vNormal);
  float side=dot(n,view)<0.?-1.:1.;
  vec3 near=smoothstep(vec3(0.),fwidth(vRim)*1.6+1e-5,vRim);
  gl_FragColor=paint(Hit(vPos,vRest,n*side,view,vUv,vSeat,vTrait,vPart,side,1.-min(near.x,min(near.y,near.z))));
  if(gl_FragColor.a<.004)discard;
}
`
export function copiesOf(count,fill){
  const seat=new Float32Array(count*4),trait=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const [a,b]=fill(i,count)
    seat.set(a,i*4)
    trait.set(b,i*4)
  }
  return {count,seat:[seat,4] as [Float32Array,number],trait:[trait,4] as [Float32Array,number]}
}

function place(group,name,geometry,material,order){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.frustumCulled=false
  if(order)mesh.renderOrder=order
  group.add(mesh)
  return mesh
}
interface Part {
  name:string
  uniforms:import('../material.js').ShaderInputs
  detail:{pick:(high:number,medium:number,low:number)=>number}
  order?:number
  blending?:T.Blending
}
interface PaintedPart extends Part {
  paint:string
  copies?:ReturnType<typeof copiesOf>
  transparent?:boolean
  side?:T.Side
}
interface Sheet extends PaintedPart {
  columns:number
  rows:number
  shape:string
  premultiplied?:boolean
  closed?:boolean
  flat?:boolean
  hides?:boolean
}
interface Body extends PaintedPart {
  geometry:T.BufferGeometry
  pose:string
}
interface GroundMark extends Part {
  paint:string
  radius:number
  y?:number
}
const octaves=(detail:Part['detail'])=>({OCTAVES:detail.pick(4,3,1)})
const alone=()=>copiesOf(1,()=>[[0,0,0,0],[.5,.5,.5,.5]])

// A bent sheet, tube or shell: `vec3 surface(vec2 uv)` in object space.
// Normals follow from the surface itself. `flat` for light without a surface:
// it saves the two neighbours that a normal costs.
export function surface(group:T.Object3D,{name,columns,rows,copies=alone(),uniforms,detail,shape,paint,
  transparent=false,premultiplied=false,blending,order,side=T.DoubleSide,closed=false,flat=false,hides=false}:Sheet){
  const grid=new T.PlaneGeometry(1,1,columns,rows)
  grid.deleteAttribute('normal')
  const geometry=instancedFromOwned(grid,copies.count,{seat:copies.seat,trait:copies.trait})
  const vertex=varyings+seated+eyePoint+noise3+wander+shape+`
void main(){
  ${flat?'vec3 p=surface(uv);vNormal=vec3(0.,0.,1.);':`// A loop no compiler can unroll holds the shape once, not three times: an
  // effect opens sooner. The place first, then its neighbour along x and y.
  vec2 e=vec2(.012,.012),s=vec2(${closed?'1.':'uv.x>.98?-1.:1.'},uv.y>.98?-1.:1.);
  vec3 p,dx,dy;
  for(int i=min(0,gl_InstanceID);i<3;i++){vec3 q=surface(uv+vec2(i==1?e.x*s.x:0.,i==2?e.y*s.y:0.));if(i==0)p=q;else if(i==1)dx=(q-p)*s.x;else dy=(q-p)*s.y;}
  vNormal=normalize(cross(dx,dy)+vec3(0.,1e-7,0.));`}
  vPos=vRest=p;vUv=uv;vSeat=seat;vTrait=trait;vPart=0.;vRim=vec3(1.);vEye=eyePoint();
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
  const material=fxMaterial({vertex,fragment:varyings+hit+noise3+wander+lighting+paint+paintMain,uniforms,side,
    transparent,depthWrite:!transparent,defines:octaves(detail),...(blending?{blending}:{}),...(premultiplied?{premultipliedAlpha:true}:{})})
  const at=order??(transparent?3:0),mesh=place(group,name,geometry,material,at)
  // `hides`: soft at its edges and still in the way of what is drawn after it
  // and stands behind it: once it is drawn its firm part goes into the depth.
  if(hides)place(group,name+', depth',geometry,fxMaterial({vertex,fragment:varyings+hit+noise3+wander+lighting+paint+paintMain.replace('a<.004','a<.5'),uniforms,side,transparent:true,depthWrite:true,colorWrite:false,defines:octaves(detail)}),at+.01)
  return mesh
}

// Rigid copies of one closed body. `void pose(inout vec3 p,inout vec3 n)`
// moves a vertex and turns its normal. Hide a copy with p=vec3(0.).
export function bodies(group:T.Object3D,{name,geometry,copies=alone(),uniforms,detail,pose,paint,transparent=false,blending,order,side=T.FrontSide}:Body){
  const hasPart=Boolean(geometry.attributes.part),hasRim=Boolean(geometry.attributes.rim)
  const instanced=instancedFromOwned(geometry,copies.count,{seat:copies.seat,trait:copies.trait})
  const vertex=varyings+seated+(hasPart?'attribute float part;\n':'')+(hasRim?'attribute vec3 rim;\n':'')+eyePoint+noise3+wander+pose+`
void main(){
  vec3 p=position,n=normal;
  pose(p,n);
  vRest=position;vPos=p;vNormal=n;vUv=vec2(0.);vSeat=seat;vTrait=trait;vPart=${hasPart?'part':'0.'};vRim=${hasRim?'rim':'vec3(1.)'};vEye=eyePoint();
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
  const material=fxMaterial({vertex,fragment:varyings+hit+noise3+wander+lighting+paint+paintMain,uniforms,side,
    transparent,depthWrite:!transparent,defines:octaves(detail),...(blending?{blending}:{})})
  return place(group,name,instanced,material,order??(transparent?3:0))
}

// A drawing that lies on the ground: `vec4 mark(vec2 p,float r,float a)`
// with p in metres. Alpha has to reach zero before the rim.
export function mark(group:T.Object3D,{name,radius,uniforms,detail,paint,blending,order=1,y=.022}:GroundMark){
  const disc=new T.CircleGeometry(radius,detail.pick(48,32,20)).rotateX(-Math.PI/2)
  const vertex='varying vec2 spot;void main(){spot=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  const fragment='varying vec2 spot;\n'+noise3+wander+lighting+paint+`
void main(){
  gl_FragColor=mark(spot,length(spot),atan(spot.y,spot.x));
  if(gl_FragColor.a<.004)discard;
}`
  const mesh=place(group,name,disc,fxMaterial({vertex,fragment,uniforms,transparent:true,depthWrite:false,
    defines:octaves(detail),...(blending?{blending}:{})}),order)
  mesh.position.y=y
  return mesh
}

// Small loose matter: `vec4 mote(float t)` returns the place and the size at
// a moment of `life` (size 0 hides it). Fast motes stretch along their way.
// `vec4 speck(vec2 face,float speed)` paints one, face runs from -1 to 1. With
// `fit` they grow and shrink with the actor. Without it they keep their size.
interface Motes extends Part {
  copies:ReturnType<typeof copiesOf>
  mote:string
  speck:string
  fit?:boolean
  stretch?:number
}
export function motes(group:T.Object3D,{name,copies,uniforms,detail,mote,speck,fit=false,stretch=1.6,blending=T.AdditiveBlending,order=6}:Motes){
  const quad=new T.PlaneGeometry(2,2)
  quad.deleteAttribute('normal')
  const geometry=instancedFromOwned(quad,copies.count,{seat:copies.seat,trait:copies.trait})
  const vertex=seated+'uniform float life;varying vec2 face;varying vec4 vSeat,vTrait;varying float vSpeed;\n'+noise3+wander+mote+`
void main(){
  vec4 a=mote(life),b=mote(life+.006);
  vec4 mv=modelViewMatrix*vec4(a.xyz,1.);
  vec2 go=(modelViewMatrix*vec4(b.xyz-a.xyz,0.)).xy;
  float speed=length(go);
  vec2 up=speed>1e-5?go/speed:vec2(0.,1.);
  mv.xy+=(vec2(up.y,-up.x)*position.x+up*position.y*(1.+min(${stretch.toFixed(2)},speed*24.)))*a.w${fit?'*length(modelViewMatrix[0].xyz)':''};
  face=position.xy;vSeat=seat;vTrait=trait;vSpeed=speed;
  gl_Position=a.w>0.?projectionMatrix*mv:vec4(2.,2.,2.,1.);
}`
  const fragment='varying vec2 face;varying vec4 vSeat,vTrait;varying float vSpeed;\n'+noise3+speck+`
void main(){
  gl_FragColor=speck(face,vSpeed);
  if(gl_FragColor.a<.004)discard;
}`
  return place(group,name,geometry,fxMaterial({vertex,fragment,uniforms,transparent:true,depthWrite:false,blending,
    defines:octaves(detail)}),order)
}

// Marched matter inside an ellipsoid: fire, smoke, cloud, mist. The form gives
// `float density(vec3 p)` in the unit ball and `vec3 tint(vec3 p,float d,float
// depth)`, where depth is how much matter already lies in front. It meets
// solid bodies softly and the eye may stand inside.
export function volume(group,{name,centre=[0,1,0],radii=[1,1,1],uniforms,detail,density,tint,strength=4,steps=[30,18,10],order=4,sunk=false}){
  const depth={value:null},projection={value:new T.Vector4()},soft={value:0}
  const vertex=`
varying vec3 local,ray;
varying float viewZ;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  local=position;
  ray=inverse(mat3(modelViewMatrix))*(isOrthographic?vec3(0.,0.,-1.):p.xyz);
  viewZ=isOrthographic?1.:-p.z;
  gl_Position=projectionMatrix*p;
}`
  const fragment=depthSource+`varying vec3 local,ray;varying float viewZ;uniform float strength;\n`+noise3+wander+density+tint+`
void main(){
  float len=length(ray);
  vec3 d=ray/len;
  float mid=-dot(local,d);
  vec3 c=local+mid*d;
  float h2=1.-dot(c,c);
  if(h2<=0.)discard;
  float h=sqrt(h2),a=max(mid-h,-len),b=mid+h;
  if(uSoftDistance>0.){
    float z=texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r;
    b=min(b,(particleDistance(z)-particleDistance(gl_FragCoord.z))*len/viewZ);
  }
  if(b<=a)discard;
  float ds=2./float(STEPS),grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  vec3 light=vec3(0.);
  float veil=1.;
  for(int i=0;i<STEPS;i++){
    float s=a+(float(i)+grain)*ds;
    if(s>b||veil<.03)break;
    vec3 p=local+d*s;
    float rho=density(p);
    if(rho<=.001)continue;
    float cut=1.-exp(-rho*ds*strength);
    light+=veil*cut*tint(p,rho,1.-veil);
    veil*=1.-cut;
  }
  float opacity=1.-veil;
  if(opacity<.004)discard;
  gl_FragColor=vec4(light/opacity,opacity);
}`
  const material=fxMaterial({vertex,fragment,transparent:true,depthWrite:false,side:T.BackSide,
    defines:{STEPS:detail.pick(...steps),...octaves(detail)},
    uniforms:{...uniforms,strength:{value:strength},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  material.onBeforeRender=(renderer,scene,camera)=>{
    soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
    // The far faces of a sunk box lie below the ground: the picture of the
    // scene's depth ends the rays instead of the depth test.
    if(sunk)material.depthTest=!soft.value
  }
  const mesh=place(group,name,new T.BoxGeometry(2,2,2),material,order)
  mesh.position.set(...centre as [number,number,number])
  mesh.scale.set(...radii as [number,number,number])
  return mesh
}
