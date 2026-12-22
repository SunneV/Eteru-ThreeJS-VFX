// A wing on the back of the caster, one side at a time. A beat has three
// parts: the arm rises slowly with its hand folded in, strikes down fast with
// everything spread, and swings back into the glide. It starts at the
// shoulder; elbow, hand and feathers follow one after another.
// Uniforms: `life`, `lively` (how much it trembles), `reach`, `strokes`: the
// beats of a loop as (start, length, strength).
// s runs along the arm, `side` is -1 or 1, mirror x with it afterwards.
export const wingArm=`
uniform float life,lively,reach;
uniform vec3 strokes[3];
// x: up 1, down -1, y: hand folded in, z: air pressed under the wing.
vec3 beatAt(float t){
  vec3 sum=vec3(0.);
  for(int i=0;i<3;i++){
    float u=fract(t-strokes[i].x)/strokes[i].y;
    sum+=strokes[i].z*vec3(smoothstep(0.,.5,u)-1.95*smoothstep(.5,.78,u)+.95*smoothstep(.8,1.5,u),
      smoothstep(0.,.28,u)*smoothstep(.62,.46,u),smoothstep(.5,.62,u)*smoothstep(1.15,.72,u));
  }
  return sum;
}
vec3 armAt(float s,float lift,float spread,float late,float beat,float side){
  float t=life-late+(side>0.?.003:0.),glide=sin(6.2832*t);
  vec3 near=beatAt(t)*beat,mid=beatAt(t-.012)*beat,far=beatAt(t-.026)*beat;
  // A wing that already stands high has little way left to rise.
  float up=near.x>0.?clamp(1.7*(1.48-lift),.1,1.):1.;
  float a=lift+.52*up*near.x+.05*glide*beat,b=-.36+.22*mid.y-.16*mid.z+.1*mid.x,c=-.62-.7*far.y+.75*far.z-.06*glide*beat;
  a+=.03*wander(life,.4+side).x*lively;
  vec3 p=vec3(.13,2.35-.16*mid.x,-.12);
  float l1=min(s,.3),l2=clamp(s-.3,0.,.28),l3=max(0.,s-.58),k=3.3*spread*reach*(1.-.08*mid.y);
  p.xy+=k*(l1*vec2(cos(a),sin(a))+l2*vec2(cos(a+b+.36),sin(a+b+.36)));
  float bend=a+b+.36+c*min(1.,l3/.3);
  p.xy+=k*l3*vec2(cos(bend),sin(bend));
  // Up goes back, the stroke comes forward.
  p.z-=.42*s*s*spread+s*(.55*mid.x-.35*far.z);
  return p;
}
// Direction in which a feather lies: down at the shoulder, outward at the
// tip. It closes while the wing rises and opens and bends up in the stroke.
float layAt(float s,float lift,float late,float beat){
  vec3 w=beatAt(life-late-.02-.02*s)*beat;
  return mix(-1.72,-.12+.3*lift,smoothstep(.02,1.,s))+(.62*w.z-.4*w.y+.16*w.x)*(.25+.75*s);
}
`
// The same arm at any moment of the loop: `late` is the moment itself. Trails
// and thrown matter use it to know where a wing was.
export const wingThen=wingArm.replace('uniform float life,','uniform float ').replaceAll('life-late','late').replaceAll('life','late')
