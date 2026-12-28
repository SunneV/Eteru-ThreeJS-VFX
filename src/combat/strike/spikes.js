import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

const splinter=/* glsl */`
      // A torn blade: broad behind the root, broken along both sides.
      float outline(float x){
        float y=p.y,side=x<0.?3.7:0.;
        float chip=noise(vec2(y*9.+roll.x*31.+side,roll.y*57.));
        float grain=noise(vec2(y*47.+side,roll.z*41.));
        float shape=pow(y+.02,.3)*pow(max(0.,1.-y),.72)*1.32;
        return shape*(.42+.6*chip*chip+.24*grain)-abs(x);
      }
      vec4 paint(vec3 mask,float inside,float eaten,float hot){
        float grooves=noise(vec2(p.x*7.+roll.x*19.,p.y*2.3+roll.y*13.));
        float facet=pow(abs(sin(p.x*5.3+grooves*5.+p.y*3.*(roll.z-.5))),7.);
        float gone=smoothstep(.12,1.,life)*1.12,left=smoothstep(gone-.03,gone+.05,eaten);
        float rim=(1.-smoothstep(gone+.02,gone+.17,eaten))*step(.13,life);
        float spine=exp(-abs(p.x)*9.)*(1.-p.y);
        vec3 col=mix(uEdge,uTip,smoothstep(.2,.95,p.y+.35*(roll.x-.5)));
        col=mix(col,uCore,clamp(hot*1.15-p.y*.75,0.,1.));
        float power=.16+.8*facet+.75*spine*near+1.15*hot*(1.-.6*p.y)+1.1*rim;
        vec3 light=(col*power*mask+uCore*(1.-smoothstep(0.,.16,inside))*mask.g*(.4+.4*hot))*left;
        return vec4(light,max(mask.r,max(mask.g,mask.b))*left*(.62+.3*hot));
      }`

// What flies out of a hit. A few long pieces carry the silhouette, many thin
// ones fill it. The element decides what they are and how they move.
export function createSpikes(group,slots,colors,compact,nature,form){
  const n=nature.spikes,delay=(nature.delay??0).toFixed(3)
  const blade=new T.PlaneGeometry(2,1,1,compact?Math.min(8,n.segments??6):n.segments??6).translate(0,.5,0)
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d'],
    vertex:slotChunk+`
      varying vec2 p;
      varying vec4 roll;
      varying float life,near,early,share;
      vec3 g_point,g_dir,g_front,g_side,g_up;
      vec4 g_dice;
      float g_size,g_t,g_life,g_reach,g_seed,g_kind,g_share;
      ${n.aim??'void aim(inout vec3 dir,inout float size,inout vec3 from){}'}
      ${n.place}
      void main(){
        int k=int(aSlot);
        float age=uPoint[k].w;
        vec4 r=dice(aSeed,uCast[k].y);
        float kind=uCast[k].x;
        g_kind=kind;g_share=uShare[k];g_dice=r;g_seed=uCast[k].y;g_reach=uAxis[k].w;
        g_t=age-r.w*.05*(1.+kind)-uCast[k].w*r.y*.75-${delay};
        float span=${n.last??'(.34+.62*r.z)'};
        if(age<0.||g_t<-${delay}||g_t>span){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=normalize(uAxis[k].xyz);
        vec3 s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),u=cross(s,f);
        g_front=f;g_side=s;g_up=u;
        float a=6.2832*r.x,big=pow(r.y,5.),tilt=r.z*2.-1.;
        // Through the body the pieces follow the blow. A shield throws them
        // flat along its face and back at whoever struck it.
        float along=kind<.5?mix(-.45,1.,r.w)*${(.9*form.cone).toFixed(3)}:kind<1.5?-.12-.75*r.w*r.w:mix(-.8,1.2,r.w);
        vec3 dir=normalize((s*cos(a)+u*(sin(a)+.22))*(.45+.75*r.z)+f*along);
${form.flat?`        {vec3 off=cross(uLine[k].xyz,f);dir=normalize(dir-off*dot(dir,off)*${form.flat.toFixed(2)}+.0001);}\n`:''}        float size=g_reach*(.2+.46*r.z*r.z+.7*big);
        vec3 from=uPoint[k].xyz+uSweep[k]*tilt;
        g_point=from;
        aim(dir,size,from);
        // Whatever the element aims at, nothing flies through a shield.
        if(kind>.5&&kind<1.5){
          float into=dot(dir,f);
          dir=normalize(dir-f*(into+.22+.6*abs(into)));
          size*=.62;
        }
        if(g_t<-${delay}){gl_Position=vec4(2.,2.,2.,1.);return;}
        g_point=from;g_dir=dir;g_size=size;
        early=step(g_t,0.);
        life=clamp(g_t/span,0.,1.);
        g_life=life;
        vec3 world=place(position.y),way=place(position.y+.04)-place(position.y-.04);
        vec3 across=normalize(cross(way+vec3(0.,.00001,0.),normalize(cameraPosition-world)));
        float width=${n.girth??'size*(.012+.034*big+.016*r.x)*(1.-.75*smoothstep(.2,1.,life))'};
        world+=across*position.x*width;
        p=vec2(position.x,position.y);
        roll=r;
        near=1.-.7*life;
        share=uShare[k];
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uBody,uEdge,uCore,uTip;
      varying vec2 p;
      varying vec4 roll;
      varying float life,near,early,share;
      ${n.fragment??splinter}
      void main(){
        // The three colours part at the edge, as through a cut of glass.
        vec3 inside=vec3(outline(p.x-.07),outline(p.x),outline(p.x+.07));
        vec3 mask=smoothstep(vec3(0.),vec3(.06)+fwidth(inside.g)*1.5,inside);
        if(max(mask.r,max(mask.g,mask.b))<.01)discard;
        float eaten=noise(vec2(p.x*2.6+roll.w*11.,p.y*9.+roll.x*23.))*.72+.28*noise(vec2(p.x*7.+roll.x*19.,p.y*2.3+roll.y*13.));
        gl_FragColor=paint(mask,inside.g,eaten,exp(-life*4.2));
        gl_FragColor.rgb*=.06+.94*share;
        if(gl_FragColor.a<.004)discard;
      }`
  })
  const mesh=new T.Mesh(instanced(blade,compact?Math.ceil(n.count*.34):n.count),material)
  mesh.name='Splinters'
  mesh.frustumCulled=false
  mesh.renderOrder=7
  group.add(mesh)
  return mesh
}
