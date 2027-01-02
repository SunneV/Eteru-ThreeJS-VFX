// The axis comes from the same stroke as the costa. The plates transmit
// the beat and pronation. The full backward fold happens outside the socket.
export function rock([fore,hind]){
  return `
uniform vec4 uAxis[4];
void rock(inout vec3 p,inout vec3 n){
  float side=sign(p.z);
  bool rear=p.x<0.;
  int i=(rear?2:0)+(side>0.?1:0);
  vec3 pin=rear?vec3(${hind}):vec3(${fore});
  vec3 a=uAxis[i].xyz;
  mat2 pitch=spun(.26*sin(a.z));
  mat2 raise=spun(-.77*a.y);
  mat2 sweep=spun(.22*sin(a.x));
  p.z*=side;n.z*=side;
  p-=pin;
  p.xy=pitch*p.xy;n.xy=pitch*n.xy;
  p.yz=raise*p.yz;n.yz=raise*n.yz;
  p.xz=sweep*p.xz;n.xz=sweep*n.xz;
  p+=pin;
  p.z*=side;n.z*=side;
}
`
}

// Soft local occlusion under the two saddles and along the breastplate.
// Measure in rest space so it stays locked to all four root positions.
export function shelter({hinge:[fore,hind],radius,neck}){
  return `
float saddle(vec3 point){
  vec3 q=point*vec3(.63,1.,.876)/${radius};
  return 1.-smoothstep(.166,.589,length(q));
}
vec3 shelter(vec3 pos,float part){
  vec3 p=vec3(pos.xy,abs(pos.z));
  float root=max(saddle(p-vec3(${fore})),saddle(p-vec3(${hind})));
  float band=1.-smoothstep(.0,.278,abs(p.z/${radius}-.64));
  float low=1.-smoothstep(-.85,-.242,p.y/${radius});
  float neck=smoothstep(.552,1.,p.x/${neck});
  float under=max(low*(.45+.49*band),.749*neck);
  float mask=part<.5?.661:part<1.6?.391:part<2.125?.537:.162;
  return 1.-vec3(1.,.83,.572)*mask*max(root,under);
}
`
}
