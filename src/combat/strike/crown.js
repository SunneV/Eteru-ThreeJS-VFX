import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

// The air and the dust that a strike throws aside: feathers with torn tips
// that race over the ground, slow down and thin out from the root.
export function createCrown(group,slots,colors,compact,nature){
  const n=nature.crown,f=x=>Number(x).toFixed(3)
  const feather=new T.PlaneGeometry(2,1,2,6).translate(0,.5,0)
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uShade:{value:colors.shade},uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:slotChunk+`
      varying vec2 p;
      varying vec4 roll;
      varying float life,age,lift,share;
      void main(){
        int k=int(aSlot);
        vec4 r=dice(aSeed,uCast[k].y+${f(3.7+(n.shift??0))});
        share=uShare[k];
        float kind=uCast[k].x,wait=${f((nature.delay??0)+.012)}+.05*r.w+uCast[k].w*r.z*.6;
        age=uPoint[k].w-wait;
        float span=.75+.75*r.y;
        life=age/span;
        if(age<0.||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=normalize(vec3(uAxis[k].x,0.,uAxis[k].z)+vec3(.0001,0.,0.));
        vec3 s=vec3(-f.z,0.,f.x);
        // One half of the feathers runs along the ground, the other stands up.
        float a=6.2832*(r.x+.13*r.w),stand=step(.52,r.z);
        // A whirl turns each feather and bends it along its way.
        a+=${f(n.swirl??0)}*(burst(age,3.4)+.55*position.y);
        lift=mix(.03+.14*r.y,.5+.75*r.y,stand)*${f(n.rise)};
        vec3 flat3=f*cos(a)+s*sin(a);
        float ahead=dot(flat3,f)*(kind>.5&&kind<1.5?-.34:.3);
        vec3 dir=normalize(flat3+vec3(0.,lift,0.));
        float reach=uAxis[k].w*(.72+.5*r.y+ahead)*mix(1.,.62,stand);
        float r1=reach*(.76*burst(age,17.)+.24*burst(age,2.2))*(1.-${f(n.tide?.62:0)}*smoothstep(.28,1.1,age));
        float r0=reach*(${f(n.hollow??.08)}+${f(n.tide?.12:.62)}*pow(clamp(life,0.,1.),1.4));
        vec3 base=uPoint[k].xyz;
        base.y=mix(base.y,mix(.05,base.y*.55,stand),lowOf(base.y));
        base+=uSweep[k]*(r.w*2.-1.);
        vec3 world=base+dir*mix(r0,max(r1,r0+.05),position.y);
        // Tips curl up and over instead of ending in a straight line.
        world.y+=reach*.17*position.y*position.y*burst(age,5.)*(.4+r.w)+.35*age*stand;
        vec3 across=normalize(cross(dir,normalize(cameraPosition-world)));
        across=normalize(mix(vec3(-dir.z,0.,dir.x),across,.45+.5*stand));
        world+=across*position.x*reach*(.13+.15*r.w)*(.35+.9*position.y)*(.7+.5*life);
        world.y=max(.03,world.y);
        p=vec2(position.x,position.y);
        roll=r;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      uniform vec3 uShade,uBody,uEdge,uCore;
      varying vec2 p;
      varying vec4 roll;
      varying float life,age,lift,share;
      void main(){
        vec2 q=vec2(p.x*2.1+roll.x*37.,p.y*1.15-age*1.1+roll.y*19.);
        float bend=fbm(q*1.3);
        float streak=fbm(vec2(p.x*7.5+bend*2.4+roll.z*29.,p.y*1.7-age*1.6));
        float fine=noise(vec2(p.x*23.+bend*3.,p.y*4.5+roll.w*17.));
        float body=streak*.72+fine*.28;
        float side=1.-smoothstep(.25,1.,abs(p.x)+.35*(bend-.5));
        float tip=1.-smoothstep(.55+.35*body,.72+.35*body,p.y);
        float root=smoothstep(0.,.3,p.y);
        float gone=smoothstep(.1,1.,life);
        float mass=smoothstep(gone*.78+.16,gone*.78+.46,body+.12*p.y)*side*tip*root;
        if(mass<.008)discard;
        float hot=exp(-age*8.5);
        float edge=smoothstep(.35,.95,p.y)*smoothstep(.42,.75,body);
        vec3 dust=${n.dust??'mix(uShade*.35,mix(uBody,vec3(dot(uEdge,vec3(.33))),.55),.2+.75*edge)'};
        vec3 light=dust*(.42+.9*edge)*(1.-.45*life);
        light+=(uEdge*.8+uCore*.5*edge)*hot*share*(1.-.4*p.y);
        light+=uBody*exp(-age*3.4)*(1.-p.y)*.8;
        light+=mix(uBody,uEdge,edge)*edge*edge*${f(n.rim??0)}*exp(-age*2.);
        float alpha=min(1.,mass*(.34+.4*(1.-life))*(1.+.3*hot)*${f(n.cover??1)});
        gl_FragColor=vec4(light*mass*(.55+.45*(1.-life)),alpha);
      }`
  })
  const mesh=new T.Mesh(instanced(feather,Math.round((n.count??40)*(compact?.4:1)),undefined,2),material)
  mesh.name='Torn crown'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  group.add(mesh)
  return mesh
}
