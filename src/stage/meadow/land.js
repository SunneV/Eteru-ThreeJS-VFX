import * as T from 'three'
import {noise3} from '../../effects/formKit/glsl.js'
import {smooth} from '../stageProgress.js'

// The ground everything in the valley shares: the grass, the trees, the stones
// and the soil read the same height, the same hits and the same fire. A hit
// digs a dish, throws a wind through the grass and, when it is hot, starts a
// front that burns outwards.
export const HITS=14,RUSHES=4
const hills=(x,z)=>{
  const r=Math.hypot(x,z+2)
  return smooth((r-30)/46)*(1.9+1.9*Math.sin(x*.088+.4)+1.2*Math.sin(z*.15+.63)+.5*Math.sin(x*.21-z*.17))
    +smooth((r-72)/80)*(6+5*Math.sin(x*.045+z*.02+1)+3*Math.sin(z*.06-x*.03))
}
export const landChunk=`
uniform float now,ash;
uniform vec4 hits[${HITS}],force[${HITS}],rushLine[${RUSHES}],rushTime[${RUSHES}],trench;
uniform vec2 trenchTime;
uniform int hitCount,rushCount;
float hills(vec2 p){
  float r=length(p+vec2(0.,2.));
  return smoothstep(30.,76.,r)*(1.9+1.9*sin(p.x*.088+.4)+1.2*sin(p.y*.15+.63)+.5*sin(p.x*.21-p.y*.17))
    +smoothstep(72.,152.,r)*(6.+5.*sin(p.x*.045+p.y*.02+1.)+3.*sin(p.y*.06-p.x*.03));
}
// Along a line: how far along, how far from it.
vec2 beside(vec2 p,vec4 l){vec2 d=l.zw-l.xy;float k=clamp(dot(p-l.xy,d)/dot(d,d),0.,1.);return vec2(k,distance(p,l.xy+d*k));}
float furrow(vec2 p,float ragged){
  if(trenchTime.y<=0.)return 0.;
  vec2 k=beside(p,trench);
  return smoothstep(.75,.28,k.y+.5*(ragged-.5))*step(k.x*trenchTime.y,now-trenchTime.x);
}
// x: height a hit leaves, y: how bare the soil is.
vec2 dish(vec2 p,float ragged){
  vec2 sum=vec2(0.);
  for(int i=0;i<${HITS};i++){
    if(i>=hitCount)break;
    float s=now-hits[i].w;
    if(s<0.||force[i].y<=0.)continue;
    float u=distance(p,hits[i].xy)/(hits[i].z*.42)*(.86+.28*ragged);
    if(u>2.2)continue;
    float deep=force[i].y*(1.-exp(-14.*s)),rim=(u-1.12)/.3;
    sum.x+=deep*(.17*exp(-rim*rim)-pow(max(0.,1.-u*u),1.5));
    sum.y=max(sum.y,smoothstep(1.45,.85,u)*min(1.,deep*4.));
  }
  float cut=furrow(p,ragged);
  return vec2(sum.x-.26*cut,max(sum.y,cut));
}
// How far the nearest crack of a dried crust is, and which piece this is.
vec2 fissure(vec2 p){
  vec2 i=floor(p),f=p-i;float a=8.,b=8.,id=0.;
  for(int k=0;k<9;k++){
    vec2 g=vec2(float(k%3)-1.,float(k/3)-1.);
    vec3 o=cellular3(vec3(i+g,3.));vec2 d=g+o.xy-f;float l=dot(d,d);
    if(l<a){b=a;a=l;id=o.z;}else b=min(b,l);
  }
  return vec2(sqrt(b)-sqrt(a),id);
}
// Embers: fire that is left in the cracks of a crust.
vec3 embers(vec2 p,float heat,float ragged,float near){
  if(heat<.012)return vec3(0.);
  vec2 q=p+.30*vec2(ragged-.5,lattice(vec3(p*2.7,8.))-.5)+.05*vec2(lattice(vec3(p*13.,2.)),lattice(vec3(p*13.,5.)));
  vec2 big=fissure(q*1.05),small=fissure(q*3.4+7.);
  float own=clamp(heat*(.45+1.1*big.y),0.,1.3),wide=.015+.12*own*own,breath=.72+.28*sin(now*1.9+big.y*40.);
  float line=1.-smoothstep(0.,wide,big.x),fine=(1.-smoothstep(0.,wide*1.1,small.x))*smoothstep(.18,.6,own)*step(.38,small.y)*near;
  float coal=smoothstep(.80,.92,lattice(vec3(p*27.,3.)))*near*step(.45,big.y);
  float light=(line*line*1.25+fine*fine*.55+coal*.35*own)*own*breath;
  return light*mix(vec3(1.,.10,.012),vec3(1.,.56,.18),smoothstep(.15,.95,light))*4.6+vec3(1.,.12,.02)*own*own*.10;
}
// x: burnt, y: heat that is left, z: gone altogether.
vec3 burnt(vec2 p,float ragged){
  vec3 sum=vec3(0.);
  for(int i=0;i<${HITS};i++){
    if(i>=hitCount)break;
    float s=now-hits[i].w,reach=force[i].z;
    if(s<0.||reach<=0.)continue;
    float d=distance(p,hits[i].xy),passed=s-d/force[i].w;
    if(passed<0.)continue;
    float b=smoothstep(reach,reach*.86,d*(.72+.56*ragged))*min(1.,passed*5.);
    sum.x=max(sum.x,b);
    sum.y=max(sum.y,b*exp(-passed*(.34+.5*ragged)));
    if(force[i].x>2.)sum.z=max(sum.z,smoothstep(reach*.74,reach*.60,d*(.8+.4*ragged))*step(.12,passed));
  }
  return sum;
}
// The wind of a hit runs outwards, bends what stands and lets it swing back.
vec2 blow(vec2 p){
  vec2 sum=vec2(0.);
  for(int i=0;i<${HITS};i++){
    if(i>=hitCount)break;
    vec2 d=p-hits[i].xy;
    float l=length(d)+.001,s=now-hits[i].w-l/34.;
    if(s<0.||s>3.6)continue;
    sum+=d/l*force[i].x*2.1*exp(-l/(hits[i].z*3.1))*(1.-exp(-26.*s))*exp(-1.7*s)*cos(4.6*s*(1.-.12*s));
  }
  for(int i=0;i<${RUSHES};i++){
    if(i>=rushCount)break;
    vec4 l=rushLine[i],w=rushTime[i];
    vec2 k=beside(p,l),along=normalize(l.zw-l.xy);
    float s=now-w.x-k.x*w.y;
    if(s<0.||s>w.y*3.+2.4)continue;
    float side=dot(p-l.xy,vec2(-along.y,along.x));
    sum+=(along+vec2(-along.y,along.x)*sign(side)*.65)*w.w*exp(-pow(k.y/w.z,2.))*(1.-exp(-18.*s))*exp(-max(0.,s-w.y*.9)*1.9);
  }
  return sum;
}
`

export function createLand({ashAt,trench}){
  const four=n=>({value:Array.from({length:n},()=>new T.Vector4())})
  const uniforms={now:{value:0},ash:{value:0},hits:four(HITS),force:four(HITS),hitCount:{value:0},rushLine:four(RUSHES),rushTime:four(RUSHES),rushCount:{value:0},
    trench:{value:new T.Vector4(...(trench?.line??[0,0,1,0]))},trenchTime:{value:new T.Vector2(trench?.at??0,trench?.span??0)}}
  let list=[]
  // A hit counts for the ground when it happened close to it.
  function setHits(hits,rushes=[]){
    list=hits.map(h=>{
      const high=h.at[1]-hills(h.at[0],h.at[2]),near=smooth((h.radius*1.1-high)/(h.radius*.8)),hot=h.kind==='fire'?1:h.kind==='volt'?.55:0
      return {...h,push:h.power*near,deep:high<h.radius*.5&&h.power>.6?(h.deep??Math.min(1.1,.055*h.radius*h.power)):0,burn:h.burn??hot*h.radius*1.15*near,speed:h.speed??13}
    }).filter(h=>h.push>.05||h.burn>0).sort((a,b)=>b.power*b.radius-a.power*a.radius).slice(0,HITS).sort((a,b)=>a.t-b.t)
    list.forEach((h,i)=>{
      uniforms.hits.value[i].set(h.at[0],h.at[2],h.radius,h.t)
      uniforms.force.value[i].set(h.push,h.deep,h.burn,h.speed)
    })
    uniforms.hitCount.value=list.length
    rushes.slice(0,RUSHES).forEach((r,i)=>{
      uniforms.rushLine.value[i].set(r.from[0],r.from[1],r.to[0],r.to[1])
      uniforms.rushTime.value[i].set(r.at,r.span??.4,r.width??2.6,r.power??1)
    })
    uniforms.rushCount.value=Math.min(RUSHES,rushes.length)
  }
  // Height of the soil at a moment, for stones and feet.
  function heightAt(x,z,t=Infinity){
    let h=hills(x,z)
    for(const i of list){
      const s=t-i.t
      if(s<0||!i.deep)continue
      const u=Math.hypot(x-i.at[0],z-i.at[2])/(i.radius*.42)
      h+=i.deep*(1-Math.exp(-14*s))*(.17*Math.exp(-(((u-1.12)/.3)**2))-Math.max(0,1-u*u)**1.5)
    }
    return h
  }
  // Built-in materials keep their light and learn the ground.
  function teach(material,{key,vertexHead='',normal='',begin='',fragmentHead='',color='',emissive='',bump='',defines={},own={},end=''}){
    material.defines={...material.defines,OCTAVES:3,...defines}
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms,own)
      shader.vertexShader=noise3+landChunk+vertexHead+shader.vertexShader
      if(normal)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',normal)
      if(begin)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',begin)
      shader.fragmentShader=noise3+landChunk+fragmentHead+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+color)
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+emissive)
      if(bump)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bump)
      if(end)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',end+'\n#include <opaque_fragment>')
    }
    material.customProgramCacheKey=()=>'meadow-'+key
    return material
  }
  return {uniforms,setHits,heightAt,teach,get hits(){return list},
    update(t){
      uniforms.now.value=t
      uniforms.ash.value=smooth((t-ashAt+5.2)/6)
    }}
}
// The height of a surface drawn in its pixels turns the normal.
export const bumped=(high,strength='.85')=>`{
  vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);
  float det=dot(sx,a);
  vec2 slope=vec2(dFdx(${high}),dFdy(${high}))*(1.-smoothstep(.010,.07,length(fwidth(vPlace))));
  normal=normalize(abs(det)*normal-sign(det)*(slope.x*a+slope.y*b)*${strength});
}`
