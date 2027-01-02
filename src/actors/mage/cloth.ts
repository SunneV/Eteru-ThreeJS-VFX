import * as T from 'three'
import {noise3} from '../../core/formKit/glsl.js'
import {sealPaint} from '../../core/formKit/circle.js'

// A sheet of cloth whose corners are written every frame. `cloth` holds what
// the paint needs: how deep a fold lies, metres to the nearest hem, metres
// along that hem.
export function sheet(columns,rows,{closed=false,flip=false}={}){
  const across=columns+1,count=across*(rows+1),geo=new T.BufferGeometry(),index=[]
  const position=new Float32Array(count*3),cloth=new Float32Array(count*3),uv=new Float32Array(count*2)
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const k=j*across+i
    uv[k*2]=i/columns
    uv[k*2+1]=j/rows
    if(i<columns&&j<rows)index.push(...(flip?[k,k+1,k+across,k+1,k+across+1,k+across]:[k,k+across,k+1,k+1,k+across,k+across+1]))
  }
  geo.setAttribute('position',new T.BufferAttribute(position,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('cloth',new T.BufferAttribute(cloth,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(index)
  const normal=geo.attributes.normal.array
  return {geo,columns,rows,position,cloth,
    set(i,j,x,y,z,fold=1,edge=1,along=0){
      const k=(j*across+i)*3
      position[k]=x;position[k+1]=y;position[k+2]=z
      cloth[k]=fold;cloth[k+1]=edge;cloth[k+2]=along
    },
    // Normals from the neighbours of the grid, one pass and no seam.
    finish(){
      for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
        const a=closed?(i+columns-1)%columns:Math.max(0,i-1),b=closed?(i+1)%columns:Math.min(columns,i+1),c=Math.max(0,j-1),d=Math.min(rows,j+1)
        const p=(j*across+a)*3,q=(j*across+b)*3,r=(c*across+i)*3,s=(d*across+i)*3,k=(j*across+i)*3
        const ux=position[q]-position[p],uy=position[q+1]-position[p+1],uz=position[q+2]-position[p+2]
        const vx=position[s]-position[r],vy=position[s+1]-position[r+1],vz=position[s+2]-position[r+2]
        const x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux,l=(flip?-1:1)/(Math.sqrt(x*x+y*y+z*z)||1)
        normal[k]=x*l;normal[k+1]=y*l;normal[k+2]=z*l
      }
      // A row drawn together to one point has no normal of its own.
      for(const [row,next] of [[rows,rows-1],[0,1]])for(let i=0;i<=columns;i++){
        const k=(row*across+i)*3,n=(next*across+i)*3
        if(Math.hypot(normal[k],normal[k+1],normal[k+2])<.5)for(let m=0;m<3;m++)normal[k+m]=normal[n+m]
      }
      geo.attributes.position.needsUpdate=true
      geo.attributes.normal.needsUpdate=true
      geo.attributes.cloth.needsUpdate=true
    }
  }
}

const head=`
varying vec3 vCloth;
varying vec2 vPlace;
`
const fragmentHead=head+`
uniform vec3 trimColor,runeColor,liningColor,rimColor;
uniform float mana,sealSize,hemWide;
#define OCTAVES 3
`+noise3+sealPaint+`
float seamAt(float d,float w){float f=fwidth(d)+1e-5;return smoothstep(w+f,w-f,abs(d));}
`
const paint=`
  #include <color_fragment>
  float hem=vCloth.y,goldAt=0.,runeAt=0.;
  float nap=lattice(vec3(vPlace*vec2(46.,38.),2.)),wide=strata(vec3(vPlace*7.,5.));
  if(!gl_FrontFacing)diffuseColor.rgb=liningColor;
  diffuseColor.rgb*=(.52+.48*smoothstep(0.,1.,vCloth.x))*(.90+.13*nap)*(.88+.22*wide);
  if(hemWide>0.){
    float w=hemWide;
    goldAt=max(smoothstep(w*.62+fwidth(hem)+1e-5,w*.62-fwidth(hem)-1e-5,hem),seamAt(hem-w*.95,w*.09));
    goldAt=max(goldAt,seamAt(hem-w*3.05,w*.09));
    // A line of signs between two threads.
    vec2 q=vec2(fract(vCloth.z/(w*1.75))-.5,(hem-w*2.)/(w*1.75))*2.3;
    float far=max(fwidth(q.x),fwidth(q.y));
    if(abs(q.y)<1.1&&far<1.2)runeAt=smoothstep(.17,.07,glyph(q.yx*vec2(-1.,1.),floor(vCloth.z/(w*1.75))+3.))*smoothstep(1.2,.3,far);
  }
  if(sealSize>0.&&gl_FrontFacing){
    vec2 q=(vPlace-vec2(.5,.36))*vec2(1.,1.32)/sealSize;
    if(length(q)<1.2){vec4 s=sealAt(q,12.,vec2(6.,2.),4.);runeAt=max(runeAt,max(s.x*.9,s.y));}
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,trimColor*(.8+.35*nap),goldAt);
`
// Cloth of a mage: folds that lie in the shade, a woven hem of metal thread
// with signs, a lining and a soft light round its outline.
export function clothMaterial({color,lining,trim,rune,rim,hem=0,seal=0,rough=.74}){
  const uniforms={trimColor:{value:new T.Color(trim)},runeColor:{value:new T.Color(rune)},liningColor:{value:new T.Color(lining??color)},rimColor:{value:new T.Color(rim)},
    mana:{value:0},sealSize:{value:seal},hemWide:{value:hem}}
  const material=new T.MeshStandardMaterial({color,roughness:rough,metalness:0,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='attribute vec3 cloth;\n'+head+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=cloth;vPlace=uv;')
    shader.fragmentShader=fragmentHead+shader.fragmentShader
      .replace('#include <color_fragment>',paint)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.30,goldAt);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.82,goldAt);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float facing=abs(dot(normal,normalize(vViewPosition)));
        totalEmissiveRadiance+=runeColor*runeAt*(.55+2.2*mana)+trimColor*goldAt*.10+rimColor*pow(1.-facing,3.2)*(gl_FrontFacing?.42:.06)*(.35+.65*vCloth.x);`)
  }
  material.customProgramCacheKey=()=>'mage-cloth-1'
  return Object.assign(material,{userData:{mana:uniforms.mana}})
}

// The dark line round every part of the practice figure: the same shape a
// little larger, seen from inside.
export function inkMaterial(color,width=.0105){
  const material=new T.MeshBasicMaterial({color,side:T.BackSide})
  material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*'+width.toFixed(5)+';')}
  material.customProgramCacheKey=()=>'mage-ink-'+width
  return material
}

// Metal, leather and porcelain with the same light round the outline.
export function solidMaterial({color,rim,rough=.4,metal=0,glow=0,emissive=0,painted=false}){
  const material=new T.MeshStandardMaterial({color,vertexColors:painted,roughness:rough,metalness:metal,emissive,emissiveIntensity:glow})
  const rimColor={value:new T.Color(rim)}
  material.onBeforeCompile=shader=>{
    shader.uniforms.rimColor=rimColor
    shader.fragmentShader='uniform vec3 rimColor;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=rimColor*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*.40;`)
  }
  material.customProgramCacheKey=()=>'mage-solid-1'
  return material
}
