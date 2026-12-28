import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {softDepth} from '../blend.js'
import {instanced,live,slotChunk} from './slots.js'

// The mass of a strike: one cloud that rolls out of the hit, over the ground
// and up. It is a body, not a glow. Its folds lie in the shadow of the folds
// above them, the blow lights it from inside and the sky from outside, and it
// tears into rags instead of fading. One march per strike, only in its box.
const f=x=>Number(x).toFixed(3)
const plain={span:1.36,tall:.84,rise:1,spread:1,puffs:7,throw:1,cap:.7,roll:3.2,twist:0,freq:10.5,cool:2.7,sink:0,cover:1.35,late:.56,body:.1,
  dark:'vec3(.012,.0105,.0115)',pale:'vec3(.05,.045,.045)',glow:'mix(uBody*.8,mix(uEdge,uCore*1.3,smoothstep(.55,1.,h)),smoothstep(.1,.65,h))',power:2.6,lamp:5,seam:1}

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
      float size=min(9.8,uAxis[k].w*${f(n.span)})*(uCast[k].x>.5&&uCast[k].x<1.5?.66:1.);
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
      float open,late,big,pit;
      float gyre(vec3 q){return dot(sin(q),cos(q.zxy));}
      float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
      mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      // Below zero inside the cloud. q is in radii of the box, up from the floor.
      float cloud(vec3 q,float fine){
        // It is drawn smaller than its box, so no billow is cut by a wall.
        q*=1.2;
        float wall=length(vec3(q.x,max(0.,q.y/${f(n.tall*1.2)}-.88)*1.2,q.z))/1.2;
        q.xz-=lean*(.05*open+.07*q.y);
        vec3 q0=q;
        float r=length(q.xz);
        ${n.twist?`q.xz=spin(${f(n.twist)}*(1.-exp(-age*3.))*exp(-r*1.3)+q.y*1.6)*q.xz;`:''}
        float out1=${f(n.spread)}*(.09+.38*open+.06*age)*(1.-${f(n.sink)}*late);
        vec2 ring=vec2(out1,.1+${f(n.rise)}*(.19*open+.23*age)),v=vec2(r,q.y)-ring;
        float l=length(v);
        // The ring rolls over itself, and its folds roll with it.
        v=spin(-${f(n.roll)}*(1.-exp(-age*2.2))*exp(-l*2.4))*v;
        float tube=.09+.15*open;
        float d=l-tube;
        // The cap stands on its own column and carries the light under it.
        d=join(d,length(vec2(r,(q.y-.1-${f(n.rise)}*(.16*open+${f(n.cap)}*(.17*open+.16*age)))*.92))-(.12+(.24+${f(n.cap*.07)})*open)*(1.-.5*late),.2);
        d=join(d,length(vec2(r,max(0.,q.y-.3*open)))-(.1+.12*open)*(1.-.6*late),.16);
        d=join(d,length(vec2(r-out1*1.5,(q.y-.03)*1.7))-tube*.5,.13);
        // Single billows are thrown out of the ring, each as far as it likes.
        float part=6.2832/${f(n.puffs)},turn=atan(q0.z,q0.x)+seed,k=floor(turn/part+.5),own=mod(k+${f(n.puffs*2)},${f(n.puffs)});
        float r1=hash(vec2(own,seed)),r2=hash(vec2(own+9.7,seed*1.7)),side=turn-k*part;
        float go=(1.-exp(-age*(3.2+4.*r2)))*${f(n.throw)}*(1.-${f(n.sink)}*late);
        vec3 puff=vec3(length(q0.xz)*vec2(cos(side),sin(side)),q0.y)-vec3((.16+(.34+.22*r1)*go)*${f(n.spread)},0.,.06+(.12+.42*r2*r2)*go*${f(n.rise)}*1.15);
        d=join(d,length(puff)-(.05+(.1+.09*r1)*go)*(1.-.35*late),.1);
        // The cloud ends before its box does, and it ends in folds.
        float shut=smoothstep(.66,1.,wall);
        d+=.95*shut*shut;
        // It rolls over the floor on round billows and is not cut off by it.
        d+=.13*exp(-q0.y*13.)*smoothstep(.16,.5,length(q0.xz));
        // Far from the folds there is nothing to work out.
        if(d>.26)return (d-.18)*.83;
        vec3 s=vec3(q.xz/max(r,.02)*(ring.x+v.x),ring.y+v.y).xzy*${f(n.freq)}*min(1.,.55+half1.x*.06)+vec3(seed,seed*.37,-seed*.61);
        s+=.7*sin(s.yzx*.83+age*1.7);
        big=abs(gyre(s));
        pit=abs(gyre(s*2.17+3.1));
        d-=.1*(big-.6)+.052*(pit-.55);
        if(fine>.5)d-=.026*(abs(gyre(s*4.3+age))-.5);
        // It is eaten from its thin places inwards.
        return (d+late*(.17+.13*gyre(s*.61+7.)+.09*gyre(s*1.57-age*2.)))*.83;
      }`
  const enter=from=>`
        vec3 ray=normalize(exitPoint-eye);
        vec3 side=(exitPoint+sign(ray))/(ray+vec3(.000001));
        float span=min(length(exitPoint-eye),min(side.x,min(side.y,side.z)));
        if(span<=0.)discard;
        open=1.-exp(-age*6.8);late=smoothstep(${f(n.late)},1.64,age);
        const float tall=${f(n.tall)};
        vec3 p=exitPoint-ray*(span-.03*${from});`
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uShade:{value:colors.shade},uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.BackSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    defines:{STEPS:compact?18:34},fragmentChunks:['hash21_a'],
    vertex,
    fragment:`${field}
      void main(){
${enter('hash(gl_FragCoord.xy)')}
        // Smoke comes out dark and catches the fire a moment later. In the first
        // frames the flash is the only white thing, and close blows share it.
        float heat=exp(-age*${f(n.cool)})*mix(.22,1.,smoothstep(.03,.24,age))*mix(.45,1.,share),alpha=0.,unit=length(ray*vec3(1.,tall,1.));
        // A small puff is thinner than a big cloud, not a small copy of it.
        float thin=clamp(6.2/half1.x,1.,2.4);
        vec3 color=vec3(0.),first=p;
        const vec3 key=normalize(vec3(-.38,.84,.39));
        for(int i=0;i<STEPS;i++){
          vec3 q=vec3(p.x,(p.y+1.)*tall,p.z);
          float d=dot(p.xz,p.xz)<1.?cloud(q,1.):.05,fold=big,small=pit;
          float mass=1.-smoothstep(-(.034+.12*late)*thin,(.016+.05*late)*thin,d),pace=max(.026,d>0.?d*.72:-d*.35);
          if(mass>.004){
            vec3 inward=vec3(lean.x*.08,.1,lean.y*.08)-q;
            float far=length(inward);
            // The slope of each billow towards the sky, and what stands above it.
            float slope=clamp((cloud(q+key*.022,1.)-d)/.022,-1.,1.),above=max(0.,-cloud(q+key*.11,0.));
            float sun=max(0.,.25+.75*slope)*exp(-above*16.),crease=smoothstep(.02,.5,fold)*(.35+.65*smoothstep(0.,.42,small));
            float h=clamp(heat*(1.3-1.75*far)+heat*.42*exp(-fold*4.5),0.,1.);
            // Black where the light does not reach, and the folds keep it out.
            vec3 smoke=mix(${n.dark},${n.pale},crease*(.35+.65*sun));
            vec3 lit=smoke*(vec3(.66,.74,.85)*(.16+2.1*sun)+vec3(.1,.13,.18)*(.2+.8*min(1.,q.y*1.8)))*mix(.2,1.15,crease);
            lit+=(smoke+.005)*mix(uShade*.6+uBody*.5,uEdge,exp(-far*4.5))*((1.-.7*sun)*heat*${f(n.lamp)}/(.07+4.4*far*far));
            // The seams between the folds look into the fire.
            lit+=(${n.glow})*h*h*(${f(n.body)}+.9*exp(-far*far*22.)+exp(-fold*6.5)*2.2*${f(n.seam)})*${f(n.power)}*(1.-.6*sun);
            ${n.extra??''}
            // It never gets as bright as the blow itself.
            lit*=1.9/(1.9+max(lit.r,max(lit.g,lit.b)));
            float a=1.-exp(-mass*pace*${f(24*n.cover)}/(thin*thin));
            if(alpha<.06)first=p;
            color+=(1.-alpha)*a*lit;
            alpha+=(1.-alpha)*a;
            if(alpha>.985)break;
          }
          // Empty air is crossed in long strides, the skin in short ones.
          p+=ray*(pace/unit);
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
    defines:{STEPS:compact?10:18},fragmentChunks:['hash21_a'],vertex,
    fragment:`${field}${softDepth}
      void main(){
${enter('.5')}
        // As much of it as the eye sees, so the mist fades in where it thins out.
        float unit=length(ray*vec3(1.,tall,1.)),thin=clamp(6.2/half1.x,1.,2.4),alpha=0.;
        vec3 first=p;
        for(int i=0;i<STEPS;i++){
          float d=cloud(vec3(p.x,(p.y+1.)*tall,p.z),0.),pace=max(.045,d>0.?d*.8:-d*.5);
          float mass=1.-smoothstep(-(.034+.12*late)*thin,(.016+.05*late)*thin,d);
          if(alpha<.12)first=p;
          alpha+=(1.-alpha)*(1.-exp(-mass*pace*${f(24*n.cover)}/(thin*thin)));
          if(alpha>.97)break;
          p+=ray*(pace/unit);
          if(dot(exitPoint-p,ray)<0.)break;
        }
        float cover=alpha*(1.-.7*late*late)*smoothstep(2.,3.6,half1.x);
        if(cover<.02)discard;
        vec3 to=middle+first*half1-cameraPosition;
        float at=length(to);
        gl_FragDepth=softDepth(to/at,at,cover);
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
