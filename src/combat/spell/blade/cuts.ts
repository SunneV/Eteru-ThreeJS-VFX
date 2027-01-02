import {shards} from '../matter.js'

// The face of a cut. q is the place on it in metres (across the stream, down
// the stream), down how far it has been left behind, rim the distance from
// the cutting edge, both from 0 to 1. Answers premultiplied.
const faces={
  // A brush full of fire: wet and white at the edge, torn hairs behind.
  fire:`
    float lick=noise(vec2(q.x*2.3+sd,q.y*.75+t*7.)),fine=.6*noise(vec2(q.x*7.+lick*2.,q.y*1.7+t*13.))+.4*noise(vec2(q.x*17.,q.y*3.+t*17.));
    float d=1.2-rim*.5-down*.95-(1.-(lick*.6+fine*.4))*(.4+1.*down)-gone*1.1;
    float a=smoothstep(0.,.13,d);
    vec3 c=mix(uShade*.5,uBody*.95,smoothstep(0.,.2,d));
    c=mix(c,uEdge*1.05,smoothstep(.22,.7,d));
    c*=.35+1.05*smoothstep(.25,.72,fine)*(.6+.55*lick);
    c+=uCore*exp(-rim*13.)*(1.-down)*(.5+.7*fine);
    return vec4(c*a,a*.8);`,
  // The air behind the edge is frozen in one sheet, stands, and cracks.
  ice:`
    vec2 s=shard(q*vec2(1.5,.95)+sd*3.),small=shard(q*vec2(4.1,2.6)+sd*7.);
    float shape=1.02-down*.8-rim*.42-.5*(s.x-.35)*down;
    if(shape<0.||s.x*.8+.24*small.x<gone*1.12-.05)return vec4(0.);
    float seam=1.-smoothstep(0.,.025+fwidth(s.y),s.y),hair1=1.-smoothstep(0.,.02+fwidth(small.y),small.y);
    float slope=fract(s.x*7.3+q.x*.7*(small.x-.3)+q.y*.35);
    vec3 c=mix(uShade*.5,uBody,.1+.75*slope);
    c=mix(c,uEdge,smoothstep(.6,1.,slope*.6+s.x*.5)*.8);
    c+=uCore*(seam*.55+hair1*.12+exp(-rim*17.)*(1.1-down)+smoothstep(.86,.98,fract(small.x*13.7))*.5+exp(-shape*26.)*.5);
    return vec4(c*.85,.4+.35*s.x);`,
  // Several edges behind each other and nothing in between.
  wind:`
    float sway=.16*(noise(vec2(q.y*.45,sd))-.5),l=(rim+sway*down)*4.2,i=floor(l),f=fract(l);
    float keep=smoothstep(down*1.1+.2*gone-.1,down*1.1+.08,.95-i*.17+.2*(noise(vec2(q.y*.7,i*3.+sd))-.5))*(1.-smoothstep(.75,1.,gone));
    float edge=(exp(-f*15.)+.5*exp(-(1.-f)*40.))*(1.-i*.2);
    float comb=noise(vec2(rim*31.+sd,q.y*.7+t*5.)),wisp=smoothstep(.52,.9,comb)*exp(-f*2.6);
    vec3 c=(uEdge*.75+uCore*(1.-down)*(i<.5?.9:.25))*edge+mix(uBody,uEdge,comb)*wisp*.6;
    return vec4(c*keep,(edge*.35+wisp*.22)*keep);`,
  // One exact line, its two companions, and the rays of a fan behind them.
  light:`
    float fine=fwidth(rim)*1.2;
    float line1=exp(-rim/(.016+fine)),line2=exp(-abs(rim-.13)/(.007+fine)),line3=exp(-abs(rim-.3)/(.005+fine));
    float k=q.x*2.6+sd,id=floor(k),odd=mod(id,2.),x=abs(fract(k)-.5)*2.;
    float reach=mix(.95,.5,odd)*(1.-gone),ray=(1.-smoothstep(.0,.62*(1.-down/reach)+fwidth(x),x))*step(down,reach);
    float lit=mix(.3,1.,step(.5,fract(k)));
    float left=1.-smoothstep(.9-gone,1.-gone,down+.1*hash(vec2(id,sd)));
    vec3 c=uCore*line1*1.2+(uEdge*line2+uBody*line3)*(1.-down)+(uBody*.55+uEdge*.4*(1.-down))*ray*lit*(1.-down*.6);
    return vec4(c*left,min(.9,line1+line2*.6+ray*.42)*left);`,
  // The young moon: a silver lip and the night behind it.
  lunar:`
    float tide=.09*sin(q.y*1.3+t*2.+sd)+.06*sin(q.x*3.1-t*3.);
    float lip=1.-rim+tide*down,foam=noise(vec2(rim*19.+sd,q.y*1.3+q.x));
    float silk=.5+.5*sin(rim*23.+q.y*.8+noise(vec2(rim*4.,q.y*.4)+sd)*5.);
    float worn=smoothstep(gone*1.2-.1,gone*1.2+.05,.12+lip*.7+foam*.3);
    float shore=smoothstep(.2,1.,lip),a=worn*(1.-smoothstep(.62,1.,down+rim*.25));
    vec3 c=mix(uShade*.6,uBody*.9,smoothstep(.1,.6,lip));
    c=mix(c,mix(uEdge,uCore,.45),shore*shore*(.2+.55*silk));
    c+=uCore*exp(-rim*11.)*(.45+.7*foam);
    return vec4(c*a*(.55+.45*shore),a*(.25+.5*shore));`,
  // The edge has cut the world open. What shows through is nothing.
  eclipse:`
    float fray=noise(vec2(q.x*1.7+sd,q.y*.6+t*5.)),fine=noise(vec2(q.x*6.+fray*2.,q.y*1.7+t*9.));
    float d=1.02-rim*.3-down*1.-(1.-(fray*.6+fine*.4))*(.1+.75*down)-gone*1.1;
    if(d<=0.)return vec4(0.);
    float torn=exp(-d*13.),lead=exp(-rim*15.),burn=smoothstep(.3,.75,noise(vec2(q.x*1.2+sd*3.,q.y*.5)));
    float vein=smoothstep(.7,.92,noise(vec2(q.x*9.+sd,q.y*.9+t*3.)))*.6*(1.-down);
    vec3 c=uBody*(torn*1.3+lead*1.4+vein)+uEdge*(torn*torn*(.5+1.5*burn)+lead*1.2)+uCore*(pow(torn,3.)*burn*1.2+lead*lead*1.3);
    return vec4(c,smoothstep(0.,.05,d));`
}
export const cutChunks=['hash21_a','noise2d']
export const cut=skin=>`
  uniform vec3 uShade,uBody,uEdge,uCore,uTip;
  ${skin==='ice'?shards:''}
  vec4 cut(vec2 q,float down,float rim,float sd,float t,float gone){${faces[skin]}}
`
// Only darkness has to hold its place against the mist.
export const solid=skin=>skin==='eclipse'?{depthWrite:true}:{}
export const floorOf=skin=>skin==='eclipse'?.3:.004
