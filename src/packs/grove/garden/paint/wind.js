import {breeze} from '../../shaders.js'

// The exact same function moves a stem, the attached leaves and snow and
// the anchor of the lifting powder. Increasing the load delays the gust,
// attenuates fast motion and lowers the branch until the snow shakes free.
export const displacement=breeze+`
  attribute vec4 elastic;
  uniform vec3 socket;
  uniform float gust,snow,spring,lag;
  float detachment(vec3 p){
    float onset=2.24+.52*sin(dot(p.xz,vec2(4.,2.))/height)+.51*p.y/height+elastic.w*.42;
    #ifdef LAYERED
      // Sheltered stiff limbs shed later than exposed, yielding ones.
      float exposed=clamp(length(p.xz)/max(reach,.01),0.,1.);
      onset+=.57*(1.-spring)+.32*(.61-exposed)+1.58*elastic.y;
    #endif
    return onset;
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
    #ifdef LAYERED
      // Rigid crowns transfer less motion through the trunk. A gust still
      // crosses the exposed tips in sequence, with phase fixed to the wood.
      float stiff=clamp(2.*(1.02-spring),0.,1.);
      float fetch=dot(p.xz,heading)/max(reach,.01);
      float tipPhase=fetch*4.12+y*6.37+3.06*elastic.w;
      float shelter=.5-.5*cos(tipPhase);
      delay+=.17*stiff*root*shelter;
    #endif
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
    #ifdef LAYERED
      // The soft end follows the gust after the parent has turned. A heavy
      // tip stores more of this displacement and returns it more slowly.
      float compliance=clamp(.65*elastic.w+.32*freeEnd,0.,1.);
      float trail=phase*.64+wave*2.-compliance*(.72+.83*ice);
      float loadDamping=1.-.69*ice;
      float sweep=sin(trail)*(.32+.68*swing);
      float inertia=freeEnd*loadDamping;
      carry/=1.+.21*max(0.,wind-1.10);
      flick+=inertia*(.0068*sweep-.00165*flutter*twitch);
      twist+=.0089*inertia*(.74*cos(trail)+.26*sweep);
      float outside=clamp(.65*span+.61*y,0.,1.);
      float yielding=stiff*outside*flex*root*loadDamping;
      float eddy=sin(tipPhase-3.*wave)*(.23+.77*swing);
      flick+=yielding*(.022*eddy+.011*sweep);
      twist+=yielding*(.017*sweep-.007*eddy);
      twitch*=.68-.28*ice;
    #endif
    vec3 q=p;
    float thrust=elastic.z*(swing+.16*sin(wave*2.+phase));
    q.xz+=height*carry*downwind(lean+flick+thrust,twist);
    float drag=span*root*dot(p.xz/height,heading);
    q.y+=height*carry*(freeEnd*.0048*flutter*twitch-.026*flow*drag-.16*thrust);
    #ifdef LAYERED
      // Leeward tips descend when pushed and roll back up on recovery.
      q.y+=height*carry*(inertia*(.0036*sweep-.0049*swing*abs(roll))
        +yielding*(.012*eddy-.009*sweep));
    #endif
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
    #ifdef LAYERED
      // All shoots, including aerial roots, share the movement of the
      // socket. Fade at the ground only, where the lower end takes hold.
      q=mix(p,q,smoothstep(.002,.047,y));
    #endif
    return q;
  }
`
