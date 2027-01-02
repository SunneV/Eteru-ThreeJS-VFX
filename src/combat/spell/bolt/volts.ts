// How a discharge finds its way, and what its channel looks like. bend gives
// the way aside at a place u, in units of the spread: broad bends stay from
// one flicker to the next (sd), the fine ones are drawn anew (flick).
const ways={
  // Molten: broad bends, thick knees.
  fire:'return jag(u*5.,sd)*.62+jag(u*12.,sd+flick)*.26+jag(u*27.,sd+flick*2.)*.1;',
  // A crystal only knows its own few angles.
  ice:'vec2 a=jag(u*6.,sd);return (floor(a*2.+.5)*.5)*.7+jag(u*15.,sd+3.)*.13;',
  // Whips that turn round each other.
  wind:'float g=u*15.-uTime*16.+sd;return vec2(cos(g),sin(g))*(.2+.12*sin(u*9.+sd))+soft(u*4.,sd+flick*.2)*.55;',
  // The thunderbolt of the old pictures: even, exact, folded in one plane.
  light:'float z=u*7.+.5,k=abs(fract(z*.5)-.5)*4.-1.;return vec2(cos(sd),sin(sd))*k*.42+jag(u*7.,sd)*.12;',
  // Slow silver: it wanders like water on glass, with few sharp turns.
  lunar:'return soft(u*4.,sd)*.95+jag(u*13.,sd+flick)*.17+jag(u*29.,sd+flick*2.)*.06;',
  // Torn, with hooks that go back on themselves.
  eclipse:'return jag(u*6.,sd)*.6+jag(u*15.,sd+flick)*.34+jag(u*34.,sd+flick*2.)*.15;'
}
export const way=skin=>`
  float h1(float x){return fract(sin(x*127.1+3.7)*43758.5453);}
  vec2 h2(float x,float sd){return vec2(h1(x+sd*7.13),h1(x*1.7+sd*11.3+5.1))*2.-1.;}
  // Straight from knot to knot.
  vec2 jag(float x,float sd){float i=floor(x);return mix(h2(i,sd),h2(i+1.,sd),x-i);}
  vec2 soft(float x,float sd){float i=floor(x),f=x-i;return mix(h2(i,sd),h2(i+1.,sd),f*f*(3.-2.*f));}
  vec2 bend(float u,float sd,float flick){${ways[skin]}}
`

const channels={
  fire:`
    float n=noise(vec2(x*2.+sd,m*1.5-uTime*3.)),f=noise(vec2(x*6.+n*3.,m*4.-uTime*7.));
    float d=1.12-abs(x)*1.05-(1.-(n*.6+f*.4))*.95-gone*1.1,a=smoothstep(0.,.14,d);
    vec3 c=mix(uShade*.6,uBody,smoothstep(0.,.2,d));c=mix(c,uEdge,smoothstep(.2,.55,d));
    c*=.45+.9*f;c+=uCore*exp(-x*x*70.)*(.35+E)*(1.-gone);
    return vec4(c*a,a*.75);`,
  ice:`
    float seg=floor(m*2.3+sd),r=.34+.4*hash(vec2(seed1,seg)),k=abs(x);
    if(k>r||hash(vec2(seg*1.3,seed1+2.))<gone*1.2-.06)return vec4(0.);
    float face=x<-r*.3?.2:x<r*.35?.95:.5,seam=exp(-abs(x+r*.3)*22.)*.5+exp(-(r-k)*22.)+exp(-fract(m*2.3+sd)*12.)*.6;
    vec3 c=mix(uShade*.6,uBody,face);c=mix(c,uEdge,face*face*.7);
    c+=uCore*(seam*.5+exp(-x*x*90.)*(.2+E));
    return vec4(c*.9,.85);`,
  wind:`
    vec3 c=vec3(0.);float a=0.;
    for(int i=0;i<3;i++){
      float j=float(i),at=.72*sin(m*2.6-uTime*21.+j*2.1+sd),w=.025+.03*j+fwidth(x),q=abs(x-at);
      float line1=exp(-q*q/(w*w)),tail=exp(-abs(x-at)*5.)*step(0.,(x-at)*cos(m*2.6-uTime*21.+j*2.1+sd))*.3;
      float on=smoothstep(gone,gone+.2,.15+.85*noise(vec2(m*.9,j*5.+sd)));
      c+=(mix(uBody,uEdge,.35)*(line1*.8+tail*.7)+uCore*line1*(.08+.3*E))*on;a+=(line1*.4+tail*.4)*on;
    }
    return vec4(c,min(.8,a));`,
  light:`
    float k=abs(x),w=fwidth(x),core=1.-smoothstep(.09,.13+w,k),mate=1.-smoothstep(.03,.05+w,abs(k-.5));
    float beat=step(.35,fract(m*1.6-uTime*5.)),fan=exp(-k*5.)*.35;
    float left=1.-smoothstep(1.-gone*1.1,1.05-gone*1.1,hash(vec2(floor(m*1.6),seed1)));
    vec3 c=uCore*core*(.35+.55*E)+(uEdge*.55+uBody*.35)*mate*beat+uBody*fan;
    return vec4(c*left,(core+mate*beat*.6+fan*.2)*left);`,
  lunar:`
    float k=x+.18*sin(m*1.7+sd),foam=noise(vec2(x*7.+sd,m*3.-uTime*2.));
    float lip=smoothstep(-1.,.12,k)*(1.-smoothstep(.12,.3,k)),core=exp(-(k-.12)*(k-.12)*120.);
    float worn=smoothstep(gone*1.2-.12,gone*1.2+.05,.1+.6*foam+.35*lip);
    vec3 c=mix(uShade*.5,uBody,lip)*lip+uEdge*lip*lip*(.2+.6*foam)+uCore*core*(.3+.7*E);
    return vec4(c*worn,(lip*.4+core*.5)*worn);`,
  eclipse:`
    float n=noise(vec2(m*1.9+sd,sign(x)*3.)),f=noise(vec2(m*6.+sd,sign(x)*5.));
    float edge=.36+.3*n+.2*(f-.5)-gone*.75,d=edge-abs(x);
    if(d<=0.){
      float ray=pow(noise(vec2(m*5.+abs(x)*3.,sign(x)*7.+sd)),3.)*exp(d*5.)*(1.-gone);
      return vec4((uBody*1.8+uEdge*ray)*ray,ray*.1);
    }
    float rim=exp(-d*15.);
    return vec4(uBody*rim*1.5+uEdge*rim*rim*(.6+E)+uCore*rim*rim*rim*E,1.);`
}
export const channel=skin=>`
  uniform vec3 uShade,uBody,uEdge,uCore,uTip;
  uniform float uTime;
  vec4 channel(float x,float m,float E,float gone,float sd){float seed1=floor(sd*9.);${channels[skin]}}
`
