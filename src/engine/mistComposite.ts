export const cellVertex=`
  void main(){gl_Position=vec4(position.xy,0.,1.);}
`

// Adjacent slices of a periodic noise lattice in the two color channels.
// A single bilinear fetch plus the Z interpolation yields smooth 3D noise.
export const lattice=`
  void main(){
    vec2 p=floor(gl_FragCoord.xy);
    gl_FragColor=vec4(hash(p),hash(mod(p+vec2(37.,17.),256.)),0.,1.);
  }
`

const mistSampling=/* glsl */`  float noise3(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy;
    vec2 pair=texture2D(grain,(uv+.5)/256.).rg;
    return mix(pair.x,pair.y,f.z);
  }
  vec4 bank(vec2 uv,float layer){
    return texture2D(banks,vec2(uv.x,(uv.y+clamp(layer,0.,layers-1.))/layers));
  }
  vec2 sampleMist(vec2 st,float y){
    float h=y/mistLook.y;
    #ifdef SINGLE_BANK
    vec4 air=texture2D(banks,st);
    #else
    float d=h-vertical.z;
    float stepY=vertical.x;
    float index=2.+2.*d/(stepY+sqrt(stepY*stepY+4.*vertical.y*max(0.,d)));
    float k=floor(index),f=index-k,g=1.-f;
    // Reconstruct the air before evaluating a single continuous density
    // envelope. Per-slice SDFs left horizontal gaps at grazing angles.
    vec4 air=(bank(st,k-1.)*(g*g*g)+bank(st,k)*(4.-6.*f*f+3.*f*f*f)+
              bank(st,k+1.)*(4.-6.*g*g+3.*g*g*g)+bank(st,k+2.)*(f*f*f))/6.;
    #endif
    float sdf=h-(.54+air.x);
    float cover=1.-smoothstep(-.49,.51,sdf);
    cover+=air.y*(.46-.31*smoothstep(.46,2.15,h));
    float density=mistLook.x*air.z*cover*(1.-smoothstep(vertical.w-.69,vertical.w+.32,h));
    #ifdef GROUND_FLOW
    // Keep an optically dense contact layer below the lofted mist.
    // The thin layer preserves curls even at an oblique camera angle.
    density*=mix(1.,.35+2.6*(1.-smoothstep(.085,.56,h)),air.y);
    #endif
    return vec2(density,density*air.w);
  }`

// Lights of a scene. Inside the bank every step is lit by them, outside of it
// the clear air of the place still carries a soft glow around each one: the
// integral of its light along the free part of the ray has a closed form.
const lampLight=/* glsl */`
  #ifdef LAMPS
  uniform vec4 lamps[LAMPS];
  uniform vec3 lampColors[LAMPS];
  uniform int lampCount,airCount;
  uniform float airlight;
  vec3 lampsAt(vec3 p){
    vec3 sum=vec3(0.);
    for(int i=0;i<LAMPS;i++){
      if(i>=lampCount)break;
      vec3 d=lamps[i].xyz-p;
      float s=dot(d,d),edge=max(0.,1.-s/(lamps[i].w*lamps[i].w));
      sum+=lampColors[i]*edge*edge/(1.6+s);
    }
    return sum;
  }
  vec3 lampsAlong(vec3 eye,vec3 ray,float range){
    vec3 sum=vec3(0.);
    for(int i=0;i<LAMPS;i++){
      if(i>=airCount)break;
      vec3 d=lamps[i].xyz-eye;
      float along=dot(d,ray),h=sqrt(max(.16,dot(d,d)-along*along)),reach=lamps[i].w;
      if(h>reach)continue;
      float edge=1.-h/reach;
      sum+=lampColors[i]*edge*edge*(atan((range-along)/h)+atan(along/h))/h;
    }
    return sum*airlight;
  }
  #endif`

const integrateMist=/* glsl */`      // Keep neighbouring grazing rays from marching in parallel bands.
      float count=clamp(mistSteps,1.,float(STEPS))*(1.+smoothstep(6.,22.,farT-nearT));
      float stride=(farT-nearT)/count;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      #ifdef GROUND_FLOW
      // Spend more of each downward ray near the floor. Remap both ends
      // of every interval so its optical depth still covers the same path.
      float slope=smoothstep(.08,.44,-ray.y);
      float bias=.56*slope;
      float curvature=bias/max(.00001,farT-nearT);
      #endif
      float transmittance=1.;
      vec3 haze=vec3(0.);
      float radiance=0.;
      for(int i=0;i<2*STEPS;i++){
        float fraction=clamp(count-float(i),0.,1.);
        if(fraction<=0.)break;
        float ds=stride*fraction;
        float start=stride*float(i);
        float offset=fract(jitter+.618034*float(i));
        #ifdef GROUND_FLOW
        ds*=1.+bias-curvature*(2.*start+ds);
        start*=1.+bias-curvature*start;
        offset=mix(offset,.5,.5*slope);
        #endif
        vec3 p=eye+ray*(nearT+start+ds*offset);
        vec3 q=(p+vec3(mistOrigin.x,0.,mistOrigin.y)-vec3(.19,.035,.064)*clock)*vec3(1.33,2.1,1.33);
        float body=noise3(q);
        float fine=noise3(q*3.4+body*1.7);
        float warp=.31*(body-.5)+.115*(fine-.5);
        #ifdef GROUND_FLOW
        warp*=.58;
        #endif
        vec2 st=(p.xz+vec2(warp,-.6*warp))/vec2(width,span)+.5;
        st.y=clamp(st.y,.5/resolution,1.-.5/resolution);
        vec2 state=sampleMist(st,p.y+warp)*smoothstep(.05,.81,body*.66+fine*.34);
        float alpha=1.-exp(-state.x*ds*.41);
        vec3 tint=mix(mistLow,mistHigh,clamp(.19+p.y*.83,0.,1.));
        #ifdef LOCAL_LIGHTS
        if(lightsOn>.5){
          float slice=clamp(p.y/vertical.x-.5,0.,layers-1.);
          float lower=floor(slice);
          vec2 lightUV=vec2(st.x,(st.y+lower)/layers);
          vec3 a=texture2D(mistLights,lightUV).rgb;
          vec3 b=texture2D(mistLights,lightUV+vec2(0.,step(lower,layers-2.)/layers)).rgb;
          vec3 emission=mix(a,b,fract(slice));
          // A single transmittance and depth test also gates the emission.
          float peak=max(emission.r,max(emission.g,emission.b));
          tint+=emission*(1.31/(1.+.37*peak));
        }
        #endif
        #ifdef LAMPS
        vec3 lit=lampsAt(p);
        tint+=lit*(.8/(1.+.62*max(lit.r,max(lit.g,lit.b))));
        #endif
        haze+=transmittance*tint*alpha;
        radiance+=transmittance*state.y*ds;
        transmittance*=1.-alpha;
      }`

export const composite=`
  uniform sampler2D frame,depthMap,banks,grain;
  #ifdef LOCAL_LIGHTS
  uniform sampler2D mistLights;
  uniform float lightsOn;
  #endif
  uniform mat4 worldFromClip;
  uniform vec3 eye,glow,mistLook,mistLow,mistHigh;
  uniform vec2 inverseSize,mistOrigin;
  uniform float span,width,layers,clock,resolution,mistSteps;
  uniform vec4 vertical;
${mistSampling}
${lampLight}
  void main(){
    vec2 uv=gl_FragCoord.xy*inverseSize;
    vec4 base=texture2D(frame,uv);
    float depth=texture2D(depthMap,uv).r;
    vec4 hit=worldFromClip*vec4(vec3(uv,depth)*2.-1.,1.);
    vec3 ray=hit.xyz/hit.w-eye;
    float range=length(ray);
    ray/=max(.00001,range);
    vec3 inv=1./mix(ray,vec3(.00001),lessThan(abs(ray),vec3(.00001)));
    vec3 a=(vec3(-width*.5,.0,-span*.5)-eye)*inv;
    vec3 b=(vec3(width*.5,(vertical.w+.32)*mistLook.y+.26,span*.5)-eye)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
    float farT=min(range,min(hi.x,min(hi.y,hi.z)));
    if(farT>nearT){
${integrateMist}
      float bright=max(base.r,max(base.g,base.b));
      // Keep intense overlapping bursts readable around the opponent.
      haze+=glow*(.59*mistLook.z)*(1.-exp(-.43*radiance));
      base.rgb=haze+base.rgb*mix(transmittance,1.,smoothstep(.3,1.7,bright));
    }
    #ifdef LAMPS
    vec3 air=lampsAlong(eye,ray,min(range,70.));
    // A strong flash fills the air up to a veil, never to a white wall.
    base.rgb+=air/(1.+2.6*max(air.r,max(air.g,air.b)));
    #endif
    gl_FragColor=base;
  }
`
