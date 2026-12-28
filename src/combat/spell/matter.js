// What each element is made of. A painter gets the place on a piece of matter
// (p.x across from -1 to 1, p.y along from the hot end to the tip), a running
// coordinate in metres that stays with the flow, four random numbers, how far
// the piece has gone out and how hot it still is. It answers in premultiplied
// light, so black smoke can stand in front of a flame.
const ramp=`
  uniform vec3 uShade,uBody,uEdge,uCore,uTip;
`

// Fire tears and licks. White hot inside, dark and ragged at the edge.
const fire=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    float warp=fbm(vec2(p.x*.7+roll.x*37.,run*.5+roll.y*19.));
    float sway=p.x+(warp-.5)*(.35+1.1*p.y);
    // Tongues: noise drawn out along the flow, folded by the slower one.
    float lick=noise(vec2(sway*2.6+roll.z*23.,run*1.05+warp*2.4));
    float fine=noise(vec2(sway*7.5+warp*4.,run*2.9+roll.w*29.));
    float cap=smoothstep(-.02,.15,p.y-.13*p.x*p.x-.09*(fine-.4));
    float shape=max(0.,1.-sway*sway)*(1.-smoothstep(.5,1.02,p.y))*cap;
    float d=shape*(1.32-.3*p.y)-(1.-(lick*.66+fine*.34))*(.5+1.05*p.y)-life*.9;
    float side=1.-smoothstep(.8,1.,abs(p.x));
    float a=smoothstep(.0,.09,d)*side;
    vec3 col=mix(uShade*.5,uBody*.95,smoothstep(.0,.17,d));
    col=mix(col,uEdge*1.1,smoothstep(.2,.6,d+.12*heat));
    col=mix(col,uCore*1.5,smoothstep(.62,1.12,d+.36*heat));
    // Thin bright threads run through the body, dark ones between them.
    col*=.62+.75*smoothstep(.3,.75,fine);
    float cold=smoothstep(.42,.95,life);
    col=mix(col,uShade*.1,cold*(1.-smoothstep(.05,.4,d)));
    return vec4(col*a*(.6+.6*heat),a*(.88-.4*heat));
  }`

// Splinters of unequal size. x: which one, y: distance to its seam.
export const shards=`
  vec2 shard(vec2 q){
    vec2 i=floor(q),f=fract(q);
    float near=9.,next=9.,id=0.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 c=vec2(float(x),float(y)),o=vec2(hash(i+c),hash(i+c+7.7));
      vec2 d=c+o-f;
      // Straight seams that lean one way: a sheared ruler, not a circle.
      float l=max(abs(d.x+.35*d.y),abs(d.y-.2*d.x))+.35*abs(d.x*.6-d.y*.8);
      if(l<near){next=near;near=l;id=hash(i+c+3.1);}else next=min(next,l);
    }
    return vec2(id,next-near);
  }`

// Ice is hard: flat facets with bright seams, broken straight across.
const ice=shards+`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    vec2 s=shard(vec2(p.x*1.15+roll.x*19.+run*.23,run*.52+roll.y*13.));
    vec2 small=shard(vec2(p.x*2.7+roll.z*17.-run*.4,run*1.05+roll.w*11.));
    float tone=s.x*.7+small.x*.3;
    float seam=1.-smoothstep(0.,.03+fwidth(s.y),s.y);
    float glint=smoothstep(.0,.5,small.y);
    // The side breaks off in steps, never in a curve.
    float shape=1.-p.y-abs(p.x)*(.8+.75*s.x)+.32*(small.x-.5);
    float gone=step(life*1.06,s.x*.8+.24-.12*p.y);
    float a=step(0.,shape)*gone;
    float rim=1.-smoothstep(0.,.11,shape);
    // Each facet is a mirror with its own slope: a gradient, not a flat tile.
    float slope=fract(s.x*7.3+p.x*.6*(small.x-.3)+run*.31);
    vec3 col=mix(uShade*.5,uBody*.8,slope);
    col=mix(col,uEdge,smoothstep(.55,1.,tone*.6+slope*.5)*.9);
    col+=uCore*(seam*.45+rim*.85+smoothstep(.8,.97,fract(small.x*13.7))*glint*.75);
    return vec4(col*a*(.42+.75*heat),a*(.42+.4*tone));
  }`

// Wind is only seen by what it combs: hair lines with nothing between them.
const wind=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    // A sickle: one side cuts, the other is only drawn along.
    float sickle=pow(max(0.,sin(3.1416*pow(clamp(p.y,0.,1.),.62))),.8);
    float inside=sickle-abs(p.x);
    float fine=max(.13,fwidth(p.x)*1.4);
    float edge=exp(-max(0.,sickle-p.x)/fine)*step(p.x,sickle)*step(.02,sickle);
    float hair=noise(vec2(p.x*3.6+roll.y*41.,run*.34+roll.z*7.));
    float thin=noise(vec2(p.x*10.+roll.x*31.,run*.6+roll.w*9.));
    float comb=smoothstep(.3,.95,hair*.66+thin*.42)*smoothstep(0.,.3,inside);
    float drawn=comb*(.25+.75*smoothstep(-1.,.8,p.x));
    float gone=smoothstep(life*1.3-.12,life*1.3+.04,.1+hair*.55+thin*.4);
    float lead=1.-smoothstep(.1,.85,p.y);
    float d=min(1.,edge*(.4+.6*lead)+drawn*.85)*gone;
    vec3 col=mix(uBody*.9,uEdge*1.1,.15+.6*thin)*(.5+.7*heat)*(.5+.6*drawn+.7*edge)+uCore*edge*lead*(.45+1.5*heat);
    return vec4(col*d,d*(.2+.25*comb));
  }`

// Light is disciplined: straight, clean, even in its rhythm.
const light=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    float x=abs(p.x),w=1.-p.y;
    float ray=exp(-x*x*26./max(.03,w));
    float core=exp(-x*x*260./max(.05,w));
    // Filigree: two fine wires that meet and part in pointed arches, with a
    // bead wherever they cross.
    float arch=fract(run*.62+roll.x),bow=pow(max(0.,sin(3.1416*arch)),.75);
    float span=.62*bow*min(1.,w*1.8);
    float thick=.012+.034*bow;
    float wire=1.-smoothstep(thick,thick+.02+fwidth(p.x),abs(x-span));
    float cross=min(arch,1.-arch)*3.2;
    float bead=exp(-(cross*cross*9.+x*x*30.));
    float vein=(x-span*.45)*11.,leaf=exp(-vein*vein)*bow*bow*.5;
    float left=step(p.y*.8+.2*hash(vec2(floor(run*.62+roll.x),roll.y*31.)),1.-life*1.02);
    float d=clamp(ray*.5+core+bead+wire*.7,0.,1.)*left*smoothstep(0.,.015,p.y+.01);
    vec3 col=uBody*(ray*.6+wire*.85+leaf)+uEdge*(ray*.35+bead+wire*.5)+uCore*(core*1.2+bead*.7);
    return vec4(col*left*(.5+.75*heat),d*.45);
  }`

// The moon is silver on one side and night on the other, and slow.
const lunar=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    float tide=sin(run*1.1+roll.x*6.28)*.12+sin(run*2.7+roll.y*6.28)*.045;
    float taper=pow(sin(3.1416*clamp(p.y*.94+.03,0.,1.)),.6);
    // A crescent across the ribbon: the bright lip and the long shadow.
    float lip=(p.x*.5+.5)/max(.05,.88+tide)*mix(1.6,1.,taper);
    float shore=smoothstep(.25,.95,lip);
    float past=1.-smoothstep(.965,1.,lip);
    float silk=.5+.5*sin(lip*19.+run*1.6+noise(vec2(lip*4.,run*.7)+roll.z*19.)*5.);
    float foam=noise(vec2(lip*17.+roll.w*11.,run*3.2));
    float worn=smoothstep(life*1.15-.12,life*1.15+.06,lip*.62+foam*.38);
    float a=past*worn*smoothstep(0.,.3,lip)*taper;
    float edge=smoothstep(.84,.95,lip);
    vec3 col=mix(uShade*.5,uBody*.85,smoothstep(.2,.72,lip));
    col=mix(col,mix(uEdge,uCore,.5),shore*shore*(.3+.5*silk));
    col+=uCore*edge*(.55+.75*foam)*(.5+.9*heat);
    return vec4(col*a*(.55+.5*heat),a*(.22+.5*shore));
  }`

// An eclipse is a hole with a burning edge.
const eclipse=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    float warp=fbm(vec2(p.x*1.1+roll.x*31.,run*.7+roll.y*17.));
    float sway=p.x+(warp-.5)*(.3+.9*p.y);
    float fray=noise(vec2(sway*3.4+warp*3.,run*2.2+roll.z*21.));
    float fibre=noise(vec2(sway*12.,run*.8+roll.w*13.));
    float cap=smoothstep(-.03,.2,p.y-.17*p.x*p.x-.06*(fray-.4));
    float shape=max(0.,1.-sway*sway)*(1.-smoothstep(.5,1.02,p.y))*cap;
    float d=shape*1.35-(1.-fray)*(.12+.75*p.y*p.y)-life*.8;
    float side=1.-smoothstep(.86,1.,abs(p.x));
    float a=smoothstep(.0,.05,d)*side;
    float rim=exp(-max(0.,d-.02)/max(.075,fwidth(d)*1.2))*a;
    // The edge burns in places, not everywhere at once.
    float burn=smoothstep(.35,.8,noise(vec2(run*1.9+roll.x*9.,p.x*1.3+roll.w*7.)));
    float thread=smoothstep(.66,.9,fibre)*exp(-abs(d-.3)*5.)*a;
    vec3 col=uBody*(rim*1.1+thread*.8)+uEdge*rim*rim*(.8+2.2*burn)+uCore*pow(rim,3.)*burn*(.8+1.5*heat);
    return vec4(col*(.6+.75*heat),a*(.95-.25*life));
  }`

// A drawn filament: hair thin at the tail, white where it is fastest. For
// matter that is only passing through, whatever the element.
const thread=`
  vec4 matter(vec2 p,float run,vec4 roll,float life,float heat){
    float taper=pow(max(0.,1.-p.y),.7)*smoothstep(0.,.05,p.y+.01);
    float x=abs(p.x)/max(.04,taper);
    float hair=noise(vec2(p.x*5.+roll.x*31.,run*.9+roll.y*17.));
    float body=(1.-smoothstep(.2,1.,x))*(.35+.9*hair),core=exp(-x*x*16.)*(1.-p.y);
    float left=1.-smoothstep(1.-life*1.2,1.1-life*1.2,p.y+.3*hair);
    vec3 col=mix(uBody,uEdge,.2+.7*core)*(body+core*.6)+uCore*core*core*(.2+1.3*heat);
    return vec4(col*left*(.35+.85*heat),body*left*.4);
  }`

const painters={fire,ice,wind,light,lunar,eclipse,thread}
export const painter=skin=>ramp+painters[skin]
export const painterChunks=['hash21_a','noise2d','fbm3']
