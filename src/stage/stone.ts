import * as T from 'three'
import {noise3} from '../core/formKit/glsl.js'

// Cut stone: courses of blocks with mortar, a tone for every block, worn
// edges, damp near the floor. style.blocks: width and height of a block,
// width 0 leaves the joints of a drum only. light, shine and air are the GLSL of
// the place: helper functions, what the stone throws back and the haze before it.
export function cutStone({light='',shine='',air='',family='stone',color,rough=.8,metal=.04,roughAt='',metalAt='',double=false,blocks=[1.9,.86],dirt=1,moving=false,physical=false as false|T.MeshPhysicalMaterialParameters,extra='',extraHead='',uniforms={},key='stone',vertexHead='',vertex='',glow=1,defines={}}){
  const material=new (physical?T.MeshPhysicalMaterial:T.MeshStandardMaterial)({color,roughness:rough,metalness:metal,...(double?{side:T.DoubleSide}:{}),...(physical||{})})
  const own={...uniforms}
  material.defines={...material.defines,OCTAVES:3,...defines,...(moving?{STONE_MOVING:1}:{})}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,own)
    shader.vertexShader='varying vec3 vStone,vFace,vPlace;\n#ifdef STONE_MOVING\nattribute float own;varying float vOwn;\n#endif\n'+vertexHead+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 seated=vec4(transformed,1.);
      vStone=transformed;vFace=normal;
      #ifdef STONE_MOVING
        vOwn=own;
        vStone=transformed*length(instanceMatrix[1].xyz)+own*41.7;
      #endif
      ${vertex}
      #ifdef USE_INSTANCING
        #ifndef STONE_MOVING
          seated=instanceMatrix*seated;
          vStone=seated.xyz;vFace=mat3(instanceMatrix)*normal;
        #else
          seated=instanceMatrix*seated;
        #endif
      #endif
      vPlace=(modelMatrix*seated).xyz;
    `)
    shader.fragmentShader=`varying vec3 vStone,vFace,vPlace;
#ifdef STONE_MOVING
varying float vOwn;
#endif
`+noise3+light+extraHead+`
float stoneHigh;
`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      stoneHigh=0.;
      {
        vec3 p=vStone,n=abs(normalize(vFace));
        float grain=lattice(p*9.),wide=strata(p*.42+7.),fine=lattice(p*27.);
        vec2 q=n.y>.72?p.xz:n.x>n.z?p.zy:p.xy,size=vec2(${blocks[0].toFixed(3)},${blocks[1].toFixed(3)});
        float joint=1.,own=.5;
        #ifndef STONE_MOVING
        if(size.y>0.){
          float course=floor(q.y/size.y);
          vec2 c=vec2(size.x>0.?q.x/size.x+.5*mod(course,2.)+.21*sin(course*4.1):.5,q.y/size.y),f=fract(c);
          vec2 d=min(f,1.-f)*vec2(size.x>0.?size.x:9.,size.y);
          joint=min(d.x,d.y);
          own=cellular(vec3(floor(c),3.));
        }
        #else
          // A broken stone shows the way it split: steps and hollows.
          own=vOwn;
          float split=strata(p*1.7+own*9.),shelf=abs(fract(split*4.5+.5*lattice(p*3.1)+.2*lattice(p*11.))-.5),sharp=smoothstep(.35,.6,lattice(p*1.1+own*20.));
          // Fresh faces are pale, their broken edges paler still.
          grain=lattice(p*17.);fine=lattice(p*46.);
          diffuseColor.rgb*=(.80+.34*strata(p*3.6))*(.80+.36*fine);
        #endif
        float px=fwidth(joint),fade=1.-smoothstep(.10,.40,px),edge=joint+.022*(grain-.5);
        float mortar=(1.-smoothstep(.014,.034+px,edge))*fade,worn=(1.-smoothstep(.02,.12,edge))*fade;
        stoneHigh=-.020*mortar-.010*worn+.0065*grain+.0028*fine;
        #ifdef STONE_MOVING
        stoneHigh+=.075*split+.03*grain*split+.026*sharp*smoothstep(.0,.16,shelf);
        diffuseColor.rgb*=1.-.22*sharp*(1.-smoothstep(.0,.13,shelf));
        #endif
        diffuseColor.rgb*=(.74+.34*own)*(.70+.62*wide)*(.90+.20*fine);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.37,.44),mortar);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.02,.86),.5*smoothstep(.45,.8,lattice(p*.21+3.)));
        ${dirt?`diffuseColor.rgb*=mix(.52,1.,smoothstep(-.1,3.8,vPlace.y+1.4*wide));
        float run=lattice(vec3(q.x*1.7,q.y*.16,5.));diffuseColor.rgb*=1.-.34*smoothstep(.55,.85,run)*smoothstep(.3,.7,wide)*step(n.y,.7);`:''}
      }
      ${extra}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+roughAt)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+metalAt)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);
        float det=dot(sx,a);
        vec2 slope=vec2(dFdx(stoneHigh),dFdy(stoneHigh))*(1.-smoothstep(.006,.035,length(fwidth(vPlace))));
        normal=normalize(abs(det)*normal-sign(det)*(slope.x*a+slope.y*b)*.85);
      }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      ${shine}`)
      .replace('#include <opaque_fragment>',`
      ${air}
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>family+'-'+key+'-'+blocks+dirt+glow
  return material
}
