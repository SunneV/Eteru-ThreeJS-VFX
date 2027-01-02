// Materials that several forms share. Each one works in metres of the body
// ('q') and reads the three colours of the preset.
const colours='uniform vec3 deep,body,glow;\n'

// Ice: dark blue inside, facets of unequal tone, milky veils and cracks that
// lie under the surface, thin bright edges.
export const iceSkin=colours+`
vec3 iceSkin(Hit h,vec3 q,float id){
  float lit=keyed(h.normal),rim=fresnel(h.normal,h.view,2.4),sky=.5+.5*reflect(-h.view,h.normal).y;
  vec3 into=refract(-h.view,h.normal,.76);
  float facet=cellular(floor(h.normal*9.+20.)+id);
  float milk=strata((q+into*.16)*vec3(6.,2.6,6.)+id*9.);
  vec2 c=plates((q+into*.07)*vec3(7.,4.,7.)+id*5.);
  float seam=smoothstep(.07,0.,c.y-c.x)*smoothstep(.3,.6,milk);
  vec3 col=mix(deep*.08,deep*.62,.62*lit*lit+.28*facet*lit+.1*sky);
  col=mix(col,mix(deep,body,.55)*.5,smoothstep(.46,.78,milk)*(.35+.5*lit));
  col+=body*.42*seam*(.25+.75*lit);
  col+=mix(deep,body,.7)*.55*rim*sky;
  col+=mix(body,glow,.5)*h.edge*(.16+.5*lit);
  return col+glow*gloss(h.normal,h.view,70.)*(.5+.6*facet);
}
`

// Rock that is still hot inside: black crust, cracks that breathe with heat.
export const emberSkin=colours+`
vec3 emberSkin(Hit h,vec3 q,float id,float heat){
  float lit=keyed(h.normal),grain=strata(q*9.+id*7.);
  vec2 c=plates(q*3.4+id*11.+.35*grain);
  float gap=c.y-c.x,seam=smoothstep(.02+.2*heat*grain,0.,gap),warm=smoothstep(.42,0.,gap)*heat;
  vec3 crust=mix(vec3(.012,.009,.008),vec3(.075,.05,.04),lit*(.35+.8*grain));
  vec3 col=crust+deep*.55*warm*warm*(.4+grain);
  col+=mix(deep*.9,mix(body,glow,.55)*1.25,seam*heat)*seam*(.25+heat);
  return col+body*.25*fresnel(h.normal,h.view,3.)*heat;
}
`

// Rock and earth of any tone: strata, pits, lichen-free, dark in the hollows.
export const stoneSkin=`
vec3 stoneSkin(Hit h,vec3 q,float id,vec3 tone){
  float lit=keyed(h.normal),low=.5-.5*h.normal.y;
  float rough=strata(q*vec3(4.,7.,4.)+id*9.),fine=lattice(q*34.+id*3.);
  vec2 c=plates(q*2.6+id*5.+.3*rough);
  float gap=smoothstep(.09,0.,c.y-c.x)*smoothstep(.35,.6,rough);
  vec3 col=tone*mix(.09,.85,lit*lit)*(.5+.9*rough)*(.86+.28*fine);
  col*=1.-.72*gap;
  col*=1.-.4*low;
  return col+tone*h.edge*(.1+.4*lit)+tone*.12*fresnel(h.normal,h.view,4.);
}
`

// Polished metal with a warm sky and a dark ground in it. 'tone' is the
// colour of the metal, 'carve' (0..1) sinks a drawing into it.
export const metalSkin=`
vec3 metalSkin(Hit h,vec3 q,float id,vec3 tone,float carve){
  vec3 r=reflect(-h.view,h.normal);
  float lit=keyed(h.normal),sky=.5+.5*r.y,brushed=lattice(q*vec3(11.,90.,11.)+id*7.),worn=strata(q*6.+id*5.);
  float band=smoothstep(.42,.6,sky)*(1.-.55*smoothstep(.66,.86,sky))+.8*smoothstep(.9,1.,sky);
  vec3 col=tone*(.035+.3*band*(.45+.55*lit)+.17*lit)*(.72+.34*brushed)*(.6+.7*worn);
  col*=1.-.8*carve;
  col+=tone*h.edge*(.2+.6*lit)*(.4+.9*worn);
  return col+mix(tone,vec3(1.),.4)*gloss(h.normal,h.view,54.)*.7*(1.-carve);
}
`

// Old bone: ivory with pores and hairline cracks, dirt in every hollow.
export const boneSkin=`
vec3 boneSkin(Hit h,vec3 q,float id,vec3 shade){
  float lit=keyed(h.normal),grain=strata(q*vec3(16.,7.,16.)+id*9.),pore=lattice(q*70.+id*3.);
  vec2 c=plates(q*9.+id*5.);
  float hair=smoothstep(.05,0.,c.y-c.x)*smoothstep(.55,.7,grain);
  vec3 ivory=mix(vec3(.2,.15,.09),vec3(.62,.55,.41),smoothstep(.25,.75,grain));
  vec3 col=mix(shade*.16+ivory*.05,ivory*.72,lit*lit)*(.8+.3*pore)*(1.-.75*hair);
  return col+ivory*.35*gloss(h.normal,h.view,18.)+shade*.22*fresnel(h.normal,h.view,2.4);
}
`

// What burns by its heat: smoke, red root, orange body, a pale hottest core.
export const burning=`
vec3 burning(float heat,vec3 deep,vec3 body,vec3 glow){
  vec3 smoke=vec3(.016,.013,.014)+deep*.018;
  vec3 col=mix(smoke,deep*.42,smoothstep(.08,.34,heat));
  col=mix(col,mix(deep,body,.62)*.78,smoothstep(.3,.62,heat));
  return mix(col,mix(body,glow,.6)*1.12,smoothstep(.64,1.,heat));
}
`

// Water lit from the sky and from behind, foam is given by the caller.
// `waterSkin` brings the three palette colours, `waterTone` goes with a skin
// that already has them.
export const waterTone=`
vec3 waterOf(vec3 n,vec3 view,float thin,float foam,float grain){
  float f=fresnel(n,view,3.2),lit=keyed(n);
  vec3 col=mix(deep*.16,deep*.62,lit)+mix(body*.42,glow*.4,thin*thin)*thin;
  col=mix(col,mix(vec3(.05,.09,.15),glow*.42,.5+.5*n.y),f*.7);
  col+=glow*.6*gloss(n,view,70.)+body*.14*gloss(n,view,12.);
  return mix(col,mix(deep,glow,.62)*(.1+.6*lit)*(.32+.95*grain),foam);
}
`
export const waterSkin=colours+waterTone

// Blown glass: clear where it faces the eye, bright at its rim, hard glints.
// Draw it with `transparent`. tone is the colour of the glass.
export const blownGlass=`
vec4 blownGlass(Hit h,float id,vec3 tone){
  float rim=pow(1.-abs(dot(h.normal,h.view)),2.),streak=lattice(vec3(h.rest.x*6.,h.rest.y*22.,h.rest.z*6.)+id),spark=gloss(h.normal,h.view,90.);
  vec3 col=tone*(.10+.45*rim+.12*streak)+vec3(.26,.38,.50)*rim*(.3+.7*keyed(h.normal))+vec3(.70,.86,1.)*(spark+.12*gloss(h.normal,h.view,12.));
  return vec4(col,clamp(.18+.72*rim+.10*streak+spark,0.,1.));
}
`

// A body of soul stuff: clear in the middle, bright where it turns away,
// wisps that run through it. 'flow' moves them, 'thin' (0..1) fades it out.
export const spiritSkin=colours+`
vec4 spiritSkin(Hit h,vec3 q,float id,vec3 flow,float thin){
  float rim=pow(1.-abs(dot(h.normal,h.view)),1.5),n=strata(q*vec3(4.2,2.2,4.2)-flow+id*9.);
  float fold=1.-abs(2.*n-1.),wisp=smoothstep(.72,1.,fold);
  float left=1.-thin*1.5+.5*(n-.5);
  vec3 col=mix(deep*.3,body*.62,clamp(.75*rim+.35*(fold-.4),0.,1.))+mix(body,glow,.55)*(.55*pow(rim,2.5)+.32*wisp)+glow*.6*smoothstep(.16,0.,left)*step(.01,thin);
  return vec4(col,clamp((.14+.78*rim+.4*wisp)*smoothstep(0.,.12,left),0.,1.));
}
`

// Molten rock: 'heat' 1 is white, below .4 a black skin tears over red. It
// brings the palette with it.
export const lavaSkin=burning+colours+`
vec3 lavaSkin(vec3 q,vec3 n,vec3 view,float heat){
  float rough=strata(q*2.2),wrinkle=1.-abs(2.*lattice(q*4.6+1.5*rough)-1.);
  float skin=smoothstep(heat+.12,heat-.16,.25+.75*rough+.2*(wrinkle-.5));
  vec3 hot=burning(clamp(heat*.85+.28*(rough-.4)+.12*wrinkle,0.,.97),deep,body,glow);
  vec3 crust=mix(vec3(.012,.01,.01),vec3(.09,.075,.07),rough*wrinkle)*(.2+1.1*keyed(n))+deep*.3*fresnel(n,view,2.);
  return mix(crust+burning(heat*.45,deep,body,glow)*pow(wrinkle,6.)*heat,hot,skin);
}
`

// Volcanic glass: black, with shell-like steps where it broke, sharp mirrors
// and thin edges that let a brown light through. `heat` lights it from inside.
export const obsidianSkin=burning+`
uniform vec3 deep,body,glow;
vec3 obsidianSkin(Hit h,vec3 q,float id,float heat){
  vec3 heart=cellular3(vec3(id,3.,7.))*1.4-.7;
  float far=length(q-heart),shell=far*7.+1.6*lattice(q*2.3+id),step1=abs(fract(shell)-.5)*2.*exp(-far*1.1);
  // The steps tilt the mirror, so every shell catches its own light.
  vec3 n=normalize(h.normal+(q-heart)*(step1-.3)*.3+.14*(lattice(q*4.+id)-.5));
  float face=max(0.,dot(n,h.view)),sky=keyed(n),flow=strata(q*vec3(2.,7.,2.)+id);
  vec3 col=mix(vec3(.002,.002,.004),vec3(.011,.013,.021),sky*sky)*(.5+.9*flow);
  col+=vec3(.7,.78,.95)*(gloss(n,h.view,90.)*1.1+.02*gloss(n,h.view,14.))+vec3(.035,.045,.075)*pow(1.-face,3.);
  col+=mix(deep,vec3(.1,.05,.03),.6)*h.edge*.16;
  vec2 c=plates(q*3.1+id*3.+.3*flow);
  float seam=smoothstep(.02+.12*heat,.0,c.y-c.x);
  return col*(1.-.4*heat)+burning(clamp(heat*(.45+.6*seam+.25*(flow-.5)),0.,.97),deep,body,glow)*heat*(.22+1.1*seam);
}
`
