// Distinct fronts for the loss of wing scales. The hinge always retains
// some time to carry the remaining wing. A sweep can run along the rim,
// leave the eyes or veins behind, or start on the side leaning into a turn.
const fronts={
  admiral:'.84*root+.13*side*uDirection+.112*sin(8.*v+3.*s)',
  malachite:'.67*root+.29*vein+.083*cos(turn*v)+.095*k',
  peacock:'.74*root+.58*bell((s-.704)*5.4)*bell((v-.41-.086*k)*6.)+.083*k',
  oakleaf:'.49*root+.23*v+.35*step(0.,side*uDirection)+.044*cos(27.*s)',
  luna:'.51*root+.39*(1.-v)+.18*(1.-k)+.093*vein',
  comet:'.66*root+.24*cos(turn*(v+.51*s)+side)+.18*(1.-k)+.11',
  owl:'.56*root+.17*(1.-v)+.4*k*bell((s-.69)*5.3)+.094*vein',
  atlas:'.46*root+.31*floor(v*5.)*.25+.17*step(.41,s)+.11*k',
  morpho:'.59*root+.37*(1.-v)+.11*cos(v*9.+side*1.57+3.1*s)',
  glasswing:'.49*root+.31*vein+.14*abs(2.*v-1.)+.16*step(.872,s)',
  frost:'.6*root+.21*(1.-k)+.16*vein+.16*abs(v-.36)',
  swordtail:'.68*root+.32*(1.-v)+.13*sin(v*7.+2.*s)',
  monarch:'.56*root+.39*(1.-v)+.15*vein+.1*sin(17.*v+9.*s)',
  jay:'.54*root+.22*floor(v*7.)/6.+.14*vein+.18*step(.5,fract(6.*s+3.4*v))',
  sunset:'.63*root+.13*floor(4.*v)/3.+.16*cos(18.*s+3.*v)+.125',
  birdwing:'.56*root+.12*cos(turn*v)+.27*(1.-k)+.16*vein'
}

// Both shaders sample this same time field. A particle starts at the
// deformed point in space at the instant that point loses its pigment.
export function erosion(form){
  return `
float veinAt(float s,float v){return v*uCount+.37*sin(3.14159*s)*(1.-2.*v)+.05*sin(11.*s);}
float shedAt(vec2 uv,float k,float side){
  vec3 cell=vec3(uv*vec2(24.,32.),uPattern+side+7.*k);
  float s=uv.x,v=uv.y,root=1.-s;
  float vein=abs(2.*fract(veinAt(s,v))-1.);
  float front=${fronts[form]};
  return uShed+.917*clamp(front,0.,1.05)+.219*(lattice(cell)-.5);
}
`
}
