import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {noise3} from '../core/formKit/glsl.js'
import {createPetals} from './petals.js'

// Shallow water over the clearing. It shows a real picture of what stands over
// it: the sky, the ridges and every effect, drawn once more from below. A blow
// sends rings over it, and the picture breaks where they pass.
// params: depth (metres of water over the clearing), rings [[x, z, seconds, power], …], calm (1 a mirror, 0 a breeze),
// size (metres from the middle to the shore), share (size of the mirrored picture), tint, petals [[x, z, second it lands,
// size], …] with petalColours [foot, middle, edge].
const RINGS=8
const shape=`
varying vec3 at;
varying vec4 seen;
uniform mat4 mirror;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  at=p.xyz;seen=mirror*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const paint=`
varying vec3 at;
varying vec4 seen;
uniform sampler2D picture;
uniform vec4 rings[${RINGS}];
uniform float second,calm,ready,spread;
uniform vec3 tint,haze;
${noise3}
// Slope of the water: a slow swell, fine ripples, and the rings of the blows.
vec2 slope(vec2 p,out float crest){
  vec2 e=vec2(.05,0.),q=p*.55+vec2(.07,.05)*second,f=p*2.3+vec2(-.16,.11)*second;
  float a=lattice(vec3(q,second*.11)),b=lattice(vec3(f,second*.23));
  vec2 s=vec2(lattice(vec3(q+e.xy,second*.11))-a,lattice(vec3(q+e.yx,second*.11))-a)*1.1+vec2(lattice(vec3(f+e.xy,second*.23))-b,lattice(vec3(f+e.yx,second*.23))-b)*.42;
  s*=mix(2.2,.55,calm);
  crest=0.;
  for(int i=0;i<${RINGS};i++){
    float age=second-rings[i].z;
    if(rings[i].w<=0.||age<=0.||age>5.)continue;
    vec2 d=p-rings[i].xy;
    float r=length(d)+1e-3,front=2.5*age+.25,x=r-front,wide=.42+.30*age,band=exp(-x*x/(wide*wide))*smoothstep(-.1,.5,r);
    float fall=rings[i].w*exp(-.85*age)/(1.+.10*r);
    s+=d/r*cos(x*7.5)*band*fall*.40;
    crest+=band*fall*max(0.,sin(x*7.5));
  }
  return s;
}
void main(){
  float crest,far=length(cameraPosition-at);
  vec2 n=slope(at.xz,crest)*mix(1.,.35,smoothstep(8.,40.,far));
  vec3 view=normalize(cameraPosition-at),up=normalize(vec3(-n.x,1.,-n.y));
  // Slopes shift the picture, along the way to the eye most. The further a thing
  // stands over the water, the longer the small ripples draw it out.
  vec2 uv=seen.xy/seen.w,shift=vec2(n.x*.55,n.y)*.30;
  float reach=(.0022+.030*length(n))*mix(1.8,1.,calm),grain=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 mirrored=vec3(0.);
  float all=0.;
  for(int i=0;i<9;i++){
    float k=(float(i)+grain-4.5)/4.5,w=exp(-2.2*k*k);
    mirrored+=texture2D(picture,uv+shift*(1.+.12*k)+vec2(reach*.22*sin(k*9.),reach*k*2.2)).rgb*w;all+=w;
  }
  mirrored/=all;
  float glance=1.-clamp(dot(view,up),0.,1.),sheen=.34+.62*pow(glance,2.2);
  vec3 deep=tint*(.35+.45*lattice(vec3(at.xz*.4,second*.05)));
  // The moon stands to the left: slopes that lean to it catch its light.
  float glint=max(0.,dot(n,normalize(vec2(.55,-.35))))*smoothstep(30.,4.,far);
  vec3 col=mix(deep,mirrored*vec3(.90,.96,1.),sheen*ready)+crest*(mirrored*1.1+haze*.5)+haze*glint*3.2;
  col=mix(col,haze,smoothstep(26.,64.,far/spread)*.55);
  gl_FragColor=vec4(col,1.);
}
`

export function createStillWater(params={}){
  const group=new T.Group();group.name='stage_still_water'
  const {rings=[],calm=.8,share=.62,tint='#050d16',haze='#16253a',size=64,petals=[],petalColours}=params
  const uniforms={picture:{value:null},mirror:{value:new T.Matrix4()},rings:{value:Array.from({length:RINGS},()=>new T.Vector4())},second:{value:0},calm:{value:calm},ready:{value:0},spread:{value:size/64},tint:{value:new T.Color(tint)},haze:{value:new T.Color(haze)}}
  const water=new T.Mesh(new T.CircleGeometry(size,48).rotateX(-Math.PI/2),fxMaterial({vertex:shape,fragment:paint,uniforms,defines:{OCTAVES:3}}))
  water.name='Water';water.position.y=.004;water.frustumCulled=false
  group.add(water)
  const fallen=petals.length?createPetals(petals.slice(0,128),petalColours):null
  if(fallen)group.add(fallen.mesh)
  const eye=new T.PerspectiveCamera(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),aim=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Matrix4(),dims=new T.Vector2()
  let target=null,busy=false
  // The eye goes under the water by as much as it stands over it.
  water.onBeforeRender=(renderer,scene,camera)=>{
    if(busy||!camera.isPerspectiveCamera)return
    from.setFromMatrixPosition(camera.matrixWorld)
    if(from.y<=water.position.y)return
    const level=water.position.y,before=renderer.getRenderTarget()
    if(before)dims.set(before.width,before.height);else renderer.getDrawingBufferSize(dims)
    target??=new T.WebGLRenderTarget(1,1,{type:renderer.extensions?.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:0})
    target.setSize(Math.max(1,Math.round(dims.x*share)),Math.max(1,Math.round(dims.y*share)))
    turn.extractRotation(camera.matrixWorld)
    aim.set(0,0,-1).applyMatrix4(turn).add(from);aim.y=2*level-aim.y
    eye.position.set(from.x,2*level-from.y,from.z)
    eye.up.copy(up.set(0,1,0).applyMatrix4(turn));eye.up.y*=-1
    eye.lookAt(aim);eye.near=camera.near;eye.far=camera.far;eye.updateMatrixWorld();eye.projectionMatrix.copy(camera.projectionMatrix)
    uniforms.mirror.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
    // What lies under the water is cut off (Lengyel, oblique near plane).
    plane.setFromNormalAndCoplanarPoint(to.set(0,1,0),aim.set(0,level,0)).applyMatrix4(eye.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const p=eye.projectionMatrix,m=p.elements
    q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    clip.multiplyScalar(2/clip.dot(q));m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1-.003;m[14]=clip.w
    busy=true;water.visible=false
    const clear=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate
    try{
      renderer.autoClear=true;renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,eye)
    }finally{
      renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadows
      renderer.setRenderTarget(before);water.visible=true;busy=false
    }
    uniforms.picture.value=target.texture;uniforms.ready.value=1
    // The camera of this frame goes on where it was.
    const view=camera.viewport;if(view)renderer.state.viewport(view)
  }
  const blows=[...rings.map(([x,z,t,power=1])=>[x,z,t,power]),...petals.map(([x,z,t,scale=.34])=>[x,z,t,scale*2])].sort((a,b)=>a[2]-b[2])
  // The same rings as in the shader, as a height.
  const lift=(x,z,t)=>blows.reduce((sum,[bx,bz,at,power])=>{
    const age=t-at
    if(age<=0||age>5)return sum
    const r=Math.hypot(x-bx,z-bz),d=r-2.5*age-.25,wide=.42+.30*age
    return sum+power*.05*Math.exp(-d*d/(wide*wide)-.85*age)/(1+.1*r)*Math.sin(d*7.5)
  },0)
  return {group,preset:'still-water',
    setHits(hits){for(const h of hits)if(!h.at||h.at[1]>3)continue;else blows.push([h.at[0],h.at[2],h.t,Math.min(1.6,h.power??1)]);blows.sort((a,b)=>a[2]-b[2])},
    update(t){
      uniforms.second.value=t
      const live=blows.filter(b=>b[2]<=t&&t-b[2]<5).slice(-RINGS)
      uniforms.rings.value.forEach((v,i)=>live[i]?v.set(...live[i]):v.set(0,0,0,0))
      fallen?.update(t,lift)
    },
    dispose(){fallen?.dispose();water.geometry.dispose();water.material.dispose();target?.dispose();target=null;group.removeFromParent()}}
}
