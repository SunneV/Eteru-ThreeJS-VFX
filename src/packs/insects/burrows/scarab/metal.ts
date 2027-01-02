// Directional interference and a streak of reflected sky across a pitted
// cuticle. The warm rim picks out worn denticles and the elytral seam.
export const armor=`
vec3 metal(Hit h,float wear,float brightness,bool wingCase){
  vec3 p=wingCase?vec3(h.uv*1.691,uPattern):h.rest;
  float dust=lattice(101.*p+uPattern);
  float pore=smoothstep(.682,.878,dust);
  float flake=lattice(226.*p+uPattern);
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  float rim=fresnel(n,v,1.97);
  float film=.51+.369*cos(5.1*dot(n,v)+.13*uPattern+.71*dust)+.089*flake;
  vec3 copper=vec3(.362,.103,.015);
  vec3 green=mix(uBody,vec3(.007,.514,.293),.594);
  vec3 c=mix(copper,green,film);
  c=mix(c,vec3(.013,.018,.127),.582*smoothstep(.14,.873,-r.y));
  c*=.086+.418*keyed(n)+.319*backlit(n)+.134*flake;
  c+=mix(vec3(.184,.072,.013),vec3(.114,.466,.587),smoothstep(-.239,.524,r.y))*.109;
  c+=vec3(.045,.236,.297)*bell((r.y-.197+.12*r.x)*11.);
  c+=vec3(.011,.231,.329)*rim*smoothstep(-.233,.562,r.y);
  c+=vec3(.174,.063,.008)*bell((r.y+.274-.129*r.z)*8.71);
  c+=uGlow*(.462*gloss(n,v,64.)+.127*rim+.47*wear);
  c+=vec3(.746,.856,.936)*(.797*sky(n,v)+.437*gloss(n,v,283.));
  c*=1.-.62*pore;
  return c*brightness;
}
`
