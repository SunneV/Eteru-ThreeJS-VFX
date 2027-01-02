// The shared source shader calls passage after evaluating each pressure
// profile. Rotate the inlet, not the finished pixels. The solver is free
// to stretch, collide and carry the lobes after the source disappears.
export const swirlInlet=`
  uniform float clock;
  float passage(vec2 origin,vec2 p,float h,float y){
    if(front.x>0.)return exposure(origin,p,h);
    if(front.y>=0.)return 1.;
    vec2 d=(p-origin)/profile.x;
    float r=length(d),s=sign(wind.w);
    float angle=atan(d.y,d.x+.00001)-s*clock*1.6;
    float bend=noise(p*.81+vec2(h,.13*clock))-.5;
    float turn=mix(5.2,10.43,smoothstep(1.2,2.7,profile.x));
    float ripples=cos(angle*(-front.y)+s*r*turn+1.16*bend+h*.18);
    return mix(1.,.03+2.15*smoothstep(-.24,.81,ripples),smoothstep(.07,.31,r));
  }
`

// The combat solver operates in one atlas around a movable, cell-snapped
// origin. Both new edge cells and undisturbed air converge to the same field.
const climate=`
  uniform vec2 uOrigin;
  vec4 ambient(vec2 world,float layer){
    vec2 wind=vec2(.21+.11*sin(world.y*.94+clock*.61+layer),.14*cos(world.x*.95-clock*.46));
    float rest=.07+1.34*fbm((world-vec2(clock*.19,0.))*.51+layer*1.38);
    return vec4(wind,rest,0.);
  }
`
export const initial=climate+`
  void main(){
    gl_FragColor=boundary(cell()).z<=0.?vec4(0.):ambient(worldAt(cell())+uOrigin,layerId());
  }
`

export const advect=climate+`
  uniform sampler2D forces;
  uniform vec2 uShift;
  void main(){
    float layer=layerId();
    vec2 p=cell(),src=p+uShift;
    vec4 wall=boundary(p);
    if(wall.z<=0.){gl_FragColor=vec4(0.);return;}
    vec4 rest=ambient(worldAt(p)+uOrigin,layer);
    if(any(lessThan(src,vec2(.5)))||any(greaterThan(src,sizeXZ()-.5))){
      gl_FragColor=rest;
      return;
    }
    vec4 push=texture2D(forces,atlas(p,layer));
    float stepSize=dt*cells/span;
    vec2 center=src-readCell(src).xy*(.5*stepSize);
    vec2 back=src-readCell(center).xy*stepSize;
    // The projected speed is bounded to less than two grid cells per
    // tick. Prevent backtracing into a solid and leaking at the corners.
    vec4 old=readCell(boundary(back-uShift).z<=0.?src:back);
    // Air near the ground has greater inertia. A fast wake pushes the
    // lower slice a tick later. Compressed mist curls up its leading edge.
    vec4 above=texture2D(field,atlas(src,min(layer+1.,layers-1.)));
    vec4 below=texture2D(field,atlas(src,max(layer-1.,0.)));
    float down=.18*smoothstep(.15,2.4,above.w+length(above.xy)*.52);
    float up=.09*smoothstep(1.05,2.15,below.z)*smoothstep(.2,2.,length(below.xy));
    old.xy+=(above.xy-old.xy)*down+(below.xy-old.xy)*up;
    old.z+=(above.z-old.z)*(.32*down)+(below.z-old.z)*(.6*up);
    old.w+=max(0.,above.w-old.w)*(.53*down)+max(0.,below.w-old.w)*up;
    float height=layer/(layers-1.);
    vec2 v=mix(rest.xy,old.xy,mix(.983,.952,height))+push.xy*mix(.87,1.06,height);
    // Fast spinning flow needs drag or centrifugal acceleration exceeds
    // the inward pressure and even a suction field blows an empty ring.
    float near=1.-smoothstep(.0,.68,wall.z);
    float compression=-min(0.,dot(v,wall.xy))*near;
    v+=1.38*compression*wall.xy;
    // Sliding sheets roll into a return current along the contact line.
    vec2 side=vec2(-wall.y,wall.x);
    v+=side*.46*compression*clamp(dot(side,v),-1.,1.);
    v*=inversesqrt(1.+.0042*dot(v,v));
    float mist=mix(rest.z,old.z,mix(.984,.962,height))-push.z+min(.37,.13*compression);
    gl_FragColor=vec4(v,clamp(mist,.015,2.5),min(.899*old.w+push.w,2.4));
  }
`

// Backtrace a passive dye and texture displacement through the projected
// lower air. A midpoint sample keeps tight turns from spiralling outward.
export const trace=`
  uniform float samples,seedTrace;
  uniform sampler2D lastTrace,forces;
  uniform vec2 uShift,uOrigin;
  vec4 columnAt(vec2 uv){
    vec2 p=uv*cells;
    return texture2D(field,atlas(p,0.))*.46+
           texture2D(field,atlas(p,1.))*.38+
           texture2D(field,atlas(p,2.))*.16;
  }
  void main(){
    vec2 uv=gl_FragCoord.xy/samples;
    vec2 world=(uv-.5)*span+uOrigin;
    float dye=fbm((world-vec2(.17,.04)*clock)*1.48);
    vec4 air=columnAt(uv);
    vec2 delta=columnAt(uv-air.xy*(.5*dt/span)).xy*dt;
    vec2 back=uv-delta/span+uShift/cells;
    if(seedTrace>.5||any(greaterThan(abs(back-.5),vec2(.5)))){
      gl_FragColor=vec4(0.,0.,dye,0.);
      return;
    }
    vec4 prior=texture2D(lastTrace,back);
    float energy=max(prior.w*.975,smoothstep(.42,3.72,length(air.xy)+air.w*.84));
    vec2 drift=(prior.xy+delta)*mix(.914,.987,energy);
    drift*=min(1.,4.6/max(.001,length(drift)));
    float detail=mix(dye,prior.z,mix(.85,.994,energy));
    // Displaced air feeds thin streams of dye. Its history keeps winding
    // around the vortex after the forcing sprite has gone.
    float streak=length(texture2D(forces,atlas(uv*cells,0.)).xy);
    float thread=smoothstep(.35,1.42,streak);
    float injection=smoothstep(.016,.14,streak)*(1.-.86*smoothstep(2.45,4.87,streak));
    detail=mix(detail,.07+.82*thread,.36*injection);
    gl_FragColor=vec4(drift,detail,energy);
  }
`

export const shade=`
  uniform sampler2D older,newer;
  uniform sampler2D olderTrace,newerTrace;
  uniform float traceWeight;
  uniform float phase,span,width,clock,resolution,columns,layers,cells;
  uniform vec2 uOrigin,uShift;
  vec2 slice(vec2 uv,float layer){
    vec2 safe=clamp(uv,vec2(.5/cells),vec2(1.-.5/cells));
    return vec2(safe.x,(safe.y+layer)/layers);
  }
  void main(){
    float layer=floor(gl_FragCoord.y/resolution);
    vec2 uv=vec2(gl_FragCoord.x/columns,mod(gl_FragCoord.y,resolution)/resolution);
    vec2 localP=(uv-.5)*vec2(width,span);
    vec2 p=localP+uOrigin;
    vec2 oldUv=uv+uShift/vec2(cells*width/span,cells);
    vec4 oldAir=texture2D(older,slice(oldUv,layer));
    vec4 newAir=texture2D(newer,slice(uv,layer));
    bool valid=all(lessThanEqual(abs(oldUv-.5),vec2(.5)));
    float t=valid?phase:1.;
    vec4 air=mix(oldAir,newAir,t);
    vec4 dye=vec4(.19*air.xy,.5,0.);
    if(traceWeight>.5)dye=mix(texture2D(olderTrace,oldUv),texture2D(newerTrace,uv),t);
    float activity=max(dye.w*.89,smoothstep(.42,3.85,length(air.xy)+air.w*1.03));
    vec2 q=p-dye.xy-.039*air.xy-vec2(clock*.11,clock*.025)+layer*vec2(.19,-.18);
    float folds=fbm(q*.87+vec2(.22*sin(q.y+clock),.33*cos(q.x-clock*.42)));
    float wisps=noise(q*vec2(3.35,4.04)+folds*2.8);
    float strands=noise(q*vec2(4.6,6.8)+dye.z*1.45+folds*3.);
    float billow=folds-.5+.66*(wisps-.5)+1.08*(dye.z-.5);
    billow+=activity*.53*(strands-.5);
    float lift=.44*billow+.123*(air.z-1.)+(.17+.27*billow)*activity;
    float mass=smoothstep(.43,1.15,air.z+1.21*billow)*min(air.z,1.65);
    float ridge=1.-smoothstep(.017,.124,abs(folds-.43));
    float thread=smoothstep(.38,.637,dye.z+.27*(folds-.5));
    float filament=.24+1.18*smoothstep(.28,.65,strands+.31*(dye.z-.5));
    mass*=mix(1.,.09+filament*(.65*smoothstep(-.09,.164,billow)+.36*ridge+.63*thread),activity);
    vec2 margin=.5*vec2(width,span)-abs(localP);
    mass*=smoothstep(1.,7.5,min(margin.x,margin.y));
    gl_FragColor=vec4(lift,activity,mass,air.w);
  }
`
