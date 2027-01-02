import {polar as glslPolar,noise2} from '../../core/glsl/index.js'

const flow=`
    uniform vec3 deep,sea,white;
    uniform vec2 wind;
    uniform float spin,phase,life,kind,look,chaos,lod;
    const float TAU=6.28318530718;
    ${noise2}
    ${glslPolar}
    vec3 incline(vec3 p){
      p.yz=rot(.47)*p.yz;
      return p+vec3(0.,2.55,0.);
    }
    float crest(float a,float f){
      return .56*sin(a*4.+f*17.-spin*5.)+.26*sin(a*7.+f*27.-spin*8.)+.16*cos(a*14.+f*16.+spin*3.);
    }
    vec3 whirl(float a,float f){
      float trap=exp(-4.3*f);
      float wave=crest(a,f);
      float rim=smoothstep(.72,1.,f);
      float radius=(.024+4.22*f)*(1.+rim*(.061*sin(7.*a-spin*3.)+.026*sin(13.*a+spin*5.)));
      float y=-2.38*trap+.28*wave+.19*sin(6.4*f)+.46*rim*wave;
      vec2 xz=radius*polar(a);
      return incline(vec3(xz.x,y,xz.y));
    }
    // Clock at the leading lip travels from the far end of the barrel
    // towards the viewer. Keep the centre events in contacts.js.
    float swellAt(float x){return fract(1.+phase-.135*(2.*x-1.));}
    float plungeAt(float x){
      float a=swellAt(x);
      return smoothstep(.49,.665,a)*(1.-smoothstep(.665,.88,a));
    }
`

const surface=`    vec3 surface(float x,float f,float j){
      float a=TAU*x;
      float w=sin(a*5.+spin*3.+4.*f)+.47*sin(11.*a+f*7.-spin*5.);
      if(kind==0.)return whirl(a,f);
      if(kind==1.){
        float rad=.24+.84*pow(f,3.)+.91*pow(max(0.,1.-f),9.)+.113*w;
        vec2 p=rad*polar(a+f*10.-spin*4.)+.24*polar(f*7.+spin)+wind*.046*f*f;
        return vec3(p.x,.08+5.42*f,p.y);
      }
      if(kind==2.){
        float side=(j-4.)/4.;
        float force=smoothstep(.02,.31,phase)*(1.-smoothstep(.59,.95,phase));
        float y=f*(1.9-f)*force*(5.72-1.6*abs(side));
        float r=.19*(1.-.56*f)+.022*w;
        r+=.039*sin(TAU*f*3.-spin*5.+j)*sin(3.14*f);
        return vec3(side*(.3+2.41*f)*force+r*cos(a),.1+y+.08*w*f,.53*sin(3.*j)*f+r*sin(a));
      }
      if(kind==3.){
        float q=j-6.,delay=abs(q)*.017;
        float rise=smoothstep(delay,.35+delay,phase),fall=smoothstep(.46+delay,.96,phase);
        float h=rise*(3.74+1.31*cos(j*4.)-.13*abs(q));
        float width=.37*(1.-.19*f)*(1.-.72*smoothstep(.75,1.,f));
        vec3 p=vec3(width*cos(a)+f*.24*sin(j),f*h+f*.42*sin(j+a),width*sin(a));
        p.xy=rot(fall*(2.1*sin(17.*j)))*p.xy;
        p+=vec3(q*.52+fall*1.74*sin(8.*j),.12+fall*(2.6-5.8*fall),.41*cos(j)+fall*2.7*sin(j*77.));
        return p;
      }
      if(kind==4.){
        float z=smoothstep(.02,.38,phase)*(1.-smoothstep(.44,.91,phase));
        float rad=.74+2.43*phase+f*f*(.67+.21*w);
        rad-=.28*z*sin(f*3.14159);
        float teeth=pow(.5+.5*cos(a*13.+.76*sin(a*9.)),3.);
        vec2 q=rad*polar(a)+wind*.045*f*f*z;
        return vec3(q.x,.11+f*z*(1.9+1.84*teeth+.38*w),q.y);
      }
      if(kind==5.){
        float x0=2.*x-1.;
        float height=.64+.38*(1.-x0*x0)+.07*sin(8.*x0-spin*2.);
        float surge=plungeAt(x);
        float lift=.88+.12*cos(TAU*(swellAt(x)-.49));
        float angle=f*4.68+.21*sin(x0*4.+spin*2.)*f+surge*.82*smoothstep(.57,1.,f);
        height*=lift;
        float y=2.31*(1.-cos(angle))*height;
        float z=1.69*sin(angle)+.44*sin(3.*x0-spin)+.91*x0;
        float lip=smoothstep(.69,1.,f);
        y*=1.-.9*lip*surge;
        z+=.31*sin(TAU*(swellAt(x)+.09))-.69*surge*lip;
        vec2 shear=.086*wind*lip;
        return vec3(-z+shear.x,.17+y+.067*w,3.83*x0+shear.y);
      }
      if(kind==6.){
        float b=(x-.5)*4.62+(phase-.5)*2.77;
        float radius=2.33+.36*sin(x*3.14)+f*1.18*sin(x*3.14);
        vec2 q=rot(.49)*vec2(radius*sin(b),radius*cos(b));
        return vec3(q.x,1.79+.79*q.y,(phase-.48)*6.26+.26*f*w+.49*sin(b));
      }
      float side=x*2.-1.,y=5.31*(1.-f*f);
      return vec3(side*(2.21+.46*f*f)+.08*w,y+.19+.14*sin(x*12.)*(1.-f),-.82+1.41*f+.24*sin(side*14.)+.11*w);
    }
  `

const shared=flow+surface

// Build sources once per pass. The variant, LOD and look are uniforms so
// changing a preset never requires a distinct program for each combination.
export function tidePass(vertex,fragment){
  return {vertex:shared+vertex,fragment:shared+fragment.replace('FINAL','')}
}
