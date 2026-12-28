import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

// The first two frames of a strike: a torn star with a long flat streak, then
// a glow in the air that is gone before anybody sees that it was round.
export function createFlash(group,slots,colors){
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    fragmentChunks:['hash21_a','noise2d'],
    vertex:slotChunk+`
      varying vec2 p;
      varying float age,seed,kind,share;
      void main(){
        int k=int(aSlot);
        age=uPoint[k].w;seed=uCast[k].y;kind=uCast[k].x;share=uShare[k];
        if(age<0.||age>.62){gl_Position=vec4(2.,2.,2.,1.);return;}
        p=position.xy;
        vec4 view=viewMatrix*vec4(uPoint[k].xyz,1.);
        view.xy+=position.xy*uAxis[k].w*1.25;
        // In front of the body that was hit, or it would hide its own hit.
        view.z+=min(.9,-view.z*.2);
        gl_Position=projectionMatrix*view;
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying float age,seed,kind,share;
      void main(){
        float r=length(p);
        if(r>1.)discard;
        float a=atan(p.y,p.x),far=1.-smoothstep(.55,1.,r);
        float star=noise(vec2(cos(a),sin(a))*7.+seed),fine=noise(vec2(cos(a),sin(a))*21.+seed*2.);
        float rays=pow(star*.6+fine*.5,3.6)*3.;
        float open=1.-exp(-age*55.),quick=exp(-age*22.),slow=exp(-age*7.);
        // The core has no round edge: it is torn along the same rays.
        float q=r*(1.75-1.25*star);
        float core=exp(-q*q*(48.+420.*age))*quick*2.6;
        float torn=rays*exp(-r*(3.4+16.*age)/max(.2,open))*quick*1.5;
        float line=exp(-abs(p.y)*(95.+420.*age))*exp(-abs(p.x)*2.6)*exp(-age*13.)*2.1;
        float air=exp(-r*4.6)*slow*.2;
        vec3 light=uCore*(core+torn*.45)+uEdge*(torn+line)+uTip*(line*.55+air*.35)+uBody*air;
        gl_FragColor=vec4(light*far*share,1.);
      }`
  })
  const mesh=new T.Mesh(instanced(new T.PlaneGeometry(2,2),1,undefined,5),material)
  mesh.name='First flash'
  mesh.frustumCulled=false
  mesh.renderOrder=9
  group.add(mesh)
  return mesh
}
