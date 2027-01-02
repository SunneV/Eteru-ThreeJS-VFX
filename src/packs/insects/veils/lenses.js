// A sensor is dark when its optical axis faces the camera. The tiny lenses
// stay on the cuticle as the pseudopupil and reflection travel across them.
const species={
  emperor:`
  vec3 ray=normalize(p-vec3(.417,.081,.12));
  vec3 blue=mix(vec3(.051,.476,.384),vec3(.023,.12,.366),smoothstep(.067,.214,p.y));
  vec3 iris=mix(vec3(.251,.616,.132),blue,smoothstep(-.068,.06,p.y));
  float lenses=22.;
  `,
  demoiselle:`
  vec3 ray=normalize(p-vec3(.383,.061,.185));
  vec3 iris=mix(vec3(.113,.012,.007),vec3(.002,.021,.046),smoothstep(-.004,.088,p.y));
  float lenses=13.;
  `,
  lacewing:`
  vec3 ray=normalize(p-vec3(.495,.078,.204));
  vec3 iris=mix(vec3(.438,.093,.003),vec3(.983,.663,.044),smoothstep(-.017,.177,p.y));
  float lenses=15.;
  `
}

export function lenses(form){
  return `
vec3 compound(Hit h){
  vec3 p=vec3(h.rest.xy,abs(h.rest.z)),n=h.normal,v=h.view;
  ${species[form]}
  // An equal-area projection avoids stretched columns on the cheek.
  vec2 q=ray.xy*lenses*sqrt(2./max(.17,1.+ray.z));
  vec2 stepSize=vec2(1.,1.732);
  vec2 a=mod(q,stepSize)-.5*stepSize,b=mod(q+.5*stepSize,stepSize)-.5*stepSize;
  vec2 cell=dot(a,a)<dot(b,b)?a:b;
  float edge=max(abs(cell.x),dot(abs(cell),vec2(.5,.866)));
  float pixel=length(fwidth(q));
  float fine=1.-smoothstep(.21,.89,pixel);
  float inset=1.-smoothstep(max(.06,.346-.36*pixel),.526+.21*pixel,edge);
  float mottling=lattice(vec3((q-cell)*.49,uPattern));
  float grain=lattice(h.rest*143.+uPattern);
  float gaze=pow(max(0.,dot(n,v)),46.);
  vec3 shoulder=iris*(.29+.724*keyed(n))*(.84+.268*grain);
  vec3 c=mix(shoulder,vec3(.006,.009,.021),.986*gaze);
  vec3 skyRay=reflect(-v,n);
  float horizon=exp(-19.*abs(skyRay.y-.177-.091*skyRay.x));
  float zenith=smoothstep(.03,.93,skyRay.y);
  c+=mix(vec3(.015,.021,.012),vec3(.071,.17,.265),zenith)*(.68-.53*gaze);
  c+=vec3(.157,.22,.246)*horizon*(.57-.54*gaze);
  c*=1.+fine*(.353*(inset-.713)+.181*(mottling-.5));
  c+=vec3(.284,.481,.673)*fresnel(n,v,2.4)*(.132+.586*zenith);
  float flash=gloss(n,v,182.);
  float glint=pow(max(0.,dot(skyRay,normalize(vec3(.65,.39,.61)))),131.);
  c+=vec3(.976,.99,.846)*flash+vec3(.316,.514,.81)*glint;
  return c+vec3(.151,.207,.28)*gloss(n,v,33.)*(1.+fine*cell.y);
}
`
}
