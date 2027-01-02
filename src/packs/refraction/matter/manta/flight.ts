import {frame} from '../scene.js'

// The tips trace the stroke of the shoulders a little later. Integrate the
// tangent along each flexible wing so raising a tip never lengthens it.
export const swim=frame+`
float beat(float t){
  return 1.15*bell((t-1.42)*4.7)-.93*bell((t-1.85)*5.45)
    +1.24*bell((t-2.4)*4.)-.92*bell((t-2.88)*4.5)
    +.96*bell((t-3.91)*4.4)-.74*bell((t-4.27)*6.8)
    -.23*bell((t-4.53)*5.6)+1.04*bell((t-4.96)*6.1)-.84*bell((t-5.51)*4.)
    +.74*bell((t-5.97)*4.);
}
vec3 pathAt(float t){
  float rise=smoothstep(.57,2.14,t),after=grow(t-uHit,1.67);
  float level=.33+2.35*rise+.83*bell((t-2.85)*2.1)+.33*bell((t-3.77)*3.2)
    -2.50*smoothstep(3.43,4.76,t)+1.55*after*after;
  float arc=1.51-.69*smoothstep(2.84,3.54,t);
  float x=1.71*outAt(1.25,2.65,t)-arc*bell((t-2.96)*1.01)*outAt(3.92,uHit,t);
  float s=clamp((t-3.05)/(uHit-3.05),0.,1.);
  float z=-5.15+1.64*smoothstep(.68,3.2,t)+3.51*pow(s,1.88)+1.55*grow(t-uHit,2.4);
  return vec3(x*uDirection*uPath,level,z);
}
vec3 pose(vec3 p,float t){
  float bank=uDirection*(.39*bell((t-1.64)*3.)-.96*bell((t-2.67)*2.5)+.32*bell((t-3.64)*3.23));
  float pitch=.15+.47*bell((t-3.84)*2.68)-.15*bell((t-uHit)*4.6)-.31*bell((t-5.1)*4.3);
  float turn1=.97*bell((t-2.18)*1.77)-.58*bell((t-3.32)*2.66)+.18*bell((t-5.8)*3.6);
  p.yz=spun(pitch)*p.yz;
  p.xy=spun(bank)*p.xy;
  p.xz=spun(turn1*uDirection*uPath)*p.xz;
  p+=pathAt(t);
  p.y=max(.034,p.y);
  return p;
}
vec3 ray(vec2 uv,float t,float up){
  float x=uv.x*2.-1.,s=abs(x),back=uv.y,b=s*s;
  float span=(uLayout<.5?3.12:uLayout<1.5?2.69:3.34)*uSize;
  float delta=.31*b*uPath+.15*back;
  vec2 wing=(unitAt(beat(t-.06*back))+4.*unitAt(beat(t-.5*delta))+unitAt(beat(t-delta)))/6.;
  float head=bell((s-.126-.021*back)*19.),hood=bell((s-.44)*4.);
  float nose=1.15+.13*outAt(.15,.43,s)+(.44+.14*uLayout)*head-s*(.49+.24*uLayout)-.88*b;
  float sweep=1.-pow(max(0.,1.-s),3.);
  float edge=mix(-1.22,nose-1.12*(1.-s),sweep);
  if(uLayout>.5&&uLayout<1.5){
    nose+=.34*hood+.37*s;
    edge-=.64*hood-.37*s;
  }
  if(uLayout>1.5)edge-=(.32*s*b+.35*bell((s-.82)*13.))*outAt(.91,1.,s);
  edge+=.16*sin(6.283*s+.45*uLayout)*s*(1.-s);
  float z=mix(nose,edge,back);
  float broad=outAt(.02,.31,s),foil=max(0.,sin(3.14159*back));
  float thickness=up*sqrt(foil)*(.24*broad+.06*(1.-s));
  vec3 p=vec3(x*span*wing.x,s*span*wing.y+thickness+.13*foil*outAt(.86,1.,s)+.11*head*(1.-back),z);
  p.x+=sign(x)*.085*head*pow(1.-back,3.);
  p.y+=.14*head*bell((back-.1)*8.);
  return pose(p,t);
}
float leaves(vec2 q){
  float s=abs(q.x*2.-1.);
  return uHit+.16+.82*s+.58*q.y+.13*sin(17.*s+q.y*8.+uPattern);
}
`
