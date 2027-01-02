import {pathCode} from './trajectory.js'

// Before contact the two coils stream from the outside teeth. Once the
// teeth hit, their live strands are pulled through the impact and redirected
// into an expanding double spiral. Every point has its own arrival time.
export const coilVertex=pathCode+`
  varying vec4 strand;
  vec3 route(float lag){
    float stop=pierce*breach;
    float t=age-lag;
    float hitTime=max(.0,t-stop);
    float at=clamp(t,-travel,stop);
    vec3 n=directionAt(at,0.);
    vec3 w=wingAxis(n,seconds-lag,0.);
    vec3 centre=spine(at,0.,0.);
    float signY=mod(lane.x,2.)<.5?-1.:1.;
    float thread=step(2.,lane.x);
    float gather=smoothstep(.0,.118,hitTime);
    float opening=max(.0,hitTime-.067);
    float front=1.-exp(-3.75*opening);
    float tremor=thread*(lane.z-.5)*turbulence;
    float a=lag*18.+opening*4.8+.28*tremor;
    vec3 wing=(w*cos(a)+cross(n,w)*sin(a))*signY;
    float r=.59*(1.-gather)+front*(2.43+.83*tremor);
    float depth=-1.26*(1.-gather);
    depth+=front*(signY*.95*sin(2.*a+opening*6.)-.26+.51*tremor);
    vec3 p=centre+unitSize*(wing*r+n*depth);
    p+=curve(polar(9.*lag+lane.z*TAU))*tremor*.24*unitSize;
    return p;
  }
  void main(){
    float u=position.x,edge=position.y;
    float lag=(1.-u)*min(.69,travel);
    vec3 p=route(lag),tangent=p-route(lag+.003);
    float t=age-pierce*breach;
    float emerging=max(.0,t-lag);
    float spread=smoothstep(.04,.31,emerging);
    float thread=step(2.,lane.x);
    float width=mix(.18,.072,thread)*(.36+.64*u)*(.81+.43*spread);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.xy+=normalTo(tangent)*width*edge*pixelScale();
    gl_Position=projectionMatrix*eye;
    float live=smoothstep(-.012,.03,age+travel-lag);
    live*=1.-smoothstep(.41,1.35,t);
    float power=.66+.34*cos(u*21.-seconds*19.+lane.z);
    strand=vec4(u,edge,live*mix(1.,.61,thread)*power,spread);
  }
`
export const coilPixel=`
  varying vec4 strand;
  void main(){
    float u=strand.x,d=abs(strand.y);
    float trace=1.6*ridge(d,8.)+.74*ridge(d,3.);
    float taper=smoothstep(.0,.67,u)*(1.-smoothstep(.91,1.,u)*strand.w);
    vec3 dye=mix(hue,pearl,sat(.14+.68*ridge(d,4.)+.24*strand.w));
    gl_FragColor=vec4(dye,trace*strand.z*taper*strength);
  }
`
