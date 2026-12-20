// Each family has a complete parametric spatial curve. A second sample
// defines the local ribbon tangent for stable perspective widths.
const curves=[
  `float band=floor(j/3.);
    float phi=tau*x+delta+t*.48;
    p.xz=polar(phi)*(1.77-.22*band);
    p.y=.81+band*1.38+.17*sin(t*2.48+band);
    p.y+=.23*sin(phi+band*2.1);
    width=.069+.019*band;`,
  `float u0=fract(t*.61+a);
    float phi=delta+x*.84+.22*t;
    p.xz=polar(phi)*(.41+1.83*(1.-x)*(1.-x)+.18*b);
    p.y=.082+x*(3.52+1.76*d);
    p.xz+=polar(11.*x+delta+t*2.)*x*.14*force;
    width=(.42+.41*c)*pow(1.-x,.64)*(.75+.25*cos(6.52*t+delta));`,
  `float phi=delta+4.18*x+t*2.93;
    p.xz=polar(phi)*(1.93-.54*x+.18*sin(3.*phi));
    p.y=.13+2.86*x+.39*b;
    p.y+=.23*sin(phi-t*1.59);
    width=.18+.24*b;`,
  `float angle=delta+t*.21;
    p=vec3(rot(angle)*vec2(.46+1.97*x,.36*sin(x*pi)),.08*sin(x*tau));
    p.y+=2.99;
    width=.21+.08*b;`,
  null, // Regeneration uses closed petals from reliquary.js.
  `float phi=x*7.58+t*1.42+delta;
    p.xz=polar(phi)*(.46+.74*sin(x*pi));
    p.y=.16+4.62*x;
    width=.041+.052*d;`,
  `float phi=delta+x*tau+t*.37;
    p.xz=polar(phi)*2.12;
    p.y=.0;
    p.xy=rot((j-1.)*.89)*p.xy;
    p.xz=rot(t*.41)*p.xz;
    p.y+=2.19;
    width=.067;`,
  `float phi=delta+x*tau+t*1.17;
    p.xz=polar(phi)*(1.88+.23*sin(t+j));
    p.y=.0;
    p.xy=rot(j*.78+sin(t*.72)*.43)*p.xy;
    p.xz=rot(.51*t)*p.xz;
    p.y+=2.63;
    width=.053+.098*d;`,
  `float side=mod(j,2.)<.5?-1.:1.;
    float row=floor(j*.5);
    float layer=row<13.?0.:row<23.?1.:2.;
    float k=row<13.?row/12.:row<23.?(row-13.)/9.:(row-23.)/5.;
    float span=1.-.245*layer;
    float unfurl=smoothstep(.09*k,.46+.09*k,phase);
    float fall=.25+.75*unfurl;
    float edge=(1.68+2.49*pow(k,.81)+.13*d)*span;
    float plume=(.56+.61*k)*sin(x*pi);
    float arc=sin(k*pi*.89);
    float start=1.77+1.62*arc+.88*k+.24*layer;
    p.x=side*((.078+(.56+.58*k)*arc)+edge*x*fall-.52*x*x*(1.-k));
    p.y=start+plume*(.55+.28*layer)+x*(-1.38+2.43*k)*span;
    p.y-=.53*sin(pi*x)*(.56-k);
    p.y+=.46*sin(2.4*t+k*2.6+.58*layer)*x*x;
    p.z=-.49*x*x+.59*sin(k*2.31)+.17*layer+.36*cos(2.3*t)*x;
    p.z+=.45*layer*(1.-x)-.31*k;
    width=(.28+.18*k)*span*(1.-.43*x);`,
  null, null, // Crystals and curved shields are entirely sculpted.
  `float phi=tau*1.64*x+t*1.38+floor(j*.5)*pi;
    p.xz=polar(phi)*(.47+1.08*sin(pi*x)+.12*mod(j,2.));
    p.y=.096+4.68*x;
    width=.21;`,
  `float signY=mod(j,2.)<.5?-1.:1.;
    p.x=(x-.5)*4.85;
    p.y=2.84+signY*sin(pi*x)*(1.08+.17*floor(j*.5));
    p.z=.39*sin(pi*x);
    width=.12+.08*b;`,
  `float v=4.*x;
    float layer=floor(j/2.)+1.;
    p.xy=rot(t*(mod(j,2.)<.5?1.:-1.)*.61+delta)*mix(polar(floor(v)*pi*.5),polar((floor(v)+1.)*pi*.5),fract(v))*(.36+.41*layer);
    p.y+=2.64;
    p.z=.13*cos(4.*tau*x)+.19*layer;
    width=.071;`,
  `float phi=delta+x*x*6.67+t*.67;
    p.xz=polar(phi)*(2.21*(1.-x)+.46*sin(x*3.13));
    p.xz+=polar(29.*x+delta+t)*.12*(1.-x);
    p.y=.029+2.22*x+.18*sin(t*1.8*x+delta);
    width=.083+.12*d;`
]

function ribbonVertex(curve,is){
  return `
    vec3 p=vec3(0.),prevPoint=vec3(0.);
    float width=.11;
    for(int ph=0;ph<2;ph++){
      float x=ph==0?max(0.,u-.003):min(1.,u+.003);
      p=vec3(0.);
      ${curve}
      float lift=sin(pi*x);
      float drift=.024*force*p.y*p.y;
      p.xz+=wind*.017*lift*p.y;
      if(element==6.)p+=lift*vec3(sin(147.*x+j),cos(89.*x+t*17.),sin(121.*x-t*12.))*.038;
      if(element==1.)p.y+=.083*sin(14.*x-t*9.+delta)*lift;
      if(element==3.)p.xz+=.12*polar(t*1.41+4.*x+delta)*lift;
      if(style==2.)p.xz+=.24*polar(t+delta+x*4.)*lift;
      if(style==1.)p.y+=.12*sin(4.21*t+delta+6.32*x)*lift;
      p.xz*=.15+.85*launch;
      p.y*=.32+.68*launch;
      if(ph==0)prevPoint=p;
    }
    vec2 tangent=(mat3(modelViewMatrix)*(p-prevPoint)).xy;
    vec2 side=vec2(-tangent.y,tangent.x)/max(.00017,length(tangent));
    float shrink=${is(8)?'pow(max(.0,sin(pi*u)),.37)':is(0,6,7,13)?'1.':'pow(max(0.,sin(pi*u)),.63)'};
    if(style==2.)width*=1.53;
    if(style==3.)width*=1.47;
    pos=mix(p,prevPoint,.5);
    offset=side*w*width*shrink*launch;
    life=vec4(${is(0,1,2,3,6,7,11,13,14)?'.39':'1.'},u,w,a);
    coord=vec4(delta,b,c,j);
  `
}

function ribbonFragment(is){
  return `
    float u=life.y,w=life.z,h=life.w;
    float g=abs(w);
    float hair=air(vec2(u*19.7-t*1.36,w*3.4+coord.x));
    float threads=air(vec2(u*8.46+t*1.38,w*14.37+h));
    float streak=exp(-27.*abs(fract(u-t*.51-h+.5)-.5));
    float flow=w+.098*(hair-.5)+.028*sin(21.*u+t*.91);
    float edge=1.-smoothstep(.68,1.,abs(flow));
    float core=exp(-flow*flow*26.);
    float line=stroke(flow-.49+.046*threads,.031);
    float strand=stroke(flow+.38+.09*hair,.019);
    float fine=.065/(.065+fwidth(w));
    float striation=.38+.61*threads+.24*hair;
    ${is(8)?'core+=.69*exp(-abs(g-.71)*37.);':''}
    alpha=(.63*core+.34*striation+.34*streak)*edge;
    if(style==1.)alpha*=.76+.4*(hair-.53);
    if(style==2.)alpha=edge*(.38+.63*smoothstep(.36,.63,threads));
    if(style==3.)alpha=stroke(g,.84);
    else alpha+=fine*(line*.41+strand*.24)*edge;
    col=ramp(.29+.47*core+.2*hair+.26*streak)*(.79+1.31*core+.49*striation+release);
    col+=tip*(line*.47+strand*.21)*fine*(.68+.46*streak);
    if(style==3.)col=mix(mix(ink,mid,stroke(g,.67)),tip,stroke(g,.29));
    if(style==2.)col=ramp(.31+.52*threads+.32*core)*1.76;
    ${is(0,6,7,11,13)?`
    float window=.52+.48*sin(6.28318*u+coord.x*1.41+t*1.32);
    col*=.51+.31*window;
    alpha*=.77+.22*window;
    `:''}
    ${is(8)?`
    // The central shaft and barbs have different anisotropic highlights.
    // Split each vane into short groups so the tip looks like down.
    float row=floor(coord.w*.5);
    float layer=row<13.?0.:row<23.?1.:2.;
    float bend=abs(w+.06*sin(pi*u+coord.y*4.));
    float joints=u*19.-bend*(1.68-u)+.073*hair+.21*coord.y;
    float part=fract(joints)-.5;
    float gap=1.-smoothstep(.02,.031+.63*fwidth(joints),abs(part));
    float notch=smoothstep(.11,.91,bend)*gap*smoothstep(.32,.68,hair);
    float barbs=.5+.5*cos(joints*19.);
    float quill=stroke(w+.04*sin(pi*u),.031+.041*(1.-u));
    float sheen=pow(max(.0,sin(u*5.7+row*.36-t*2.39)),4.);
    float sideLight=.5+.5*sign(w);
    float outer=1.-smoothstep(.64,.99,bend+.28*notch+.071*(threads-.5));
    float gilding=stroke(bend-.72-.07*(hair-.5),.041);
    float ivory=smoothstep(.57,.98,u);
    vec3 pearl=mix(ink*.26,mid,.13+.24*sideLight+.17*threads+.087*barbs);
    pearl=mix(pearl,tip,.06+.21*sheen+.31*ivory);
    pearl*=.59+.26*hair+.39*sheen+.16*layer;
    col=pearl+tip*(1.51*quill+.96*gilding+ivory*1.07)*(.71+.5*streak+.36*sheen);
    alpha=outer*(.76+.15*sideLight+.26*sheen)*(1.-.76*notch);
    alpha+=gilding*.22;
    `:''}
  `
}

export function empowerRibbons(draw,{family,is,detail,toon,cinematic}){
  const curve=curves[family]
  if(!curve)return
  const strands=[9,14,7,16,13,3,3,5,58,12,10,4,4,8,15][family]
  const divisions=Math.max(28,Math.ceil((toon?65:cinematic?124:91)*detail))
  draw('pasma',strands,7,ribbonVertex(curve,is),ribbonFragment(is),{divisions,add:!is(8)})
}
