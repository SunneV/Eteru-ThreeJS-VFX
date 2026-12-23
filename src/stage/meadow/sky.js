import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {noise3} from '../../effects/formKit/glsl.js'
import {smooth} from '../stageProgress.js'

export const SUN_AT=[-.10,.115,-1]
// mood: x red storm, y clear blue, z ash. rift: how far the sky is open.
const skyPaint=`
uniform float now;uniform vec4 mood;uniform vec3 sunAt;
vec3 skyAt(vec3 d,float near){
  float up=max(0.,d.y);
  vec3 low=mix(vec3(1.06,.60,.29),vec3(.62,.34,.34),smoothstep(.0,.9,1.-near)),mid=mix(vec3(.60,.40,.44),vec3(.36,.34,.50),smoothstep(.2,.9,1.-near)),high=vec3(.10,.17,.38);
  vec3 c=mix(mix(low,mid,smoothstep(.0,.20,up)),high,smoothstep(.14,.62,up));
  vec3 red=mix(vec3(.95,.24,.10),vec3(.17,.035,.075),smoothstep(.0,.42,up));
  vec3 clear=mix(vec3(.62,.72,.86),vec3(.07,.20,.52),smoothstep(.0,.55,up));
  vec3 grey=mix(vec3(.50,.45,.47),vec3(.17,.18,.25),smoothstep(.0,.5,up));
  c=mix(c,red,mood.x);c=mix(c,clear,mood.y*(1.-.75*mood.z));
  return mix(c,grey,mood.z*.82);
}
`
const clouds=`
// Two sheets of cloud on planes above the valley. The light comes from the low
// sun, so an edge that faces it burns and the belly stays dark.
float heap(vec2 p,float high){
  float broad=strata(vec3(p*.62,high)),fine=lattice(vec3(p*3.6,high+4.));
  return broad+.13*(fine-.5);
}
vec4 sheet(vec3 d,float high,vec2 drift,float from,float to){
  if(d.y<.012)return vec4(0.);
  vec2 p=d.xz/(d.y+.10)*high+drift*now,toSun=normalize(sunAt.xz-d.xz*.6+1e-4)*.16;
  float m=heap(p,high),cover=smoothstep(from,to,m);
  if(cover<=.003)return vec4(0.);
  float shade=smoothstep(-.10,.16,m-heap(p+toSun,high)),near=max(0.,dot(d,sunAt)),thick=smoothstep(from,to+.24,m);
  vec3 lit=mix(vec3(1.05,.66,.42),vec3(1.5,.95,.52),pow(near,5.)),dark=mix(vec3(.30,.23,.33),vec3(.19,.18,.29),smoothstep(.1,.6,d.y));
  lit=mix(lit,vec3(1.35,.30,.10),mood.x);dark=mix(dark,vec3(.15,.028,.045),mood.x);
  lit=mix(lit,vec3(1.,.97,.95),mood.y*(1.-mood.z));dark=mix(dark,vec3(.42,.50,.64),mood.y*(1.-mood.z));
  lit=mix(lit,vec3(.62,.56,.56),mood.z*.85);dark=mix(dark,vec3(.20,.20,.25),mood.z*.85);
  vec3 c=mix(dark,lit,shade*(1.-.55*thick)+.12);
  c+=lit*pow(near,14.)*(1.-thick)*1.1;
  float haze=smoothstep(.012,.13,d.y);
  return vec4(mix(skyAt(d,near),c,haze),cover*mix(.75,1.,thick)*smoothstep(.012,.07,d.y));
}
`
export function createSky(group,{radius,seed,eco,now}){
  const random=lcg(seed+31),mood={value:new T.Vector4()},sunAt={value:new T.Vector3(...SUN_AT).normalize()},own={now,mood,sunAt}
  const material=new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false})
  material.defines={OCTAVES:eco?3:5}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,own)
    shader.vertexShader='varying vec3 vSky;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSky=position;')
    shader.fragmentShader='varying vec3 vSky;\n'+noise3+skyPaint+clouds+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 d=normalize(vSky);
      float near=max(0.,dot(d,sunAt)),shown=1.-.75*mood.z;
      vec3 c=skyAt(d,near)+mix(vec3(1.,.52,.20),vec3(1.,.20,.06),mood.x)*(.34*pow(near,9.)+.55*pow(near,70.))*shown;
      float disc=smoothstep(.99885,.99925,near);
      c+=disc*mix(vec3(9.,6.2,3.4),vec3(7.,2.,.7),mood.x)*shown;
      vec4 a=sheet(d,1.7,vec2(.007,.003),.55-.10*mood.x+.14*mood.y,.70),b=sheet(d,.82,vec2(.012,.004),.50-.14*mood.x+.16*mood.y-.10*mood.z,.68);
      c=mix(c,a.rgb,a.a*.62);c=mix(c,b.rgb,b.a);
      diffuseColor.rgb=c;`)
  }
  material.customProgramCacheKey=()=>'meadow-sky'
  const dome=new T.Mesh(new T.SphereGeometry(radius*1.21,48,32),material)
  dome.name='meadow_sky_dome'
  dome.frustumCulled=false
  dome.renderOrder=-6
  group.add(dome)

  // A wall of peaks around the valley: one sheet of ridged noise.
  const table=Float32Array.from({length:4096},()=>random()),cell=(x,y)=>table[((x*157+y*941)%4096+4096)%4096]
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=smooth(x-i),g=smooth(y-j);return (cell(i,j)*(1-f)+cell(i+1,j)*f)*(1-g)+(cell(i,j+1)*(1-f)+cell(i+1,j+1)*f)*g}
  const ridged=(x,y)=>{let sum=0,w=.5,keep=1;for(let i=0;i<6;i++){const n=(1-Math.abs(2*noise(x,y)-1))**2*keep;sum+=n*w;keep=Math.min(1,n*1.6);w*=.52;x=x*2.03+7.1;y=y*2.03+3.7}return sum}
  const around=eco?300:560,rows=eco?26:46,position=[],index=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=around;i++){
    const u=j/rows,a=i/around*Math.PI*2,r=radius*(.70+.44*u),x=Math.cos(a)*r,z=Math.sin(a)*r,wrap=i%around/around*Math.PI*2
    // The pattern is read on a circle, so it closes behind the camera.
    const px=Math.cos(wrap)*r*.034+40,pz=Math.sin(wrap)*r*.034+40,great=noise(Math.cos(wrap)*2.4+20,Math.sin(wrap)*2.4+20)
    const h=(.62*ridged(px*.52+9,pz*.52+4)**1.1+.42*ridged(px*1.35,pz*1.35))*(24+66*great)*smooth(u*1.45)*(1-.30*smooth((u-.75)/.25))
    position.push(x,h-5+7*(1-u),z)
    if(j<rows&&i<around){const k=j*(around+1)+i;index.push(k,k+around+1,k+1,k+1,k+around+1,k+around+2)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const rock=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide})
  rock.defines={OCTAVES:eco?2:4}
  rock.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,own)
    shader.vertexShader='varying vec3 vPeak,vSlope;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPeak=position;vSlope=normal;')
    shader.fragmentShader='varying vec3 vPeak,vSlope;\n'+noise3+skyPaint+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 n=normalize(vSlope),d=normalize(vPeak);
      if(n.y<0.)n=-n;
      float rough=strata(vPeak*.21),fine=lattice(vPeak*.9),near=max(0.,dot(d,sunAt));
      n=normalize(n+1.25*(vec3(rough,.5,strata(vPeak*.33+9.))-.5)+.45*(vec3(fine,.5,lattice(vPeak*1.3+4.))-.5));
      float snow=smoothstep(.40,.56,n.y+.30*(rough-.5)+.012*(vPeak.y-22.))*smoothstep(7.,19.,vPeak.y+10.*rough),lit=max(0.,dot(n,normalize(vec3(sunAt.x,.34,sunAt.z*.55))));
      vec3 c=mix(mix(vec3(.085,.110,.075),vec3(.155,.150,.205),smoothstep(3.,17.,vPeak.y+8.*rough))*(.7+.6*fine),vec3(.80,.85,1.),snow);
      vec3 light=mix(vec3(1.35,.84,.52),vec3(1.5,.36,.15),mood.x),sky=mix(vec3(.38,.40,.56),vec3(.34,.12,.16),mood.x);
      light=mix(light,vec3(1.25,1.2,1.1),mood.y*(1.-mood.z));light=mix(light,vec3(.62,.60,.62),mood.z);
      c*=light*lit*1.7+sky*(.42+.5*n.y);
      // Air between here and there, thicker in the valley.
      vec3 air=mix(skyAt(vec3(d.x,.012,d.z),near),mix(vec3(.50,.41,.58),vec3(.46,.13,.15),mood.x)*(1.-.35*mood.z),smoothstep(2.,30.,vPeak.y)*.80);
      c=mix(c,air,clamp(.34+.58*exp(-max(0.,vPeak.y)*.075)+.55*mood.w*(1.-mood.z),0.,1.));
      diffuseColor.rgb=c;`)
  }
  rock.customProgramCacheKey=()=>'meadow-peaks'
  const peaks=new T.Mesh(geo,rock)
  peaks.name='meadow_mountains'
  peaks.frustumCulled=false
  group.add(peaks)
  return {mood}
}

// Trees on the slopes give the valley its scale. The great fire strips them.
export function createForest(group,land,{seed,eco}){
  const random=lcg(seed+58),position=[],tone=[],index=[],cone=(y,h,r,n,dark)=>{
    const k=position.length/3
    for(let i=0;i<n;i++){const a=(i+random()*.5)/n*6.2832,w=r*(i%2?.60:1)*(.82+.3*random());position.push(Math.cos(a)*w,y-(i%2?-.02:.26*h),Math.sin(a)*w);tone.push(dark,1,0)}
    position.push(0,y+h,0);tone.push(1,0,0)
    for(let i=0;i<n;i++)index.push(k+i,k+n,k+(i+1)%n)
  }
  const trunk=k=>{for(let i=0;i<5;i++){const a=i/5*6.2832;position.push(Math.cos(a)*.022,0,Math.sin(a)*.022,Math.cos(a)*.010,.9,Math.sin(a)*.010);tone.push(-1,0,0,-1,0,0)}for(let i=0;i<5;i++){const a=k+i*2,b=k+(i+1)%5*2;index.push(a,a+1,b,b,a+1,b+1)}}
  trunk(0)
  for(let i=0;i<11;i++)cone(.13+.077*i,.17-.007*i,.205*(1-i/12.5)**.9+.012,14,.10+.02*(i%3))
  const geo=new T.InstancedBufferGeometry(),list=[],want=eco?420:1100
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geo.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  while(list.length<want*4){
    const a=random()*6.2832,r=50+72*Math.sqrt(random()),x=Math.cos(a)*r,z=Math.sin(a)*r,grove=Math.sin(x*.07+1.3)*Math.sin(z*.085+.4)+.5*Math.sin(x*.19+z*.13)
    // Open ground stays open: the lens stands to the south.
    if(grove<.12+.4*random()||z>18&&Math.abs(x)<34)continue
    list.push(x,z,random(),3.4+6.2*random()**1.6)
  }
  geo.setAttribute('seat',new T.InstancedBufferAttribute(Float32Array.from(list),4))
  geo.instanceCount=want
  const mesh=new T.Mesh(geo,land.teach(new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),{key:'forest',
    vertexHead:'attribute vec3 tone;attribute vec4 seat;varying vec4 vTree;varying float vRim;varying vec3 vPlace;\n',
    normal:`vec2 root=seat.xy;float dice=seat.z,tall=seat.w;
      vec3 b=burnt(root,.5);
      float turn=dice*6.2832,c=cos(turn),s=sin(turn),needle=1.-step(tone.x,-.5);
      vec3 local=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c)*vec3(tall*(.8+.4*fract(dice*5.)),tall,tall*(.8+.4*fract(dice*5.)));
      local.xz*=mix(1.,mix(1.,.16+.20*fract(dice*31.+position.y*9.),needle),b.x);
      vec2 lean=.30*blow(root)+vec2(.018,.010)*sin(now*1.3+dice*20.)+b.x*normalize(root+vec2(1.,5.))*(.10+.30*fract(dice*11.));
      local.xz+=lean*local.y*local.y/tall;
      vec3 bladeAt=vec3(root.x,hills(root)-.2,root.y)+local;
      vec3 objectNormal=normalize(vec3(normal.x*c-normal.z*s,abs(normal.y)+.25,normal.x*s+normal.z*c));
      vTree=vec4(tone.x,dice,b.x,b.y);vRim=tone.y;`,
    begin:'vec3 transformed=bladeAt;vPlace=bladeAt;',fragmentHead:'varying vec4 vTree;varying float vRim;varying vec3 vPlace;\n',
    color:`{float n=lattice(vPlace*2.6);
      if(vTree.x>-.4&&lattice(vPlace*vec3(9.,5.,9.))<.95*smoothstep(.35,1.05,vRim))discard;vec3 leaf=mix(vec3(.018,.046,.026),vec3(.080,.115,.040),clamp(1.1-vRim,0.,1.)*.25+.55*smoothstep(.6,1.,vRim)+.3*vTree.y)*(.45+1.1*n);
      if(vTree.x<-.5)leaf=vec3(.085,.060,.045);
      diffuseColor.rgb=mix(leaf,vec3(.018,.016,.018),vTree.z);}`,
    emissive:'totalEmissiveRadiance+=vec3(1.,.28,.05)*vTree.w*vTree.w*1.6*step(.55,lattice(vPlace*3.+vec3(0.,-now*1.5,0.)));'}))
  mesh.name='meadow_forest'
  mesh.frustumCulled=false
  group.add(mesh)
}

// Light that falls through the torn clouds and wanders over the valley.
export function createRays(group,{seed,eco,mood,now}){
  const count=eco?7:15,random=lcg(seed+401),geo=new T.InstancedBufferGeometry(),flat=new T.PlaneGeometry(1,1,1,10)
  geo.index=flat.index
  geo.setAttribute('position',flat.attributes.position)
  geo.setAttribute('ray',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},(_,i)=>i%4===0?-46+random()*96:i%4===1?-84+random()*72:random()),4))
  geo.instanceCount=count
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false})
  material.defines={OCTAVES:2}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{mood,now})
    shader.vertexShader='attribute vec4 ray;uniform float now;varying vec4 vRay;varying vec2 vAlong;varying float vFar;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        float v=position.y+.5,wide=(2.4+6.*ray.z)*(.7+1.1*(1.-v));
        vec3 foot=vec3(ray.x+2.5*sin(now*.06+ray.w*20.),-1.,ray.y),axis=normalize(vec3(-.30+.10*(ray.z-.5),1.,-.34)),middle=foot+axis*v*46.;
        vec3 across=normalize(cross(axis,middle-cameraPosition));
        vec3 transformed=middle+across*position.x*wide;
        vRay=ray;vAlong=vec2(position.x+.5,v);vFar=distance(middle,cameraPosition);`)
    shader.fragmentShader='uniform float now;uniform vec4 mood;varying vec4 vRay;varying vec2 vAlong;varying float vFar;\n'+noise3+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float x=vAlong.x*2.-1.,edge=pow(max(0.,1.-x*x),1.6),threads=.35+.9*lattice(vec3(x*3.5+vRay.w*30.,vAlong.y*.6,now*.10+vRay.z*9.));
        float dust=.65+.6*strata(vec3(x*1.2,vAlong.y*6.-now*.05,vRay.w*40.+now*.07)),turn=.45+.55*sin(now*.23+vRay.w*40.);
        float light=edge*threads*dust*turn*smoothstep(0.,.10,vAlong.y)*smoothstep(1.,.45,vAlong.y)*smoothstep(4.,22.,vFar)*mood.w;
        diffuseColor=vec4(mix(vec3(1.,.70,.40),vec3(1.,.88,.70),vRay.z)*light*.30,1.);`)
  }
  material.customProgramCacheKey=()=>'meadow-rays'
  const mesh=new T.Mesh(geo,material)
  mesh.name='meadow_rays'
  mesh.frustumCulled=false
  mesh.renderOrder=2
  mesh.onBeforeRender=()=>{}
  group.add(mesh)
  return mesh
}
