// Integrate emission and extinction along each view ray in the moving nozzle
// frame. Noise is transported downstream in metres, not stretched with the box.
export const plume=`
  uniform float uTime,uEnv,uReach,uWidth,uPressure,uCut,uSeed;
  uniform vec3 uWake,uRise;
  vec3 spine(float u){
    float fold=u*3.141593;
    vec3 travel=uWake*(4.*u*(1.-u));
    vec2 eddy=vec2(sin(5.2*u-uTime*4.1+uSeed),cos(7.7*u-uTime*5.2+uSeed));
    return vec3(eddy*(.22*uWidth*sin(fold)),u*uReach)+travel+
      uRise*(.17*uWidth*sin(fold));
  }
  float breadth(float u){
    float inlet=.095+.33*smoothstep(.0,.32,u);
    float billow=.48*smoothstep(.18,.85,u);
    return uWidth*(inlet+billow+uPressure*.39*smoothstep(.57,.98,u));
  }`

const densitySample=`
      vec3 p=q*uHalf+vec3(0.,0.,.5*uReach);
      float u=sat(p.z/uReach);
      vec3 rel=p-spine(u);
      float rad=breadth(u);
      float axial=abs(rel.z)/(p.z<0.?.52:.83);
      float d=length(vec3(rel.xy,axial))/rad;
      if(d>2.12||u<uCut-.17)continue;
      float time=uTime;
      vec3 w=vec3(rel.xy,p.z)*vec3(2.05,2.05,.96);
      w.z-=time*5.45;
      w+=uSeed;
      vec3 n=flow(w*.56+vec3(time*.21,0.,0.));
      vec3 m=flow(w*1.45+n*3.18+vec3(.0,time*.53,.0));
      vec3 f=flow(w*3.42+3.1*m+2.1*n);
      float turb=dot(n,vec3(.85,.76,.61))+dot(m,vec3(.57,.48,.41))+.4*f.r;
      float curl=length(rel.xy/rad+.88*n.xy+.38*m.yz);
      float ridge=length(vec2(curl,axial/rad));
      float ripple=.09*sin(p.z*4.3-9.2*time+5.*m.g);
      float fill=.94-ridge+.78*turb+ripple;
      float hot=fill+.12*(1.-u)+.29*f.b+.045*uPressure;
      float gate=smoothstep(uCut-.16,uCut+.06,u);
      float flame=smoothstep(-.035,.10,fill)*gate;
      float soot=smoothstep(-.36,-.10,fill+.45*n.g)*smoothstep(.16,.64,u)*gate;
      float density=flame*8.+soot*(2.15-1.97*uPressure);
      if(density<.003)continue;`

const emission=`
      vec3 coal=mix(uShadow*.19,uMid*.25,smoothstep(-.08,.12,hot)) + uPressure*uMid*.31;
      vec3 ember=mix(uMid*.66,uMid*1.76+uHigh*.07,smoothstep(.14,.28,hot));
      vec3 fire=mix(ember,uHigh*1.77+vec3(.34,.09,.015),smoothstep(.42,.59,hot));
      float white=smoothstep(.78,1.17,hot)*(1.-u*.8);
      vec3 rgb=mix(coal,fire,smoothstep(.015,.14,hot)) + white*vec3(1.3,1.06,.43);
      float contact=length(p-uCoolant.xyz)/max(.01,uCoolant.w);
      float quenched=uPressure*(uCoolant.w>0.?1.-smoothstep(.55,1.52,contact+.38*n.r):smoothstep(.74,1.,u));
      float vapor=quenched*smoothstep(-.22,.13,fill+.54*n.b+.35*m.r)*smoothstep(.39,.91,u);
      rgb=mix(rgb,vec3(1.08,.96,.85)+n.g*.34,vapor);
      density*=1.-.89*quenched*smoothstep(.3,.86,1.-contact);
      density*=1.-.76*uPressure*smoothstep(.65,.97,u);
      density*=1.-.93*uPressure*(1.-smoothstep(-.22,.09,fill));
      float a=1.-exp(-density*ds);
      if(sum.a<.08)first=q;
      sum+=(1.-sum.a)*vec4(rgb*a,a);
      if(sum.a>.984)break;`

const volumeFragment=steps=>`
  varying vec3 vEye,vExit;
  uniform mat4 modelViewMatrix,projectionMatrix;
  uniform vec3 uHalf,uMid,uHigh,uShadow;
  uniform vec4 uCoolant;
  uniform float uIntensity;
  uniform highp sampler3D uEddies;
  ${plume}
  vec3 flow(vec3 p){
    return texture(uEddies,p/32.).xyz-.5;
  }
  void main(){
    vec3 ray=normalize(vExit-vEye);
    vec3 inv=1./(ray+vec3(0.000001));
    vec3 nearT=min((-1.-vEye)*inv,(1.-vEye)*inv);
    float start=max(0.,max(nearT.x,max(nearT.y,nearT.z)));
    float span=max(.00001,length(vExit-vEye)-start);
    vec3 delta=ray*span/float(${steps});
    float ds=length(delta*uHalf)/max(.04,uWidth);
    float jitter=fract(52.982*.999*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 q=vEye+ray*start+delta*(.35+.3*jitter);
    vec4 sum=vec4(0.);
    vec3 first=q;
    for(int i=0;i<${steps};i++,q+=delta){`+densitySample+emission+`
    }
    if(sum.a<.009)discard;
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(first,1.);
    gl_FragDepth=.5+.5*clip.z/clip.w;
    gl_FragColor=vec4(sum.rgb/max(.001,sum.a)*uIntensity,sum.a*uEnv);
  }`

// The step count is part of the GLSL program. Build one source per level,
// independent of the emitter's animated nozzle and coolant conditions.
const variants=[56,40,28,18].map(volumeFragment)
export const furnaceFragment=lod=>variants[lod]
