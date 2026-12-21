// Horizontal grids share an atlas. Clamp every sample to
// texel centres inside its own slice so the top never leaks into the bottom.
export {cellVertex} from '../engine/mistComposite.js'
export function mistGrid(boundary){
  return `
  uniform float cells,span,width,clock,dt,layers;
  uniform sampler2D field,boundaries;
  vec2 sizeXZ(){return vec2(cells*width/span,cells);}
  vec2 worldAt(vec2 p){return (p/sizeXZ()-.5)*vec2(width,span);}
  vec2 atlas(vec2 p,float layer){
    vec2 size=sizeXZ();
    vec2 uv=clamp(p,vec2(.5),size-.5)/size;
    return vec2(uv.x,(uv.y+layer)/layers);
  }
  float layerId(){return floor(gl_FragCoord.y/cells);}
  vec2 cell(){return vec2(gl_FragCoord.x,mod(gl_FragCoord.y,cells));}
  vec4 readCell(vec2 p){return texture2D(field,atlas(p,layerId()));}
  ${boundary}
  const vec2 dx=vec2(1.,0.),dy=vec2(0.,1.);
`
}
export const grid=mistGrid('vec4 boundary(vec2 p){return texture2D(boundaries,atlas(p,layerId()));}')

// A single instanced draw deposits all body, weapon and projectile forces.
// Each instance covers only the bounding rectangle of its swept capsule.
export const sourceVertex=`
  uniform float span,width,layers,strength;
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
    float pad=crest.x<0.?profile.x-1.6*crest.x:max(.01,profile.x)*1.6+crest.x;
    world=mix(min(a,b)-pad,max(a,b)+pad,uv);
    float row=(world.y/span+.5+limits.z)/layers;
    gl_Position=vec4(2.*world.x/width,2.*row-1.,0.,1.);
  }
`

// These paths terminate locally. Their order precedes the generic capsule
// contribution because their radial profiles have different support.
const shaftWake=`    if(front.x==0.&&front.y>0.){
      // A shaft splits the air sideways along its whole swept path. Weight
      // the descending wave at the local flight height, including steep arcs.
      float u=clamp(dot(world-segment.xy,axis)/max(.00001,dot(axis,axis)),0.,1.);
      float y=mix(altitude.x,altitude.y,u);
      float weight=1.-smoothstep(0.,profile.w,abs(y-altitude.w-front.z));
      weight*=1.-smoothstep(front.w,front.w+.16,y);
      vec2 origin=segment.xy+axis*u;
      vec2 offset=(world-origin)/profile.x;
      float d=length(offset);
      if(weight<=0.||d>=1.5)discard;
      vec2 across=vec2(-axis.y,axis.x)/max(.001,length(axis));
      float side=clamp(dot(offset,across)*2.3,-1.,1.);
      float core=1.-smoothstep(.2,1.,d);
      float lip=1.-smoothstep(0.,.54,abs(d-.96));
      float spread=1.-smoothstep(.56,1.42,d);
      vec2 push=wind.xy*core+across*(wind.z*side+wind.w)*spread;
      weight*=passage(origin,world,altitude.w,y);
      gl_FragColor=vec4(push,profile.y*(core-.64*lip),profile.z*(.44*core+lip))*weight;
      return;
    }`
const pressureFront=`    if(front.x>0.){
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
    }`

export function mistSourceFragment(extra=''){
  return `
  uniform float cells;
  varying vec2 world;
  varying vec4 segment,wind,profile,altitude,front;
  void main(){
    if(floor(gl_FragCoord.y/cells)!=altitude.z||profile.x<.001)discard;
    vec2 axis=segment.zw-segment.xy;
${extra}
${shaftWake}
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
${pressureFront}
    float eddy=clamp(dot(wind.xy,side),-2.7,2.7);
    vec2 push=wind.xy*core+(wind.z*n+wind.w*side)*(rim*.66+core*.48)-side*eddy*rim*.83;
    if(core+rim<=0.)discard;
    float gain=passage(mix(segment.xy,segment.zw,t),world,altitude.w,mix(altitude.x,altitude.y,t));
    gl_FragColor=vec4(push,profile.y*(core-.64*rim),profile.z*(.7*core+.69*rim))*gain;
  }
`
}
export const sourceFragment=mistSourceFragment()

export const initial=`
  void main(){
    vec2 p=worldAt(cell())+layerId()*3.05;
    float n=fbm(p*.67)+.45*noise(p*2.7);
    gl_FragColor=vec4(.15+.09*sin(p.y),.08*cos(p.x),.16+1.12*n,0.);
  }
`
export const advect=`
  uniform sampler2D forces;
  uniform float heightScale,expansion;
  void main(){
    float layer=layerId();
    vec2 p=cell(),world=worldAt(p);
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
export function mistProjection(confinement){
  return pressureFace+`
  uniform sampler2D unprojected;
  void main(){
    vec2 p=cell();
    vec4 l=readCell(p-dx),r=readCell(p+dx),u=readCell(p+dy),d=readCell(p-dy);
    vec4 c=readCell(p),air=texture2D(unprojected,atlas(p,layerId()));
    if(c.w>.5){gl_FragColor=vec4(0.);return;}
    vec2 g=vec2(abs(r.z)-abs(l.z),abs(u.z)-abs(d.z));
    vec2 curl=vec2(g.y,-g.x)*c.z/max(.001,length(g));
    air.xy+=${confinement}*dt*curl-.5*vec2(face(r,c.x)-face(l,c.x),face(u,c.x)-face(d,c.x));
    vec4 wall=boundary(p);
    air.xy-=wall.xy*min(0.,dot(air.xy,wall.xy))*(1.-smoothstep(.5,1.5,wall.z*cells/span));
    air.z=clamp(air.z-3.9*dt*c.y,.015,2.5);
    gl_FragColor=air;
  }
`

}
export const project=mistProjection('4.2')

// Strong movement lofts wisps into the lighter projectile layers.
export const shade=`
  uniform sampler2D older,newer;
  uniform float phase,span,width,clock,resolution,columns,layers,cells;
  void main(){
    float layer=floor(gl_FragCoord.y/resolution);
    vec2 uv=vec2(gl_FragCoord.x/columns,mod(gl_FragCoord.y,resolution)/resolution);
    vec2 p=(uv-.5)*vec2(width,span);
    vec2 st=vec2(uv.x,(clamp(uv.y,.5/cells,1.-.5/cells)+layer)/layers);
    vec4 air=mix(texture2D(older,st),texture2D(newer,st),phase);
    vec2 q=p-vec2(clock*.21,clock*.033)-.091*air.xy+layer*vec2(.43,-.35);
    float folds=fbm(q*.92+vec2(.22*sin(p.y+clock),.33*cos(p.x-clock*.42)));
    float wisps=noise(q*vec2(2.44,4.7)+folds*3.);
    float activity=smoothstep(.48,4.7,length(air.xy)+air.w*1.4);
    float lift=.31*(folds-.5)+.115*(air.z-1.)+(.15+.28*(wisps-.5))*activity;
    float mass=smoothstep(.4,1.2,air.z+1.08*(folds-.5)+.36*(wisps-.5))*min(air.z,1.64);
    // Feather only outside the formation, including its outermost lanes.
    vec2 margin=.5*vec2(width,span)-abs(p);
    mass*=smoothstep(1.,8.,min(margin.x,margin.y));
    gl_FragColor=vec4(lift,activity,mass,air.w);
  }
`
