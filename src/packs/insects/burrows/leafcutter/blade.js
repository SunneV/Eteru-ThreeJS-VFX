import {bell,clamp} from '../../../../shared/meadow/motion.js'
import {bed} from './score.js'

export const width=x=>1.814*Math.sqrt(Math.max(.003,1-x*x/20.43))
export const edge=(p,x)=>width(x)-p.depth*Math.sqrt(Math.max(0,1-(x/p.radius)**2))
export const top=(x,z,sag)=>{
  const main=.064*bell(10.2*z)*(1.08-.152*x)
  const side=.011*bell(5*Math.sin(4.29*x-3.731*Math.abs(z)-.327*z*z))
  return bed+.037*x+.064*z*z-.151*Math.abs(z)+sag*(1+.124*x)+main+side
}
export const arch=(p,x)=>.5+Math.asin(clamp(x/p.radius,-1,1))/Math.PI
export const at=(p,q)=>p.radius*Math.sin(Math.PI*(q-.5))

// The carrier and every point on either face of the blade use the same
// hinge. The minim and its shadow still live in leaf coordinates.
export const attachment=`
uniform vec4 uCut,uHaul,uSail;
uniform float uRadius,uDepth;
float width(float x){
  return 1.814*sqrt(max(.003,1.-x*x/20.43));
}
float wound(float x){
  float u=x/uRadius;
  return width(x)-uDepth*sqrt(max(0.,1.-u*u));
}
float top(float x,float z){
  float mainRib=.064*bell(10.2*z)*(1.08-.152*x);
  float sideRib=.011*bell(5.*sin(4.29*x-3.731*abs(z)-.327*z*z));
  return ${bed}+.037*x+.064*z*z-.151*abs(z)+uCut.x*(1.+.124*x)+mainRib+sideRib;
}
void carried(inout vec3 p,inout vec3 n){
  float tip=width(uRadius);
  p-=vec3(uRadius,top(uRadius,tip),tip);
  float curl=.159*uSail.w;
  p.y+=uHaul.w*p.x*p.x+curl*p.x*p.z;
  n=normalize(n-n.y*vec3(2.*uHaul.w*p.x+curl*p.z,0.,curl*p.x));
  p.yz=spun(uSail.y)*p.yz;n.yz=spun(uSail.y)*n.yz;
  p.xy=spun(-uSail.x)*p.xy;n.xy=spun(-uSail.x)*n.xy;
  p.xz=spun(uSail.z)*p.xz;n.xz=spun(uSail.z)*n.xz;
  p+=uHaul.xyz;
  p.x*=uDirection;n.x*=uDirection;
}
`
