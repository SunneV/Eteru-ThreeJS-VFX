import {light} from '../cuticle.js'
import {veins} from '../hymenoptera/veins.js'

// The carpenter bee's wings are heavily pigmented. On the thinner red
// mason bee wing the same thickness variation reads as copper and green.
export const iridescence=light+veins+`
uniform float uPelt;
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y,hind=h.seat.y;
  vec3 n=h.normal,eye=h.view;
  float angle=abs(dot(n,eye));
  float resolve=1.-smoothstep(.015,.042,length(fwidth(h.uv)));
  float dust=lattice(vec3(h.uv*vec2(57.,21.),uPattern));
  float grain=lattice(vec3(h.uv*vec2(164.,44.),uPattern));
  float crease=sin(u*14.+4.4*v+2.6*dust);
  float shift=.663*angle+.121*v+.214*u+.062*crease+.057*grain*resolve;
  vec2 bars=network(h.uv,hind);
  float distanceToVein=min(.814*bars.x,1.247*bars.y);
  float vein=ink(distanceToVein,.014-.007*u);
  float lit=ink(distanceToVein-.019,.0051);
  float border=ink(min(v,1.-v),.012+.022*(1.-v)*(1.-u));
  float ridge=cos(distanceToVein*89.)*(1.-smoothstep(.0,.046,distanceToVein));
  float silk=sin(173.*u-46.*v+3.4*crease+1.36*grain);
  float node=stigma(h.uv,hind);
  float bone=max(node,max(vein,border));
  float key=keyed(n),flash=gloss(n,eye,119.)+.54*sky(n,eye);
  float violet=step(1.5,uPelt);
  vec3 oil=.5+.5*cos(turn*(vec3(.176,.794,.49)+shift+.03*ridge));
  vec3 opal=mix(vec3(.38,.611,.665),oil,.504);
  vec3 lightFilm=mix(.631*uBody,opal,smoothstep(.019,.537,u));
  float tint=.5+.5*cos(8.81*shift+1.04*ridge-.15*dust);
  vec3 iris=mix(vec3(.058,.224,.64),vec3(.427,.047,.869),tint);
  iris=mix(.054*uBody,iris,smoothstep(.0,.576,u));
  vec3 colour=mix(lightFilm,iris,violet);
  colour*=.562+.526*key+.041*silk*resolve+.089*grain+.042*ridge;
  vec3 spar=mix(umber(),uBody,.227+.178*key-.232*violet);
  colour=mix(colour,spar,bone);
  colour+=mix(uGlow,vec3(.711,.899,1.),.43)*(.431*lit+.628*border)*(.319+.681*key);
  float band=bell((u-.246-.496*angle+.093*v-.039*dust)*7.31);
  vec3 glint=mix(vec3(.352,.201,.054),vec3(.169,.173,.703),violet);
  colour+=glint*band*(1.-bone)*(.226+.534*violet);
  colour+=vec3(.641,.862,1.)*((.748-.208*violet)*flash+.079*ridge+.033*grain);
  float sheen=(1.-angle)*(.12+.37*violet);
  colour+=uGlow*sheen*(.374+.194*crease);
  float alpha=.26+.168*key+.156*(1.-angle)+.082*grain+.277*violet;
  float closed=uPair.x*(.799+.201*violet);
  vec3 sheenDye=mix(uGlow,vec3(.454,.663,.99),violet);
  vec3 folded=mix(mix(.463*lightFilm,.625*iris,violet),.534*spar,bone);
  folded+=sheenDye*(.117*lit+.087*border+.119*flash+.043*ridge+.023*silk*resolve);
  colour=mix(colour,folded,closed);
  colour+=microtrichia(h.uv,hind,sheenDye);
  float veil=min(.979,alpha+.528*bone+.152*flash+.092*lit);
  return vec4(colour,mix(veil,.269+.274*bone+.194*violet,closed));
}
`
