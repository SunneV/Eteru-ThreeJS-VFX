// Coordinates are a Lambert disk centred on the contact. Unlike spherical
// longitude, the disk preserves the size of cells around the pressure front.
// Each finish supplies a conductor, a thickness and pin lights for its skin.
const honeycomb=`
  vec2 p=coord*freq*7.;
  vec2 period=vec2(1.,1.7320508);
  vec2 h1=mod(p,period)-.5*period,h2=mod(p-.5*period,period)-.5*period;
  vec2 h=dot(h1,h1)<dot(h2,h2)?h1:h2;
  float cell=hash(floor((p-h)*4.)+seed);
  vec2 box=abs(h);
  float inset=.5-max(box.x,dot(box,vec2(.5,.8660254)));
  trace=line(inset,.013)*(.36+.62*cell)+.3*line(inset-.068,.008);
  plate=.27+.52*cell+.28*sin(42.*cell+phase*2.);
  pin=ridge(length(h),26.)*step(.62,cell);
`
const crescent=`
  float r=length(coord);
  float edge=.05*sin(3.*angle+phase);
  float w=r+edge+.02*cos(8.*angle-2.*phase);
  float slit=abs(sin(angle*2.-phase));
  trace=line(w-.92,.014)+line(w-.84,.003)+.7*line(w-.72,.008);
  trace+=.55*line(sin(17.*w-2.*phase),.065)*slit;
  plate=.13+.87*slit*ridge(w-.83,3.);
  pin=pow(abs(cos(6.*angle+phase)),42.)*line(w-.83,.027);
`
const orbital=`
  vec3 p=axis;
  p.yz=rot(phase)*p.yz;
  for(int i=0;i<5;i++){
    float a=TAU*float(i)/5.;
    float d=dot(p,vec3(.46,.79*cos(a),.79*sin(a)));
    trace+=.61*line(d,.008)+.26*line(abs(d)-.032,.003);
    pin+=line(d,.019)*pow(abs(cos(3.*angle-phase+float(i))),23.);
    plate+=.18*ridge(d,5.);
  }
`
const shutters=`
  float r=length(coord),k=angle+phase*.5+.55*r*r;
  float blade=abs(fract(k*8./TAU)-.5);
  float s=fract(r*7.+.12*sin(2.*phase));
  trace=.9*line(blade-.4,.023)+line(r-.92,.009)+.57*line(s-.52,.03);
  trace*=smoothstep(.012,.14,r);
  plate=(1.-blade)*(.65+.37*s);
  pin=line(blade-.4,.05)*line(s-.52,.11);
`
const redoubt=`
  vec2 q=coord*freq*3.1;
  q.y*=1.155;q.x+=q.y*.5;
  vec2 cell=floor(q),p=fract(q);
  float d=min(min(abs(p.x-.5),abs(p.y-.5)),abs(fract(p.x-p.y)-.5));
  float charge=hash(cell+floor(2.*p)+seed);
  trace=.84*line(d,.012)*(.39+.61*charge);
  plate=.13+.87*charge*step(.018,d);
  pin=line(abs(p.y-.5),.045)*line(abs(p.x-.5),.045);
`
const poles=`
  float w=asin(clamp(dir.y,-1.,1.)),a=atan(dir.x,dir.z);
  float s=.44*sin(w*3.-phase*2.)+.15*sin(w*5.+a*3.+phase);
  float arc=sin(9.*a+2.*s+phase);
  trace=.58*line(arc,.05)+.26*line(arc-.32,.03)+line(w,.012);
  plate=.32+.32*cos(3.*w-3.*phase)+.22*abs(dir.y);
  pin=pow(abs(cos(3.*a+phase)),6.)*line(arc,.27)*line(sin(7.*w-3.*phase),.16);
`
const net=`
  vec2 p=coord*freq*4.;
  vec2 d=abs(fract(p+vec2(.08,.27)*sin(phase))-.5);
  float thin=min(d.x,d.y);
  trace=.38*line(thin,.008)+.28*line(abs(d.x-d.y),.004);
  float node=length(d);
  float glint=.5+.5*pow(abs(sin(13.*hash(floor(p))+phase*2.)),12.);
  pin=glint*(ridge(node,13.)*2.+ridge(node,65.)*4.);
  plate=.23+.47*glint*ridge(node,6.);
`
const prism=`
  vec2 p=coord*vec2(5.,2.85)*freq;
  vec2 cell=floor(p);
  vec2 q=abs(fract(p)-.5);
  float d=q.x+q.y;
  float split=hash(cell+seed);
  trace=.57*line(d-.5,.015)+.4*line(d-.39,.008)+.25*line(q.x,.008);
  plate=.11+.93*mix(d,1.-d,step(.5,split));
  pin=line(d-.5,.06)*line(q.y,.06);
`
const cryo=`
  vec2 p=coord*freq*4.4;
  vec2 cell=floor(p);
  float nearD=4.,farD=4.,stain=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 k=cell+vec2(float(i),float(j));
    vec2 q=k+.12+.76*vec2(hash(k+seed),hash(k+4.3))-p;
    float d=dot(q,q);
    if(d<nearD){farD=nearD;nearD=d;stain=hash(k);}
    else if(d<farD)farD=d;
  }
  float d=sqrt(farD)-sqrt(nearD);
  trace=.84*line(d,.027)+.31*line(d-.074,.01);
  plate=.13+.94*stain*(1.-d*.65);
  pin=pow(max(0.,stain),6.)*line(d,.06);
`
const horizon=`
  float r=length(coord);
  float distortion=sin(3.*angle-4.*phase+r*8.);
  float a=angle+r*3.8+distortion*.11;
  float spiral=sin(2.*a+phase);
  float rim=r-.29-.012*distortion;
  trace=(.94*line(rim,.008)+.26*line(spiral,.027)+.3*line(sin(32.*r+2.*phase),.044))*smoothstep(.23,.29,r);
  plate=smoothstep(.22,.31,r)*(.32+.67*ridge(spiral,2.1));
  pin=ridge(rim,24.)*pow(abs(sin(a-phase)),6.);
`
const aurora=`
  float longitude=atan(dir.z,dir.x);
  float magnetic=dir.y+.21*cos(longitude*3.+phase)+.058*sin(longitude*9.-phase*2.);
  float ray=n2(vec2(longitude*13.+2.*sin(phase),dir.y*.79+seed));
  float w=magnetic+.32*ray;
  float pole=1.-smoothstep(.65,.97,abs(dir.y));
  trace=pole*(.42*line(w,.009)+.65*ridge(w,8.)*ray+.24*line(w-.44,.008));
  plate=.12+pole*(.86*ray*ridge(w-.13,2.1)+.23*ridge(w,8.));
  pin=pow(ray,5.)*ridge(w,3.);
`
const crown=`
  float r=length(coord),a=angle-phase;
  float flare=pow(abs(sin(3.*a)),5.);
  float band=.83+.27*flare;
  trace=line(r-band,.012)+.55*line(r-band+.065,.004);
  trace+=.75*line(sin(3.*a),.06)*smoothstep(.15,.83,r)+.32*line(r-.6,.008);
  plate=.1+.45*flare*ridge(r-band+.17,5.)+.52*ridge(r-band,12.);
  pin=pow(flare,5.)*ridge(r-band,11.)*2.;
`

const surfaces=[honeycomb,crescent,orbital,shutters,redoubt,poles,net,prism,cryo,horizon,aurora,crown]
// The return current follows the structure of the shield. One travelling
// phase drives it even before the first hit and joins seamlessly on a loop.
const guides=[
  'ridge(sin(4.5*dir.y+phase*2.+axis.z*.71),4.)',
  'ridge(sin(2.*angle-phase+dist*2.),5.)',
  'ridge(.52*axis.x+axis.z*cos(phase)+axis.y*sin(phase),12.)',
  'ridge(sin(4.*angle-phase+dist*1.6),7.)',
  'line(fract(coord.x*5.+coord.y*3.+phase/TAU)-.5,.04)',
  'ridge(dir.y-.23*sin(phase),8.)',
  'pin*.47+ridge(sin(5.*coord.x-phase+4.*coord.y),9.)',
  'ridge(abs(sin(5.*coord.x+phase))-abs(cos(4.*coord.y)),12.)',
  'trace*(.54+.46*sin(dist*4.-phase*3.))',
  'ridge(sin(2.*angle+dist*6.-phase),6.)',
  'ridge(dir.y+.26*cos(atan(dir.z,dir.x)*3.+phase),7.)',
  'ridge(dist-1.23-.13*sin(6.*angle-phase*2.),15.)'
]
export const guideOf=variant=>guides[variant]??guides[0]
export const surfaceOf=variant=>surfaces[variant]??honeycomb
export const bowShield=variant=>variant===1||variant===3
export const cutOff=variant=>variant===1?1.31:variant===3?1.18:2.1
