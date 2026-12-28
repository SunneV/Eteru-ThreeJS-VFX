// Shared by every barrier: how light runs over it from a contact, how a piece
// flies and lands, and what polished faces mirror.
export const hits=4

// xyz the contact in the space of the barrier, w its age. Below zero: none.
export const frontGLSL=/* glsl */`
  float sq(float x){return x*x;}
  uniform vec4 strikes[${hits}],blows[${hits}];
  uniform float span,blunt;
  // Distance to what was hit: a slit, a point or a blunt front.
  float off(vec3 p,vec3 at,vec4 blow){
    vec3 v=p-at;
    v-=blow.xyz*clamp(dot(v,blow.xyz),-blow.w,blow.w);
    return max(0.,length(v)-blunt)/span;
  }
  // Three quarters of the way in two frames, the rest ever slower.
  float arrival(float d){return -log(max(.02,1.-d*.87))*.034;}
  // x light, y the push that travels with it, z age at this place of the
  // latest contact that has already come here (large when there is none).
  vec3 waves(vec3 p){
    vec3 sum=vec3(0.,0.,9.);
    for(int i=0;i<${hits};i++){
      if(strikes[i].w<0.)continue;
      float d=off(p,strikes[i].xyz,blows[i]);
      if(d>1.12)continue;
      float t=strikes[i].w-arrival(d);
      if(t<0.)continue;
      float near=1.-smoothstep(.1,1.1,d);
      sum.x+=near*(.74*exp(-t*11.)+.46*exp(-t*2.3));
      sum.y+=near*exp(-t*5.)*(1.-exp(-t*70.));
      sum.z=min(sum.z,t);
    }
    // A hail of blows does not add up to a white wall.
    sum.x=min(sum.x,1.15+.1*sum.x);
    return sum;
  }
`

export const flightGLSL=/* glsl */`
  mat3 tumble(vec3 n,float a){
    float c=cos(a),s=sin(a);
    vec3 q=n*(1.-c);
    return mat3(q.x*n.x+c,q.x*n.y+s*n.z,q.x*n.z-s*n.y,q.y*n.x-s*n.z,q.y*n.y+c,q.y*n.z+s*n.x,q.z*n.x+s*n.y,q.z*n.y-s*n.x,q.z*n.z+c);
  }
  // Turn a vector the way that brings n upright. Never used for a downward n.
  vec3 laid(vec3 v,vec3 n){
    vec3 k=vec3(-n.z,0.,n.x);
    vec3 kv=cross(k,v);
    return v+kv+cross(k,kv)/max(.15,1.+n.y);
  }
  // Air holds a piece back on its way out, never on its way down. It lands
  // on its flat side, hops once and slides.
  vec3 flown(vec3 from,vec3 v,float t,float ground,out float air,out float land,out float still){
    float g=9.81,h=max(0.,from.y-ground);
    land=(v.y+sqrt(v.y*v.y+2.*g*h))/g;
    air=min(t,land);
    still=max(0.,t-land);
    float out1=(1.-exp(-1.2*air))/1.2+.13*(1.-exp(-7.*still))*exp(-1.2*land);
    vec3 p=from+vec3(v.x,0.,v.z)*out1;
    float fall=.2*sqrt(v.y*v.y+2.*g*h);
    p.y=max(ground,from.y+v.y*air-.5*g*air*air)+max(0.,fall*still-.5*g*still*still);
    return p;
  }
  vec3 turned(vec3 v,vec3 n,vec3 axis,float spin,float air,float land){
    float u=smoothstep(.1,.9,air/max(.05,land));
    vec3 a=tumble(axis,spin*air)*v,b=tumble(axis,spin*(air-land))*laid(v,n);
    vec3 m=mix(a,b,u);
    return m*(length(v)/max(.0001,length(m)));
  }
`

// A dark hall with long lamps. Faces that turn catch one after the other.
export const hallGLSL=/* glsl */`
  float hall(vec3 d){
    float a=d.x*.55+d.y*.83,b=d.z*.78-d.x*.5+d.y*.32;
    float lamps=smoothstep(.085,.03,abs(a-.4))+.55*smoothstep(.03,.008,abs(a-.56));
    lamps+=.9*smoothstep(.12,.03,abs(b-.66))*smoothstep(-.35,.2,d.y);
    lamps+=.35*smoothstep(.05,.015,abs(b+.52));
    return lamps*(.35+.65*smoothstep(-.6,.5,d.y))+.05+.09*(.5+.5*d.y);
  }
`

// White, then the light colour, then the deep one, then nearly nothing.
export const heatGLSL=/* glsl */`
  vec3 heated(float h,vec3 deep,vec3 body,vec3 pale){
    vec3 c=mix(deep*.4,body,smoothstep(.02,.34,h));
    c=mix(c,pale,smoothstep(.34,.8,h));
    return mix(c,vec3(1.),smoothstep(.8,1.25,h)*.85);
  }
`
