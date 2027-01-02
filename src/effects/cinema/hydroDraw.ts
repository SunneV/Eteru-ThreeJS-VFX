import {polar as glslPolar,atlasFieldNoise} from '../../core/glsl/index.js'
import {instancedGrid} from '../../core/geometry/instanced.js'
import {bindDrawUniforms,fxMaterial} from '../../core/material.js'
import {instanceBands} from '../../core/geometry/instanceBands.js'
import * as T from 'three'
import {particleSeeds} from '../particleData.js'

export function hydroDraw(group,uniforms,{recipe,lod,detailed,stream,rand}){
  const header=`
    uniform float phaseClock,azimuth,seconds,detail,code,extra,hot,clearWater,coverage;
    uniform sampler2D atlas;
    uniform vec3 deep,tint,light,sunColor;
    varying float elongation;
    uniform vec2 breeze;
    varying vec3 vWorld;
    varying vec2 uv0,flow;
    varying vec4 pInfo;
    const float tau=6.28318530718;
    float bell(float x){return max(0.,x*(1.-x)*4.);}
    ${glslPolar}
    ${atlasFieldNoise(detailed,true)}
    float FB(vec2 m){
      ${detailed?'return .56*N(m)+.29*N(m*2.08+32.)+.15*N(m*4.29+78.);':'return .67*N(m)+.33*N(m*2.08+32.);'}
    }
    float life(float t){return smoothstep(0.,.04,t)*(1.-smoothstep(.72,1.,t));}
    float fadeOut(float t){return 1.-smoothstep(.75,1.,t);}
    vec3 pearl(){
      vec3 neutral=mix(vec3(.82,.93,1.),light,.29);
      return mix(mix(tint,light,.61),neutral,clearWater*.92);
    }
  `
  const shade=`
    // Jittered bubble rims in flowing cells with derivative filtering.
    float suds(vec2 coord,float amount){
      ${detailed?`
        float seed=N(floor(coord)+17.);
        vec2 local=fract(coord)-.5+.19*vec2(seed-.5,fract(9.73*seed)-.5);
        float d=length(local)-mix(.11,.39,seed);
        float aa=clamp(.65*fwidth(d),.016,.26);
        float film=1.-smoothstep(.021,.042+aa,abs(d));
        float skin=smoothstep(-aa,aa,d);
        return amount*mix(1.,.34+.5*skin+.59*film,1.-smoothstep(.14,.46,aa));`
        :'return amount;'}
    }
    vec3 material(vec3 norm,float thickness,float bubbles,float grain) {
      vec3 cam=normalize(cameraPosition-vWorld);
      vec3 n=dot(norm,cam)<0.?-norm:norm;
      float cosine=sat(dot(n,cam));
      float fresnel=.02037+.97963*pow(1.-cosine,5.);
      vec3 reflection=reflect(-cam,n);
      vec3 transmitted=refract(-cam,n,.7502);
      vec3 key=normalize(vec3(-.44,.68,.59));
      float lit=.32+.49*sat(dot(n,key))+.24*sat(n.y);
      float keyDot=sat(dot(reflection,key));
      float rimKey=sat(dot(reflection,normalize(vec3(.54,.42,-.75))));
      float glare=pow(keyDot,142.)+pow(rimKey,210.)*.74;
      // Sky, mountain silhouette, low sun and reflected ground.
      float ridge=.081+.066*sin(reflection.x*16.+reflection.z*6.)+.042*(grain-.5);
      float horizon=smoothstep(ridge-.052,ridge+.063,reflection.y);
      vec3 sky=mix(vec3(.019,.046,.069),mix(vec3(.63,.82,1.),vec3(.075,.24,.49),sat(reflection.y)),horizon);
      sky+=vec3(.95,.74,.57)*pow(keyDot,14.)+vec3(.65,.83,1.)*pow(rimKey,22.);
      // Project a refracted ray through the local layer and integrate
      // wavelength-dependent attenuation. Short paths retain the caustic.
      float path=(.23+sat(thickness)*1.3)/max(.4,-dot(transmitted,n));
      vec3 ray=vWorld+transmitted*path;
      vec2 floorUV=ray.xz+ray.y*vec2(.34,.85)-breeze*seconds*.022;
      float rays=sin(floorUV.x*9.1+floorUV.y*5.2+seconds*1.41)+cos(floorUV.y*11.7-seconds*1.72+grain*3.1);
      float focus=exp(-7.3*abs(rays));
      vec3 pigment=mix(tint,vec3(.003,.32,.35)+tint*.14,clearWater*.7);
      vec3 transmittance=exp(-(vec3(2.18,1.48,1.26)-pigment*.88)*path);
      vec3 bed=(vec3(.15,.24,.27)+.56*pigment)*(.52+.51*grain+.79*focus);
      vec3 through=mix(deep*.24+pigment*.17,bed,transmittance);
      through+=pigment*(.05+.26*pow(sat(dot(-transmitted,key)*.5+.53),4.))*(.32+.68*grain);
      vec3 col=mix(through*(.29+1.24*lit),sky,.07+.9*fresnel);
      vec3 white=pearl()*(.56+.61*lit)*(.63+.52*grain);
      col=mix(col,white,sat(bubbles));
      col+=vec3(3.2,2.95,2.73)*glare*(1.-sat(bubbles));
      col*=mix(vec3(1.),sunColor,.83);
      vec3 lava=mix(deep*.24,tint*1.63,smoothstep(.22,.62,grain))*1.33;
      lava+=light*2.4*pow(sat(grain+bubbles*.58),5.);
      return mix(col,lava,hot);
    }
    vec3 facet(vec3 rip){
      vec3 n=cross(dFdx(vWorld),dFdy(vWorld));
      return normalize(n*inversesqrt(max(dot(n,n),1e-18))+rip+vec3(.00001));
    }
  `
  const edge=`
    float edge(float x,float y){float w=max(fwidth(x)*.68,.003);return 1.-smoothstep(y-w,y+w,x);}
  `
  // Keep geometry coefficients as literals when the driver folds them
  // into vertex math. Uniform arithmetic shifts the silhouettes at subpixel
  // scale and changes screen-space derivatives along the waterline.
  return function draw(label,{order,count:n,columns:xSeg,rows:ySeg},motion,paint,{defs='',solid=false,dimensions,geometry}:{
    defs?:string,solid?:boolean,dimensions?:Record<string,{value:number}>,geometry?:Record<string,number>
  }={}){
    const fixed=geometry?Object.entries<number>(geometry).map(([name,value])=>'#define '+name+' '+value.toFixed(3)+'\n').join(''):''
    const declaration=dimensions?'uniform float '+Object.keys(dimensions).join(',')+';':''
    const surface=/\b(?:material|suds|facet)\s*\(/.test(paint)
    const count=Math.max(1,Math.round(n))
    if(xSeg>16)xSeg=Math.max(9,Math.round(xSeg*lod))
    if(ySeg>16)ySeg=Math.max(8,Math.round(ySeg*lod))
    const geo=instancedGrid(xSeg,ySeg)
    // Advance per layer rather than per particle so retained droplets have
    // identical seeds when switching LOD. Rewound contact sets still match.
    const nextKey=Math.imul(stream.key^0x9e3779b9,2246822507)>>>0
    const [A,B]=particleSeeds(count,rand)
    stream.key=nextKey
    geo.setAttribute('variationA',new T.InstancedBufferAttribute(A,4))
    geo.setAttribute('variationB',new T.InstancedBufferAttribute(B,4))
    geo.instanceCount=count
    const mat=fxMaterial({
      name:'Hydro · '+label,uniforms,transparent:!solid,side:T.DoubleSide,
      depthWrite:solid,toneMapped:false,forceSinglePass:true,chunks:['sat'],
      vertex:header+fixed+declaration+defs+`
      attribute vec4 variationA,variationB;
      void main(){
        float a=variationA.x,b=variationA.y,c=variationA.z,d=variationA.w;
        float e=variationB.x,f=variationB.y,i=variationB.z,j=variationB.w;
        float t=seconds,u=position.x,v=position.y;
        vec2 q=position.xy*2.-1.;
        vec3 p=vec3(0.);
        uv0=q;flow=position.xy;
        pInfo=vec4(a,b,c,1.);
        vec2 size=vec2(0.);
        vec3 velocity=vec3(0.,1.,0.);
        ${motion}
        elongation=sat(1.-size.x/max(size.y,.0001));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 dir=(modelViewMatrix*vec4(velocity,0.)).xy;
        dir/=max(length(dir),.00001);
        mv.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(q*size)*length(modelViewMatrix[0].xyz);
        vWorld=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*mv;
      }`,
      fragment:header+declaration+(surface?shade:'')+(paint.includes('edge(')?edge:'')+`
      void main(){
        float t=seconds;
        vec2 q=uv0;
        float alpha=pInfo.w;
        vec3 col=pearl();
        ${paint}
        if(alpha<.002) discard;
        gl_FragColor=vec4(max(col,vec3(0.)),sat(alpha));
      }`
    })
    if(dimensions)bindDrawUniforms(mat,dimensions)
    const mesh=new T.Mesh(geo,mat)
    mesh.name='Hydro · '+label
    mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    if(recipe.splitParts&&label==='drifting flakes')instanceBands(mesh,'variationB','Fine snow','Large flakes')
  }
}
