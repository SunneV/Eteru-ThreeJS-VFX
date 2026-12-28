import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,live,slotChunk} from './slots.js'

// The mass of a strike: one cloud that rolls out of the hit, over the ground
// and up. It is a body, not a glow. Its folds lie in the shadow of the folds
// above them, the blow lights it from inside and the sky from outside, and it
// tears into rags instead of fading. One march per strike, only in its box.
const f=x=>Number(x).toFixed(3)
const plain={span:1.16,tall:.84,rise:1,spread:1,roll:3.2,twist:0,freq:10.5,cool:2.7,sink:0,cover:1,late:.5,
  albedo:'vec3(.12,.105,.1)',glow:'mix(uBody*.8,mix(uEdge,uCore*1.3,smoothstep(.55,1.,h)),smoothstep(.1,.65,h))',power:2.6,lamp:5,seam:1}

export function createPlume(group,slots,colors,compact,nature){
  const n={...plain,...nature.plume}
  const vertex=slotChunk+`
    varying vec3 eye,exitPoint,middle,half1;
    varying float age,seed,share;
    varying vec2 lean;
    void main(){
      int k=int(aSlot);
      float t=uPoint[k].w-${f(nature.delay??0)},hold=uCast[k].w;
      if(t<=0.||t>=1.66+hold){gl_Position=vec4(2.,2.,2.,1.);return;}
      // As long as a beam feeds it the cloud stays open.
      age=min(t,.42)+.3*clamp(t-.42,0.,hold)+max(0.,t-.42-hold)*(1.24-.3*min(hold,1.24))/1.24;
      seed=uCast[k].y;share=uShare[k];
      float size=min(8.4,uAxis[k].w*${f(n.span)})*(uCast[k].x>.5&&uCast[k].x<1.5?.66:1.);
      half1=vec3(size,size*${f(n.tall)},size);
      vec3 base=uPoint[k].xyz;
      base.y=mix(base.y-half1.y*.45,0.,lowOf(base.y));
      middle=base+vec3(0.,half1.y,0.);
      lean=uAxis[k].xz;
      exitPoint=position;eye=(cameraPosition-middle)/half1;
      gl_Position=projectionMatrix*viewMatrix*vec4(middle+position*half1,1.);
    }`
  const field=`
      uniform mat4 projectionMatrix;
      uniform vec3 uShade,uBody,uEdge,uCore,uTip;
      varying vec3 eye,exitPoint,middle,half1;
      varying float age,seed,share;
      varying vec2 lean;
      float open,late,big;
      float gyre(vec3 q){return dot(sin(q),cos(q.zxy));}
      float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
      mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      // Below zero inside the cloud. q is in radii of the box, up from the floor.
      float cloud(vec3 q,float fine){
        q.xz-=lean*(.05*open+.07*q.y);
        float r=length(q.xz);
        ${n.twist?`q.xz=spin(${f(n.twist)}*(1.-exp(-age*3.))*exp(-r*1.3)+q.y*1.6)*q.xz;`:''}
        float out1=${f(n.spread)}*(.09+.38*open+.06*age)*(1.-${f(n.sink)}*late);
        vec2 ring=vec2(out1,.1+${f(n.rise)}*(.19*open+.23*age)),v=vec2(r,q.y)-ring;
        float l=length(v);
        // The ring rolls over itself, and its folds roll with it.
        v=spin(-${f(n.roll)}*(1.-exp(-age*2.2))*exp(-l*2.4))*v;
        float tube=.09+.15*open;
        float d=l-tube;
        d=join(d,length(vec2(r,(q.y-.1-${f(n.rise*.16)}*open)*.85))-(.12+.24*open)*(1.-.5*late),.2);
        d=join(d,length(vec2(r-out1*1.5,(q.y-.03)*1.7))-tube*.5,.13);
        // Far from the folds there is nothing to work out.
        if(d>.26)return d-.18;
        vec3 s=vec3(q.xz/max(r,.02)*(ring.x+v.x),ring.y+v.y).xzy*${f(n.freq)}*min(1.,.55+half1.x*.07)+vec3(seed,seed*.37,-seed*.61);
        s+=.7*sin(s.yzx*.83+age*1.7);
        big=abs(gyre(s));
        d-=.1*(big-.6)+.052*(abs(gyre(s*2.17+3.1))-.55);
        if(fine>.5)d-=.026*(abs(gyre(s*4.3+age))-.5);
        // It is eaten from its thin places inwards.
        return d+late*(.17+.13*gyre(s*.61+7.)+.09*gyre(s*1.57-age*2.));
      }`
  const enter=from=>`
        vec3 ray=normalize(exitPoint-eye);
        vec3 side=(exitPoint+sign(ray))/(ray+vec3(.000001));
        float span=min(length(exitPoint-eye),min(side.x,min(side.y,side.z)));
        if(span<=0.)discard;
        open=1.-exp(-age*6.8);late=smoothstep(${f(n.late)},1.64,age);
        const float tall=${f(n.tall)};
        vec3 way=ray*(span/float(STEPS)),p=exitPoint-ray*span+way*${from};`
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uShade:{value:colors.shade},uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.BackSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    defines:{STEPS:compact?13:28},fragmentChunks:['hash21_a'],
    vertex,
    fragment:`${field}
      void main(){
${enter('hash(gl_FragCoord.xy)')}
        float metres=length(way*vec3(1.,tall,1.)),heat=exp(-age*${f(n.cool)}),alpha=0.;
        // A small puff is thinner than a big cloud, not a small copy of it.
        float thin=clamp(6.2/half1.x,1.,2.4);
        vec3 color=vec3(0.),first=p;
        const vec3 key=vec3(-.38,.84,.39);
        for(int i=0;i<STEPS;i++){
          vec3 q=vec3(p.x,(p.y+1.)*tall,p.z);
          float edge=1.-smoothstep(.72,.98,length(vec3(p.x,max(0.,p.y+.12),p.z)));
          float ahead=1.;
          if(edge>0.){
            float d=cloud(q,1.);
            ahead=max(1.,d*.7/metres);
            float mass=(1.-smoothstep(-(.09+.1*late)*thin,.035*thin,d))*edge;
            if(mass>.004){
              float fold=big;
              vec3 inward=vec3(lean.x*.08,.1,lean.y*.08)-q;
              float far=length(inward);
              // What stands between here and the light, one step each way.
              float deep=max(0.,-cloud(q+inward/max(.05,far)*.09,0.)),above=max(0.,-cloud(q+key*.085,0.));
              float shade=exp(-deep*22.),sun=exp(-above*30.),crease=smoothstep(.0,.5,fold);
              float h=clamp(heat*(1.25-1.1*far)+heat*.35*exp(-fold*4.5),0.,1.);
              vec3 smoke=${n.albedo};
              vec3 lit=smoke*(vec3(.62,.72,.85)*sun+vec3(.1,.13,.18)*(.2+.8*min(1.,q.y*1.8)))*mix(.22,1.,crease);
              lit+=smoke*mix(uShade*.6+uBody*.5,uEdge,exp(-far*4.5))*((shade+.04)*heat*${f(n.lamp)}/(.07+4.4*far*far));
              // The seams between the folds look into the fire.
              lit+=(${n.glow})*h*h*(.35+exp(-fold*5.)*2.*${f(n.seam)})*${f(n.power)}*mix(.35,1.,shade);
              ${n.extra??''}
              // It never gets as bright as the blow itself.
              lit*=1.9/(1.9+max(lit.r,max(lit.g,lit.b)));
              float a=1.-exp(-mass*metres*${f(12.5*n.cover)}/(thin*thin));
              if(alpha<.06)first=p;
              color+=(1.-alpha)*a*lit;
              alpha+=(1.-alpha)*a;
              if(alpha>.985)break;
            }
          }
          // Empty air is crossed in long strides.
          p+=way*ahead;
          if(dot(exitPoint-p,ray)<0.)break;
        }
        if(alpha<.01)discard;
        vec4 clip=projectionMatrix*viewMatrix*vec4(middle+first*half1,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(color,alpha)*mix(1.,.72,step(share,.7))*(1.-.7*late*late);
      }`
  })
  // Mist and light have to know that a body stands here. It is told to them
  // last, when everything that flies through the cloud has been drawn.
  const solid=fxMaterial({
    uniforms:slots.uniforms,side:T.BackSide,colorWrite:false,transparent:true,
    defines:{STEPS:compact?9:18},vertex,
    fragment:`${field}
      void main(){
${enter('.5')}
        bool found=false;
        for(int i=0;i<STEPS;i++){
          vec3 q=vec3(p.x,(p.y+1.)*tall,p.z);
          float d=cloud(q,0.);
          if(d<-.05-.05*late&&length(vec3(p.x,max(0.,p.y+.12),p.z))<.84){found=true;break;}
          p+=way*max(1.,d*.7/length(way*vec3(1.,tall,1.)));
          if(dot(exitPoint-p,ray)<0.)break;
        }
        if(!found||late>.75||half1.x<3.6)discard;
        vec4 clip=projectionMatrix*viewMatrix*vec4(middle+p*half1,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(0.);
      }`
  })
  const box=instanced(new T.BoxGeometry(2,2,2),1,live,19),mesh=new T.Mesh(box,material),shape=new T.Mesh(box,solid)
  mesh.name='Rolling cloud'
  mesh.frustumCulled=false
  mesh.renderOrder=5
  shape.name='Body of the cloud'
  shape.frustumCulled=false
  shape.renderOrder=12
  mesh.add(shape)
  group.add(mesh)
  return mesh
}
