import {frame} from '../scene.js'

// Every ring of the spine visits the same route as the head. As the head
// accelerates, the delay closes first at the neck and then along the tail.
export const spine=frame+`
float lagAt(float s,float t){
  float lengthInTime=2.68-.74*smoothstep(3.92,4.87,t);
  return (s*lengthInTime+.026)/(1.+.82*max(0.,t-uHit));
}
vec3 unwind(vec3 p,float s,float now){
  // When the head arrests, the airborne tail still has angular momentum.
  float late=smoothstep(.02,.4,s);
  float sweep=late*smoothstep(4.21,5.51,now);
  p.xz=spun(-uDirection*2.82*sweep)*p.xz*(1.-.41*sweep);
  p.y*=1.-.91*sweep;
  return p;
}
float lag(float s){return lagAt(s,uT);}
float width(float h){
  return .65+1.04*h*uSize+.17*sin(5.32*h+uPattern);
}
vec3 climb(float t){
  float h=smoothstep(.49,3.83,t);
  float a=-.32+(uPath-1.)*.63+(2.32+.34*uLayout)*(t-3.85);
  float y=.38+3.82*h+.16*sin(a*1.63+uPattern);
  vec2 coil=vec2(uDirection*sin(a),cos(a))*width(h);
  coil+=vec2(.26*sin(4.4*h+uPattern),.17*sin(3.2*h))*h;
  return vec3(coil.x,y,coil.y-1.98*smoothstep(2.73,3.94,t));
}
vec3 pathAt(float t){
  const float vault=4.06;
  if(t<vault)return climb(t);
  float span=uHit-vault;
  float x=(t-vault)/span;
  vec3 start=climb(vault);
  vec3 urge=start+(climb(vault+.01)-climb(vault-.01))*(span/.06);
  // A cubic with the incoming tangent at the apex. The last tangent places
  // the *nose*, 1.12 m ahead of the neck, at the registered hit point.
  vec3 dive=normalize(vec3(-.72*uDirection,-.78,.39*uPath));
  vec3 end=vec3(0.,.15,0.)-1.12*dive;
  if(x>=1.)return end+8.22*dive*(x-1.);
  vec3 turnIn=end-2.74*dive;
  float a=1.-x;
  return a*a*(a*start+3.*x*urge)+x*x*(x*end+3.*a*turnIn);
}
mat3 axesAt(float t){
  vec3 v=pathAt(t+.017)-pathAt(t-.017);
  vec3 aim=normalize(v+vec3(.00001,0.,.00001));
  // The pole follows the roll over the apex. A world-up cross product
  // would turn the jaw by half a revolution during the vertical plunge.
  float roll=smoothstep(4.06,4.43,t);
  vec3 right=normalize(cross(vec3(roll*uDirection,1.-roll,0.),aim));
  vec3 top=cross(aim,right);
  float tilt=-uDirection*(.17+.28*bell((t-4.43)*5.3))+.11*sin(t*4.6+uPattern);
  vec3 bank=cos(tilt)*right+sin(tilt)*top;
  return mat3(bank,cross(aim,bank),aim);
}
float presence(float t){return smoothstep(.62,1.52,t)*outAt(uHit+.18,uHit+.35,t);}
float girth(float s,float t){
  float wave=.02*sin(s*36.-uT*6.)+.043*bell((s-.14)*14.);
  return (.251+wave)*presence(t)*outAt(.33,1.,s);
}
`
