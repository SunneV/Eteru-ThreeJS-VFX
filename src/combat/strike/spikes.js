import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

// Splinters of light. A few long ones carry the silhouette, many thin ones
// fill it. They stand after two frames, tear off the hit and are eaten away.
export function createSpikes(group,slots,colors,compact){
  const blade=new T.PlaneGeometry(2,1,1,5).translate(0,.5,0)
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d'],
    vertex:slotChunk+`
      varying vec2 p;
      varying vec4 roll;
      varying float life,near,kind;
      void main(){
        int k=int(aSlot);
        float age=uPoint[k].w;
        vec4 r=dice(aSeed,uCast[k].y);
        kind=uCast[k].x;
        float late=r.w*.05*(1.+kind)+uCast[k].w*r.y*.75;
        float t=age-late,span=.34+.62*r.z;
        life=t/span;
        if(age<0.||t<0.||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=normalize(uAxis[k].xyz);
        vec3 s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),u=cross(s,f);
        float a=6.2832*r.x,big=pow(r.y,5.),tilt=r.z*2.-1.;
        // Through the body the splinters follow the blow. A shield throws
        // them flat along its face and back at whoever struck it.
        float along=kind<.5?mix(-.45,1.,r.w)*.9:kind<1.5?-.12-.75*r.w*r.w:mix(-.8,1.2,r.w);
        vec3 dir=normalize((s*cos(a)+u*(sin(a)+.22))*(.45+.75*r.z)+f*along);
        float reach=uAxis[k].w;
        float size=reach*(.2+.46*r.z*r.z+.7*big);
        float out1=size*(burst(t,34.)*.82+.18*burst(t,3.5));
        float out0=size*(.02+.7*pow(clamp(life*1.15,0.,1.),2.2));
        vec3 root=uPoint[k].xyz+uSweep[k]*tilt+dir*out0;
        vec3 tip=uPoint[k].xyz+uSweep[k]*tilt+dir*max(out1,out0+.02*size);
        tip.y-=1.2*t*t*size*.2;
        vec3 world=mix(root,tip,position.y);
        vec3 view=normalize(cameraPosition-world);
        vec3 across=normalize(cross(tip-root,view));
        float width=size*(.012+.034*big+.016*r.x)*(1.-.75*smoothstep(.2,1.,life));
        world+=across*position.x*width;
        p=vec2(position.x,position.y);
        roll=r;
        near=clamp(1.-out0/size,0.,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying vec4 roll;
      varying float life,near,kind;
      // A torn blade: broad behind the root, broken along both sides.
      float outline(float x){
        float y=p.y,side=x<0.?3.7:0.;
        float chip=noise(vec2(y*9.+roll.x*31.+side,roll.y*57.));
        float grain=noise(vec2(y*47.+side,roll.z*41.));
        float shape=pow(y+.02,.3)*pow(max(0.,1.-y),.72)*1.32;
        return shape*(.42+.6*chip*chip+.24*grain)-abs(x);
      }
      void main(){
        // The three colours part at the edge, as through a cut of glass.
        vec3 inside=vec3(outline(p.x-.07),outline(p.x),outline(p.x+.07));
        vec3 mask=smoothstep(vec3(0.),vec3(.06)+fwidth(inside.g)*1.5,inside);
        float any=max(mask.r,max(mask.g,mask.b));
        if(any<.01)discard;
        float grooves=noise(vec2(p.x*7.+roll.x*19.,p.y*2.3+roll.y*13.));
        float facet=pow(abs(sin(p.x*5.3+grooves*5.+p.y*3.*(roll.z-.5))),7.);
        float eaten=noise(vec2(p.x*2.6+roll.w*11.,p.y*9.+roll.x*23.))*.72+grooves*.28;
        float gone=smoothstep(.12,1.,life)*1.12;
        float left=smoothstep(gone-.03,gone+.05,eaten);
        float rim=(1.-smoothstep(gone+.02,gone+.17,eaten))*step(.13,life);
        if(left<.01)discard;
        float hot=exp(-life*4.2);
        float spine=exp(-abs(p.x)*9.)*(1.-p.y);
        vec3 col=mix(uEdge,uTip,smoothstep(.2,.95,p.y+.35*(roll.x-.5)));
        col=mix(col,uCore,clamp(hot*1.15-p.y*.75,0.,1.));
        float power=.16+.8*facet+.75*spine*near+1.15*hot*(1.-.6*p.y)+1.1*rim;
        vec3 light=col*power*mask*left;
        light+=uCore*(1.-smoothstep(0.,.16,inside.g))*mask.g*left*(.4+.4*hot);
        gl_FragColor=vec4(light,any*left*(.62+.3*hot));
      }`
  })
  const mesh=new T.Mesh(instanced(blade,compact?26:84),material)
  mesh.name='Splinters of light'
  mesh.frustumCulled=false
  mesh.renderOrder=7
  group.add(mesh)
  return mesh
}
