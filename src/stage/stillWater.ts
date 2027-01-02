import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {noise3} from '../core/formKit/glsl.js'
import {WAVES,ageOf,swellCode,swellTable} from '../core/matter/swell.js'
import {createPetals} from './petals.js'

// Shallow water over the clearing. It shows a real picture of what stands over
// it: the sky, the ridges and every effect, drawn once more from below. A blow
// sends rings over it, and the picture breaks where they pass.
// params: depth (metres of water over the clearing), rings [[x, z, seconds, power], …], calm (1 a mirror, 0 a breeze),
// size (metres from the middle to the shore), share (size of the mirrored picture), tint, petals [[x, z, second it lands,
// size], …] with petalColours [foot, middle, edge].
// middle [x, z]: where a lake is finest and bends, for what strikes it far from the middle of the stage.
// A lake (size over 100) is not a picture of water but bends: an effect says
// what strikes it with `userData.water` = {waves: [[x, z, seconds since, width,
// depth], …], dents: [[x, z, width, depth], …], lamp: [x, y, z, power, r, g, b],
// below: what burns under it, [[x, z, width, power, r, g, b], …], two at most, under: how far
// clouds hide it, 0 to 1},
// all in metres, see swell.js. A dent is what is pressed in for as long as it is told.
const RINGS=8
const DENTS=4
const BELOW=2
const bent=swellCode+`
uniform vec4 uDent[${DENTS}];
vec3 bend(vec2 p){
  vec3 s=swell(p);
  for(int i=0;i<${DENTS};i++){
    vec4 q=uDent[i];if(q.w==0.)continue;
    // A bowl with a wall round it.
    vec2 d=(p-q.xy)/q.z;float r2=dot(d,d);if(r2>16.)continue;
    float e=exp(-r2);s+=vec3(-q.w*(1.-1.35*r2)*e,q.w*2.*d/q.z*(2.35-1.35*r2)*e);
    foamed+=min(1.,q.w)*exp(-r2*.55);
  }
  return s;
}
`
const shape=lake=>(lake?bent+'uniform vec2 middle;\n':'')+`
varying vec3 at;
varying vec4 seen;
uniform mat4 mirror;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  ${lake?'p.y+=bend(p.xz).x*smoothstep(150.,90.,length(p.xz-middle));':''}
  at=p.xyz;seen=mirror*p;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const paint=lake=>`
varying vec3 at;
varying vec4 seen;
uniform sampler2D picture;
uniform vec4 rings[${RINGS}];
uniform float second,calm,ready,spread;
uniform vec3 tint,haze;
${noise3}
${lake?bent+`uniform vec4 lamp,below[${BELOW}];\nuniform vec3 lampTint,belowTint[${BELOW}];\nuniform float under;\nuniform vec2 middle;`:''}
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
${lake?`  vec3 wave=bend(at.xz);
  // The breath of the lake dies where the blows rule it, its skin is torn there.
  float churned=min(1.,foamed);
  n=n*(1.+2.6*churned)+clamp(wave.yz,-1.4,1.4)+churned*.5*(vec2(lattice(vec3(at.xz*.9,second*1.3)),lattice(vec3(at.zx*.9+7.,second*1.3)))-.5);`:''}
  vec3 view=normalize(cameraPosition-at),up=normalize(vec3(-n.x,1.,-n.y));
  // Slopes shift the picture, along the way to the eye most. The further a thing
  // stands over the water, the longer the small ripples draw it out.
  vec2 uv=seen.xy/seen.w,shift=vec2(n.x*.55,n.y)*.30${lake?'/(1.+.9*length(n))':''};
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
${lake?`  {
    // Whatever shines lights the flanks of the waves, goes through their crests
    // and glances off them. Where air was beaten in it is white.
    vec3 l=lamp.xyz-at;float d2=dot(l,l),near=min(3.,9.*lamp.w/(60.+d2)),steep=length(wave.yz);l/=sqrt(d2)+1e-3;
    float rise=max(0.,wave.x),lit=max(0.,dot(up,l)),flank=smoothstep(.04,.5,steep);
    vec3 sea=mix(vec3(.010,.028,.040),vec3(.045,.110,.135),smoothstep(0.,3.5,rise+.6*steep));
    col=mix(col,col*.55+sea*(.8+lampTint*near*2.2*lit),flank*.6);
    col+=lampTint*near*(.35*pow(max(0.,dot(reflect(-view,up),l)),38.)*3.+.10*rise*smoothstep(.1,.7,steep)*max(0.,dot(-view,l)*.5+.5));
    vec3 g1=vec3(at.xz*.55,second*.35);float bubbles=.42*lattice(g1)+.27*lattice(g1*2.7+3.)+.18*lattice(g1*7.1)+.13*lattice(g1*17.),lace=smoothstep(.80-.50*churned,.98-.42*churned,bubbles+.25*smoothstep(.25,.9,steep)*step(.001,abs(wave.x)));
    col=mix(col,(vec3(.150,.180,.215)+lampTint*near*(.25+.75*lit)*.42)*(.45+.75*bubbles),lace*min(1.,churned*1.5+smoothstep(.30,.95,steep)));
  }
`:''}  col=mix(col,haze,smoothstep(26.,64.,far/spread)*.55);
${lake?`  for(int b=0;b<${BELOW};b++){
    vec4 fire=below[b];if(fire.w<.001)continue;vec3 hue=belowTint[b];
    // Something that burns comes up from the bottom: the water over it glows from
    // within, in the nets that waves throw, most where one looks straight into it.
    vec2 q=at.xz-fire.xy;float r=length(q)/fire.z,dome=max(0.,bend(at.xz).x),net=0.;
    for(int i=0;i<3;i++){float k=1.+1.9*float(i);vec3 g=vec3(q*.21*k+vec2(second*.35,-second*.22)*k,second*(.8+.5*float(i)));net+=pow(1.-abs(2.*lattice(g+lattice(g*1.7)*1.3)-1.),4.)/k;}
    float heat1=fire.w*exp(-r*r*1.2)*(.30+1.15*net)*(.7+.5*min(1.,dome)),edge=fire.w*exp(-r*r*.35)*.16;
    col=mix(col,vec3(0.),min(.6,heat1*.5))+hue*(heat1*1.1+heat1*heat1*1.8+edge)+mix(hue,hue.b>hue.r?vec3(.80,.93,1.):vec3(1.,.93,.80),.6)*pow(heat1,4.)*.9;
  }
  col=mix(col,vec3(.008,.011,.018),under);
  // From high up one sees where the lake ends: there it goes over into the night.
  col=mix(col,haze*1.81,smoothstep(.45,.97,length(at.xz-middle)/(64.*spread))*smoothstep(20.,42.,cameraPosition.y));
`:''}  gl_FragColor=vec4(col,1.);
}
`

// Fine where something may strike it, coarse towards the shore.
function wideDisc(size,sectors=208,rows=118){
  const at=i=>i<100?i*.95:95+(size-95)*((i-100)/(rows-101))**1.6,position=new Float32Array(rows*sectors*3),index=[]
  for(let i=0;i<rows;i++)for(let k=0;k<sectors;k++){
    const a=(k+(i%2)*.5)/sectors*Math.PI*2,o=(i*sectors+k)*3
    position[o]=Math.cos(a)*at(i);position[o+2]=Math.sin(a)*at(i)
    if(i<rows-1){const p=i*sectors+k,q=i*sectors+(k+1)%sectors,r=p+sectors,s=q+sectors;if(i%2)index.push(p,q,s,p,s,r);else index.push(p,q,r,q,s,r)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setIndex(index);return g
}
// What the effects of the scene do to the lake.
function strike(scene,{uWave,uHigh,uDent,lamp,lampTint,below,belowTint,under}){
  let n=0,m=0,b=0
  lamp.value.set(0,0,0,0);for(const v of below.value)v.set(0,0,1,0);under.value=0
  scene.traverseVisible(o=>{
    const own=o.userData.water
    if(!own)return
    for(const [x,z,age,wide,deep] of own.waves??[])if(n<WAVES){uWave.value[n].set(x,z,ageOf(age,wide),wide);uHigh.value[n++]=deep}
    for(const [x,z,wide,deep] of own.dents??[])if(m<DENTS)uDent.value[m++].set(x,z,wide,deep)
    under.value=Math.max(under.value,own.under??0)
    for(const one of own.below??[])if(b<BELOW&&one[3]>.001){below.value[b].fromArray(one);belowTint.value[b++].fromArray(one,4)}
    if(own.lamp){lamp.value.fromArray(own.lamp);lampTint.value.fromArray(own.lamp,4)}
  })
  uHigh.value.fill(0,n);for(;m<DENTS;m++)uDent.value[m].set(0,0,1,0)
}

interface WaterOptions {
  rings?:number[][]
  calm?:number
  share?:number
  tint?:string
  haze?:string
  size?:number
  middle?:number[]
  petals?:number[][]
  petalColours?:string[]
}
export function createStillWater(params:WaterOptions={}){
  const group=new T.Group();group.name='stage_still_water'
  const {rings=[],calm=.8,share=.62,tint='#050d16',haze='#16253a',size=64,middle=[0,0],petals=[],petalColours}=params
  const lake=size>100,uniforms={picture:{value:null},mirror:{value:new T.Matrix4()},rings:{value:Array.from({length:RINGS},()=>new T.Vector4())},second:{value:0},calm:{value:calm},ready:{value:0},spread:{value:size/64},tint:{value:new T.Color(tint)},haze:{value:new T.Color(haze)}}
  if(lake)Object.assign(uniforms,{middle:{value:new T.Vector2(...middle)},uSwell:{value:swellTable()},uWave:{value:Array.from({length:WAVES},()=>new T.Vector4())},uHigh:{value:new Array(WAVES).fill(0)},uDent:{value:Array.from({length:DENTS},()=>new T.Vector4())},below:{value:Array.from({length:BELOW},()=>new T.Vector4(0,0,1,0))},belowTint:{value:Array.from({length:BELOW},()=>new T.Vector3())},lamp:{value:new T.Vector4()},lampTint:{value:new T.Color(1,1,1)},under:{value:0}})
  const water=new T.Mesh(lake?wideDisc(size):new T.CircleGeometry(size,48).rotateX(-Math.PI/2),fxMaterial({vertex:shape(lake),fragment:paint(lake),uniforms,defines:{OCTAVES:3}}))
  water.name='Water';water.position.set(lake?middle[0]:0,.004,lake?middle[1]:0);water.frustumCulled=false
  group.add(water)
  const fallen=petals.length?createPetals(petals.slice(0,128),petalColours):null
  if(fallen)group.add(fallen.mesh)
  const eye=new T.PerspectiveCamera(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),aim=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),up=new T.Vector3(0,1,0),turn=new T.Matrix4(),dims=new T.Vector2()
  let target=null,busy=false
  // The eye goes under the water by as much as it stands over it.
  water.onBeforeRender=(renderer,scene,camera:T.PerspectiveCamera)=>{
    if(busy)return
    if(lake)strike(scene,uniforms as typeof uniforms & Parameters<typeof strike>[1])
    if(!camera.isPerspectiveCamera)return
    from.setFromMatrixPosition(camera.matrixWorld)
    if(from.y<=water.position.y)return
    const level=water.position.y,before=renderer.getRenderTarget()
    if(before)dims.set(before.width,before.height);else renderer.getDrawingBufferSize(dims)
    target??=new T.WebGLRenderTarget(1,1,{type:renderer.extensions?.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,samples:0,
      // A wave may look past the edge of the picture: there it goes on mirrored, or its last row would be drawn out to stripes.
      wrapS:T.MirroredRepeatWrapping,wrapT:T.MirroredRepeatWrapping})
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
      uniforms.rings.value.forEach((v,i)=>live[i]?v.set(...live[i] as [number,number,number,number]):v.set(0,0,0,0))
      fallen?.update(t,lift)
    },
    dispose(){fallen?.dispose();water.geometry.dispose();water.material.dispose();target?.dispose();target=null;group.removeFromParent()}}
}
