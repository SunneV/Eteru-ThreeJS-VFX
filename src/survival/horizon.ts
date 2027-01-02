import * as T from 'three'
import {hash21_a} from '../core/glsl/hash.js'
import {fog} from '../core/glsl/noise.js'
import {fxMaterial} from '../core/material.js'

// A low angled shot sees beyond the outer meadow clip. Match the fog at
// its horizon, then reveal layered ridges and backlit clouds as the gate opens.
export function createHorizon(group,moonlit=false){
  const u={clock:{value:0},strength:{value:0},roar:{value:0}}
  const shader=fxMaterial({
    uniforms:u,depthWrite:false,side:T.BackSide,
    vertex:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragment:`
      #define MOONLIT ${moonlit?1:0}
      varying vec3 ray;
      uniform float clock,strength,roar;
      ${hash21_a}
      ${fog}
      float layers(vec2 p){
        mat2 r=mat2(1.7,-1.23,1.23,1.7);
        float a=.56*fog(p);
        p=r*p;
        a+=.26*fog(p+clock*.065);
        p=r*p;
        a+=.12*fog(p);
        return a+.06*fog(r*p);
      }
      void main(){
        vec3 d=normalize(ray);
        float y=d.y;
        // Walk a closed curve through the noise. The reverse angle sees
        // both sides of the longitude seam in a single shot.
        vec2 circle=vec2(d.x,-d.z)/max(.001,length(d.xz));
        vec2 v=vec2(1.7*circle.x+.46*(1.-circle.y),y*4.4+1.23*(1.-circle.y));
        float sky=layers(v+vec2(clock*.05,-clock*.14));
        float w=layers(1.85*v+vec2(-.11*clock,sky));
        float silver=1.-smoothstep(.0,.105,abs(sky+.6*w-.91));
        float dusk=1.-smoothstep(.03,.61,y);
        vec3 mist=vec3(.018,.036,.056);
        #if MOONLIT
        vec3 high=mix(vec3(.006,.011,.036),vec3(.021,.055,.14),w);
        vec3 low=mix(vec3(.025,.046,.09),vec3(.19,.42,.49),w*w);
        vec3 c=mix(high,low,dusk*dusk);
        c+=vec3(.07,.135,.17)*silver*w;
        vec2 stars=vec2(1476.*(atan(d.x,-d.z)/6.2831853+.5),285.*y);
        float light=hash(floor(stars));
        vec2 delta=fract(stars)-.5;
        c+=step(.985,light)*exp(-56.*dot(delta,delta))*(1.-w)*smoothstep(.087,.38,y);
        float moon=length(d-normalize(vec3(.35,.241,-1.)));
        c+=vec3(.33,.56,.63)*exp(-12.*moon);
        c+=vec3(.97,1.49,1.7)*(1.-smoothstep(.057,.061,moon))*(1.-.91*w);
        vec3 ridgeTone=vec3(.023,.055,.089);
        #else
        vec3 high=mix(vec3(.006,.009,.037),vec3(.096,.028,.125),w);
        vec3 low=mix(vec3(.037,.012,.056),vec3(.75,.086,.029),w*w);
        vec3 c=mix(high,low,dusk*dusk);
        c+=vec3(.17,.042,.016)*dusk*(.7+roar)*silver*w;
        vec3 ridgeTone=vec3(.064,.021,.063);
        #endif
        for(int i=0;i<2;i++){
          float id=float(i);
          float ridge=layers(7.*circle+vec2(9.,11.)*id)*(.23-.08*id);
          ridge+=.018*fog(292.*circle+31.*id)-.041;
          c=mix(c,mix(ridgeTone,vec3(.012,.017,.041),id),
            1.-smoothstep(ridge-.002,ridge+.003,y));
        }
        c=mix(mist,c,smoothstep(-.02,.089,y));
        gl_FragColor=vec4(mix(mist,c,strength),1.);
      }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(102,32,14),shader)
  sky.name=moonlit?'Graveyard moon':'Crimson horizon'
  sky.frustumCulled=false
  sky.renderOrder=10
  group.add(sky)
  return {sky,u}
}
