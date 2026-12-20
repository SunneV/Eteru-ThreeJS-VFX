import {confluxPass} from './sharedShader.js'

const motion=`      float a=TAU*h;
      vec3 loc=center;
      vec2 size=vec2(0.);
      float intensity=0.,angle=0.;
      q=position.xy;
      float t=phase-hit,d=phase-wave;
      float energy=smoothstep(.03,launch,phase);
      float reach=sat((phase-launch)/(hit-launch));
      dye=tone(step(.5,c));
      if(type<4.5){
        float age=type<2.5?t:d;
        float z=sat(age/.115);
        intensity=(1.-z)*(1.-z)*step(0.,age);
        dye=light;
        if(type==1.||type==3.){
          size=vec2((1.66+z)*1.46);
          intensity*=type==1.?.91:.39;
        }else{
          size=vec2(6.7+z*2.,.09+z*.13);
          angle=type==2.?-.12:.31;
        }
      }else if(type<5.5){
        float age=sat((t-.085*b)/.385);
        intensity=smoothstep(.0,.13,age)*(1.-smoothstep(.18,.92,age));
        float r=(.25+age*3.93)*c;
        loc+=vec3(cos(a)*r,age*(1.72+b*3.55),sin(a)*r);
        loc.xz+=air*age*.24;
        size=vec2(.35+age*1.45)*(.68+.74*h);
        angle=a+age*1.35;
        dye=mix(dye,light,.53);
        intensity*=reaction==0.?.25:.14;
      }else if(type<6.5){
        float r=(1.-reach*reach)*(1.76+2.55*b);
        float z=a+seconds*1.05;
        loc+=vec3(cos(z)*r,(c-.5)*3.78*(1.-reach),sin(z)*r);
        loc.y=max(.092,loc.y);
        intensity=energy*(1.-smoothstep(-.095,.015,t))*.53;
        size=vec2(.037+.041*b);
        angle=z;
      }else{
        float lag=c>.73?d:t;
        float u=sat((lag-h*.032)/.394);
        float gravity=(9.+b*6.);
        float r=u*(2.88+8.97*c);
        float height=u*(2.72+b*12.7-u*gravity);
        if(reaction==4.)height=height*.4;
        if(reaction==3.)a+=u*6.;
        loc+=vec3(cos(a)*r,height,sin(a)*r);
        loc.xz+=air*u*u*.19;
        intensity=(1.-smoothstep(.28,1.,u))*step(.001,u)*smoothstep(.03,.24,loc.y);
        size=vec2(.05+.172*pow(c,3.),.012+.027*b)*(1.21-.56*u);
        angle=atan((2.72+12.7*b-2.*u*gravity),cos(a)*(2.88+c*8.97)+.0001);
      }`

export const sprayPass=confluxPass(`
    attribute vec4 info;
    varying vec4 style;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      float type=info.x,h=info.y,b=info.z,c=info.w;
${motion}
      vec4 mv=modelViewMatrix*vec4(loc,1.);
      mv.xy+=rot(-angle)*(size*q)*length(modelViewMatrix[0].xyz);
      style=vec4(type,intensity,b,c);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec4 style;
    varying vec3 dye;
    varying vec2 q;
    void main(){
      if(style.y<.001)discard;
      float type=style.x,r=dot(q,q),k=style.y;
      vec3 col=dye;
      if(type<4.5){
        k*=.98*exp(-r*4.)+1.24*exp(-r*34.);
        col*=1.63;
      }else if(type<5.5){
        float n=fbm(q*2.7+style.z*25.+vec2(0.,seconds*.4));
        k*=smoothstep(.18,.83,n)*(1.-smoothstep(.07,.87,r));
        col*=.81;
      }else if(type<6.5){
        float spark=exp(-19.*min(abs(q.x),abs(q.y)));
        k*=exp(-r*12.)+spark*(1.-sat(r))*.63;
      }else{
        k*=exp(-r*3.);
        col+=light*exp(-r*19.)*2.;
      }
      gl_FragColor=vec4(col,finish(k));
    }`)
