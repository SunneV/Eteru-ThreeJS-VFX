// Drives of the foundry yards. A row replaces the ion torch of engines.js
// for one kind of flame. With `soot` the alpha of a color covers what lies
// behind it, so smoke can darken the sky while the fire stays pure light.
const head=`
varying vec2 trail;
varying vec4 motor;
uniform float time;
`
export const torches={
  // A long calm blade between two gilded rails.
  halo:{name:'Halo exhaust',reach:12.2,history:.24,spread:1.7,fragment:head+`
void main(){
  float u=trail.x;
  float pressure=clamp(motor.w,0.,1.61);
  float y=abs(trail.y+.02*u*sin(23.*u-14.*time))/(1.-.8*u*u);
  float core=exp(-120.*y*y-2.4*u);
  float veil=exp(-13.*y*y-1.5*u);
  float rim=y-.42*(1.-.7*u);
  float rail=exp(-190.*rim*rim-.9*u);
  vec3 col=vec3(1.,.97,.9)*core*2.2+motor.rgb*veil*.85;
  col+=vec3(1.,.62,.2)*(rail*1.25+.3*exp(-3.6*y*y-2.4*u));
  col*=(1.-smoothstep(.62,1.,u))*(1.-smoothstep(.62,1.,abs(trail.y)))*pressure*(.97+.05*sin(17.*u-21.*time));
  gl_FragColor=vec4(col,1.);
}`},
  // A furnace blast that rolls, cools and leaves soot.
  furnace:{name:'Furnace exhaust',soot:true,reach:7.4,history:.27,spread:3,fragment:head+`
void main(){
  float u=trail.x;
  float pressure=clamp(motor.w,0.,1.61);
  float side=trail.y<0.?-1.:1.;
  float roll=sin(13.*u-11.*time+2.1*trail.y+side)+.7*sin(27.*u-19.*time-3.*trail.y*side)+.35*sin(51.*u-29.*time+6.*trail.y);
  float y=abs(trail.y)/(.44+.36*u+.075*roll*(.3+u));
  float heat=clamp(1.12-u*1.45-y*.5+.09*roll,0.,1.);
  float body=(1.-smoothstep(.3,1.,y))*(1.-smoothstep(.8,1.,abs(trail.y)));
  vec3 col=mix(vec3(.55,.024,.002),motor.rgb*1.5,smoothstep(.12,.52,heat))*smoothstep(.0,.3,heat);
  col+=vec3(1.,.8,.45)*2.6*smoothstep(.62,1.,heat);
  float soot=body*smoothstep(.16,.45,u)*(1.-smoothstep(.42,.97,u))*(.5+.16*roll)*(1.-heat);
  col=col*body+vec3(.1,.066,.05)*soot;
  gl_FragColor=vec4(col*pressure,clamp(soot*min(1.,pressure),0.,.7));
}`}
}
