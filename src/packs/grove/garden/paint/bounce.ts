// The volume follows the resting branches. The fourth channel is local
// extinction, sampled beside the sun probe, in the same texture lookup.
// Filter the broad shapes at vertices and keep the brushwork per fragment.
export const leafLight=`
vec3 bounced(vec3 c,vec3 n,vec3 eye,float pass,float clear,float open,float value,float pigment){
  float facing=clamp(dot(n,eye),-1.,1.);
  float edge=1.-abs(facing);
  float sunward=dot(n,sun);
  float horizon=visibility.z;
  float hollow=clamp(visibility.w*.88+(1.-open)*.16,0.,1.);
  float sky=clamp(.53+.47*n.y,0.,1.);
  float flicker=clamp(value-.42,-.22,.3);
  float rim=clamp(.64*edge*edge+.36*smoothstep(-.4,.15,-facing),0.,1.);
  // The lee side sees both a blue sky and light through a thin blade.
  // Avoid greening petals, berries and red autumn leaves with that fill.
  vec3 dye=light;
  #if defined(ACCENT) || defined(BLADE) || defined(CANOPY)
    if(customInk.r>=0.)dye=customInk;
  #endif
  float scatter=smoothstep(.15,.83,clear+.21*sky+.13*flicker);
  float rimLight=rim*scatter*(.59+.42*shine);
  float soft=(.12+.88*horizon)*(1.-pass);
  float halfTone=.38+.62*clamp(pigment+.27*flicker,0.,1.);
  float trans=clamp(dot(eye,-sun),0.,1.);
  float back=(.46+trans*trans)*max(.0,-sunward);
  vec3 gold=dye*vec3(1.09,1.,.61)+vec3(.09,.051,.016);
  vec3 cool=dye*vec3(.48,.65,.82)+vec3(.07,.116,.166);
  vec3 fill=halfTone*mix(cool,gold,.17+.18*sky);
  c+=fill*soft*(.155+.19*rim+.095*max(0.,-n.y));
  float underside=clamp(.11-.63*n.y-.31*eye.y,0.,1.);
  c+=cool*underside*halfTone*(.062+.095*rim);
  c+=gold*halfTone*(.156*rimLight+.172*clear*back);
  c*=1.02+.082*scatter-.18*hollow-.073*(1.-pass);
  // Lay a second wash in the coloured midtones. Keep silver needles,
  // sunlit petal margins and the deepest gaps free of the extra pigment.
  float peak=max(c.g,max(c.r,c.b));
  float chroma=peak-min(c.g,min(c.r,c.b));
  float wash=smoothstep(.024,.135,chroma)*(1.-smoothstep(.75,1.06,peak));
  float green=smoothstep(.027,.255,c.g-max(c.r,c.b));
  float high=smoothstep(.23,.89,c.g);
  c+=green*high*(vec3(.052,-.026,-.036)-.045*c);
  float grey=dot(c,vec3(.2126,.7152,.0722));
  float depth=1.-.53*smoothstep(.31,.74,chroma);
  vec3 colour=(c-grey)*(.099*depth)+c*.035;
  return c+wash*max(colour,-.21*c);
}

vec3 reflectedWood(vec3 c,vec3 n,vec3 eye,float pass,float seam,float v){
  float side=dot(n,vec3(.63,.08,-.77));
  float low=clamp(.5-.5*n.y,0.,1.);
  float edge=1.-clamp(abs(dot(n,eye)),0.,1.);
  float ambient=visibility.z*(1.-pass);
  float pool=.46+.54*max(side,0.);
  float groove=clamp(.87-1.11*seam+.71*stroke.y+(v-.42)*.27,0.,1.);
  vec3 sky=mix(vec3(.147,.236,.34),ochre,.26);
  vec3 sand=mix(ochre,vec3(.38,.29,.248),.32);
  vec3 pale=mix(sky,sand,clamp(.24+.63*low+.2*side,0.,1.));
  float cost=1.-.24*visibility.w;
  c+=pale*groove*(.043+.52*ambient*pool+.12*edge*edge);
  // Warm bounce under an exposed root. A second cool grazing light
  // separates overlapping toes without lifting the recesses equally.
  float base=1.-smoothstep(.0,.11,localPos.y/height);
  float under=base*smoothstep(-.26,.85,-n.y);
  float toe=clamp(.19+.61*groove+.3*side,0.,1.);
  c+=under*(sand*toe*(.155+.142*low)+sky*(.09+.26*edge));
  c*=cost*(1.015+.072*side+.13*groove);
  return c;
}
`
