import {frame} from '../../../core/choreography/variation.js'

// A directional wash crosses the relief only at the two ends of the take.
// During the shot there is no scaling or dissolving of the subject.
export const light=frame+`
void curtain(Hit h){
  float lead=min(uT,uDuration-uT);
  if(lead<.687){
    float diagonal=dot(h.pos,vec3(uDirection*.052,.091,.014));
    float phase=clamp(.19+diagonal+.214*lattice(h.pos*8.),0.,1.);
    if(phase>smoothstep(.046,.687,lead))discard;
  }
}
vec3 silk(Hit h,vec3 color,float polish,float scatter){
  vec3 n=h.normal,v=h.view;
  float edge=fresnel(n,v,2.7),direct=keyed(n);
  float translucent=smoothstep(.03,.94,dot(-n,KEY));
  float rim=max(0.,dot(n,vec3(.61,.46,-.57)));
  vec3 shade=mix(vec3(.24,.19,.32),vec3(1.02,.93,.84),direct);
  shade+=vec3(.11,.18,.218)*(.5+.5*n.y);
  shade+=vec3(1.,.51,.35)*translucent*scatter;
  vec3 c=color*shade;
  c+=mix(vec3(.091,.165,.25),uGlow*.56,rim)*edge;
  c+=polish*(.35*gloss(n,v,36.)+.83*gloss(n,v,169.));
  return c;
}
`
// Only the facets facing the observer turn dark. The pseudopupil moves
// as either the camera or the head turns, even on a paused frame.
export const facets=`
vec3 facetedEye(Hit h,vec3 honey,vec3 border,float cutoff,float scale){
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  float core=dot(n,v);
  float pupils=smoothstep(cutoff-.013,cutoff+.014,core);
  float glint=smoothstep(.988,.999,dot(r,normalize(vec3(-.69,.71,.67))));
  float pin=smoothstep(.997,1.,dot(r,normalize(vec3(.244,.519,1.))));
  vec3 q=h.rest*scale;
  vec3 facets=cos(q.yxz*5.7+1.36*sin(3.75*q.zyx));
  float shell=.949+.061*dot(facets,vec3(.61,.36,.33));
  vec3 c=mix(border,honey,smoothstep(.23,.91,core));
  c=mix(c,vec3(.017,.002,.013),pupils);
  c=silk(h,c*shell,.226,.08);
  c+=mix(vec3(.028,.014,.024),vec3(.21,.126,.041),smoothstep(.2,.8,r.y))*.279;
  c+=vec3(1.,.945,.799)*(1.429*glint+1.113*pin+.311*gloss(n,v,74.));
  return c;
}
`
