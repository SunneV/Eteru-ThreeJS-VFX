import {light} from '../cuticle.js'
import {pattern} from './venation.js'

const pigment={
  emperor:`
  float node=.544-.115*hind;
  float leading=vein(v,.015+.018*(1.-s));
  float root=bell(s*5.2);
  float stigma=(1.-smoothstep(.049,.058,abs(s-.852+.069*v)))*
    (1.-smoothstep(.087,.113,v))*smoothstep(-.01,.018,v);
  float clasp=vein(s-node+.063*v,.006)*(1.-smoothstep(.084,.157,v));
  vec3 c=vec3(.086,.193,.271)+spectrum*vec3(.139,.202,.287);
  c+=vec3(.037,.278,.462)*windowLight;
  c=mix(c,vec3(.964,.526,.104),.746*root);
  c=mix(c,vec3(.008,.028,.052),.941*net);
  c+=vec3(.341,.672,.784)*(.143*ribs.z+.359*ribs.y+.48*ribs.x)*(.45+sun);
  c=mix(c,vec3(.831,.443,.027),leading*(1.-.219*s));
  c=mix(c,vec3(.089,.032,.009),max(stigma,clasp));
  float alpha=.18+.146*edge+.136*root+.694*net+.017*grain+.78*max(stigma,clasp)+.07*windowLight;
  `,
  demoiselle:`
  // Light returns from the corrugations almost edge-on. The membrane
  // stays indigo between the metallic ribs, translucent at root and tip.
  float shift=.5+.5*cos(1.34+8.7*slope+2.318*s+.65*v+.066*grain);
  float tint=smoothstep(.031,.158,s)*(1.-smoothstep(.913,.995,s));
  vec3 blue=mix(vec3(.009,.001,.038),vec3(.001,.021,.146),shift);
  vec3 c=blue+spectrum*vec3(.014,.019,.057)*(.25+.86*sun);
  vec3 gleam=mix(vec3(.028,.075,.507),uGlow*.487,shift);
  c+=gleam*(.02+.094*shift+.28*gloss(n,eye,17.));
  c+=mix(vec3(.117,.023,.383),vec3(.013,.387,.549),shift)*windowLight*tint;
  float spar=vein(v-radiusAt(s,hind),.032);
  c=mix(c,vec3(.001,.003,.016),.91*max(.89*spar,net));
  c+=gleam*(.616*ribs.x+.462*ribs.y+.391*ribs.z)*(.338+.736*sun+.34*edge);
  c+=vec3(.079,.163,.427)*(.127+.37*edge)*tint;
  float overlap=smoothstep(.29,.83,hind)*(.73+.24*v);
  c*=1.-.316*overlap;
  c+=vec3(.036,.278,.589)*spar*(.784-.57*s);
  c+=vec3(.155,.186,.556)*vein(1.-v,.015)*tint;
  c+=vec3(.009,.058,.191)*ribs.z*(1.-.62*slope);
  float alpha=.384+.462*tint+.214*net+.056*edge;
  `,
  lacewing:`
  float fleck=bell((s-.81)*16.)*(1.-smoothstep(.073,.168,v));
  float bright=vein(v,.014);
  float flecks=chain(s*66.-v*4.,.139)*vein(v-.019,.023);
  vec3 c=vec3(.127,.263,.236)+spectrum*vec3(.366,.281,.432);
  c+=vec3(.254,.221,.393)*windowLight;
  vec3 veinColor=mix(vec3(.054,.164,.009),uBody,.217+.498*sun);
  c=mix(c,veinColor*(.677+.511*grain),net);
  c+=vec3(.321,.498,.256)*ribs.x*(.37+.53*sun);
  c+=vec3(.38,.614,.469)*vein(1.-v,.013);
  c+=vec3(.424,.51,.19)*(.64*fleck+.61*bright+.296*flecks+.214*ribs.y);
  float alpha=.117+.094*edge+.024*grain+.638*net+.23*fleck+.219*flecks+.064*windowLight;
  `
}

export function paint(form){
  return light+pattern(form)+`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,hind=h.seat.y;
  vec3 n=h.normal,eye=h.view;
  float slope=abs(dot(n,eye)),edge=1.-slope,sun=keyed(n);
  float grain=lattice(vec3(67.*s,18.*v,uPattern));
  vec3 ribs=veins(h.uv,hind,grain);
  float net=max(max(ribs.x,ribs.y),.818*ribs.z);
  float hue=s*.389+v*.144+slope*.674+.057*grain+.032*sin(43.*s-13.*v);
  vec3 spectrum=.5+.5*cos(turn*(vec3(.02,.293,.647)+hue));
  // A broad glint follows the turning membrane through the corrugation.
  // Stop it at the darker veins so the cells read even on a bright leaf.
  float windowLight=bell((s-.219-.464*slope+.178*v-.047*grain)*6.13)*(1.-net);
  ${pigment[form]}
  float beam=.309*gloss(n,eye,156.)+.144*sky(n,eye);
  c*=.81+.372*sun+.087*grain;
  c+=vec3(.713,.894,1.)*beam*(1.-.57*net);
  return vec4(c,min(.984,alpha+.543*beam));
}
`
}
