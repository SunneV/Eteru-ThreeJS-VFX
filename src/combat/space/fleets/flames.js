// Drives that are not an ion torch. Same strip along the flight path as in
// engines.js: trail.x runs from the nozzle to the end, trail.y across.
// reach: length in nozzle radii, history: seconds of the course, spread: width.
const head=`
varying vec2 trail;
varying vec4 motor;
uniform float time;
void main(){
  float u=trail.x,v=trail.y;
  float power=clamp(motor.w,0.,1.61);
  float end=1.-smoothstep(.55,1.,u);
`
// Two strands, magenta and green, wound around each other with beads of
// light swimming down both. The space between them stays dark.
const spore=head+`
  float open=.09+.34*u+.05*sin(u*19.-time*6.1);
  float wind=8.*u*(1.+.4*u)-time*5.3+.7*sin(u*5.-time*1.7);
  float a=v-open*sin(wind)*(1.-.35*u),b=v+open*sin(wind+.5)*(1.-.35*u);
  float near=.5+.5*cos(wind),thin=230.-150.*u;
  float bead=.5+.5*sin(u*31.-time*15.),bead2=.5+.5*sin(u*27.-time*13.+2.);
  float s1=exp(-thin*a*a)*(.35+.65*near)*(.42+1.6*bead*bead*bead);
  float s2=exp(-thin*b*b)*(1.-.65*near)*(.42+1.6*bead2*bead2*bead2);
  float veil=exp(-7.*v*v-3.4*u)*(.75+.25*sin(u*40.-time*19.));
  float seed=exp(-46.*v*v-22.*u);
  vec3 color=motor.rgb*motor.rgb*(s1*1.9+veil*.42)+vec3(.05,.9,.42)*s2*1.15+vec3(1.,.72,.92)*seed*1.3;
  gl_FragColor=vec4(color*end*power*.82,1.);
}`
// A band of light that turns over as it falls behind: bright on both edges,
// a thin sheet between them, cyan near the core and pink at the end.
const ribbon=head+`
  float middle=.33*u*sin(u*7.3-time*2.9)+.09*u*sin(u*17.-time*5.);
  float fold=u*9.-time*2.3,broad=(.1+.3*abs(cos(fold)))*(.45+.8*u)*(1.-.4*u);
  float x=(v-middle)/broad,width=min(.4,.16+fwidth(x));
  float inside=1.-smoothstep(1.-width,1.,abs(x));
  float rim=exp(-abs(abs(x)-.9)*11.)*step(abs(x),1.4);
  float lines=.6+.4*sin(x*9.+u*5.);
  vec3 dye=mix(vec3(.2,.82,1.),vec3(1.,.27,.78),clamp(u*1.25+.24*x*sign(cos(fold)),0.,1.));
  float seed=exp(-60.*v*v-24.*u);
  vec3 color=dye*(inside*.4*lines+rim*1.15)+vec3(1.,.92,.96)*(seed*1.6+rim*.34*(1.-u));
  gl_FragColor=vec4(color*end*power*smoothstep(0.,.03,u),1.);
}`

export const flames={
  spore:{name:'Spore drive',fragment:spore,reach:13,history:.42,spread:2.5},
  ribbon:{name:'Ribbon of light',fragment:ribbon,reach:27,history:.75,spread:3.1}
}
