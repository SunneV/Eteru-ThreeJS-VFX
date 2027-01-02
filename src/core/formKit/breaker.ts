// Cross-section of a breaking wave, one unit high: from the back foot (v 0)
// over the crest and the lip (about .55) down the hollow face to the front
// foot (1). x points ahead. `c` 0 is a swell, 1 has curled over.
export const breaker=`
vec2 bend(vec2 a,vec2 b,vec2 c,vec2 d,float f){
  return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
}
vec2 breakerAt(float v,float c){
  vec2 P[9];
  P[0]=vec2(-1.55,0.);P[1]=vec2(-.95,.22);P[2]=vec2(-.42,.66);P[3]=vec2(-.02+.22*c,.97);
  P[4]=vec2(.12+.6*c,1.-.2*c);P[5]=vec2(.13+.68*c,.93-.52*c);P[6]=vec2(.1+.16*c,.74-.02*c);P[7]=vec2(.1-.05*c,.26);P[8]=vec2(.36,0.);
  float x=clamp(v,0.,.9999)*8.;
  int i=int(x);
  return bend(P[max(i-1,0)],P[i],P[i+1],P[min(i+2,8)],x-float(i));
}
`
