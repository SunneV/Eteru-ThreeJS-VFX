import {pathCode} from './trajectory.js'

export const loopsVertex=pathCode+`
  varying vec3 arc;
  void main(){
    float u=position.x,edge=position.y;
    bool fixedRail=shape==12||shape==4;
    float t=fixedRail?(lane.x+.5)/8.:speedAt(age);
    float when=fixedRail?(t-1.)*travel:age;
    float a=TAU*u;
    vec3 n=normalize(contact-launch);
    vec3 ring=curve(polar(a));
    float size=.51;
    if(shape==14){
      float tilt=seconds*3.+lane.x*2.08;
      ring=side*cos(a)+(up*cos(tilt)+n*sin(tilt))*sin(a);
      size=.72+.13*lane.x;
    }else if(shape==VOIDSTAR){
      float tilt=.47+.12*lane.x+.17*sin(seconds*2.+phaseShift);
      ring=n*cos(a)+(side*cos(tilt)+up*sin(tilt))*sin(a);
      size=.63+.22*lane.x;
    }
    float glow=smoothstep(-.075,.0,age+travel);
    if(fixedRail){
      float dt=age-when;
      size=(.78+.22*sin(t*9.))*(.5+.64*smoothstep(-.12,.01,dt));
      glow=smoothstep(-.14,.005,dt)*(1.-smoothstep(.0,.48,dt));
    }else glow*=residual(age);
    vec3 p=spine(when,0.,0.)+unitSize*(size+.057*edge)*ring;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    arc=vec3(edge,glow,.54+.46*sin(a*3.+seconds*7.+lane.z*TAU));
  }
`
export const loopsPixel=`
  varying vec3 arc;
  void main(){
    float f=arc.y*arc.z*ridge(arc.x,5.);
    gl_FragColor=vec4(mix(hue,pearl,.47),f*strength);
  }
`

// Blown sparks and the long propellant wake leave the exact path of the head.
// They coast outward on their own velocities after release.
export const sprayVertex=pathCode+`
  varying vec4 mote;
  void main(){
    float slot=mod(lane.x,count);
    float phase=lane.y-1.;
    float emit=phase*travel;
    float dt=age-emit-slot*delay;
    vec3 point=spine(emit,slot,0.);
    vec3 previous=spine(emit-.026,slot,0.);
    vec3 forward=normalize(point-previous+.0001*(contact-launch));
    vec3 drift=curve(polar(TAU*lane.z+phaseShift))*(.36+.64*turbulence);
    float q=max(0.,dt);
    float spin=lane.y*18.-seconds*4.;
    float glow=step(.0,dt)*(1.-smoothstep(.01,.37+.59*lane.w,dt));
    float scale=.012+.036*lane.w;
    if(twins()||shape==RAIL||shape==COMET||shape==PULSE){
      point=nozzle(point,emit,slot,lane.x,q);
    }
    if(missile()){
      point=motor(point,emit,slot);
      point+=unitSize*(drift*(.026+q*.61)*lane.w-forward*q*1.24);
      scale=.079*calibre+q*.68;
      glow*=shape==ROCKET?.53:.74;
    }else{
      float puff=(shape==6||shape==7||shape==11)?1.75:.83;
      point+=unitSize*drift*(.14*sin(spin)+q*puff+.07)*lane.w;
      point-=unitSize*forward*q*(.72+lane.y);
    }
    vec2 uv=vec2(2.*position.x-1.,position.y);
    vec4 eye=modelViewMatrix*vec4(point,1.);
    eye.xy+=uv*scale*pixelScale();
    gl_Position=projectionMatrix*eye;
    mote=vec4(uv,glow,q);
  }
`
export const sprayPixel=`
  varying vec4 mote;
  uniform int shape;
  void main(){
    float d=length(mote.xy);
    bool smoke=shape==9||shape==10;
    float puff=.7+.31*n2(mote.xy*3.+vec2(seed,mote.w*4.));
    float f=smoke?.49*sq(1.-sat(d))*puff:ridge(d,2.4);
    vec3 dye=mix(pearl,hue,smoothstep(.0,.31,mote.w));
    if(smoke)dye=mix(dye,vec3(.19,.21,.27),smoothstep(.03,.32,mote.w));
    float alpha=mote.z*f*strength*(1.-smoothstep(.76,1.,d));
    gl_FragColor=vec4(dye,alpha);
  }
`
