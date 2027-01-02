// Shared by the gallery's full bouquet and the instanced night blooms.
// Keep the original cup, brush boundaries and two-sided ignition curve.
export const floristPetal=`  // Build a cupped blade around the flower axis. The side lobes wrap
  // inward, while the central lip rolls back as the open front reaches it.
  vec3 petal(float x,float v,float rank,float seed){
    float open=smoothstep(shape.z+.075*(1.-rank),shape.z+.265,phase);
    open*=clamp(morph,0.,1.4)*shape.w;
    float scallop=.031*sin(6.*x+seed)+.016*cos(14.*x+seed*3.)+.008*sin(25.*x+seed);
    float side=x*x;
    float cut=v*(1.-.26*side*side-.083*side);
    float lip=pow(cut,5.);
    float spread=.069+1.19*rank;
    float roll=rank*open;
    float bud=(.042+.39*rank)*(.31+sin(2.49*cut));
    float cup=spread*(.065+.75*sin(1.44*cut)+.33*lip+.076*sin(PI*cut));
    float r=mix(bud,cup,open)*(1.-.18*side+.044*x);
    float h=(1.03+.09*rank)*cut-roll*(.29*cut*cut+.29*lip+.134*sin(PI*cut));
    h+=.085*sin(seed+2.*x)*cut+scallop*cut*cut*(.31+rank);
    r+=scallop*lip*.66+roll*.06*lip*cos(x*8.);
    float a=detail.y+x*(1.46-.59*rank)*(.55+.51*sin(v*1.98))+.34*v;
    h+=.017*sin(phase*17.+seed+x)*v*v;
    vec3 local=vec3(cos(a)*r,h,sin(a)*r);
    local.yz=spin(shape.y)*local.yz;
    local.xz=spin(-shape.x)*local.xz;
    return socket.xyz+local*socket.w;
  }`
export const floristIgnition=`    float open=phase*5.8-ignition-rise*t+.41*pigment;
    float end=(1.-phase)*7.-.7*ignition-.14*(1.-t)+.67*pigment;
    if(min(open,end)<0.)discard;`
export const floristEdge=`    float burn=1.-smoothstep(0.,.095,min(open,end));`
