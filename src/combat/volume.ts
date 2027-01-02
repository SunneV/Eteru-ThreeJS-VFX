import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {sampleCurlNoise3,sampleParticleCurve,seededSigned} from '../../vendor/nixie-fx.js'

const axis=new T.Vector3(0,0,1)
const envelope=[{x:0,y:0,slope:0},{x:.36,y:.32},{x:.74,y:.58},{x:.93,y:1},{x:1,y:.89,slope:0}]
export const chargeEnergy=phase=>sampleParticleCurve(envelope,phase)

// The particle simulation samples a common curl field at fixed locations,
// never advance a random generator by a frame-dependent number of steps.
const flow=[0,0,0]
export function eddy(point,t,seed,strength){
  if(strength<=0)return
  sampleCurlNoise3(point.x*.86,point.y*.86-t*1.35,point.z*.86,seed,flow)
  point.x+=flow[0]*strength
  point.y+=flow[1]*strength
  point.z+=flow[2]*strength
}
const vertex=`
 varying vec3 eye,entry;
 void main(){
   eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
   entry=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
// Keep shape evaluation separate from ray integration. Both stages use
// the same uniforms and compile into a single fragment program.
const volumeField=` float joinField(float a,float b,float k){
   float h=clamp(.5+.5*(b-a)/k,0.,1.);
   return mix(b,a,h)-k*h*(1.-h);
 }
 float field(vec3 p,float w){
   // Local Z follows the physical emission vector. Form zero is also the
   // molten seed at the center of the other shapes.
   float a=stamp*4.+variation;
   float d;
   if(form<.5){
     float q=1.-phase;
     d=length(p)-(.27+.2*phase);
     for(int i=0;i<3;i++){
       float phi=a+float(i)*2.0944;
       vec3 l=vec3(cos(phi),sin(phi),.54*sin(2.*phi+a))*(.29+q*.36);
       d=joinField(d,length(p-l)-(.135+.06*sin(phi+a)),.24);
     }
   }else if(form<1.5){
     float x=p.x;
     float f=max(0.,1.-1.21*x*x);
     float cut=p.z-.56+1.05*x*x;
     d=length(vec2(p.y*.82,cut))-.37*f;
     d=max(d,abs(x)-.93);
     d=joinField(d,length(p-vec3(0.,0.,.5))-.31,.14);
   }else if(form<2.5){
     float u=p.z*8.-stamp*15.;
     vec2 spin=vec2(cos(u),sin(u))*(.22+.1*sin(u*.4));
     d=length(p.xy)-.27-.057*cos(u+stamp);
     d=joinField(d,length(p.xy-spin)-.115,.15);
     d=joinField(d,length(p.xy+spin)-.115,.15);
   }else if(form<3.5){
     vec3 q=p;
     q.z-=.12*phase;
     float radius=length(q);
     d=abs(radius-(.29+.33*phase))-.19*(1.-phase*.82);
     d=joinField(d,radius-.42*(1.-phase),.22);
     d=joinField(d,length(vec2(length(p.xy)-.69,p.z))-.042,.12);
   }else{
     float tip=max(0.,1.-abs(p.z));
     d=length(p.xy)-.28*tip;
     d=joinField(d,length(p-vec3(0.,0.,-.18))-.28,.12);
   }
   return d+w;
 }`

const fragment=`
 varying vec3 eye,entry;
 uniform mat4 projectionMatrix,modelViewMatrix;
 uniform float stamp,opacity,form,phase,element,variation;
 uniform vec3 low,body,edge,core;
${volumeField}
 void main(){
   vec3 dir=normalize(entry-eye);
   vec3 side=(sign(dir)-entry)/(dir+vec3(.000001));
   float span=min(side.x,min(side.y,side.z));
   if(span<=0.)discard;
   const int N=VOLUME_STEPS;
   float stepSize=span/float(N);
   vec3 delta=dir*stepSize;
   vec3 p=entry+.5*delta;
   float clock=stamp*2.35+variation;
   vec3 acc=vec3(0.);
   float alpha=0.;
   float depth=-1.;
   for(int i=0;i<N;i++){
     vec3 q=p*6.+vec3(.21,-1.,-.7)*clock;
     float turbulence=dot(sin(q),cos(q.zxy+sin(q.yzx*1.9)))*.052;
     float thread=dot(sin(q*3.13),cos(q.yzx*2.75))*.034;
     float d=field(p,turbulence+thread);
     float hot=clamp(.42-d*2.18+turbulence*2.6,.0,1.);
     float mass=1.-smoothstep(-.06,.22,d);
     float filament=exp(-abs(d-.026)*44.);
     if(element>2.5&&element<3.5)hot=floor(hot*5.+.5)/5.;
     if(element>.5&&element<1.5)mass*=.32;
     float bound=max(abs(p.x),abs(p.y));
     if(form<1.5||form>2.5)bound=max(bound,abs(p.z));
     float feather=1.-smoothstep(.77,1.,bound);
     float a=feather*clamp(stepSize*(mass*2.35+filament*3.),0.,1.);
     if(a>.045&&depth<0.)depth=float(i);
     vec3 col=mix(low,body,smoothstep(.03,.61,hot));
     col=mix(col,edge,smoothstep(.52,.92,hot)*.92);
     col+=core*(filament*.76+pow(hot,6.)*.87);
     if(element>3.5&&element<4.5)col=mix(low,edge,filament*.89)+body*hot*.44;
     acc+=(1.-alpha)*a*col;
     alpha+=(1.-alpha)*a;
     if(alpha>.986)break;
     p+=delta;
   }
   if(alpha<.014)discard;
   vec4 clip=projectionMatrix*modelViewMatrix*vec4(entry+delta*(.5+max(0.,depth)),1.);
   gl_FragDepth=.5+.5*clip.z/clip.w;
   gl_FragColor=vec4(acc/max(.001,alpha),alpha*opacity);
 }`

// Small bounded boxes, not a full-screen ray pass. Translucent depths are
// tested against the first dense sample rather than the front of the box.
export function volume(group,colors,flavor,compact=false){
  const u={stamp:{value:0},opacity:{value:0},form:{value:0},phase:{value:0},element:{value:flavor},
    variation:{value:0},low:{value:colors[0]},body:{value:colors[1]},edge:{value:colors[2]},core:{value:colors[3]}}
  const mat=fxMaterial({vertex,fragment,defines:{VOLUME_STEPS:compact?13:24},uniforms:u,transparent:true,depthWrite:false})
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),mat)
  mesh.visible=false
  mesh.name='Energy volume'
  mesh.renderOrder=3
  group.add(mesh)
  const matrix=new T.Matrix4(),side=new T.Vector3(),normal=new T.Vector3()
  return (pos?,dir?,x?,y?,z?,t?,gain?,form?,phase?,seed?,across?)=>{
    mesh.visible=!!pos&&gain>.005&&Math.min(x,y,z)>.0005
    if(!mesh.visible)return
    mesh.position.copy(pos)
    if(across){
      normal.crossVectors(dir,across).normalize()
      side.crossVectors(normal,dir).normalize()
      mesh.quaternion.setFromRotationMatrix(matrix.makeBasis(side,normal,dir))
    }else mesh.quaternion.setFromUnitVectors(axis,dir)
    mesh.scale.set(x,y,z)
    u.stamp.value=t;u.opacity.value=gain;u.form.value=form;u.phase.value=phase
    u.variation.value=seededSigned(seed,315)*3.14
  }
}
