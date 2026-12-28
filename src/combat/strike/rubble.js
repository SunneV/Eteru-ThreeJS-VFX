import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../stone.js'
import {instanced,slotChunk} from './slots.js'

// Dark pieces in front of the light give a strike its scale. They fly on one
// ballistic path each, so a scrubbed timeline finds them where they belong.
export function createRubble(group,slots,colors,compact,nature,skin){
  const n=nature.rubble??{},f=x=>Number(x).toFixed(3)
  const stone=stoneGeometry(compact?1:3,23)
  const material=fxMaterial({
    uniforms:{...slots.uniforms,...stoneTones(skin),uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core}},
    vertex:slotChunk+`
      varying vec3 face,toward,spot,at;
      varying float heat,seed,big;
      mat3 turn(vec3 n,float a){
        float c=cos(a),s=sin(a);
        vec3 q=n*(1.-c);
        return mat3(q.x*n.x+c,q.x*n.y+s*n.z,q.x*n.z-s*n.y,q.y*n.x-s*n.z,q.y*n.y+c,q.y*n.z+s*n.x,q.z*n.x+s*n.y,q.z*n.y-s*n.x,q.z*n.z+c);
      }
      void main(){
        int k=int(aSlot);
        vec4 r=dice(aSeed,uCast[k].y+8.3);
        float age=uPoint[k].w-${f(nature.delay??0)}-.018*r.w-uCast[k].w*r.z*.5,reach=uAxis[k].w,kind=uCast[k].x;
        float gone=smoothstep(1.15,1.65,age+.35*r.x);
        if(age<0.||gone>=1.||(kind>.5&&kind<1.5&&r.x>.45)){gl_Position=vec4(2.,2.,2.,1.);return;}
        float a=6.2832*(aSeed.x+.31*r.y);
        vec3 f=normalize(vec3(uAxis[k].x,0.,uAxis[k].z)+vec3(.0001,0.,0.));
        vec3 dir=vec3(cos(a),0.,sin(a))+f*(kind>.5&&kind<1.5?-.45:.5);
        float speed=reach*(.35+1.3*r.y),rise=(2.2+reach*(.35+1.05*r.z*r.z))*${f(Math.sqrt((n.gravity??9.81)/9.81)*(n.gravity?1.25:1))};
        float y0=mix(uPoint[k].y,.08,lowOf(uPoint[k].y)),g=${f(n.gravity??9.81)},land=(rise+sqrt(rise*rise+2.*g*y0))/g;
        float air=min(age,land),slide=max(0.,age-land);
        // Drag slows a piece on its way out, never on its way down.
        float far=speed*(1.-exp(-1.7*air))/1.7+speed*.12*(1.-exp(-6.*slide));
        vec3 center=vec3(uPoint[k].x,0.,uPoint[k].z)+uSweep[k]*(r.x*2.-1.)*vec3(1.,0.,1.)+dir*(.1*reach*r.w+far);
        ${n.orbit?`{float w=3.1*(1.-exp(-1.5*air)),c=cos(w),d=sin(w);vec2 q=center.xz-uPoint[k].xz;center.xz=uPoint[k].xz+mat2(c,d,-d,c)*q*.8;}`:''}
        float hop=max(0.,rise*.22*slide-.5*g*slide*slide);
        float size=reach*(.006+.026*pow(r.w,3.))*(1.-gone);
        center.y=max(size*.5,y0+rise*air-.5*g*air*air+hop);
        mat3 spin=turn(normalize(r.xyz-.5),(air+.3*slide)*(4.+13.*r.x)+r.y*6.);
        // No two are alike: long ones, flat ones and lumps.
        vec3 cut=vec3(.75+.6*r.x,.7+.5*r.w,.7+.6*r.z);
        vec3 world=center+spin*(position*cut*size);
        face=normalize(spin*(normal/cut));at=position*cut;seed=fract(r.x*7.+r.y);big=size;
        toward=uPoint[k].xyz-center;
        spot=world;
        heat=exp(-age*2.6);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:stoneSurface+`
      uniform vec3 uBody,uEdge,uCore;
      varying vec3 face,toward,spot,at;
      varying float heat,seed,big;
      void main(){
        gl_FragColor=vec4(stoneLight(at,seed,spot,normalize(face),big,heat,toward,heat,uBody,uEdge,uCore),1.);
      }`
  })
  const mesh=new T.Mesh(instanced(stone,Math.round((n.count??90)*(compact?.3:1)),undefined,3),material)
  mesh.name='Flying rubble'
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}
