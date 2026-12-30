// How a wing takes the light, shared by the sixteen flights and by the storm of
// them. A wing is no sheet of paper: veins stand up as ribs, the skin between
// two of them hangs like cloth on a line, rows of scales lie on it like tiles,
// and with the light behind it the colour burns through.
export const membrane=`
// The normal leant by a height, without a second picture for it.
vec3 leant(vec3 p,vec3 n,float height){
  vec3 a=dFdx(p),b=dFdy(p),q=cross(b,n),r=cross(n,a);
  float d=dot(a,q);
  return normalize(abs(d)*n-sign(d)*(dFdx(height)*q+dFdy(height)*r));
}
// From the hinge to the rim, the way every vein and every scale runs.
vec3 alongVein(vec3 p,float v){
  vec3 t=dFdx(p)*dFdy(v)-dFdy(p)*dFdx(v);
  return t/max(1e-9,length(t));
}
// 'cell' runs from -.5 to .5 between two veins. x: height, y: how much of the
// light that falls in from the side is lost in the fold.
vec2 relief(float s,float cell){
  float x=abs(cell)*2.,slack=smoothstep(.05,.32,s)*(1.-.55*smoothstep(.7,1.,s));
  float rib=smoothstep(.80,.97,x),sag=x*x;
  return vec2((.050*sag+.030*rib)*slack+.012*rib,(1.-sag)*slack);
}
// Tiles in rows, each with its tip over the next one. x: light and shade on
// one, y: its own brightness. Both fade before they can shimmer.
vec2 tiles(vec2 p,float seed){
  vec2 g=p*vec2(46.,64.);
  g.x+=.5*mod(floor(g.y),2.);
  vec2 q=fract(g)-.5;
  float near=1.-smoothstep(.35,1.1,length(fwidth(g)));
  float round=smoothstep(.62,.30,length(vec2(q.x,max(0.,q.y+.12))));
  return vec2(mix(1.,.72+.44*round+.16*q.y,near),cellular(vec3(floor(g),seed)));
}
// Colour that is built, not painted: it moves through blue, green and violet
// as the wing turns.
vec3 built(float turnTo,float at){
  return .52+.5*cos(6.283*(vec3(.02,.34,.66)+at+.62*turnTo));
}
`
