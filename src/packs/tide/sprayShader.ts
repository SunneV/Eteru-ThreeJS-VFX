import {tidePass} from './flowShader.js'

export const waterFilaments=tidePass(`
    attribute vec4 props;
    varying vec3 line;
    vec3 stream(float s){
      float a=props.x*TAU;
      float radius=props.z;
      float rise=sin(3.14159*s);
      vec3 p;
      if(kind==0.){
        float f=.12+radius*.69+.22*s;
        float b=a+spin-2.17*s;
        p=whirl(b,f);
        p.y+=.045+.32*rise*radius*props.y;
        p.xz+=.15*rise*radius*polar(b);
      }else if(kind==1.){
        float f=s*.43+.55*props.y;
        p=surface(props.x+.04*s,f,0.);
        p.xz+=polar(a+f*10.-spin*4.)*(.06+.54*radius*rise);
      }else if(kind==2.){
        p=surface(props.x,.5*s+.5*props.y,floor(radius*9.));
        p.xz+=.32*rise*polar(a);
      }else if(kind==3.||kind==4.){
        float b=a+2.7*s;
        float d=(.37+3.26*phase)*(.77+.76*props.z);
        vec2 xz=polar(b)*d;
        p=vec3(xz.x,.08+.14*rise,xz.y);
      }else if(kind==5.){
        p=surface(props.x,s*.42+.54*props.y,0.);
        p.y+=.08+.31*rise*props.y;
      }else if(kind==6.){
        p=surface(.39*props.x+s*.61,.91*radius,0.);
        p.z+=.37*s;
      }else{
        p=surface(props.x,s*.54+.46*props.y,0.);
        p.z+=.14+.26*radius;
      }
      p.xz+=.028*rise*wind*props.w;
      return p;
    }
    void main(){
      float f=uv.x;
      vec3 p=stream(f);
      vec2 d=(mat3(modelViewMatrix)*(stream(min(1.,f+.003))-stream(max(0.,f-.003)))).xy;
      d/=max(.00001,length(d));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      float w=(.012+.058*props.w)*sin(f*3.14159);
      mv.xy+=vec2(-d.y,d.x)*position.y*w*length(modelViewMatrix[0].xyz);
      line=vec3(f,position.y,props.x);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec3 line;
    void main(){
      float a=abs(line.y);
      float surf=.42+.52*noise2(vec2(36.*line.x+sin(spin),line.z*64.));
      float core=exp(-a*a*8.6);
      float v=sin(line.x*3.14159)*(.53*core+.47*(1.-smoothstep(.11,.97,a)))*surf;
      if(look==3.)v=step(.24,v);
      gl_FragColor=vec4(mix(sea,white,.78),life*v);FINAL
    }
  `)

export const waterSpray=tidePass(`
    attribute vec4 props;
    varying vec4 drops;
    vec3 location(float age){
      float a=props.x*TAU,y=props.y,z=props.z,w=props.w;
      float leap=4.*age*(1.-age);
      vec3 p;
      if(kind==0.){
        float angle=a+spin+age*.47;
        float radius=.39+.56*sqrt(z)+age*.1;
        p=whirl(angle,radius);
        p.y+=leap*(.22+1.04*w*w+.17*cos(a+spin));
        p.xz+=leap*polar(angle+.46)*(.04+.36*y);
      }else if(kind==1.){
        p=surface(props.x+.1*age,age,0.);
        p.xz+=polar(a+age*10.-spin*4.)*(.25+1.14*y*y);
      }else if(kind==2.){
        p=surface(props.x,.59+.41*z,floor(y*9.));
        p+=vec3(cos(a)*age*1.41,2.1*age-6.*age*age,sin(a)*age);
      }else if(kind==3.){
        p=surface(props.x,z,floor(y*13.));
        float e=sat((phase-.44)*2.7);
        p+=vec3(3.3*cos(a),3.7-7.5*e,2.8*sin(a))*e;
      }else if(kind==4.){
        p=surface(props.x,.81+.19*w,0.);
        p+=vec3(1.43*cos(a),3.-5.2*age,1.43*sin(a))*age;
      }else if(kind==5.){
        p=surface(props.x,.52+.37*z,0.);
        p.y+=leap*(.36+1.05*w)-1.78*age*age;
        p.x+=1.3*age;
      }else if(kind==6.){
        p=surface(props.x,.69+.38*y,0.);
        p+=vec3(1.3*cos(a),1.2-3.*age,1.5*sin(a))*age;
      }else{
        p=surface(props.x,.974+.026*z,0.);
        p+=vec3(1.76*age*cos(a),leap*(.39+1.47*w),.71+1.23*age*sin(a));
      }
      p.xz+=wind*.117*age*age+.073*chaos*vec2(sin(29.*z+spin),cos(31.*y-spin));
      return p;
    }
    void main(){
      float age=fract(hash(props.zy)+phase*(3.+floor(props.z*6.)));
      vec3 p=location(age);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 d=(mat3(modelViewMatrix)*(location(age+.003)-p)).xy;
      d/=max(.00001,length(d));
      float cloud=step(.925,props.w);
      float width=mix(.005+.023*pow(props.y,4.),.18+.48*props.x,cloud);
      if(look==3.)width*=1.61;
      mv.xy+=(d*position.x*mix(1.2+props.z*2.1,1.,cloud)+vec2(-d.y,d.x)*position.y)*width*length(modelViewMatrix[0].xyz);
      drops=vec4(position.xy,sin(age*3.14159)*smoothstep(.0,.32,p.y),cloud);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 drops;
    void main(){
      vec2 pt=drops.xy;
      float sdf=length(pt*vec2(1.,1.-.24*pt.x))-.83;
      float aa=clamp(.65*fwidth(sdf),.021,.71);
      float a=1.-smoothstep(-aa,aa,sdf);
      vec3 c=mix(sea,white,.43+.47*smoothstep(-.31,-.02,sdf));
      if(drops.w>.5){
        float d=length(pt);
        if(d>1.)discard;
        vec2 m=pt*2.9+polar(spin);
        float vapor=noise2(m+.86*noise2(m*1.9-polar(spin*2.)));
        a=(1.-smoothstep(.14,.98,d))*(.12+.72*vapor);
        c=mix(sea,white,.67);
      }else{
        vec2 hot=pt-vec2(.21,-.19);
        c+=white*1.12*exp(-16.*dot(hot,hot));
      }
      if(look==3.)a=step(.5,a);
      gl_FragColor=vec4(c,a*drops.z*life*mix(.9,.069,drops.w));FINAL
    }
  `)

export const waterFoam=tidePass(`
      varying vec2 coord;
      void main(){
        coord=position.xy*2.;
        vec2 xz=coord*vec2(kind==7.?4.1:3.3,2.4);
        if(kind==5.)xz*=vec2(1.14,1.78);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(xz.x,.092,xz.y+step(6.,kind)*.72,1.);
      }
    `,`
      varying vec2 coord;
      void main(){
        float r=length(coord);
        float shift=noise2(coord*12.+polar(spin*2.));
        float angle=atan(coord.y,coord.x+.00001);
        float v=sin(49.*r-spin*4.+.91*sin(angle*5.+spin)+2.7*shift);
        float q=pow(sat(v),5.)*(1.-smoothstep(.41,.99,r));
        float foam=.17+.86*q;
        if(kind==5.){
          float plunge=plungeAt(.5+.5*coord.y);
          float line=abs(coord.x-.37-.14*plunge+.16*(shift-.5));
          foam=.19+q*.17+exp(-line*line*16.)*(.06+.75*plunge)*shift;
        }
        if(kind==4.)foam*=.65;
        gl_FragColor=vec4(mix(sea,white,shift),foam*(1.-smoothstep(.54,.94,r))*life);FINAL
      }
    `)
