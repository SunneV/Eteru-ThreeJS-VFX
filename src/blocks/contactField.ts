import {makeBlockMaterial,smoothstep} from './shared.js'

// Ray march only the bounding box of the moving contact in the source's frame.
// The local X axis is the line of attack. Collapse the two lobes into a sheet,
// then peel the outer rim apart. No screen-space textures or feedback buffers.
export function contactField(ctx,tracker,parent,{left,right,steam=false}){
  const T=ctx.T
  const uniforms={
    uLeft:left,uRight:right,uProgress:{value:0},uClock:{value:0},
    uOpacity:{value:0},uSteam:{value:Number(steam)}
  }
  const material=makeBlockMaterial(ctx,{
    uniforms,side:T.FrontSide,blending:T.NormalBlending,
    vertex:`
      varying vec3 vEntry,vEye;
      void main(){
        vEntry=position;
        vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      varying vec3 vEntry,vEye;
      uniform mat4 modelViewMatrix,projectionMatrix;
      uniform vec3 uLeft,uRight;
      uniform float uClock,uProgress,uOpacity,uSteam;
      float unite(float a,float b,float k){
        float h=clamp(.5+.5*(b-a)/k,0.,1.);
        return mix(b,a,h)-k*h*(1.-h);
      }
      float field(vec3 p){
        float phase=uProgress;
        float lock=smoothstep(.04,.44,phase);
        float vent=smoothstep(.54,.97,phase);
        float ripple=dot(sin(5.3*p.yzx+uClock*vec3(3.,-4.,2.)),cos(4.4*p+uClock*2.7));
        vec3 q=p;
        q.x+=ripple*(.035+.035*lock);
        float shift=1.02-.84*lock;
        vec3 d=vec3(shift,.11*sin(uClock*6.),0.);
        float r=.29+.35*smoothstep(.0,.32,phase)-vent*.41;
        vec3 k=vec3(.76+.87*lock,1.,1.);
        float lobes=unite(length(k*(q+d))-r,length(k*(q-d))-r,.39);
        float roll=length(q.yz);
        float radius=.17+lock*(.57+.065*ripple)+.52*vent;
        float rim=length(vec2(q.x*1.35,roll-radius))-(.12+.11*lock-.16*vent);
        float sheet=length(q*vec3(2.4,1.,1.))-(.13+.69*lock-.9*vent);
        float skin=unite(unite(lobes*.66,sheet*.42,.16),rim*.73,.13);
        return skin+.026*ripple+.016*sin(19.*roll-uClock*10.)+.045*vent;
      }
      void main(){
        vec3 ray=normalize(vEntry-vEye);
        vec3 p=vEntry;
        float mist=0.,d=1.;
        for(int i=0;i<${ctx.lodFactor<.7?19:32};i++){
          d=field(p);
          mist+=max(.0,.13-d)*.27;
          if(d<.009)break;
          p+=ray*d*.88;
          if(any(greaterThan(abs(p),vec3(1.82))))break;
        }
        if(d>.018)discard;
        vec2 e=vec2(.014,-.014);
        vec3 n=normalize(e.xyy*field(p+e.xyy)+e.yyx*field(p+e.yyx)+e.yxy*field(p+e.yxy)+e.xxx*field(p+e.xxx));
        float fres=pow(1.-abs(dot(ray,n)),2.);
        float turb=fbm(vec2(p.y+p.z*.47,p.x-p.z*.44)*6.+vec2(-1.9,1.3)*uClock);
        float seam=p.x+.32*(turb-.5)+.055*sin(18.*p.y+uClock*8.);
        float heat=exp(-abs(seam)*14.);
        float smoke=uSteam*smoothstep(.38,.93,uProgress)*(.55+.43*turb);
        vec3 hue=mix(uLeft,uRight,smoothstep(-.2,.2,seam));
        vec3 plasma=hue*(.48+turb*1.12+fres*1.65)+vec3(1.,.88,.75)*heat*(.62+mist);
        vec3 steamColor=mix(vec3(.18,.29,.37),vec3(.97,.98,1.),sat(fres+turb*.7));
        vec3 col=mix(plasma,steamColor,smoke);
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_FragDepth=.5+.5*clip.z/clip.w;
        gl_FragColor=vec4(col,uOpacity*sat(.79+.16*turb+.15*fres-.32*smoke));
      }
    `
  })
  const mesh=tracker.mesh('contact-smooth-union',new T.BoxGeometry(3.6,3.6,3.6),material,15,parent)
  if(steam)mesh.rotation.y=-Math.PI*.5
  return (time,phase,radius,opacity)=>{
    mesh.visible=phase>0&&phase<1&&opacity>0&&radius>.001
    if(!mesh.visible)return mesh
    uniforms.uProgress.value=phase
    uniforms.uClock.value=time
    uniforms.uOpacity.value=opacity*smoothstep(0,.1,phase)*(1-smoothstep(.82,1,phase))
    mesh.scale.setScalar(radius)
    return mesh
  }
}
