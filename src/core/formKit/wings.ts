// A spread wing at rest, x to the side: an arm of three parts and the lie of its
// feathers. It has no motion of its own. The form carries every point with a
// flight of src/shared/wings, where the wings are masses that hang on a body.
// Uniform: `reach`. s runs along the arm, `lift` is its angle at the shoulder.
export const wingArm=`
uniform float reach;
vec3 armAt(float s,float lift,float spread){
  float l1=min(s,.3),l2=clamp(s-.3,0.,.28),l3=max(0.,s-.58),bend=lift-.62*min(1.,l3/.3);
  vec3 p=vec3(.13,2.35,-.12-.42*s*s*spread);
  p.xy+=3.3*spread*reach*((l1+l2)*vec2(cos(lift),sin(lift))+l3*vec2(cos(bend),sin(bend)));
  return p;
}
// Direction in which a feather lies: down at the shoulder, outward at the tip.
float layAt(float s,float lift){return mix(-1.72,-.12+.3*lift,smoothstep(.02,1.,s));}
`
