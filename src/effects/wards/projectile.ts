// The head and both exhaust rails use the same local frame. The first
// vertex of a ray stays at the impact point even under asymmetric spread.
export const shot={ray:0,lightning:1,crescent:2,comet:3,shard:4}

export const incoming=`
  vec3 rail(float q,float x){
    vec3 axis=normalize(rupture==2.?vec3(.768375,-.64,0.):vec3(.92,-.13,-.52));
    if(cyclone>.5&&bounce>.5&&q>0.){
      float arc=.47*min(q,6.1),f=max(0.,q-6.1);
      vec2 dir=vec2(sin(arc),cos(arc));
      vec2 w=mat2(dir.y,-dir.x,dir.x,dir.y)*site.xz;
      w+=vec2(w.y,-w.x)*.46*f;
      return vec3(w.x,site.y+q*(.24+.09*u),w.y)+.076*vec3(sin(a),cos(a),cos(a*.8));
    }
    if(bounce>.5&&q>0.)axis=normalize(vec3(-.84,.46,-.34));
    if(shot==1.){
      if(q<0.)axis=normalize(vec3(.82,-.63,-.23));
      else if(bounce>.5)axis=normalize(vec3(.58,.85,.29));
      float wobble=sin(9.*q+turn*17.)+.54*sin(q*24.-turn*11.);
      float fork=step(.01,u)*sin(v*25.+q*1.7);
      float extent=min(1.,abs(q)*1.6);
      return site+axis*q+extent*vec3(.144*wobble,.108*wobble+fork*.53,.22*fork);
    }
    vec3 lateral=normalize(cross(axis,vec3(0.,1.,0.)));
    vec3 up=cross(lateral,axis);
    float tilt=.44*sin(q*.91+shift);
    vec3 blade=up*cos(tilt)+lateral*sin(tilt);
    vec3 right=normalize(cross(axis,blade));
    if(shot==2.){
      float arm=k<1.?sign(u-.5):2.*x-1.;
      float bow=1.28+.17*sin(turn*5.+shift);
      float bevel=k<1.?0.:u*.07*(1.-arm*arm);
      vec3 point=blade*bow*arm-axis*(.77*arm*arm+bevel)+right*bevel;
      return site+axis*q+point;
    }
    if(shot==3.||shot==4.){
      float roll=a+6.*turn;
      float radius=shot==3.?.42:.28;
      vec3 radial=up*cos(roll)+lateral*sin(roll);
      if(k<1.)return site+axis*q+radial*radius*(.21+v)*sin(x*3.141593);
      float envelope=shot==3.?sin(x*3.141593):1.-abs(x-.63)*1.54;
      float length=shot==3.?1.07:1.75;
      return site+axis*(q-length*x)+radial*radius*envelope*(.7+.3*v);
    }
    float m=abs(q)*.044*step(.01,u);
    return site+axis*q+m*vec3(sin(4.*q+a),cos(a+q*4.),sin(a+q*5.));
  }
`
