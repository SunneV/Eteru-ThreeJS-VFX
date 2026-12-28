import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../../../engine/soundstage.js'
import {dealt,layer,premultiplied} from '../table.js'
import {marks,pools,spans} from '../trace.js'
import {laneChunk} from './lanes.js'

// A beam lights a long lane of the floor and writes its element into it. The
// writing outlives the beam. uStart.w counts the seconds since it went out.
export function createBeamFloor(group,uniforms,tones,skin,count){
  const span=spans[skin]
  const material=fxMaterial({...premultiplied,uniforms:{...uniforms,...tones},fragmentChunks:['hash21_a','noise2d','fbm3'],
    polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
    vertex:laneChunk(count)+`
      uniform vec4 uStart[${count}];
      varying vec2 q;
      varying float age,high,seed,power,far,s1,front;
      void main(){
        int k=int(aSlot);
        vec4 a=uStart[k],b=uTo[k],m=uBeam[k];
        if(m.x<=0.){nowhere();return;}
        vec2 way=b.xz-a.xz;
        far=length(way);way/=max(.001,far);
        s1=mix(-1.6,far+2.2,position.y);
        q=vec2(position.x*2.7,s1);
        vec2 spot=a.xz+way*s1+vec2(-way.y,way.x)*q.x;
        high=mix(a.y,b.y,clamp(s1/max(.1,far),0.,1.));
        // It stays fresh as long as the beam burns above it.
        age=min(m.x,.13)+max(0.,a.w);seed=b.w*17.;power=m.z*(1.-m.y)*uFrom[k].w;front=uWide[k].x;
        gl_Position=projectionMatrix*viewMatrix*vec4(spot.x,${(floorY+.02).toFixed(4)},spot.y,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      uniform float uTime;
      varying vec2 q;
      varying float age,high,seed,power,far,s1,front;
      float n1(vec2 p){return noise(p*.7+4.3)-.5;}
      const float span=${span.toFixed(2)},reach=.95;
      void main(){
        float broad=smoothstep(-.6,1.8,front-s1),low=clamp(1.35-high*.5,0.,.85)*broad,dark=0.;
        vec3 light=vec3(0.);
        float inside=smoothstep(.3,1.6,s1)*(1.-smoothstep(far-.2,far+.5,s1));
        if(age<span&&inside>0.){${marks[skin]}
          float out1=(1.-smoothstep(.6,1.,age/span))*inside;
          light*=out1*.8;dark*=out1;
        }
        float grain=.5+fbm(q*2.7+seed),run=.65+.7*noise(vec2(s1*.5-uTime*9.,seed));
        float pool=mix(.12,1.,broad)*power/(high*high*.35+q.x*q.x*.9+.12)*(1.-smoothstep(far,far+2.2,s1))*smoothstep(-1.6,0.,s1);
        light+=(uBody*.8+uEdge*.25)*pool*grain*run*.36*${pools[skin].toFixed(2)};
        float hem=1.-smoothstep(1.7,2.7,abs(q.x));
        gl_FragColor=vec4(light*hem,clamp(dark,0.,1.)*hem);
        if(gl_FragColor.a<.003&&max(light.r,max(light.g,light.b))<.003)discard;
      }`})
  return layer(group,'Beam on the ground',dealt(new T.PlaneGeometry(2,1).translate(0,.5,0),1,count,33),material,2)
}
