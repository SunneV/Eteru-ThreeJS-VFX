import * as T from 'three'
import {classicHash21,classicNoise,classicMist} from '../../core/glsl/index.js'
import {fxMaterial} from '../../core/material.js';

export function createMagicDraw({root,cinematic,detail,u,base}){
  const shared=`
    varying vec2 uv0;
    varying vec3 vp, vn, ve;
    varying float vis;
    uniform vec3 c0,c1,c2;
    uniform float tm,mode,turb,variation,alpha;
    uniform vec2 wind;
  `;
  const functions=`
    ${classicHash21}
    ${classicNoise}
    ${classicMist}
    float ink(float v,float width){
      float a=max(fwidth(v)*.65,.0001);
      return 1.-smoothstep(max(.0,width-a),width+a,abs(v));
    }
    vec3 hue(float v){
      float k=mix(sat(v),floor(4.*sat(v)+.15)*.25,mode*mode);
      vec3 palette=mix(mix(c0,c1,smoothstep(.03,.54,k)),c2,smoothstep(.5,.96,k));
      if(mode<.1)palette=mix(palette,vec3(dot(palette,vec3(.2126,.7152,.0722))),.21);
      return palette;
    }
    const float tau=6.28318530718;
${cinematic?`
    // A rotated, ridged fractal for the erosion of luminous boundaries.
    float vapor(vec2 st){
      mat2 m=mat2(1.619,1.203,-1.203,1.619);
      float f=noise2d(st)*.49;
      st=m*st+11.47;
      f+=noise2d(st)*.266;
      ${detail?`st=m*st+14.712;
      f+=noise2d(st)*.14;
      st=m*st+15.327;
      f+=noise2d(st)*.069;
      return f+noise2d(m*st)*.035;`:'return f*1.14+.069;'}
    }
    float vein(vec2 p,float width){
      float d=abs(vapor(p)-.5);
      return exp(-d*width);
    }
    vec3 plasma(float heat){
      vec3 e=mix(c0*.33,c1,smoothstep(.07,.53,heat));
      e=mix(e,c2,smoothstep(.48,1.,heat));
      float spike=smoothstep(.87,1.14,heat);
      return mix(e,vec3(.98),spike*.38)*(.51+2.9*max(0.,heat-.48)+spike*1.14);
    }
`:''}
  `;
  function draw(geo,fragment,{parent=root,order=2,vertex='',attrs='',extra={}}={}) {
    const mat=fxMaterial({
      uniforms:{...base,alpha:u(1),...extra},transparent:true,side:T.DoubleSide,
      depthWrite:false,toneMapped:false,forceSinglePass:true,chunks:['sat','rot'],
      vertex:shared+attrs+`
      void main(){
        vis=1.;
        uv0=uv;
        vp=position;
        vn=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(vp,1.);
        #ifdef USE_INSTANCING
          mv=modelViewMatrix*instanceMatrix*vec4(vp,1.);
          vn=normalMatrix*mat3(instanceMatrix)*normal;
        #endif
        `+vertex+`
        ve=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
      fragment:shared+Object.keys(extra).map(name=>'uniform float '+name+';').join('')+functions+`
      void main(){
        vec2 p=uv0*2.-1.;
        float r=length(p);
        vec3 col=c1;
        float a=1.;
        `+fragment+`
        float opacity=sat(a*vis*alpha);
        if(opacity<.003) discard;
        gl_FragColor=vec4(col,opacity);
        #include <tonemapping_fragment>
      }`
    });
    const mesh=new T.Mesh(geo,mat);
    mesh.renderOrder=order;
    parent.add(mesh);
    return mesh;
  }
  return draw
}
