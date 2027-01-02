// One small program per finish. `pattern` paints the plates and must leave
// plane, seam, stamp and level for the wounds, lodging for the windows. `gloss` adds what the metal
// mirrors. Both run in the frame of the hull, so nothing swims in flight.
const plates=(x,y,shift,groove)=>`
  vec3 plane=abs(facetNormal);
  vec2 panelUV=plane.x>max(plane.y,plane.z)?facetPos.zy:plane.z>plane.y?facetPos.xy:facetPos.xz;
  panelUV*=vec2(${x},${y});
  vec2 width=clamp(fwidth(panelUV),.0001,1.);
  panelUV.x+=${shift}*floor(panelUV.y);
  vec2 local=fract(panelUV);
  vec2 cell=floor(panelUV);
  float stamp=fract(dot(fract(cell*vec2(.1031,.11369)),vec2(41.53,43.53)));
  vec2 dist=min(local,1.-local);
  vec2 channels=smoothstep(vec2(.003),width+vec2(${groove}),dist);
  float seam=1.-min(channels.x,channels.y);
  float level=1.-smoothstep(.048,.36,max(width.x,width.y));
  float high=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
  float low=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
  float rich=(high-low)/max(high,.0001);
`
// What a polished plate sees: the star, the planet below and a pale belt.
const mirror=`
  vec3 bounce=reflect(-sight,normal);
  float disc=clamp(dot(bounce,sun),0.,1.);
  float disc4=disc*disc*disc*disc;
  float disc32=disc4*disc4;disc32*=disc32;disc32*=disc32;
  float ground=smoothstep(-.15,.8,dot(bounce,planet));
  float belt=exp(-26.*(dot(bounce,sun)-.16)*(dot(bounce,sun)-.16));
  vec3 sphere=vec3(.018,.027,.052)+planetTint*(.5*ground+.13*belt)+vec3(1.,.87,.66)*(.42*disc4+4.6*disc32);
  float grazing=rim*rim*rim;
  grazing*=rim*rim;
`
// Vanguard cladding has broad overlapping plates, recessed service bays
// and brushed wear along the flight axis. Small marks disappear before
// they reach subpixel size, including on distant escorts in a formation.
const titanium={
  material:{roughness:.5,metalness:.34},
  pattern:plates(1.43,4.6,.367,.009)+`
  vec2 texel=vec2(.007)+width;
  float split=step(.51,stamp)*abs(local.x-.27-.3*step(.81,stamp));
  float joint=step(.51,stamp)*(1.-smoothstep(.0,texel.x,split));
  float rebate=step(.69,stamp)*smoothstep(.032,.068,dist.y)*(1.-smoothstep(.145,.185,dist.y));
  rebate*=smoothstep(.038,.061,dist.x)*(1.-step(.58,rich));
  float slot=step(.76,stamp)*step(.5,local.y);
  float bay=slot*smoothstep(.04,.087,dist.y)*smoothstep(.075,.105,dist.x);
  float louver=smoothstep(.24,.34,abs(fract(local.x*13.)-.5));
  float flange=1.-smoothstep(.003,.01+width.y,abs(dist.y-.035));
  flange*=smoothstep(.02,.07,dist.x);
  seam=max(seam,joint*.68);
  float grain=patina(panelUV*vec2(2.3,4.5));
  float face=.89+.22*stamp+.15*(grain-.5);
  float lip=(1.-seam)*flange;
  float lodged=bay*(1.-smoothstep(.018,.085,width.x));
  float lodging=(1.-smoothstep(.9,1.,rich))*(1.-.6*bay*level);
  diffuseColor.rgb*=mix(.96,face*(1.-.17*rebate-.5*seam-.44*lodged),level);
  diffuseColor.rgb+=vec3(.039,.042,.044)*level*(.65*lip+.72*louver*lodged);
  diffuseColor.rgb*=.79+.21*smoothstep(-.7,.2,facetNormal.y);`,
  rough:'.095*(stamp-.5)+.28*seam-.14*lip+.09*bay',
  gloss:mirror+`
  vec3 horizon=mix(planetTint,vec3(.92,.9,.82),.43);
  outgoingLight+=sphere*(.025+.29*grazing)*(1.-.92*level*seam);
  outgoingLight+=horizon*(.024*lip+.017*lodged*louver)*level*(.24+.76*key);`
}
const porcelain={
  material:{roughness:.34,metalness:0},
  pattern:plates(.46,2.9,.31,.008)+`
  // Hairlines follow the length of a shell and only a few cross it, so it
  // never reads as masonry. One line in four is inlaid with gold.
  float gild=smoothstep(.45,.62,rich)*step(diffuseColor.b,diffuseColor.r);
  float lodging=1.-gild;
  float hair=1.-channels.y;
  seam=max(hair,(1.-channels.x)*step(.8,stamp));
  float vein=hair*step(.74,chipGrain(vec2(cell.y,3.7)))*(1.-gild)*level;
  diffuseColor.rgb*=mix(1.,.975+.05*stamp-.2*seam*(1.-vein),level);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.4,.1),vein*.85);
  // Undersides fall into a cool shade, so white shells keep their form.
  diffuseColor.rgb*=mix(vec3(.62,.68,.8),vec3(1.),smoothstep(-.75,.45,facetNormal.y));
  gild=max(gild,vein*.7);`,
  rough:'-.12*gild',
  gloss:mirror+`
  float satin=.5+.5*dot(normal,sun);
  outgoingLight+=diffuseColor.rgb*(1.-gild)*(.055*satin*satin+planetTint*.05*(1.-satin));
  outgoingLight+=sphere*(1.-gild)*(.035+.8*grazing);
  vec3 leaf=diffuseColor.rgb*vec3(1.7,1.5,1.25);
  outgoingLight=mix(outgoingLight,outgoingLight*.45+leaf*(sphere*2.3+.1),gild);`
}
const iron={
  material:{roughness:.74,metalness:.2},
  pattern:plates(.62,1.24,.5,.007)+`
  // Castings of many sizes: some plates are halved again, across or along.
  float halved=step(.45,stamp),across=step(.72,stamp);
  float weld=mix(abs(local.x-.62),abs(local.y-.4)*.5,across);
  float bead=mix(width.x,width.y*.5,across);
  seam=max(seam,halved*(1.-smoothstep(.003,.006+bead,weld)));
  float ledge=(1.-seam)*(1.-smoothstep(.012,.02+width.y,abs(dist.y-.022)));
  float tone=fract(stamp*7.3+halved*(across>.5?step(.4,local.y):step(.62,local.x))*.37);
  float paint=smoothstep(.7,.85,rich)*smoothstep(.2,.32,high);
  float lodging=1.-paint;
  float hazard=paint*smoothstep(.66,.74,high);
  float grime=patina(facetPos.xy*2.1+facetPos.z*1.7);
  float flake=patina(facetPos.xz*9.+facetPos.y*7.3);
  // The brightest orange carries broad warning bars. All paint is chipped.
  float bar=facetPos.x*2.6+(plane.y>plane.z?facetPos.z:facetPos.y)*2.6;
  float soft=fwidth(bar)+.001;
  float black=smoothstep(.5-soft,.5+soft,abs(fract(bar)*2.-1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.011,.011),hazard*black*(1.-smoothstep(.3,.9,soft)));
  float chip=smoothstep(.6,.72,.6*flake+.4*grime+.16*seam*level);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.042,.038),paint*chip*.85);
  float rust=smoothstep(.58,.9,grime+.2*seam*level)*(1.-paint);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.038,.013),rust*.5);
  diffuseColor.rgb*=mix(.92,.8+.42*tone-.62*seam,level)*(.8+.42*grime);
  diffuseColor.rgb+=vec3(.05,.045,.04)*ledge*level;
  // Heavy bolts beside the joints.
  vec2 bolt=vec2(fract(panelUV.x*15.)-.5,(dist.y-.05)*7.6);
  diffuseColor.rgb+=.07*(1.-smoothstep(.13,.24,length(bolt)))*(1.-smoothstep(.1,.35,width.x*15.))*step(.3,stamp);`,
  rough:'.18*(grime-.5)-.2*chip*paint',
  gloss:`
  outgoingLight+=vec3(.36,.31,.28)*rim*rim*(.2+.8*key)*(.4+.6*flake);
  outgoingLight+=planetTint*(.05+.16*rim)*rim*(.35+.65*fill);`
}
export const finishes={titanium,porcelain,iron}
export const finishOf=key=>finishes[key]??titanium
