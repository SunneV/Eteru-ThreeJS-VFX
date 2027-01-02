import * as T from 'three'
import {floorGrain} from '../core/glsl/noise.js'

export const STUDIO_FLOOR_Y=-.018

// Water lies in the open landscape: the ground sinks under it, the rest stays.
export const WATER_DEPTH=.62
export const flooded=preset=>preset==='still-water'

// The look controls shading. The selected background owns visibility, except
// when an authored stage or the combat arena supplies its own ground.
export function backdropFor(mood,platform,stagePreset?,combat=false){
  if(combat)return {landscape:false,floor:true,dais:false}
  if(flooded(stagePreset))return {landscape:mood!=='none',floor:false,dais:false}
  if((stagePreset&&stagePreset!=='none')||mood==='none')return {landscape:false,floor:false,dais:false}
  const floor=mood==='studio'||mood==='slate'
  return {landscape:!floor,floor,dais:Boolean(platform)}
}

const stoneGrain=/* glsl */`
      float rnd(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+31.7);
        return fract((a.x+a.y)*a.z);
      }
      ${floorGrain}`

const basaltSurface=/* glsl */`
          vec2 domain=mat2(.85,.53,-.53,.85)*p;
          vec2 tiles=seam(.81*domain);
          float gap=min(tiles.x,tiles.y);
          float tile=rnd(floor(.81*domain));
          float pores=grain(domain*29.);
          float m=grain(domain*1.1)*.49+.27*grain(domain*3.1)+.14*grain(domain*9.2)+.10*pores;
          vec3 n=normalize(vec3(.33*dFdx(m),1.,.51*dFdy(m)));
          vec3 halfVector=normalize(V+normalize(L));
          float spec=pow(max(0.,dot(n,halfVector)),mix(18.,148.,m));
          float fresnel=.14+.86*pow(1.-clamp(dot(n,V),0.,1.),4.);
          float metal=.24+.57*m+tile*.13;
          float wet=(1.-smoothstep(.13,.73,m))*(.21+pores);
          float falloff=1.-smoothstep(1.,11.,dist);
          vec3 haze=vec3(.0051,.0074,.0112);
          col=vec3(.017,.024,.031)*metal;
          col+=vec3(.024,.033,.039)*wet*(.21+fresnel);
          col+=flux*attenuation*(.033*metal+.27*spec*(wet+.32)*fresnel);
          col*=.47+.53*smoothstep(0.,.98,gap);
          col+=.003*exp(-abs(gap-1.6)*2.);
          float smoke=grain(domain*.34+vec2(-.076,.042)*timer)+.56*grain(domain*.92+.067*timer);
          col+=vec3(.013,.018,.022)*smoothstep(.52,1.32,smoke);
          col=mix(haze,col,falloff);`

// A non-reflecting grid or a dark wet basalt floor. The specular lobe
// follows the moving light without an additional reflection camera.
export function makeFloor(light){
  const grid={value:1},timer={value:0},flux={value:new T.Color()}
  const cuts=Array.from({length:4},()=>new T.Vector3())
  const count={value:0}
  const surface=new T.Mesh(new T.PlaneGeometry(136,136),new T.ShaderMaterial({
    uniforms:{grid,timer,arena:{value:0},point:{value:light.position},flux,craterCuts:{value:cuts},craterCount:count},
    vertexShader:`
      varying vec3 vWorld;
      void main(){
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader:`
      varying vec3 vWorld;
      uniform float grid,timer,arena;
      uniform vec3 point,flux;
      uniform vec3 craterCuts[4];
      uniform int craterCount;
      ${stoneGrain}
      vec2 seam(vec2 p){
        return abs(fract(p+.5)-.5)/max(vec2(.0001),fwidth(p));
      }
      void main(){
        vec2 p=vWorld.xz;
        // The inset meshes replace these parts of the plane, including depth.
        for(int i=0;i<craterCount;i++){
          vec2 offset=p-craterCuts[i].xy;
          if(dot(offset,offset)<craterCuts[i].z)discard;
        }
        float dist=length(p);
        vec3 col;
        vec3 L=point-vWorld;
        vec3 V=normalize(cameraPosition-vWorld);
        float attenuation=1./(.76+dot(L,L));
        if(grid>.5){
          vec2 spacing=seam(p);
          float lines=1.-smoothstep(.0,.91,min(spacing.x,spacing.y));
          float base=1.-smoothstep(8.+arena,23.+arena,dist);
          float major=1.-smoothstep(.0,1.19,min(abs(p.x),abs(p.y))/max(.001,fwidth(p.y)));
          col=vec3(.011,.022,.028)+base*vec3(.052,.085,.098)*(lines*.62+major*.41);
          col+=.009*flux*attenuation;
        }else{
          ${basaltSurface}
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  surface.rotation.x=-Math.PI*.5
  surface.position.y=STUDIO_FLOOR_Y
  surface.name='Studio floor'
  surface.userData.update=(m,t,openings=null)=>{
    count.value=Math.min(cuts.length,openings?.length??0)
    for(let i=0;i<count.value;i++)cuts[i].copy(openings[i])
    grid.value=+(m==='studio')
    timer.value=t;flux.value.copy(light.color).multiplyScalar(light.intensity)
  }
  return surface
}
