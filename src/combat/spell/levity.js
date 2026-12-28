import * as T from 'three'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {fxMaterial} from '../../core/material.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../core/matter/stone.js'
import {dealt,layer} from './table.js'

// Power that has not been let go yet already pulls at the ground. Loose stones
// tremble, come off the floor one after another and hang there. The moment the
// spell leaves they have their weight back, and the blast takes them along.
export function createLevity(group,tones,skin,{compact=false,count=44}={}){
  const uniforms={uFeet:{value:new T.Vector3()},uLamp:{value:new T.Vector3()},uRise:{value:new T.Vector4(0,-1,2,0)},uClock:{value:0}}
  const material=fxMaterial({
    uniforms:{...uniforms,...stoneTones(skin),uBody:tones.uBody,uEdge:tones.uEdge,uCore:tones.uCore},
    vertex:`
      attribute vec4 aSeed;
      uniform vec3 uFeet,uLamp;
      uniform vec4 uRise;
      uniform float uClock;
      varying vec3 face,toward,spot,at;
      varying float seed,big,heat;
      vec4 dice(vec4 s,float k){return fract(s*vec4(1.,1.7,2.3,3.1)+k*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
      mat3 turn(vec3 n,float a){
        float c=cos(a),s=sin(a);
        vec3 q=n*(1.-c);
        return mat3(q.x*n.x+c,q.x*n.y+s*n.z,q.x*n.z-s*n.y,q.y*n.x-s*n.z,q.y*n.y+c,q.y*n.z+s*n.x,q.z*n.x+s*n.y,q.z*n.y-s*n.x,q.z*n.z+c);
      }
      void main(){
        vec4 r=dice(aSeed,uRise.w),q=dice(aSeed.zwxy,uRise.w+5.);
        float wind=uRise.x,after=max(0.,uRise.y),start=.06+.56*r.z,up=smoothstep(start,start+.42,wind);
        float size=(.016+.03*q.x+.085*pow(q.y,5.))*smoothstep(start-.16,start-.06,wind)*(1.-smoothstep(.55,1.05,after+.3*q.z));
        if(size<=.0005){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Small ones go high, big ones hardly leave the floor.
        float high=up*(.25+(1.9-1.5*q.y)*(.25+.75*q.w)),bob=up*.05*sin(uClock*(1.7+q.x)+r.x*40.);
        float tremble=(1.-up)*.012*sin(uClock*61.+r.x*90.);
        float a=6.2832*r.x+(.5*up+1.3*wind*wind)*(.6+.8*q.z)+after*.6,far=uRise.z*(.36+.72*r.y)*(1.-.16*up)+(1.-exp(-after*4.5))*(.7+1.6*q.w);
        float y=(high+bob)+after*(1.1+1.8*q.z)-4.905*after*after;
        vec3 center=vec3(uFeet.x+cos(a)*far+tremble,${(floorY+.004).toFixed(4)}+max(size*.45,y),uFeet.z+sin(a)*far-tremble);
        mat3 spin=turn(normalize(r.xyz-.5),up*(1.+4.*q.x)+after*(4.+6.*q.y)*step(size,y)+r.y*6.+uClock*.5*up*(q.z-.5));
        vec3 cut=vec3(.75+.6*r.x,.7+.5*r.w,.7+.6*r.z);
        vec3 world=center+spin*(position*cut*size);
        face=normalize(spin*(normal/cut));at=position*cut;seed=fract(r.x*7.+r.y);big=size;spot=world;
        toward=uLamp-center;
        heat=wind*wind*exp(-after*3.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:stoneSurface+`
      uniform vec3 uBody,uEdge,uCore;
      varying vec3 face,toward,spot,at;
      varying float seed,big,heat;
      void main(){gl_FragColor=vec4(stoneLight(at,seed,spot,normalize(face),big,heat*.8,toward,heat*1.3,uBody,uEdge,uCore),1.);}`
  })
  const mesh=layer(group,'Stones that lose their weight',dealt(stoneGeometry(compact?1:2,31),compact?Math.ceil(count*.4):count,1,57),material,0)
  // wind: 0..1, after: seconds since the release (negative before it).
  function update(t,feet,lamp,wind,after,radius,seed){
    mesh.visible=wind>.02&&after<1.1
    if(!mesh.visible)return
    uniforms.uFeet.value.copy(feet)
    uniforms.uLamp.value.copy(lamp)
    uniforms.uRise.value.set(wind,after,radius,seed%97*.13)
    uniforms.uClock.value=t
  }
  return {mesh,update}
}
