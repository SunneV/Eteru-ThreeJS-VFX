import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {crackPaths} from '../wardFracture.js'
import {heatGLSL} from './glsl.js'

// The web of cracks in a glass dome. A crack is a wall seen from the side: it
// flashes in one place, is dark in the next and grows from the blow outward.
export function createCracks(tracker,uniforms,hits,field){
  const {vertices,states,chips,flights}=crackPaths(hits,field)
  const web=new T.BufferGeometry()
  web.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  web.setAttribute('growth',new T.Float32BufferAttribute(states,2))
  const blend={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
  tracker.mesh('Glass fracture branches',web,fxMaterial({
    uniforms,...blend,fragmentChunks:['hash21_a','noise2d'],
    vertex:`
      attribute vec2 growth;
      varying vec2 mark;
      varying vec3 local,toEye;
      void main(){
        mark=growth;local=position;
        vec4 world=modelMatrix*vec4(position,1.);
        toEye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:`
      varying vec2 mark;
      varying vec3 local,toEye;
      uniform vec3 deep,body,pale,hole;
      uniform float clock,rise,after,strain,life;
      ${heatGLSL}
      void main(){
        float age=clock-mark.x;
        if(age<0.||local.y<0.)discard;
        // The falling pieces take their cracks with them.
        if(after>0.)if(after>.05+distance(local,hole)/length(local)*.17*min(1.6,life)*.75)discard;
        float n=noise(vec2(local.x+local.z*1.7,local.y+local.z)*5.),fine=noise(vec2(local.z-local.x,local.y)*23.);
        // Off the middle and never the same width: the wall leans.
        float x=mark.y+.5*(n-.5),wide=.10+.34*n*n;
        float lip=1.-smoothstep(wide*.5,wide+.10,abs(x)),shade=1.-smoothstep(wide,wide+.45,abs(x-.25));
        float glint=pow(max(0.,sin(dot(normalize(toEye),vec3(9.,13.,7.))+n*9.)),6.);
        float heat=exp(-age*5.)*1.1+strain*.7;
        vec3 light=heated(heat+.12,deep,body,pale)*lip*(.25+1.5*heat+.35*fine)+pale*lip*glint*.75;
        gl_FragColor=vec4(light,lip*(.30+.4*min(1.,heat+glint))+shade*.22)*rise;
      }`
  }),6)
  const chip=new T.TetrahedronGeometry(1),geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',chip.attributes.position)
  geometry.setAttribute('normal',chip.attributes.normal)
  geometry.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(chips),3))
  geometry.setAttribute('launch',new T.InstancedBufferAttribute(new Float32Array(flights),3))
  geometry.instanceCount=chips.length/3
  tracker.mesh('Glass chips',geometry,fxMaterial({
    uniforms,...blend,
    vertex:`
      attribute vec3 anchor,launch;
      uniform float clock,ground;
      varying vec3 face,toEye;
      varying float left;
      void main(){
        float t=clock-launch.x;
        left=t<0.||t>.95?0.:1.-smoothstep(.6,.95,t);
        if(left<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float a=launch.y*6.28+t*(9.+launch.z*21.),c=cos(a),s=sin(a);
        mat3 spin=mat3(c,s,0.,-s,c,0.,0.,0.,1.);
        vec3 q=spin*(position*vec3(.02,.05+.07*launch.y,.012));
        vec3 at=anchor+normalize(anchor)*t*(.5+2.2*launch.z)+vec3(0.,t*(1.4*launch.y-4.9*t),0.);
        vec4 world=modelMatrix*vec4(at+q,1.);
        world.y=max(ground+.01,world.y);
        face=spin*normal;toEye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:`
      uniform vec3 deep,body,pale;
      uniform float rise;
      varying vec3 face,toEye;
      varying float left;
      void main(){
        float facing=abs(dot(normalize(face),normalize(toEye)));
        vec3 light=mix(deep,body,.4)*.5+pale*(pow(facing,14.)*1.6+.25*pow(1.-facing,3.));
        gl_FragColor=vec4(light,.75)*left*rise;
      }`
  }),7)
}
