// Polar coordinates keep the inscription aligned to the rotating rim.
// Glyphs have a stem and several selected strokes with antialiased caps.
import {finish} from './common.js'
const glyphs=`
  float aa=.003;
  float line(float d,float w){return (1.-smoothstep(w,w+aa,abs(d)))*min(1.,(w+.003)*3./aa);}
  float seg(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;
    return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
  }
  float glyph(vec2 q,float k){
    vec2 a=vec2(0.,.115),b=vec2(0.,-.115),c=vec2(.082,.036);
    float d=seg(q,a,b);
    q.x*=mod(k,2.)<1.?-1.:1.;
    if(mod(k,4.)<2.) d=min(d,seg(q,a,c));
    else d=min(d,seg(q,c,vec2(-.063,.078)));
    if(mod(k,8.)<4.)d=min(d,seg(q,c,vec2(-.067,-.061)));
    else d=min(d,seg(q,vec2(.057,.055),b));
    if(k>7.)d=min(d,seg(q,b,vec2(-.071,-.034)));
    if(k>11.)d=min(d,seg(q,vec2(-.071,-.034),vec2(.042,.083)));
    return line(d,.011);
  }
`.trim()

const schoolMotifs=`
    // A different architectural motif for each family.
    float inside=0.,motif=0.;
    vec2 tip0=vec2(3.83,0.);
    if(school==0.){
      // Long interlacing sun-spokes over a six-petal rosette.
      float q=length(arm-vec2(1.52,1.99));
      motif=line(q-2.27,.013)+.69*line(q-2.16,.007);
      inside+=line(seg(arm,tip0,vec2(1.15,.85)),.016)+.55*line(seg(arm,tip0,vec2(1.22,.71)),.007);
      accents+=line(length(arm-vec2(3.39,0.))-.16,.015);
      hot+=line(length(arm-vec2(3.39,0.)),.056);
    }else if(school==1.){
      motif=line(arm.y,.026)+line(arm.y-.11,.01);
      float y=abs(arm.x-arm.y*.87-2.15);
      inside=line(y,.026)+line(y-.32,.01)+line(arm.x-arm.y*.91-1.11,.018);
      accents+=line(abs(arm.x-3.)+.66*arm.y-.53,.022);
    }else if(school==2.){
      float x=arm.x-.24*sin(5.*arm.y)-.41*arm.y;
      motif=line(fract(x*.93)-.5,.015);
      inside=line(seg(arm,vec2(.08,.99),tip0),.04)+line(arm.y-.06,.011);
      hot+=line(x-2.-sin(zt*7.)*.2,.04);
    }else if(school==3.){
      float crescent=length(unit(d*k+r*1.68)*vec2(.09,.18)+vec2(r-2.62,0.));
      motif=line(crescent-.73,.014);
      inside=line(fract(arm.x*.67+arm.y*.77)-.5,.009)+line(r-2.07,.062);
      hot+=line(r-1.97,.018);
    }else if(school==4.){
      float leaf=length(arm-vec2(2.5,1.07));
      motif=line(leaf-1.69,.019)+line(leaf-1.45,.013);
      inside=line(length(arm-vec2(2.4,-1.01))-1.61,.028);
      accents+=line(arm.y,.012)*step(r,3.8);
    }else if(school==5.){
      float arch=length(arm-vec2(2.48,-.59));
      motif=line(arch-1.4,.032)+line(arch-1.28,.01);
      inside=line(arm.y-.37,.02)+line(length(arm-vec2(2.82,0.))-.38,.025);
      hot+=line(abs(arm.x-3.15)+arm.y-.22,.013);
    }else if(school==6.){
      motif=line(max(arm.y-.34,abs(arm.x-2.6)-.87),.017);
      inside=line(arm.y-.13,.014)+line(abs(arm.x-2.34)-.65,.025);
      hot+=line(arm.y,.048)*step(2.98,r)*step(r,3.56);
    }else{
      float wv=cos(k*d+3.7*r-zt);
      motif=line(r-2.43-.87*wv,.026)+line(r-2.56-.88*wv,.009);
      inside=line(r-3.07+.45*wv,.013)+line(r-1.95+.56*wv,.019);
      accents+=line(length(arm-vec2(3.18,.37))-.31,.018);
    }
`.trim()

export const writing=`
  varying vec2 uv0;
  ${glyphs}
  void main(){
    vec2 xy=uv0;
    float r=length(xy)+.0001, a=atan(xy.y,xy.x+.00001);
    aa=clamp(fwidth(r)*.82,.002,.07);
    if(r>5.85)discard;
    float k=orderNo;
    float d=a+spin;
    float w=(fract(d*k/TAU+.5)-.5)*TAU/k;
    vec2 arm=unit(w)*r;
    arm.y=abs(arm.y);
    float fade=smoothstep(.0,.082,p-.046*r/5.-.027*sin(d*3.))*seal;
    float wheel=0.,runes=0.,accents=0.,hot=.0;
    // The exposed extremities finish as lancet points with small satellite diamonds.
    vec2 tip=arm-vec2(4.79,0.);
    float diamond=abs(tip.x)*.31+tip.y;
    wheel+=line(diamond-.115,.015)+line(diamond-.062,.01);
    hot+=1.13*line(tip.y,.014)*smoothstep(4.43,4.87,r)*(1.-smoothstep(4.94,5.6,r));
    wheel+=line(r-4.64,.018)+line(r-4.53,.014)+line(r-4.03,.024)+line(r-3.93,.009);
    float marks=abs(fract((a-spin)*216./TAU)-.5);
    accents+=line(r-4.72,.048)*smoothstep(.2,.48,marks)*.7;
    wheel+=.8*line(r-3.83,.031)*step(.3,fract((a+spin*.57)*k*4./TAU));
    if(abs(r-4.289)<.226){
      float i=(a-spin*.65)*80./TAU;
      float index=floor(fract(floor(i)/80.)*80.+.1);
      runes=glyph(vec2((fract(i)-.5)*.338,(r-4.289)*.76),floor(16.*hash(vec2(index,seed))));
    }
    ${schoolMotifs}
    float mask=smoothstep(1.04,1.49,r)*(1.-smoothstep(3.77,3.94,r));
    float crossline=cos((fract((a-spin)*k/TAU)-.5)*TAU/k)*r;
    wheel+=line(r-1.25,.019)+line(r-1.42,.012)+line(r-2.97,.008)+mask*(.53*motif+.68*inside);
    accents+=mask*(.42*line(crossline-2.4,.016)+.68*line(crossline-3.43,.013));
    float draw=smoothstep(.4,.99,opening+.25*cos(a*3.));
    float sparkle=pow(.5+.5*cos(d*k),13.);
    accents+=draw*(line(r-4.57,.013)+line(r-3.61,.039)*sparkle);
    vec3 circuit=amber*(wheel*.62+hot*.43)+white*(runes*.8+hot*.61)+ink*(accents*2.16+.42*runes);
    vec3 aura=amber*(exp(-abs(r-4.58)*15.)*.26+exp(-abs(r-1.32)*7.)*.17);
    float halo=mist(xy*.8+unit(d*2.)*1.33-zt*.17);
    float swirl=pow(.5+.5*cos(17.*a+1.6*log(r)+zt*2.77),10.);
    vec3 fog=ink*(.16+.84*halo*halo+.43*swirl)*(.6+.22*charge)*(1.-smoothstep(3.82,5.48,r));
    vec3 col=grade(circuit*(1.04+.48*sparkle+.31*charge)+fog+aura)*fade;
    float vis=max(col.r,max(col.g,col.b));
    if(vis<.001)discard;
    float opacity=min(1.,vis*1.8);
    gl_FragColor=vec4(col/opacity,opacity);
    ${finish}
  }`
