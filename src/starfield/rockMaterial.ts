import * as T from 'three'
import {rockShapeGLSL} from './rockSdf.js'

// One periodic volume serves the silhouette and material of all batches.
// Sample it in stone space so every mineral vein turns with its parent.
const shared=`
  uniform highp sampler3D mineral;
  varying vec3 vStone,vSeam,vEast,vNorth;
  varying vec4 vPit,vOre;
`
const shape=`
  vec3 seed=sin(geology.x*vec3(3.2,5.7,9.1)+vec3(1.,.6,2.1));
  vec3 body=position;
  if(geology.w>0.){
    vec4 chip=textureLod(mineral,seed+position*.156,0.);
    body*=.83+.28*chip.xyz;
    body.y-=max(0.,body.y+.13)*.48;
  }else if(geology.w==0.){
    body*=stoneRadius(position,geology.x);
  }
  transformed=body;
  vEast=normalize(normalMatrix*instanceMatrix[0].xyz);
  vNorth=normalize(normalMatrix*instanceMatrix[1].xyz);
  vStone=body;
  vSeam=seed;
  vPit=scorch;
  // Carved meshes carry distance to the bore, depth and the cut time.
  // Compute cooling per vertex, independent of the frame rate.
  if(geology.w==-1.)vPit.w=exp(-1.85*max(0.,stoneTime-scorch.z));
  vOre=geology;
`

const surface=`
  // Only cut away foreground rock in the pilot silhouette. A body
  // between the bow and the target remains solid cover at all times.
  if(bridge.w>0.&&vViewPosition.z<-bridge.z){
    vec2 offset=vViewPosition.xy*bridge.z/vViewPosition.z-bridge.xy;
    float iris=1.-smoothstep(.72,1.19,length(offset)/bridge.w);
    float depth=smoothstep(.04,1.,(-bridge.z-vViewPosition.z)/bridge.w);
    float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    if(iris*depth>threshold)discard;
  }
  vec3 uvw=vStone*(.151+.062*smoothstep(.35,4.4,vOre.y))+vSeam;
  vec4 layer=texture(mineral,uvw);
  vec4 split=texture(mineral,uvw*3.47+layer.xyz*.069);
  vec4 grit=texture(mineral,uvw*13.53+split.xyz*.052);
  float strata=dot(vStone,normalize(vSeam))+.32*layer.x+.103*split.y;
  float iron=smoothstep(.48,.71,layer.z*.57+split.z*.43);
  float seam=abs(fract(strata*2.7)-.5);
  float grain=grit.x+.36*split.x;
  float cleavage=abs(.31*layer.w+.69*split.w-.52);
  float crack=(1.-smoothstep(.007,.057,cleavage))*smoothstep(.39,.73,layer.y);
  float shelf=(1.-smoothstep(.01,.085,seam))*(1.-smoothstep(.04,.31,fwidth(strata)));
  float occlusion=clamp((length(vStone)-.68)*2.9,.26,1.);
  bool excavated=vOre.w<-.5&&vOre.w>-1.5;
  float edge=vPit.x+.42*(split.y-.5)+.22*(grit.x-.5)+.23*(layer.g-.5);
  float wall=excavated?1.-smoothstep(.05,.32,edge):0.;
  float lip=wall*(1.-smoothstep(.07,.53,abs(vPit.y)));
  float cut=excavated?wall:1.-smoothstep(.05,.46,length(normalize(vStone)-vPit.xyz));
  float mica=smoothstep(.96,1.22,grain)*(.23+.77*iron);
  vec3 stone=mix(vec3(.052,.058,.068),vec3(.105,.077,.055),iron);
  float density=.52+.84*layer.r+.68*(grain-.68)+.48*(split.b-.5);
  stone*=max(.13,density)*(1.-.73*crack)*(1.-.3*cut);
  stone+=vec3(.105,.109,.114)*mica+vec3(.059,.046,.039)*shelf;
  // A vitrified dark edge and exposed strata stay visible once cold.
  stone=mix(stone,vec3(.085,.069,.056)*(.41+1.33*grain)*(1.-.63*crack),wall*.72);
  stone+=vec3(.052,.031,.013)*lip*grain;
  diffuseColor.rgb=stone*occlusion;
  roughnessFactor-=.36*mica;
  metalnessFactor+=.39*mica;
  // The loose strata rotate in a stable local basis. Filtering the
  // ridges instead of differentiating the fine grit avoids flicker.
  vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
  vec3 face=normalize(cross(dx,dy));
  mat3 basis=mat3(vEast,vNorth,cross(vEast,vNorth));
  vec3 grainNormal=basis*(.54*(layer.xyz-.5)+1.08*(split.zxy-.5)+.69*(grit.yzx-.5));
  normal=normalize(mix(normal,face,.52)+grainNormal);
  if(excavated){
    // Hot streaks reach farther along cracks than the broad incandescent
    // band. The central tunnel darkens first, leaving a broken glassy lip.
    float melt=smoothstep(.35,.68,.59*split.r+.41*grit.b);
    float fractures=(1.-smoothstep(.09,.84,vPit.x))*(1.9*crack+.43*shelf);
    float cooling=vPit.w*(.45+.91*grain);
    float core=wall*(.14+.92*melt+.5*crack)*(.28+.74*vPit.w);
    float heat=cooling*(core+lip*(.56+2.35*melt)+fractures);
    totalEmissiveRadiance+=mix(vec3(1.,.056,.003),vec3(1.,.51,.132),clamp(heat*.35,0.,1.))*heat;
  }else{
    float heat=vPit.w*cut*(cut*cut+1.6*crack)+vOre.z*(.14+crack+.15*grain);
    totalEmissiveRadiance+=vec3(1.,.235,.035)*heat;
  }
`

// Compress the depth of foreground boulders behind the jump wall while
// keeping their silhouettes and view-dependent surface lighting intact.
const backdrop=`
  if(gateDepth>0.&&mvPosition.z<0.&&-mvPosition.z<gateDepth){
    float z=-gateDepth*.96+mvPosition.z*.04;
    vec4 farClip=projectionMatrix*vec4(mvPosition.xy,z,1.);
    gl_Position.z=farClip.z*gl_Position.w/farClip.w;
  }
`

export function basalt(volume,bridge,time,gateDepth){
  const material=new T.MeshStandardMaterial({roughness:.94,metalness:.08})
  material.customProgramCacheKey=()=>'starfield-basalt'
  material.onBeforeCompile=program=>{
    program.uniforms.mineral={value:volume}
    program.uniforms.bridge={value:bridge}
    program.uniforms.stoneTime=time
    program.uniforms.gateDepth=gateDepth
    program.vertexShader=shared+rockShapeGLSL+'attribute vec4 geology,scorch;uniform float stoneTime,gateDepth;\n'+program.vertexShader
      .replace('#include <begin_vertex>','$&'+shape)
      .replace('#include <project_vertex>','$&'+backdrop)
    program.fragmentShader=shared+'uniform vec4 bridge;\n'+program.fragmentShader
      .replace('#include <normal_fragment_maps>','$&'+surface)
      .replace('#include <aomap_fragment>','$&\nreflectedLight.indirectDiffuse*=.45+.53*occlusion;')
  }
  return material
}
