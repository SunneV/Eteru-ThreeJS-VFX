// Horizontal grids share an atlas. Clamp every sample to
// texel centres inside its own slice so the top never leaks into the bottom.
export const cellVertex=`
  void main(){gl_Position=vec4(position.xy,0.,1.);}
`
export const grid=`
  uniform float cells,span,clock,dt,layers;
  uniform sampler2D field,boundaries;
  vec2 atlas(vec2 p,float layer){
    vec2 uv=clamp(p,vec2(.5),vec2(cells-.5))/cells;
    return vec2(uv.x,(uv.y+layer)/layers);
  }
  float layerId(){return floor(gl_FragCoord.y/cells);}
  vec2 cell(){return vec2(gl_FragCoord.x,mod(gl_FragCoord.y,cells));}
  vec4 readCell(vec2 p){return texture2D(field,atlas(p,layerId()));}
  vec4 boundary(vec2 p){return texture2D(boundaries,atlas(p,layerId()));}
  const vec2 dx=vec2(1.,0.),dy=vec2(0.,1.);
`

// A single instanced draw deposits all body, weapon and projectile forces.
// Each instance covers only the bounding rectangle of its swept capsule.
export const sourceVertex=`
  uniform float span,layers,strength;
  attribute vec4 endpoints,motion,shape,limits,crest;
  varying vec2 world;
  varying vec4 segment,wind,profile,altitude,front;
  void main(){
    vec2 a=endpoints.xy,b=endpoints.zw;
    segment=endpoints;wind=motion;profile=shape;altitude=limits;front=crest;
    float high=smoothstep(.08,2.55,limits.w);
    if(crest.x>0.){
      // Shear the front from the upper air down to the ground.
      float age=crest.w-.045*(1.-high);
      float progress=max(0.,age)/max(.001,crest.w);
      profile.x=.34+(shape.x-.34)*mix(.95,1.14,high)*progress;
      front.w=smoothstep(-.008,.029,age);
    }
    wind.xy*=mix(.9,1.16,high);
    // Standing bodies retain their footprint even with spell gusts off.
    if(crest.x>0.||shape.z>0.){
      wind*=strength;
      profile.yz*=strength;
      if(crest.x>0.)profile.x*=sqrt(strength);
    }
    float pad=max(.01,profile.x)*1.6+crest.x;
    world=mix(min(a,b)-pad,max(a,b)+pad,uv);
    float row=(world.y/span+.5+limits.z)/layers;
    gl_Position=vec4(2.*world.x/span,2.*row-1.,0.,1.);
  }
`
export const sourceFragment=`
  uniform float cells;
  varying vec2 world;
  varying vec4 segment,wind,profile,altitude,front;
  void main(){
    if(floor(gl_FragCoord.y/cells)!=altitude.z||profile.x<.001)discard;
    vec2 axis=segment.zw-segment.xy;
    vec3 shaft=vec3(axis/profile.x,(altitude.y-altitude.x)/profile.w);
    vec3 point=vec3((world-segment.xy)/profile.x,(altitude.w-altitude.x)/profile.w);
    float t=clamp(dot(point,shaft)/max(.00001,dot(shaft,shaft)),0.,1.);
    vec2 v=world-mix(segment.xy,segment.zw,t);
    float h=(mix(altitude.x,altitude.y,t)-altitude.w)/profile.w;
    float dist=length(v)/profile.x;
    float folds=noise(world*.93+segment.xy*.14+altitude.w*.4)-.5;
    float sdf=length(vec2(dist,h))-1.+folds*.16;
    float core=1.-smoothstep(-.76,.25,sdf);
    float rim=1.-smoothstep(0.,.54,abs(sdf));
    vec2 n=v/max(.06,length(v));
    vec2 side=vec2(-n.y,n.x);
    if(front.x>0.){
      // A smooth pressure front gathers mist on its leading edge and
      // leaves a thinner channel immediately behind it.
      float facing=dot(n,wind.xy/max(.01,length(wind.xy)));
      vec2 q=n*1.42+front.z+vec2(.14,-.12)*altitude.w+world*.07;
      float roll=2.*fbm(q)-1.;
      float bend=2.*noise(world*1.21+roll*.65+front.z)-1.;
      float lobe=1.+front.y*facing*.23;
      float radius=profile.x*(lobe+.105*roll+.019*bend);
      float z=(length(v)-radius)/front.x;
      float lip=1.-smoothstep(.0,.95,abs(z));
      float back=1.-smoothstep(.0,.94,abs(z+.94));
      float variation=.69+.43*smoothstep(-.7,.6,bend+.54*roll);
      float gain=front.w*variation*(1.+.48*front.y*facing)*max(.16,1.-altitude.w*.32);
      vec2 gust=wind.xy+wind.z*n+side*(wind.w+1.14*bend+.94*roll);
      if(lip+back<=0.)discard;
      gain*=passage(segment.xy,world,altitude.w,altitude.x);
      gl_FragColor=vec4(gust*(lip-.24*back),profile.y*(back-1.23*lip),profile.z*lip)*gain;
      return;
    }
    float eddy=clamp(dot(wind.xy,side),-2.7,2.7);
    vec2 push=wind.xy*core+(wind.z*n+wind.w*side)*(rim*.66+core*.48)-side*eddy*rim*.83;
    if(core+rim<=0.)discard;
    float gain=passage(mix(segment.xy,segment.zw,t),world,altitude.w,mix(altitude.x,altitude.y,t));
    gl_FragColor=vec4(push,profile.y*(core-.64*rim),profile.z*(.7*core+.69*rim))*gain;
  }
`

export const initial=`
  void main(){
    vec2 p=(cell()/cells-.5)*span+layerId()*3.05;
    float n=fbm(p*.67)+.45*noise(p*2.7);
    gl_FragColor=vec4(.15+.09*sin(p.y),.08*cos(p.x),.16+1.12*n,0.);
  }
`
export const advect=`
  uniform sampler2D forces;
  uniform float heightScale,expansion;
  void main(){
    float layer=layerId();
    vec2 p=cell(),world=(p/cells-.5)*span;
    vec4 wall=boundary(p);
    if(wall.z<=0.){gl_FragColor=vec4(0.);return;}
    vec4 push=texture2D(forces,atlas(p,layer));
    vec2 wind=vec2(.21+.11*sin(world.y*.94+clock*.61+layer),.14*cos(world.x*.95-clock*.46));
    vec2 back=p-readCell(p).xy*dt*cells/span;
    vec4 old=readCell(boundary(back).z<=0.?p:back);
    // Source amplitudes are calibrated per 1/30 s. Convert them to the
    // selected tick length and keep decay exponential across quality modes.
    float stepScale=dt*30.;
    float inertia=mix(.927,.969,smoothstep(0.,layers-1.,layer));
    // Sample the previous tick, never the current force. Each lower
    // slice receives only a fraction of the disturbed air above it.
    vec4 above=texture2D(field,atlas(p,min(layer+1.,layers-1.)));
    float coupling=smoothstep(.03,.46,above.w)*(1.-exp(-dt*5.4/heightScale));
    old.xy=mix(old.xy,above.xy,coupling);
    old.z=mix(old.z,above.z,coupling*.48);
    old.w+=max(0.,above.w-old.w)*coupling*.47;
    vec2 v=mix(wind,old.xy,pow(inertia,stepScale))+push.xy*stepScale;
    // Reflect the inward component and preserve tangential slip. Sweep
    // displaced fog into a travelling rim while the dome is growing.
    float nearWall=1.-smoothstep(.0,.48,wall.z);
    v-=1.46*wall.xy*min(0.,dot(v,wall.xy))*nearWall;
    float sweep=wall.w>1.5?expansion*(1.-smoothstep(.0,.76,wall.z)):0.;
    v+=wall.xy*sweep*7.;
    v*=min(1.,8.5/max(.001,length(v)));
    float rest=.18+1.52*fbm((world-vec2(clock*.19,0.))*.63+layer*2.76);
    float mist=mix(rest,old.z,pow(.962,stepScale))-push.z*stepScale+sweep*1.35;
    // Keep an illuminated, denser lip around the evacuated channel.
    float flash=old.w*pow(.9,stepScale)+push.w*stepScale;
    gl_FragColor=vec4(v,clamp(mist,.015,2.5),min(flash,2.4));
  }
`
export const divergence=`
  void main(){
    if(boundary(cell()).z<=0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    vec2 x=readCell(cell()+dx).xy-readCell(cell()-dx).xy;
    vec2 y=readCell(cell()+dy).xy-readCell(cell()-dy).xy;
    float d=.5*(x.x+y.y);
    gl_FragColor=vec4(-d*.25,d,.5*(x.y-y.x),0.);
  }
`
// Mirror pressure at a solid face so projection cannot pull air through it.
const pressureFace=`
  float face(vec4 neighbor,float center){return neighbor.w>.5?center:neighbor.x;}
`
export const relax=pressureFace+`
  void main(){
    vec2 p=cell();
    vec4 c=readCell(p);
    if(c.w<.5)c.x=.25*(face(readCell(p+dx),c.x)+face(readCell(p-dx),c.x)
                        +face(readCell(p+dy),c.x)+face(readCell(p-dy),c.x)-c.y);
    gl_FragColor=c;
  }
`
export const project=pressureFace+`
  uniform sampler2D unprojected;
  void main(){
    vec2 p=cell();
    vec4 l=readCell(p-dx),r=readCell(p+dx),u=readCell(p+dy),d=readCell(p-dy);
    vec4 c=readCell(p),air=texture2D(unprojected,atlas(p,layerId()));
    if(c.w>.5){gl_FragColor=vec4(0.);return;}
    vec2 g=vec2(abs(r.z)-abs(l.z),abs(u.z)-abs(d.z));
    vec2 curl=vec2(g.y,-g.x)*c.z/max(.001,length(g));
    air.xy+=4.2*dt*curl-.5*vec2(face(r,c.x)-face(l,c.x),face(u,c.x)-face(d,c.x));
    vec4 wall=boundary(p);
    air.xy-=wall.xy*min(0.,dot(air.xy,wall.xy))*(1.-smoothstep(.5,1.5,wall.z*cells/span));
    air.z=clamp(air.z-3.9*dt*c.y,.015,2.5);
    gl_FragColor=air;
  }
`

// Adjacent slices of a periodic noise lattice in the two color channels.
// A single bilinear fetch plus the Z interpolation yields smooth 3D noise.
export const lattice=`
  void main(){
    vec2 p=floor(gl_FragCoord.xy);
    gl_FragColor=vec4(hash(p),hash(mod(p+vec2(37.,17.),256.)),0.,1.);
  }
`

// Strong movement lofts wisps into the lighter projectile layers.
export const shade=`
  uniform sampler2D older,newer;
  uniform float phase,span,clock,resolution,layers;
  void main(){
    float layer=floor(gl_FragCoord.y/resolution);
    vec2 uv=vec2(gl_FragCoord.x,mod(gl_FragCoord.y,resolution))/resolution;
    vec2 st=vec2(uv.x,(uv.y+layer)/layers);
    vec4 air=mix(texture2D(older,st),texture2D(newer,st),phase);
    vec2 p=(uv-.5)*span;
    vec2 q=p-vec2(clock*.21,clock*.033)-.091*air.xy+layer*vec2(.43,-.35);
    float folds=fbm(q*.92+vec2(.22*sin(p.y+clock),.33*cos(p.x-clock*.42)));
    float wisps=noise(q*vec2(2.44,4.7)+folds*3.);
    float activity=smoothstep(.48,4.7,length(air.xy)+air.w*1.4);
    float lift=.31*(folds-.5)+.115*(air.z-1.)+(.15+.28*(wisps-.5))*activity;
    float mass=smoothstep(.4,1.2,air.z+1.08*(folds-.5)+.36*(wisps-.5))*min(air.z,1.64);
    mass*=1.-smoothstep(.27,.49,length((uv-.5)*vec2(.94,1.06)));
    gl_FragColor=vec4(lift,activity,mass,air.w);
  }
`
export const composite=`
  uniform sampler2D frame,depthMap,banks,grain;
  uniform mat4 worldFromClip;
  uniform vec3 eye,glow,mistLook;
  uniform vec2 inverseSize;
  uniform float span,layers,clock;
  uniform vec4 vertical;
  float noise3(vec3 p){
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
    float d=h-vertical.z;
    float stepY=vertical.x;
    float index=2.+2.*d/(stepY+sqrt(stepY*stepY+4.*vertical.y*max(0.,d)));
    float k=floor(index),f=index-k,g=1.-f;
    // Reconstruct the air before evaluating a single continuous density
    // envelope. Per-slice SDFs left horizontal gaps at grazing angles.
    vec4 air=(bank(st,k-1.)*(g*g*g)+bank(st,k)*(4.-6.*f*f+3.*f*f*f)+
              bank(st,k+1.)*(4.-6.*g*g+3.*g*g*g)+bank(st,k+2.)*(f*f*f))/6.;
    float sdf=h-(.54+air.x);
    float cover=1.-smoothstep(-.49,.51,sdf);
    cover+=air.y*(.46-.31*smoothstep(.46,2.15,h));
    float density=mistLook.x*air.z*cover*(1.-smoothstep(vertical.w-.69,vertical.w+.32,h));
    return vec2(density,density*air.w);
  }
  void main(){
    vec2 uv=gl_FragCoord.xy*inverseSize;
    vec4 base=texture2D(frame,uv);
    float depth=texture2D(depthMap,uv).r;
    vec4 hit=worldFromClip*vec4(vec3(uv,depth)*2.-1.,1.);
    vec3 ray=hit.xyz/hit.w-eye;
    float range=length(ray);
    ray/=max(.00001,range);
    vec3 inv=1./mix(ray,vec3(.00001),lessThan(abs(ray),vec3(.00001)));
    vec3 a=(vec3(-span*.5,.0,-span*.5)-eye)*inv;
    vec3 b=(vec3(span*.5,(vertical.w+.32)*mistLook.y+.26,span*.5)-eye)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
    float farT=min(range,min(hi.x,min(hi.y,hi.z)));
    if(farT>nearT){
      // Keep neighbouring grazing rays from marching in parallel bands.
      float count=float(STEPS)*(1.+smoothstep(6.,22.,farT-nearT));
      float stride=(farT-nearT)/count;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float transmittance=1.;
      vec3 haze=vec3(0.);
      float radiance=0.;
      for(int i=0;i<2*STEPS;i++){
        float fraction=clamp(count-float(i),0.,1.);
        if(fraction<=0.)break;
        float ds=stride*fraction;
        vec3 p=eye+ray*(nearT+stride*float(i)+ds*fract(jitter+.618034*float(i)));
        vec3 q=(p-vec3(.19,.035,.064)*clock)*vec3(1.33,2.1,1.33);
        float body=noise3(q);
        float fine=noise3(q*3.4+body*1.7);
        float warp=.31*(body-.5)+.115*(fine-.5);
        vec2 st=clamp((p.xz+vec2(warp,-.6*warp))/span+.5,vec2(.002),vec2(.998));
        vec2 state=sampleMist(st,p.y+warp)*smoothstep(.05,.81,body*.66+fine*.34);
        float alpha=1.-exp(-state.x*ds*.41);
        vec3 tint=mix(vec3(.082,.15,.195),vec3(.39,.55,.65),clamp(.19+p.y*.83,0.,1.));
        haze+=transmittance*tint*alpha;
        radiance+=transmittance*state.y*ds;
        transmittance*=1.-alpha;
      }
      float bright=max(base.r,max(base.g,base.b));
      // Keep intense overlapping bursts readable around the opponent.
      haze+=glow*(.59*mistLook.z)*(1.-exp(-.43*radiance));
      base.rgb=haze+base.rgb*mix(transmittance,1.,smoothstep(.3,1.7,bright));
    }
    gl_FragColor=base;
  }
`
