import {breeze} from '../../shaders.js'

// The exact same function moves a stem, the attached leaves and snow and
// the anchor of the lifting powder. Increasing the load delays the gust,
// attenuates fast motion and lowers the branch until the snow shakes free.
export const displacement=breeze+`
  attribute vec4 elastic;
  uniform vec3 socket;
  uniform float gust,snow,spring,lag;
  float detachment(vec3 p){
    return 2.24+.52*sin(dot(p.xz,vec2(4.,2.))/height)+.51*p.y/height+elastic.w*.42;
  }
  float releaseForce(){
    return smoothstep(.35,1.10,wind)*min(1.34,.73+.22*wind);
  }
  float powder(vec3 p){
    float onset=detachment(p);
    return releaseForce()*smoothstep(onset,onset+.74,time)*(1.-smoothstep(6.3,9.85,time));
  }
  float bank(vec3 p){
    return snow*(1.-.36*powder(p));
  }
  float response(float t,float ice){
    float push=smoothstep(1.4,2.77+ice*.48,t)*(1.-smoothstep(4.1,6.53+ice*.44,t));
    float s=max(0.,t-5.22-ice*.29);
    float recoil=sin(s*(3.92-.85*ice))*exp(-s*(1.06+.33*ice));
    return push-.62*recoil*smoothstep(.0,.41,s)*(1.-smoothstep(8.35,9.91,t));
  }
  vec3 bend(vec3 p,float flex){
    if(elastic.w<0.)return p;
    float y=clamp(p.y/height,0.,1.);
    float span=length(p.xz)/max(reach,.01);
    float root=smoothstep(.0,.21,y);
    vec3 r=p/height;
    float ice=bank(p);
    float delay=lag*(.52+.58*ice)*elastic.w+.22*ice*root;
    float t=mod(time-delay+10.,10.);
    float wave=t*BEAT;
    float phase=dot(r,vec3(6.,-3.1,6.8));
    float swing=response(t,ice);
    float flow=mix(mix(stem,crown,smoothstep(.12,.79,y)),swing*1.25,ice*.72);
    float roll=sin(phase+2.*wave);
    float twitch=(sin(phase*2.7+wave*9.)+.52*sin(wave*13.-phase*4.))*(1.-.67*ice);
    float freeEnd=flex*root*spring;
    float carry=wind*spring*(1.-ice*.43);
    float lean=(.032*y*y+.009*span*root)*flow;
    float flick=freeEnd*(.014*swing+.0033*flutter*twitch+.006*sin(wave*3.+phase));
    float twist=roll*(.004*y+.007*freeEnd*flutter)+.002*freeEnd*twitch;
    vec3 q=p;
    float thrust=elastic.z*(swing+.16*sin(wave*2.+phase));
    q.xz+=height*carry*downwind(lean+flick+thrust,twist);
    float drag=span*root*dot(p.xz/height,heading);
    q.y+=height*carry*(freeEnd*.0048*flutter*twitch-.026*flow*drag-.16*thrust);
    // A downward stroke has stored elastic energy. Only unloading can
    // release that small return stroke, so there is no bounce in still air.
    float age=max(0.,time-detachment(p)-.16);
    float lift=sin(5.41*age)*exp(-age*1.97)*smoothstep(.0,.34,age)*(1.-smoothstep(2.,2.96,age));
    float rebound=lift*elastic.y*snow*.245*releaseForce();
    float sag=elastic.x+ice*(elastic.y+.007*span*span+.006*freeEnd);
    q.y-=height*root*(sag-rebound);
    q.y=max(q.y,min(p.y,.006*height));
    #ifdef TOUCH
    q+=pressed(p);
    #endif
    if(socket.y>0.){
      float a=length(p-socket)/height;
      q=mix(p,q,smoothstep(.058,.37,a));
    }
    return q;
  }
`
