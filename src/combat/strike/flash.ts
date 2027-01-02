import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

// The first two frames of a strike: a torn star with a long flat streak, then
// a glow in the air that is gone before anybody sees that it was round.
const star=`
    vec3 look(vec2 p,float r,float a,float star,float fine){
      float rays=pow(star*.6+fine*.5,3.6)*3.,open=1.-exp(-age*55.),quick=exp(-age*22.);
      // The core has no round edge: it is torn along the same rays.
      float q=r*(1.75-1.25*star),core=exp(-q*q*(48.+420.*age))*quick*2.6;
      float torn=rays*exp(-r*(3.4+16.*age)/max(.2,open))*quick*1.5;
      float line=exp(-abs(p.y)*(95.+420.*age))*exp(-abs(p.x)*2.6)*exp(-age*13.)*2.1;
      float air=exp(-r*4.6)*exp(-age*7.)*.2;
      return uCore*(core+torn*.45)+uEdge*(torn+line)+uTip*(line*.55+air*.35)+uBody*air;
    }`

function solid(parent,slots,size){
  const mesh=new T.Mesh(instanced(new T.IcosahedronGeometry(1,4),1,undefined,6),fxMaterial({
    uniforms:slots.uniforms,
    vertex:slotChunk+`
      void main(){
        int k=int(aSlot);
        float age=uPoint[k].w,size=age<0.?0.:${size};
        vec3 way=uLine[k].xyz,along=way*dot(position,way);
        vec3 shape=along*uLine[k].w+(position-along)*pow(uLine[k].w,-1.5);
        // A cut is a slit with two points, not an egg.
        if(uLine[k].w>1.01)shape-=(position-along)*pow(uLine[k].w,-1.5)*dot(along,along);
        if(size<=.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec4 view=viewMatrix*vec4(uPoint[k].xyz+shape*size*uAxis[k].w*1.22,1.);
        gl_Position=projectionMatrix*view;
        // It stands in front of its own cloud, and so does its depth. Mist laid
        // over it from there would be grey spots on a hole.
        view.z=min(view.z*.35,view.z+uAxis[k].w*1.4);
        vec4 front=projectionMatrix*view;
        gl_Position.z=front.z/front.w*gl_Position.w;
      }`,
    fragment:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'
  }))
  mesh.name='Black sun'
  mesh.frustumCulled=false
  parent.add(mesh)
}

export function createFlash(group,slots,colors,nature){
  const n=nature.flash??{}
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,depthTest:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d'],
    vertex:slotChunk+`
      varying vec2 p;
      varying float age,seed,kind,share,lens;
      void main(){
        int k=int(aSlot);
        age=uPoint[k].w;seed=uCast[k].y;kind=uCast[k].x;share=uShare[k];
        if(age<0.||age>${(n.last??.62).toFixed(2)}){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Turn the picture along the cut or the flight as the camera sees it.
        vec2 axis=(viewMatrix*vec4(uLine[k].xyz,0.)).xy;
        float seen=length(axis),pull=1.+(uLine[k].w-1.)*min(1.,seen*1.3);
        axis=seen>.01?axis/seen:vec2(1.,0.);
        vec2 q=position.xy*pull;
        p=vec2(q.x/pull,q.y*pow(pull,1.5));
        lens=step(1.01,pull);
        vec4 view=viewMatrix*vec4(uPoint[k].xyz,1.);
        view.xy+=(axis*q.x+vec2(-axis.y,axis.x)*q.y)*uAxis[k].w*(kind<.5?1.25:kind<1.5?.78:.95);
        // In front of the body that was hit, or it would hide its own hit.
        view.z+=min(.9,-view.z*.2);
        gl_Position=projectionMatrix*view;
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying float age,seed,kind,share,lens;
      float black=0.;
      ${n.look??star}
      void main(){
        float r=length(p);
        if(r>1.)discard;
        // The very middle has no direction.
        float a=atan(p.y,p.x+(r<.0005?.001:0.));
        float star=noise(vec2(cos(a),sin(a))*7.+seed),fine=noise(vec2(cos(a),sin(a))*21.+seed*2.);
        vec3 light=look(p,r,a,star,fine)*(1.-r*r)*(1.-r*r)*share;
        // Where flashes lie on top of each other only their hearts stay white.
        float crowd=1.-share,bright=max(light.x,max(light.y,light.z));
        light*=(1.-.45*crowd)/(1.+crowd*bright*1.6);
        gl_FragColor=vec4(light,black);
      }`
  })
  const mesh=new T.Mesh(instanced(new T.PlaneGeometry(2,2),1,undefined,5),material)
  mesh.name='First flash'
  mesh.frustumCulled=false
  mesh.renderOrder=9
  group.add(mesh)
  if(n.body)solid(mesh,slots,n.body)
  return mesh
}
