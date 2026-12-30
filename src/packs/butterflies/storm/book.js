import {ClampToEdgeWrapping,DataTexture,DataUtils,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,Mesh,OrthographicCamera,PlaneGeometry,RGBAFormat,Scene,WebGLArrayRenderTarget,Color} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {lighting,noise3,wander} from '../../../core/formKit/glsl.js'
import {outlines} from '../insect/outlines.js'
import {rimOf,steps} from '../insect/margin.js'
import {patterns,pigments} from '../insect/wings.js'
import {records as species} from '../list.js'
import {dice} from '../../../core/formKit/recipe.js'

// A picture book of all sixteen species: the pigment of every wing is painted
// once, front and hind, with the seed of the storm. Hundreds of butterflies then
// only turn its pages. One program paints all, so the storm opens with one
// small pass and not with sixteen big shaders.
export const VEINS=8

export function rimRows(own,seed){
  const roll=dice(seed,733),data=new Uint16Array((steps+1)*4*species.length)
  species.forEach(({form},i)=>{
    const rim=rimOf(outlines[form],{count:roll.int(6,10),layout:roll.int(0,2),size:roll.range(.94,1.06),path:own.path})
    for(let k=0;k<rim.length;k++)data[i*rim.length+k]=DataUtils.toHalfFloat(rim[k])
  })
  const map=new DataTexture(data,steps+1,species.length,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=LinearFilter;map.wrapS=map.wrapT=ClampToEdgeWrapping;map.needsUpdate=true
  return map
}
export const rimCode=`
uniform highp sampler2D uRims;
vec2 tipOf(float v,float lobe,float kind){
  vec4 p=textureLod(uRims,vec2((v*${steps}.+.5)/${steps+1}.,(kind+.5)/${species.length}.),0.);
  return lobe<.5?p.rg:p.ba;
}
float veinOf(float s,float v){return v*${VEINS}.+.37*sin(3.14159*s)*(1.-2.*v)+.05*sin(11.*s);}
`
const names=species.map(({form})=>form)
const paint=`
varying vec2 vAt;
uniform int uKind;
uniform float uLobe,uPattern,uT,uHit,uBirth;
uniform vec3 uDeep,uBody,uGlow;
float bell(float x){return exp(-x*x);}
float outAt(float a,float b,float t){return 1.-smoothstep(a,b,t);}
${noise3}${wander}${lighting}${rimCode}${pigments}
${names.map(n=>patterns[n].replace('vec4 pigment(','vec4 pigment_'+n+'(')).join('\n')}
void main(){
  float s=vAt.x,v=vAt.y,k=uLobe;
  float veins=veinOf(s,v),cell=fract(veins)-.5,edge=abs(cell)-.5;
  float cloth=strata(vec3(s*10.4,v*12.7,uPattern+k));
  Wing w=Wing(tipOf(v,k,float(uKind))*s,s,v,k,cell,cloth,.34,0.);
  vec4 dye=vec4(0.);
  ${names.map((n,i)=>(i?'else ':'')+'if(uKind=='+i+')dye=pigment_'+n+'(w);').join('\n  ')}
  float fork=(1.-smoothstep(.010,.016+fwidth(veins),abs(cell+.37-.44*smoothstep(.42,.88,s))))*smoothstep(.41,.66,s);
  float net=min(1.,.80*ink(edge,.024+.032*(1.-s))+.30*fork+.62*ink(1.-s,.022));
  vec3 c=mix(dye.rgb,coal,net*.94)*mix(.62,1.,smoothstep(0.,.3,s));
  // The square root keeps the dark ones from banding in eight bits.
  gl_FragColor=vec4(sqrt(clamp(c*.5,0.,1.)),max(dye.a,net));
}`

export function wingBook({size,rims,seed}){
  const roll=dice(seed,739),ripe=species.map(()=>roll.range(0,40)),target=new WebGLArrayRenderTarget(size,size/2,species.length*2,{depthBuffer:false,generateMipmaps:false})
  const pages=target.texture;pages.minFilter=LinearMipmapLinearFilter;pages.magFilter=LinearFilter;pages.wrapS=pages.wrapT=ClampToEdgeWrapping;pages.anisotropy=4
  const uniforms={uRims:{value:rims},uKind:{value:0},uLobe:{value:0},uPattern:{value:0},uT:{value:0},uHit:{value:99},uBirth:{value:99},uDeep:{value:new Color()},uBody:{value:new Color()},uGlow:{value:new Color()}}
  const material=fxMaterial({vertex:'varying vec2 vAt;void main(){vAt=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',fragment:paint,uniforms,defines:{OCTAVES:3},colorspace:false,depthTest:false,depthWrite:false})
  const sheet=new Mesh(new PlaneGeometry(1,1),material),scene=new Scene(),eye=new OrthographicCamera(-1,1,1,-1,0,1)
  sheet.frustumCulled=false;scene.add(sheet)
  let printed
  // A lost graphics context forgets the pages. Their handle tells.
  function print(renderer){
    const handle=()=>renderer.properties.get(pages).__webglTexture
    if(printed&&printed===handle())return
    const before=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),clears=renderer.autoClear
    renderer.autoClear=false
    for(let i=0;i<species.length*2;i++){
      const kind=i>>1,[deep,body,glow]=species[kind].colors
      uniforms.uKind.value=kind;uniforms.uLobe.value=i&1;uniforms.uPattern.value=ripe[kind];uniforms.uDeep.value.set(deep);uniforms.uBody.value.set(body);uniforms.uGlow.value.set(glow);material.uniformsNeedUpdate=true
      pages.generateMipmaps=i===species.length*2-1
      renderer.setRenderTarget(target,i);renderer.render(scene,eye)
    }
    renderer.autoClear=clears
    renderer.setRenderTarget(before,face,level)
    printed=handle()
  }
  return {pages,print,dispose(){target.dispose();material.dispose();sheet.geometry.dispose()}}
}
