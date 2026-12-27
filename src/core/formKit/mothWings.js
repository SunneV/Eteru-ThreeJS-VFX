import {Vector4} from 'three'
import {dice} from './recipe.js'

// What the wings of one moth look like. The seed draws every wing anew: how it
// is spread, its rim, its tails, scallops, veins, bands and what is painted on
// it. All of it stays between shapes that real moths and butterflies have.
// Rims in eight points from the front edge to the back edge.
const rims=[
  [[.80,.92,1.05,.93,.80,.74,.70,.62],[.78,.93,1.07,.88,.72,.66,.67,.60],[.86,.95,1,.99,.95,.88,.80,.70],[.84,1,1.08,.86,.68,.60,.56,.50]],
  [[.74,.90,.98,1,.99,.95,.87,.72],[.80,.94,1,.93,.98,.90,.96,.80],[.90,1,.96,.90,.86,.84,.80,.70],[.72,.84,.95,1.04,1.02,.94,.82,.66]],
  [[.80,.92,.98,1,.98,.96,.92,.80],[.95,1,.92,.86,.86,.90,.86,.74],[.74,.88,1,1.05,1,.90,.80,.68]]
]
export const motifs=['phases','eyes','chain','windows']
export function mothBuild(seed){
  const roll=dice(seed,66),layout=roll.int(0,2),motif=roll.int(0,3),mix=(a,b,u)=>a+(b-a)*u
  // Three ways to stand: high, even, with a broad back.
  const [reach,spread]=[[[3.75,2.90,2.00],[[1.06,.02],[.44,-.74],[-.50,-1.53]]],[[3.45,3.05,2.15],[[.94,-.12],[.28,-.82],[-.60,-1.55]]],[[3.55,3.15,2.45],[[1.10,.12],[.52,-.66],[-.36,-1.48]]]][layout]
  const tails=[roll.chance(.12)?roll.range(.2,.5):0,roll.chance(.35)?roll.range(.2,.8):0,roll.chance(.82)?roll.range(.7,2.0):roll.range(0,.2)]
  const wings=reach.map((far,k)=>{
    const from=roll.pick(rims[k]),to=roll.pick(rims[k]),share=roll.next(),wide=roll.range(-.06,.06),lift=roll.range(-.05,.05)
    return {cut:new Vector4(spread[k][0]+wide+lift,spread[k][1]-wide+lift,far*roll.range(.92,1.05),tails[k]),rim:from.map((x,i)=>mix(x,to[i],share)+roll.range(-.02,.02)),tail:new Vector4(roll.range(.50,.68),roll.range(8,15),0,0)}
  })
  return {layout,motif,wings,tails:+tails.reduce((a,b)=>a+b).toFixed(3),
    trim:new Vector4(roll.int(4,11),roll.range(.010,.045),roll.int(6,12),roll.range(.2,.7)),
    bands:new Vector4(roll.range(.52,.68),roll.range(.03,.09),roll.range(0,1),roll.range(.015,.07)),
    dress:new Vector4(roll.range(.80,.93),roll.next(),roll.range(.8,1.2),roll.range(-.09,.09))}
}
export const mothUniforms=build=>({cut:{value:build.wings.map(w=>w.cut)},rims:{value:build.wings.flatMap(w=>w.rim)},tailed:{value:build.wings.map(w=>w.tail)},trim:{value:build.trim},bands:{value:build.bands},dress:{value:build.dress},motif:{value:build.motif}})

// A wing in polar form: a runs from its front edge to its back edge, v outward.
export const mothOutline=`
uniform vec4 cut[3],tailed[3],trim;
uniform float rims[24];
// Columns lie closer where a wing turns its corners.
float across1(float x){return mix(x,.5-.5*cos(3.1416*x),.80);}
float tailOf(int i,float a){return exp(-pow((a-tailed[i].x)*tailed[i].y,2.));}
// The scallops grow towards the rim: further in, circles stay round.
float rimAt(int i,float a,float v){
  float x=clamp(a,0.,1.)*7.,n=min(6.,floor(x)),u=x-n;
  int k=i*8+int(n);
  float b=rims[k],c=rims[k+1],p=n>.5?rims[k-1]:2.*b-c,q=n<5.5?rims[k+2]:2.*c-b;
  float rim=.5*(2.*b+(c-p)*u+(2.*p-5.*b+4.*c-q)*u*u+(3.*b-p-3.*c+q)*u*u*u);
  rim*=pow(clamp(a/.13,0.,1.),.36)*pow(clamp((1.-a)/.16,0.,1.),.40)*(1.+trim.y*v*v*v*v*sin(a*6.2832*trim.x)*smoothstep(.2,.4,a)*smoothstep(1.,.85,a));
  return cut[i].z*rim+cut[i].w*tailOf(i,a);
}
vec2 mothPlace(int i,float a,float v){float b=mix(cut[i].x,cut[i].y,a);return vec2(cos(b),sin(b))*v*rimAt(i,a,v);}
`
// The paint of a sheet. `flush` is the light a stroke drives through it.
export const mothPaint=mothOutline+`
uniform vec3 deep,body,glow;
uniform float pattern;
uniform vec4 bands,dress;
uniform int motif;
vec3 pale(){return mix(glow,vec3(.95,.97,1.),.6);}
// A moon of radius r at p, lit from the side its phase names: 0 new, 1 full.
vec3 moonOn(vec3 col,vec2 p,float r,float phase,float flush,float rings,float salt){
  float l=length(p)/r,disc=smoothstep(1.,.93,l),shade=smoothstep(.90,.82,length(p/r-mix(vec2(.29,.17),vec2(1.9,.45),phase))),seas=strata(vec3(p/r*1.5,salt+pattern));
  float ring=smoothstep(.10,.0,abs(l-1.14))+.55*smoothstep(.08,.0,abs(l-1.40));
  col=mix(col,vec3(.010,.012,.04),smoothstep(1.12,1.,l));
  return col+pale()*(disc*(1.-shade)*(.85+1.2*flush)*(.42+.95*smoothstep(.30,.62,seas))+rings*ring*(.35+.8*flush));
}
// An eye: rings of the iris with fine rays, a pupil, a crescent of light in it.
vec3 eyeOn(vec3 col,vec2 p,float r,float flush,float salt){
  float l=length(p)/r,a=atan(p.y,p.x),rays=.5+.5*sin(a*34.+6.*lattice(vec3(p/r*3.,salt)));
  col=mix(col,vec3(.010,.012,.04),smoothstep(1.24,1.14,l));
  col=mix(col,pale()*(.62+.5*flush),smoothstep(1.13,1.06,l)*smoothstep(.90,.96,l));
  vec3 iris=mix(mix(body,vec3(.9,.75,1.),.25),glow,smoothstep(.45,.9,l))*(.45+.75*rays*smoothstep(.40,.8,l))*(.9+1.1*flush);
  col=mix(col,iris,smoothstep(.90,.84,l));
  col=mix(col,vec3(.006,.006,.02),smoothstep(.47,.42,l));
  float crescent=smoothstep(.36,.32,l)*smoothstep(.27,.33,length(p/r-vec2(.09,-.08)));
  return col+pale()*(crescent*(1.2+flush)+.8*smoothstep(.11,.05,length(p/r-vec2(-.16,.17))));
}
vec3 mothPaint(int i,float a,float v,vec3 normal,float flush){
  float w=float(i)*.5,n=strata(vec3(a*5.,v*4.,w*9.+pattern)),nap=lattice(vec3(a*90.,v*60.,w*3.)),lit=keyed(normal)*.8+.2,reach=rimAt(i,a,v);
  // Night blue at the root, colour in the field, a pale border in waves.
  float zig=abs(fract(a*trim.z*.5+.25)*2.-1.)-.5,wave=v+.035*sin(a*6.2832*trim.x)+.05*(n-.5),line=v+bands.w*zig*2.+dress.w*(a-.5)+.05*(n-.5);
  vec3 dark=vec3(.03,.03,.10),field=mix(deep*2.,body*.42*dress.z,.7),light=mix(body,vec3(.35,.22,.75),.4);
  vec3 col=mix(vec3(.02,.03,.09),field,smoothstep(.05,.75,wave));
  col=mix(col,light*.62,smoothstep(bands.y*2.,.0,abs(line-bands.x))*.8);
  col=mix(col,dark,smoothstep(bands.y,.0,abs(line-bands.x-.14))*.85);
  col=mix(col,mix(light*.8,dark,step(.5,dress.y)),smoothstep(bands.y*1.4,.0,abs(line-bands.x+.20))*.75*step(.35,bands.z));
  col=mix(col,pale()*.55,smoothstep(dress.x-.03,dress.x+.07,wave));
  col*=(.55+.75*lit)*(.72+.5*nap);
  // Veins fan out from the shoulder and part once.
  float lane=a*(trim.z-2.*w),fork=lane+.42*smoothstep(trim.w,trim.w+.35,v)*(step(.5,fract(lane))*2.-1.)*.5,vein=smoothstep(.055/max(.25,v),.0,abs(fract(fork)-.5));
  col+=mix(body,glow,.55)*vein*(.10+.9*flush)*(1.-.5*v);
  // The heart of the wing. Lengths are metres on the sheet, so circles stay round.
  vec2 heart=i==0?vec2(.42,.58):i==1?vec2(.42,.56):vec2(.46,.34);
  float far=heart.y*rimAt(i,heart.x,heart.y),turn=cut[i].x-cut[i].y;
  vec2 at=vec2((a-heart.x)*turn*far,v*reach-far);
  float r=(i==2?.27:.42)*dress.z;
  if(motif==0)col=moonOn(col,at,r,i==0?0.:i==1?.36:1.,flush,1.,w*7.);
  else if(motif==1)col=eyeOn(col,at,r*(i==0?.92:1.16),flush,w*7.);
  else if(motif==2){
    // Moons along the border, from new to full.
    float count=i==2?4.:6.,lap=a*count,c=(floor(lap)+.5)/count,mid=rimAt(i,c,.5)*min(.80,dress.x-.09)-.12*float(i==2)*cut[i].w;
    vec2 p=vec2((a-c)*turn*mid,v*reach-mid);
    if(c>.12&&c<.90)col=moonOn(col,p,(i==2?.11:.17)*dress.z*(1.-.35*abs(c-.5)),clamp((c-.1)*1.2,0.,1.),flush,.6,c*9.+w);
    col=moonOn(col,at,r*.42,.03,flush,.7,w*7.);
  }else{
    // A clear window with a bright frame, and a thin moon beside it.
    vec2 q=at/r*vec2(1.,.62);q.x*=1.+.55*q.y;
    float edge=max(abs(q.x)*.9+q.y*.5,-q.y)-.62;
    col=mix(col,pale()*(.65+.9*flush),smoothstep(.10,.03,edge)*smoothstep(-.10,-.02,edge));
    col=mix(col,mix(deep,glow*.16,.35+.65*smoothstep(.4,.7,strata(vec3(at*5.,w+pattern))))*(1.+2.*flush),smoothstep(-.04,-.10,edge));
    col=moonOn(col,at-vec2(0.,r*1.75),r*.34,.30,flush,.5,w*5.);
  }
  return col;
}
`
