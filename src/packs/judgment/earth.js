import {finish} from './common.js'
// A fast-moving impact front, followed by cooling fissures that stay
// registered to world space when the orbit camera turns.
export const earth=`
  varying vec2 uv0;
  void main(){
    float r=length(uv0)+.0001;
    float theta=atan(uv0.y,uv0.x+.0001);
    float n=mist(uv0*1.3+seed),grit=noise2(uv0*13.+seed);
    float front0=r-front+.72*(n-.5);
    float pulse=exp(-abs(front0)*4.7)+.21*exp(-abs(front0)*1.36);
    float burn=exp(-.19*r)*(1.-smoothstep(front-.5,front+.14,r));
    float crevice=1.;
    float branches=1.;
    float wobble=.6*(n-.5)/(.5+r),branchWave=.07*sin(8.*r);
    for(int j=0;j<2;j++){
      float k=float(j);
      float x=(theta+.43*k+wobble+.027*sin(r*3.1+k))/(2.*PI)*(16.+k*13.);
      float split=abs(fract(x)-.5)*r;
      float gate=hash(vec2(floor(x),k+seed));
      crevice=min(crevice,split+smoothstep(.01,.53,r*.27-gate*1.84));
      branches=min(branches,abs(fract(x-branchWave)-.62)*r);
    }
    float lava=exp(-crevice*18.)*(.46+.85*grit)+exp(-branches*36.)*.4*step(.44,n);
    float rim=exp(-abs(r-2.32+(n-.44)*1.9)*5.);
    float rays=pow(.5+.5*sin(theta*orderNo*2.+n*1.8),6.);
    float smoke=mist(uv0*.77-zt*.66-.035*wind*age);
    float ripple=.37*exp(-abs(r-front*.81+n-.5)*7.);
    float earthshine=(.43+.4*rays)*exp(-r*.47)*(.34+.99*burst);
    vec3 col=ink*(.19+.45*rays)*burn+amber*(lava*2.08+.52*rim+earthshine)*burn;
    col+=(amber+white*.58)*(pulse+ripple)*(.24+1.23*smoke)*(1.-smoothstep(.54,1.5,age));
    col+=white*(.24*sq(lava)+.18*rim)*burn;
    if(form==4.)col+=(amber*1.3+white*.4)*exp(-abs(r-echo*11.+n*.34)*4.8)*step(.0,echo)*(1.-smoothstep(.4,1.27,echo));
    if(school==3.)col*=smoothstep(.6,2.1,r);
    float op=min(1.,max(max(col.x,col.y),col.z)*2.);
    if(op<.001)discard;
    gl_FragColor=vec4(grade(col)/op,afterlight*op);
    ${finish}
  }`
