import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// Hot strands orbit on both sides of the actual doorway. The annular
// volume shares one draw and cannot cover the screen like a camera flare.
function braids(aperture,clock){
  const material=fxMaterial({
    uniforms:{clock},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertex:`
      uniform float clock;
      varying vec2 strand;
      varying float fuel;
      void main(){
        float id=float(gl_InstanceID),u=uv.x,v=uv.y*2.-1.;
        float seed=fract(id*.617983);
        float speed=.88+.48*seed;
        float a=id*2.39996+clock*speed+u*(1.71+seed*1.8);
        float theta=a*(4.+mod(id,3.))+id*1.94-clock*3.1;
        float wave=sin(theta),filament=sin(theta*2.1+clock*4.-u*8.);
        float taper=sin(u*3.14159265);
        float width=(.047+.017*filament)*taper*(.45+.73*seed);
        float r=.973+.052*wave+.105*seed+.019*filament+v*width;
        vec3 p=vec3(r*cos(a),r*sin(a),.02+.103*cos(theta)+.066*seed+.017*v);
        p.y+=.043*u*u*sin(a*3.+id+clock*2.);
        strand=vec2(u,v);
        fuel=.43+.21*filament+.2*wave+.21*seed;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragment:`
      varying vec2 strand;
      varying float fuel;
      void main(){
        float v=abs(strand.y);
        float thread=1.-smoothstep(.0,.32,v);
        float halo=1.-smoothstep(.05,1.,v);
        float flare=(.38*halo+.62*thread)*sin(strand.x*3.14159265);
        vec3 fire=mix(vec3(1.,.049,.005),vec3(2.6,.91,.19),thread*fuel);
        gl_FragColor=vec4(fire,flare*fuel);
      }`
  })
  material.forceSinglePass=true
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1,48,2),material,24)
  mesh.name='Meridian fire braids'
  mesh.frustumCulled=false
  mesh.renderOrder=5
  aperture.add(mesh)
  return mesh
}

// Sample the second camera in projective coordinates. Keep the centre
// undistorted at the seam where the Count crosses between render passes.
export function makeThreshold(texture){
  const world={value:texture},clock={value:0}
  const shader=fxMaterial({
    uniforms:{world,clock},transparent:false,depthWrite:true,
    vertex:`varying vec4 lens;
      varying vec2 coord;
      void main(){
        coord=position.xy;
        lens=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=lens;
      }`,
    fragment:`
      varying vec4 lens;
      varying vec2 coord;
      uniform sampler2D world;
      uniform float clock;
      void main(){
        vec2 uv=lens.xy/lens.w*.5+.5;
        float r=length(coord);
        if(r<.71){
          gl_FragColor=vec4(texture2D(world,uv).rgb,1.);
          return;
        }
        float a=atan(coord.y,coord.x);
        float flow=clock*2.8+3.*r;
        float eddy=.5*sin(7.*a-flow)+.32*sin(13.*a+flow*1.4)+.18*sin(39.*a-9.*r+flow);
        float curl=sin(21.*a+4.*eddy+17.*r-flow*2.4);
        float d=r+.029*eddy+.012*curl;
        float heat=smoothstep(.72,.96,r);
        float edge=smoothstep(.8,1.,d);
        vec2 warp=vec2(-coord.y,coord.x)*(.014*eddy+.009*curl)+coord*.007*sin(97.*d-flow);
        vec3 inside=texture2D(world,uv+heat*warp).rgb;
        float band=1.-smoothstep(.0,.042,abs(d-.974));
        vec3 ember=vec3(1.47,.115,.013)*(.78+.18*curl+.15*eddy);
        vec3 fire=ember*edge+vec3(2.3,.77,.13)*band*edge;
        gl_FragColor=vec4(inside*(1.-edge*.9)+fire,1.);
      }`
  })
  const mesh=new T.Mesh(new T.CircleGeometry(1,96),shader)
  mesh.name='Gate to the Sunken City'
  mesh.position.z=.036
  const strands=braids(mesh,clock)
  function update(radius,time,lod){
    mesh.scale.setScalar(radius)
    strands.count=12+6*lod
    clock.value=time
  }
  return {mesh,update,release(){world.value=null}}
}
