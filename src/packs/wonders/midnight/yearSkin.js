import {gl} from '../kit.js'
import {GONE,LIGHT,SWAP} from './yearTime.js'

// What the fire is made of where the eye meets it.
export const skin=gl`
// still: how far it holds its breath. cold: how much an old figure has already cooled.
vec3 skin(vec3 p,vec4 f,vec3 v,float t,float beat,float still,float cold){
  vec2 e=vec2(.03,0.);
  vec2 slope=vec2(inkAt(p.xy+e).r-inkAt(p.xy-e).r,inkAt(p.xy+e.yx).r-inkAt(p.xy-e.yx).r);
  float off=clamp((f.r+f.g)/max(f.g,.02),0.,1.);
  vec3 n=normalize(vec3(slope/(length(slope)+1e-4)*off,p.z/max(f.g,.02)*.95)+1e-4);
  // Fire runs up through the stroke in broad streams, with fine veins in it.
  vec3 q=p*vec3(2.4,1.6,2.4)-vec3(0.,t*.62,0.)+pattern;
  float broad=strata(q),fine=strata(q*2.9+vec3(broad*2.6,-t*.7,broad)),vein=pow(max(0.,1.-abs(2.*fine-1.)),mix(9.,5.,still));
  float face=clamp(dot(n,-v),0.,1.),rim=1.-face,hot=.16+.34*face+1.25*(broad-.5)+.55*vein+.20*beat+still*(.55*vein-.06)-.55*cold;
  vec3 col=mix(deep*.50,mix(deep,body,.32)*.75,smoothstep(.0,.34,hot));
  col=mix(col,mix(deep,body,.90)*.95,smoothstep(.26,.60,hot));
  col=mix(col,mix(body,glow,.55)*1.75,smoothstep(.56,1.05,hot));
  // Towards the rim it cools to plates of coal that drift on it, with fire in
  // the cracks and gold on their lit edges. Before the last blow the cracks
  // turn white, but the coal stays: it is what makes the light look bright.
  float coal=smoothstep(.40,.54,rim+1.1*(.5-broad)+.16-.10*beat+.03*still+.5*cold);
  if(coal>.01){
    vec2 cell=plates(p*5.4+vec3(broad*1.2,-t*.30,pattern));
    float gap=cell.y-cell.x,crack=smoothstep(.20+.12*still,.03,gap),lip=smoothstep(.34,.20,gap)*(1.-crack);
    vec3 plate=deep*(.045+.12*fine+.10*still)+mix(deep,body,.55+.45*still)*(1.35*crack*(.35+1.1*broad)*(1.+.6*still)+(.14+.12*still)*lip);
    col=mix(col,plate,.94*coal);
  }
  // Its flanks turn away into a deeper orange: a round body, not cut paper.
  col*=mix(vec3(1.),mix(vec3(1.),deep*1.3+.12,.62),smoothstep(.35,.95,rim)*(1.-coal));
  return col+mix(body,glow,.2)*(.85*pow(rim,4.)*(.35+fine)+.30*pow(max(0.,dot(n,normalize(KEY-v))),18.));
}
`
export const embers=gl`
// What is left of it before and after: a wire of embers along the edges, and
// crumbs that still glimmer between them. Drawn on two planes, so that it
// keeps its thickness.
vec4 embers(vec2 p,float t,float after,float plane){
  vec4 f=inkAt(p);
  if(f.r>.14)return vec4(0.);
  bool fresh1=isFresh(p.x),old=fresh1&&t<${GONE};
  float n=strata(vec3(p*3.6,pattern+t*.30+plane*5.)),fine=lattice(vec3(p*31.,t*1.2+plane*9.));
  float edge=abs(f.r+.05*(n-.5)),wire=smoothstep(.050,.004,edge-.030*fine)*(.22+1.0*smoothstep(.36,.58,n))*(.45+.8*fine),within=smoothstep(.03,-.06,f.r);
  vec2 g=p*mat2(14.2,4.9,-4.9,14.2)+vec2(0.,max(0.,after)*1.1),i=floor(g);vec3 c=cellular3(vec3(i,plane*7.+3.));
  float crumb=smoothstep(.12+.18*c.z,.03,length(g-i-.24-.52*c.xy))*step(.34,c.z)*smoothstep(.09,-.02,f.r)*(.35+.65*sin(t*(4.+9.*c.x)+c.y*40.)*.5+.32);
  // The old year still glimmers when the fuse is lit. The night goes on over
  // it: a new figure shows its own wire just before it burns.
  float on,hot;
  if(after>0.){
    // Gold that comes down catches on the wire and runs along it.
    float run=smoothstep(.62,.92,lattice(vec3(p.x*8.,p.y*2.2+after*2.6,4.+plane)))*smoothstep(.5,1.4,after);
    on=smoothstep(.04,.30,after)*smoothstep(1.,.70,after*.17+.55*(1.-n)*smoothstep(1.5,3.5,after))*smoothstep(3.95,3.4,after);
    wire*=1.+1.3*run;
    hot=.32+.42*n+.22*fine+.30*crumb+.40*exp(-1.3*after)+.35*run-.22*within*(1.-crumb);
  }else{
    float first=.42*smoothstep(-.12,.12,t)+.58*smoothstep(${LIGHT-.24},${LIGHT},t+.10*(n-.5));
    on=old?first*smoothstep(${GONE},${GONE-.25},t+.2*(n-.5)):(fresh1?smoothstep(${GONE},${SWAP},t+.06*(n-.5)):first)*(1.-smoothstep(.06,.30,litFor(p.x,t)));
    hot=.02+.36*n+.22*fine+.30*crumb+.40*smoothstep(${LIGHT-.2},${LIGHT},t)-.22*within*(1.-crumb);
  }
  float a=min(1.,(wire+.95*crumb+.10*exp(-edge*22.)+.20*within*smoothstep(.25,.75,n))*on);
  return vec4(cooling(max(.05,hot))*1.1,a);
}
`
