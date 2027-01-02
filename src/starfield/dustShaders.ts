import {lampCount} from './dustTrails.js'

export const vertex=`
attribute vec4 grain;
attribute float band;
uniform vec3 velocity,eyeVelocity,radii,tint,flash;
uniform vec4 ship,origin;
uniform mat3 hull;
uniform float time,impulse,heading,charge[6];
uniform vec2 pixels;
uniform int lamps;
uniform vec4 start[${lampCount}],end[${lampCount}],light[${lampCount}];
varying vec4 glow;
varying vec3 axis;
varying float ripple;

// Wrap at the *dark* edge of each 3D cell. The inner edge of the
// next coarser scale overlaps it. Rotating the lens moves no grain.
vec3 cell(vec3 centre,float radius,vec3 flow){
  return mod(position*(2.*radius)+flow*time-centre+radius,2.*radius)-radius;
}

// Trace a grain back along its relative velocity to the inbound root
// of the rotating shield ellipsoid. There is no second flash on exit.
bool touch(vec3 point,vec3 flow,float speed){
  vec3 p=(point*hull)/radii;
  float c=dot(p,p)-1.;
  if(c>0.)return false;
  if(speed<.15)return true;
  vec3 v=((flow-velocity)*hull)/radii;
  float a=dot(v,v),b=dot(p,v);
  float age=(b+sqrt(max(0.,b*b-a*c)))/max(.00001,a);
  if(age>.265)return true;
  vec3 spot=hull*((p-v*age)*radii);
  float bearing=atan(spot.z,spot.x+.000001)-heading;
  int sector=int(mod(floor(bearing*3./3.14159265+.5),6.));
  float energy=charge[sector];
  if(energy<=0.)return true;
  vec3 eye=mat3(viewMatrix)*(ship.xyz+spot-cameraPosition);
  gl_Position=projectionMatrix*vec4(eye,1.);
  float r=age/.265;
  float gain=smoothstep(.15,2.1,speed)*(.55+.45*energy);
  vec3 n=mat3(viewMatrix)*hull*((p-v*age)/radii);
  vec2 normal=normalize(n.xy*vec2(1.,-1.)+vec2(.0001));
  axis=vec3(-normal.y,normal.x,1.9-.9*abs(normalize(n).z));
  ripple=.08+.72*r;
  gl_PointSize=clamp(.39*ship.w*pixels.y/max(.5,-eye.z),12.,48.);
  glow=vec4(mix(tint,vec3(1.),.14),gain*(1.-r)*(1.-r));
  return true;
}

// A travelling pressure front scatters the local dust. Its light and
// direction come from the same world-space segment as the payload.
void wake(int i,vec3 at,inout vec3 local,inout vec3 drift,inout vec3 lit){
  vec3 path=end[i].xyz-start[i].xyz;
  vec3 v=at-start[i].xyz;
  float t=clamp(dot(v,path)/max(.001,dot(path,path)),0.,1.);
  vec3 delta=v-path*t;
  float d2=dot(delta,delta);
  float spread=start[i].w;
  float power=max(0.,1.-d2/(spread*spread));
  power*=power*light[i].w*mix(.32+.68*t,1.,end[i].w);
  vec3 force=delta*power;
  local+=force*(.31+.47*(1.-t));
  drift+=force*4.4;
  lit+=light[i].rgb*power;
}

void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  gl_PointSize=1.;
  ripple=0.;
  vec3 flow=grain.xyz*.068;
  float speed=length(velocity);
  vec3 local;
  float zone;
  if(band>0.){
    local=cell(cameraPosition,band,flow);
    float r=length(local)/band;
    float inner=band<6.?.105:.38;
    zone=smoothstep(inner,inner+.21,r)*(1.-smoothstep(.72,.99,r));
  }else if(band==0.){
    vec3 nearHull=cell(ship.xyz,ship.w*1.72,flow);
    if(touch(nearHull,flow,speed))return;
    local=ship.xyz+nearHull-cameraPosition;
    zone=1.-smoothstep(1.21,1.71,length(nearHull)/ship.w);
  }else{
    // A small fixed pool resolves the sparse volumes around distant
    // shots. These grains also stay world-locked as the front passes.
    int i=int(-band)-1;
    if(i>=lamps)return;
    vec3 centre=mix(start[i].xyz,end[i].xyz,grain.y*.5+.5);
    float extent=start[i].w*1.22;
    vec3 sampleAt=cell(centre,extent,flow);
    local=centre+sampleAt-cameraPosition;
    zone=1.-smoothstep(.73,1.,length(sampleAt)/extent);
  }
  if(zone<.002)return;
  vec3 at=cameraPosition+local;
  vec3 radial=at-ship.xyz;
  float distanceToShip=length(radial);
  vec3 normal=radial/max(.01,distanceToShip);
  float bow=1.-smoothstep(ship.w,ship.w+3.4,distanceToShip);
  if(band>0.)local+=normal*(max(0.,ship.w-distanceToShip)+bow*speed*.19);
  vec3 drift=flow-eyeVelocity+normal*max(0.,dot(velocity,normal))*bow*.81;
  vec3 lit=vec3(0.);
  for(int j=0;j<${lampCount};j++){
    if(j>=lamps)break;
    wake(j,at,local,drift,lit);
  }
  float heat=min(1.,max(lit.x,max(lit.y,lit.z)));
  if(band<0.)zone*=smoothstep(.0,.42,heat);
  if(zone<.002)return;

  vec3 delta=at-origin.xyz;
  float blast=length(delta);
  float reached=time-origin.w-blast*.061;
  float fade=(1.-smoothstep(6.,22.,blast))*impulse;
  vec3 push=delta/max(.01,blast);
  local+=push*clamp(reached*3.1,0.,1.)*fade*(1.-smoothstep(.66,2.,reached));
  float front=smoothstep(-.072,.048,reached)*(1.-smoothstep(.04,.48,reached))*fade;
  drift+=push*front*5.7;
  vec4 eye=vec4(mat3(viewMatrix)*local,1.);
  if(eye.z>-.44)return;
  vec4 pos=projectionMatrix*eye;
  vec4 rate=projectionMatrix*vec4(mat3(viewMatrix)*drift,0.);
  vec2 slope=(rate.xy-pos.xy*rate.w/pos.w)/pos.w*pixels*vec2(1.,-1.);
  float lengthPx=length(slope)*.008;
  float size=clamp((.013+.038*grain.w)*pixels.y/pos.w,1.46,4.8)+heat*2.7;
  float trail=clamp(lengthPx/size,0.,3.7);
  vec2 tangent=lengthPx>.001?normalize(slope):vec2(1.,0.);
  axis=vec3(tangent,1.+trail);
  gl_PointSize=size*axis.z;
  gl_Position=pos;
  float glint=max(0.,sin(time*(1.+grain.z)+grain.x*52.));
  float shine=glint*glint*glint*glint;
  vec3 tone=mix(vec3(.48,.69,.97),vec3(1.,.77,.5),smoothstep(.58,.93,grain.y));
  tone=mix(tone,flash,clamp(front,0.,1.));
  float gain=.22+grain.w*.37+.23*shine+front*.55;
  // Soft grains have a strict screen-space cap, including during zoom.
  if(grain.w>(band<0.?.235:.7)&&band!=0.){
    float width=band>0.?band*.121:3.64;
    gl_PointSize=clamp(width*pixels.y/pos.w,9.,min(112.,pixels.y*.147));
    axis.z=1.44;
    gain=.054+.015*shine+.07*front;
    ripple=-1.-grain.w*21.;
  }
  glow=vec4(tone*gain+lit*(ripple<0.?.29:1.04),zone*smoothstep(.44,1.7,-eye.z));
}`

export const fragment=`
varying vec4 glow;
varying vec3 axis;
varying float ripple;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float y=dot(q,vec2(-axis.y,axis.x))*axis.z;
  float x=dot(q,axis.xy);
  float d=x*x+y*y;
  float core=(1.-smoothstep(.016,.68,d))*(.7+.3*x);
  if(ripple<0.){
    vec2 uv=vec2(x,y)*3.+ripple;
    float wisp=.7*n2(uv)+.3*n2(uv*2.35);
    core=max(0.,1.-d)*max(0.,1.-d)*(.18+1.66*wisp*wisp);
  }
  if(ripple>0.){
    float ring=1.-smoothstep(.0,.13,abs(sqrt(d)-ripple));
    core=.48*ring+.75*(1.-smoothstep(.0,.076,d))+.2*core;
  }
  gl_FragColor=vec4(glow.rgb,glow.a*core);
}`
