import {leaders} from './stormBolt.js'
import * as T from 'three'
import {realmShader} from '../../shared/realm.js'

const {sin,cos,min,PI}=Math
const turned=new T.Matrix4()

// Distinct near, middle and receding flow fields. The far side moves
// with the view direction, so a change of camera reveals a deeper tunnel.
export function aperture(ctx){
  const {recipe,natural,lod,detail,smooth,steps,uniform,base,mesh,assembly,flare,contact,motes}=ctx
  const horizontal=!!recipe.horizontalGate,slit=!!recipe.slitGate
  const hole=!!recipe.voidGate
  const gate=assembly()
  const baseWidth=slit?.355:horizontal?2.36:1.72
  const baseHeight=horizontal?2.36:2.28
  gate.position.y=horizontal?.09:2.28
  gate.rotation.x=horizontal?-PI*.5:-.04
  if(recipe.tiltedGate)gate.rotation.z=-.42
  // The world behind stands upright and in metres, however the gate leans. Under
  // a gate in the ground it lies below.
  const upright=uniform(new T.Matrix3()),span=uniform(new T.Vector3(1,1,1))
  mesh(gate,new T.PlaneGeometry(3.52,3.52),`
      varying vec3 wayOn;
      void main(){
        q=position.xy;
        wayOn=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        mat3 m=mat3(modelViewMatrix);
        vec3 eye=normalize(-modelViewMatrix[3].xyz);
        dataS=vec3(dot(eye,normalize(m[0])),dot(eye,normalize(m[1])),dot(eye,normalize(m[2])));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,`
      float r=length(q);
      if(r>1.75)discard;
      vec2 p=q;
      float instability=.5+.5*disorder;
      p.x+=fracture*.2*(fb(vec2(q.y*4.,t*.74))-.5);
      p-=dataS.xy*(.27*max(.0,1.-r));
      p.x-=breeze.x*.006*q.y;
      float d=length(p);

      vec2 offset=vec2(salt,-t*.54);
      vec2 root=turn(1.7*d-.42*t)*p;
      if(softS>.5){
        root=turn(.39*d-.13*t)*p;
        root-=breeze*.009*d;
        d+=.36*(fb(root*2.9+offset*.38)-.5);
      }
      float broad=fb(root*2.7+offset*.57);
      vec2 shear=turn(3.4*d-.49*t-.96*broad)*p;
      float rag=fb(shear*7.9+offset);
      float spall=fb(shear*27.+broad*5.+offset);
      float ring=d-1.+(.135*(broad-.5)+.095*(rag-.5)+.038*(spall-.5))*instability;
      vec3 hot=mix(tint,high,.4);
      float px=clamp(.54*fwidth(ring),.009,.071);
      float edge=exp(-abs(ring)/max(.0156,px))*min(1.,.018/px);
      float shine=ridge(ring,9.);
      float s=rag*.67+spall*.33;
      float lace=ridge(ring+.04*(rag-.5)+.022*(spall-.5),163.);
      float thread=ridge(ring-.22*(rag-.51)+.058*(spall-.5),104.);
      float filament=lace+.59*thread+.38*ridge(ring+.18*(broad-.44)-.32*(rag-.5),142.);
      float pulses=(.45+.94*smoothstep(.22,.74,spall))*(1.-.68*softS);
      float burning=(.15+1.85*pow(rag,3.))*shine;
      float glow=(.29+1.46*smoothstep(.29,.83,s))*ridge(ring,4.7);
      vec3 edgeLight=(tint*2.3+low*.39)*burning+tint*.36*glow;
      edgeLight+=hot*edge*pulses*1.35+high*filament*3.62*pulses;
      ${detail?`
      // Refracted inner seam. Angular transport moves the caustic separately
      // from the slower sheath and the distant image inside the aperture.
      float caustic=fb(turn(t*.51-d*1.42)*p*vec2(24.,18.)+spall*1.67);
      float crest=ring+.068+.063*(caustic-.5);
      float causticRim=exp(-abs(crest)/px)*sat(.95-2.*abs(rag-.47));
      edgeLight+=high*causticRim*(.57+spall*.64)+tint*ridge(crest,21.)*.41;
      `:''}
      vec3 vapor=(low*.63+tint*.47)*pow(sat(1.42*(s-.17)),2.)*ridge(ring,2.1);
      vec3 interior=low*.011;
      if(ring<.09){
        vec3 on=wayOn*span;
        on.xy+=length(on)*.10*exp(-6.*(1.-d))*normalize(p+.001);
        interior=otherWorld(upright*(vec3(q,0.)*span),upright*on,t,low,tint,high);
        if(realmCode<.5){
          interior*=1.-voidGate*.5;
          interior+=mirrorGate*mix(tint,high,rag)*(.10+.24*p.y+.3*broad);
        }
      }
      float thickness=sat((s-.33)*3.1+1.64*glow);
      float edgeFall=smoothstep(.12,.67,ring);
      col=interior+powerS*(edgeLight+vapor*thickness+high*.073*ridge(ring+.2,6.)*s*s);
      alpha=max(1.-smoothstep(-.02,.08,ring),sat(thickness*ridge(max(.0,ring),3.7)+filament+glow))*(1.-edgeFall);
      if(softS>.5){
        float layer=fb(root*5.7+rag*1.14-vec2(.073*t,t*.41));
        float mist=pow(sat(.12+layer+spall*.33),2.);
        vec3 vaporColor=mix(low*.27,tint*1.42,mist);
        col=col*.51+vaporColor*mist*ridge(ring,3.27);
        alpha=max(.71*alpha,1.-smoothstep(-.62,.54,ring-.21*mist));
      }
    `,{order:4,noisy:true,add:false,
    params:{upright,span,realmCode:uniform(recipe.realm??(hole?3:2)),realmDepth:uniform(recipe.depth??1),fracture:uniform(+slit),voidGate:uniform(+hole),mirrorGate:uniform(+!!recipe.mirrorGate)},
    functions:'uniform float fracture,voidGate,mirrorGate;uniform mat3 upright;uniform vec3 span;varying vec3 wayOn;'+realmShader(lod)})
  if(!horizontal&&!natural&&!recipe.noRimGate)leaders(ctx,'rim',gate)
  motes(gate,'gate',slit?360:800,1)
  if(!horizontal){
    if(!natural&&lod<2)for(const a of [.12,2.62,4.83,5.67])flare(cos(a),sin(a),.038,.78,{intensity:.74,streak:.28,parent:gate})
    flare(0,.14,.08,2.32,{intensity:1.51,streak:.64})
  }
  contact(3.5,.79)
  steps.push((t,wx,wz)=>{
    const u=(t*.284+.19)%1
    const k=recipe.pulseGate?.02+.98*smooth(4.4*u)*(1.-smooth((u-.76)*4.15)):1.+.014*sin(t*2.37)
    gate.scale.set((recipe.aperture??1)*baseWidth*k,baseHeight*(slit?.49+.51*k:k),min(baseWidth,baseHeight))
    gate.rotation.y=horizontal?0:.095*sin(t*.71)
    gate.rotation.z=(recipe.tiltedGate?-.42:0)+wx*.006
    span.value.copy(gate.scale)
    if(!horizontal)upright.value.setFromMatrix4(turned.makeRotationFromEuler(gate.rotation))
    base.powerS.value=(recipe.flickerGate?.82+.29*sin(t*13.4):1.)*(.92+.104*sin(t*3.73))
  })
}
