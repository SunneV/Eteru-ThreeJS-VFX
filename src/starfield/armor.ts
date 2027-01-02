import {BufferAttribute} from 'three'
import {classes} from '../combat/space/classes.js'
import {styles} from '../combat/space/styles.js'
import {bakeArmor} from './armorBake.js'

const relief=`
  {
    float exposure=vArmor.w;
    float ambient=.13+.87*exposure;
    reflectedLight.indirectDiffuse*=ambient;
    reflectedLight.indirectSpecular*=ambient;
    reflectedLight.directDiffuse*=.39+.73*exposure;
    reflectedLight.directSpecular*=.27+.79*exposure;
  }
`

// A satin reflection rolls across the machined shells. Leave porcelain,
// translucent stone and soft tissue to the native shipyard materials.
const satin=`
  {
    float bare=(1.-smoothstep(.42,.72,rich))*(1.-level*seam);
    roughnessFactor=mix(roughnessFactor,max(.32,roughnessFactor-.085),bare);
    metalnessFactor=mix(metalnessFactor,.56,bare);
  }
`
const reflection=`
    vec3 mirrored=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
    float sky=smoothstep(-.17,.23,mirrored.y);
    float strip=1.-smoothstep(.035,.23,abs(mirrored.y-.24));
    vec3 cold=mix(vec3(.24,.54,.91),planetTint,.12);
    float brushed=(1.-.78*seam*level)*(.86+.26*stamp*level);
    vec3 sheenColor=cold*sky+vec3(.73,.83,.94)*strip;
    extra+=sheenColor*(diffuseColor.rgb*.32+.042)*brushed*(.44+.56*rim);
`

// Keep folds visible in polished white shells under the blue rim lamp.
// Unlit emitters have their own batch. Fresh scars bypass the roll-off.
const porcelain=`
    vec3 highlights=max(outgoingLight-.61,vec3(0.));
    outgoingLight-=intact*highlights*highlights/(highlights+.37);
`

// Only convex folds catch a thin ribbon of light. Fade below two pixels
// per facet so tiny parts cannot shimmer when a ship crosses the frame.
export const armorGlint=`
    vec3 change=fwidth(vArmor.rgb);
    vec3 span=vArmor.rgb/max(change,vec3(.0001));
    vec3 band=(1.-smoothstep(vec3(.03),vec3(.96),span))*(1.-smoothstep(vec3(.18),vec3(.52),change));
    float creaseLight=max(band.x,max(band.y,band.z));
`

function polished(finish){
  const gain={titanium:.25,iron:.18,porcelain:.11,living:.03,prism:.22}[finish]??.15
  return `
  {
    ${armorGlint}
    vec3 edgeTone=mix(vec3(.42,.71,1.),glint,key);
    vec3 extra=edgeTone*creaseLight*${gain}*(.2+.8*key+.72*rim);
    float backlight=fill;
    #if NUM_DIR_LIGHTS > 1
      backlight=clamp(dot(normal,directionalLights[1].direction),0.,1.);
    #endif
    extra+=vec3(.21,.56,.94)*(.058+.36*backlight)*rim*rim;
    ${finish==='titanium'||finish==='iron'?reflection:''}
    float intact=smoothstep(.35,2.4,radius2);
    float dim=1.-smoothstep(.035,.29,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
    outgoingLight*=1.-intact*dim*(.61-.43*vArmor.w);
    outgoingLight+=extra*vArmor.w*intact;
    ${finish==='porcelain'?porcelain:''}
  }`
}

const shared='varying vec4 vArmor;\n'
const compiled='#include <project_vertex>'
const surface='#include <opaque_fragment>'
// Each class is deterministic. Its compact mesh and pilot rig have
// distinct vertex counts. Share immutable bytes, not GPU lifetimes.
const cache=new Map()

// Called once, after coat(). Keep the same hull mesh, hinges, damage
// uniforms, draw ranges and child lights. No per-frame work on the CPU.
export function finishHull(model,unit){
  const {geometry,material}=model.armor
  if(geometry.hasAttribute('armor'))return
  const finish=styles[classes[unit.key].style].finish
  const layout=unit.key+':'+geometry.attributes.position.count
  if(!cache.has(layout))cache.set(layout,bakeArmor({geometry,ends:model.ends}))
  geometry.setAttribute('armor',new BufferAttribute(cache.get(layout),4,true))

  const prepare=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-starfield-armor'
  material.onBeforeCompile=(program,renderer)=>{
    prepare.call(material,program,renderer)
    program.vertexShader='attribute vec4 armor;\n'+shared+program.vertexShader
      .replace(compiled,compiled+'\nvArmor=armor;')
    program.fragmentShader=shared+program.fragmentShader
      .replace('#include <metalnessmap_fragment>','$&'+(finish==='titanium'?satin:''))
      .replace('#include <aomap_fragment>','$&'+relief)
      .replace(surface,polished(finish)+'\n'+surface)
  }
  material.needsUpdate=true
}
