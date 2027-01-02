import {ancestry} from './ancestry.js'
import {form,ink,finish} from './light.js'

const links=`
varying vec3 pos,eye,direction;
varying vec2 tile;
varying float panelNo;
#ifdef SEEDED_INLAY
uniform vec4 inlay;
#endif
`
export const surfaceVertex=links+form+`
attribute vec4 info;
void main(){
  tile=uv;panelNo=info.x;
  pos=body(uv.x,uv.y,panelNo);
  #ifdef SEEDED_INLAY
  if(hand==3.){
    // Wind the two whorls in opposite directions, leaving roots seated.
    float fold=cos(panelNo*2.39+TAU*inlay.x);
    float turn=uv.y*(inlay.x*sign(7.5-panelNo)+.17*fold);
    vec2 d=wheel(turn);
    pos.xz=mat2(d.y,d.x,-d.x,d.y)*pos.xz;
    pos.xz*=1.+uv.y*(.32*(inlay.z-1.)+.084*fold);
    pos.y+=uv.y*(.34*fold+inlay.w-1.);
  }
  #endif
  vec4 view=modelViewMatrix*vec4(pos,1.);
  eye=-view.xyz;
  vec3 center=vec3(0.,hand==1.?2.98:.105,0.);
  direction=normalMatrix*(pos-center);
  gl_Position=projectionMatrix*view;
}`
export const surfaceFragment=links+ink+ancestry+`
// Construct a tangent plane at a strike. A travelling hexagonal front
// temporarily energises only cells near the actual point of contact.
vec3 pulse(vec3 location,float t,float power){
  if(power<.001)return vec3(0.);
  vec3 q=pos-location;
  float dist=length(q);
  vec3 n=hand==5.?vec3(0.,0.,1.):normalize(location-vec3(0.,hand==1.?2.98:.105,0.));
  vec3 u=normalize(cross(n,vec3(0.,1.,0.)));
  vec2 panel=vec2(dot(q,u),dot(q,cross(n,u)));
  #ifdef SEEDED_INLAY
  vec2 pitch=wheel(inlay.x);
  panel=mat2(pitch.y,pitch.x,-pitch.x,pitch.y)*panel*inlay.z;
  #endif
  float propagation=7.6*max(t,0.);
  float hex=cell(panel*3.48)-.5;
  float front=dist-propagation;
  float touched=1.-smoothstep(-.05,.14,front);
  float line=flare(front+.19*hex,.102);
  float shine=stroke(hex,.064)*(.76*touched+1.6*flare(front,.21));
  float hot=exp(-dist*2.7);
  float ready=.71*power*(1.-smoothstep(1.43,2.1,dist));
  return ready*lit(.78)*(1.86*line+shine*2.05+hot*2.15+.49*touched);
}
// Widening satin highlights constrained to the shell. Their tips follow
// the moving diamond knots, leaving a soft metallic brushstroke.
vec2 satin(float u,float v){
  float k=5.*(u+.059*zt)+1.4*v-.19*sin(4.1*v+.37*zt);
  float id=floor(k+.5),life=.36+.19*cos(2.*TAU*id/5.+2.*zt);
  float front=life-v;
  float start=fract(k+.5)-.5;
  float body=smoothstep(-.063,.017,front)*(1.-smoothstep(.043,.41,front));
  float width=.009+.124*body;
  float band=1.-smoothstep(.48,1.,abs(start)/width);
  float lining=.26*flare(abs(start)-width*.72,.0048)*body;
  float silk=body*band+lining;
  float glint=exp(-sq((front-.019)*21.)-sq(start*11.));
  return vec2(silk,glint);
}
void main(){
  float u=tile.x,v=tile.y;
  #ifdef SEEDED_INLAY
  // Rotate the embroidery on circular surfaces. Ribbed faces instead
  // preserve their seams and change the pattern within each panel.
  if(hand<1.5||hand==5.)u+=inlay.x+.039*zt*(inlay.y-1.);
  #endif
  float a=u*TAU;
  vec3 n=hand<1.5?normalize(direction):normalize(cross(dFdx(eye),dFdy(eye)));
  float edge=sat(1.-abs(dot(n,normalize(eye))));
  float glaze=sq(edge)*(.47+.53*edge);
  float cloud=noise2(pos.xz*1.14+vec2(.31*zt,-.27*zt)+pos.y*.91);
  float ripple=sin(a*4.+zt*6.)+.58*sin(a*7.-zt*4.);
  float cap=smoothstep(.909,1.05,openWard);
  float reveal=openWard-v+.028*ripple*(1.-cap)+.08*cap;
  float breaks=1.09-tear+(cloud-.5)*.11+.066*noise2(pos.xy*5.2)-v;
  float swept=min(reveal,breaks);
  float mask=smoothstep(-.012,.013,swept);
  float edgeLight=stroke(swept,.008)*1.59+.47*flare(swept,.027);
  float tip=1.-smoothstep(.78,.97,v);
  float flash=step(.02,tear);
  float engrave=0.,junction=0.,opaque=0.;
  float sweep=0.,spark=0.,shine=0.;
  vec3 base=mix(gem,metal,.61+.15*cloud);
  if(hand==0.){
    float longitude=u*8.+zt*.184+seed;
    float wave=.35*sin(5.*v);
    float limb=fract(longitude+.5)-.5;
    float cord=abs(limb)-wave;
    vec2 node=vec2(limb,v*1.68-1.06);
    vec2 pearlNode=vec2(abs(limb)-.35,1.68*v-.523);
    float gemLine=min(abs(lozenge(node,vec2(.074,.042))),abs(lozenge(pearlNode,vec2(.086,.045))));
    float embroidery=stroke(cord,.0056)+.52*stroke(cord+.026,.0029);
    float seated=1.-smoothstep(.052,.15,length(pearlNode));
    engrave=tip*(.34*embroidery*(1.-seated)+.78*stroke(gemLine,.0063));
    junction=tip*(ray(pearlNode,.008)*.79+.86*ray(node,.007)+.15*seated);
    vec2 folded=satin(u,v);
    sweep=folded.x;spark=folded.y;
    shine=.21*flare(v-.029,.086);
  }else if(hand==1.){
    vec2 q=vec2(fract(10.*u+zt*.15+.5)-.5,v-.5);
    float meridian=stroke(q.x,.009);
    float belt=stroke(abs(q.y)-.126,.0024)+.74*stroke(q.y,.0034);
    float brace=stroke(abs(q.y)-.132*sin(q.x*TAU),.0025);
    float setting=lozenge(q,vec2(.168,.063));
    engrave=.97*belt+.33*meridian+.57*brace+stroke(setting,.008);
    junction=ray(q*vec2(1.,3.),.011)+.38*stroke(q.y-.221*sin(3.*a+zt),.0023);
    float band=sin(2.*a+zt*.83+v*9.);
    shine=.49*flare(band,.088)*tip+.067*pow(abs(band),6.);
    sweep=.77*exp(-sq((abs(q.y)-.09)*23.)-sq(q.x*4.));
  }else if(hand==2.){
    float lancet=fract(tile.x*8.+.5)-.5;
    vec2 q=vec2(abs(lancet),v);
    #ifdef SEEDED_INLAY
    q.y*=inlay.w;
    q.x*=.35+.65*inlay.z;
    #endif
    float archD=length(vec2(q.x+.52,max(0.,q.y-.224)*1.62))-.97;
    float inset=length(vec2(abs(q.x-.205)+.22,max(0.,q.y-.172)*1.41))-.39;
    vec2 bud=vec2(lancet,q.y*1.61-.967);
    float rose=length(bud)-.105-.035*cos(6.*atan(bud.y,bud.x+.0001));
    float ribs=stroke(abs(lancet)-.493,.012)+.5*stroke(abs(lancet)-.464,.005);
    float tracery=stroke(archD,.012)+.42*stroke(archD+.041,.006)+.56*stroke(inset,.007)+stroke(rose,.009);
    engrave=(ribs*.67+tracery)*tip;
    junction=ray(bud,.009)+.43*flare(rose,.044);
    shine=.32*flare(archD,.124)*tip+.21*flare(ribs-.82,.13);
    opaque=.094*tip*(1.+cos(30.*lancet));
    float ice=cell(vec2(lancet,v*2.)*5.4+1.12*cloud);
    sweep=stroke(ice-.493,.021)*pow(cloud,3.)*tip;
  }else if(hand==3.){
    float s=tile.x-.5,border=.5-abs(s);
    float vein=abs(s)-.109*sin(12.*v);
    float fine=fract(10.*v-2.6*abs(s)+.05*panelNo)-.5;
    float trail=fract(.37*zt+.13*panelNo);
    #ifdef SEEDED_INLAY
    trail=fract(trail+inlay.x+.14*panelNo*inlay.y);
    vein=abs(s)-.23*sin(12.*v*inlay.w+inlay.x*panelNo);
    fine=fract(10.*v*inlay.z-3.1*abs(s)+.05*panelNo)-.5;
    #endif
    engrave=stroke(border,.008)+.36*stroke(s,.0045)+.22*stroke(fine,.011)*(1.-abs(s)*1.9);
    shine=.31*flare(border,.055)+.33*flare(v-.96,.061);
    junction=ray(vec2(s,2.76*(v-trail)),.025);
    sweep=exp(-sq(vein*8.)-sq((v-trail)*6.));
    opaque=.058;
    base=mix(gem,metal,.31+.53*v);
    mask*=smoothstep(-.005,.017,border);
  }else if(hand==4.){
    float face=fract(tile.x*6.+.5)-.5;
    vec2 q=vec2(face,v);
    float hex=cell(vec2(face,v*1.34)*6.);
    #ifdef SEEDED_INLAY
    hex=cell(vec2(face,v*1.34)*(6.*inlay.z)+cloud*inlay.x);
    q.y*=inlay.w;
    #endif
    float border=.50-abs(face);
    float panel=lozenge(q-vec2(0.,.56),vec2(.295,.36));
    float burn=.54+.46*sin(23.*face+3.*zt+6.*v);
    float crack=stroke(hex-.49,.029)*pow(cloud,1.6);
    engrave=stroke(border-.02,.008)+stroke(v-.978,.007)+stroke(v-.92,.003)+stroke(panel,.005)+crack;
    junction=ray(q-vec2(0.,.56),.018)+stroke(panel+.094,.004);
    shine=.72*flare(border,.047)+.48*flare(v-.953,.043);
    opaque=.37+.12*cloud;
    base=mix(gem,metal,.15)*.29;
    sweep=burn*flare(hex-.49,.051)*cloud;
  }else{
    float radius=1.-v;
    vec2 q=vec2(fract(u*12.+.43*zt+.5)-.5,radius-.743);
    float teeth=stroke(abs(q.x)-.416,.028)*(1.-smoothstep(.087,.132,abs(q.y)));
    float ridge=stroke(radius-.91,.007)+stroke(radius-.95,.0029)+stroke(radius-.54,.0057);
    float rosette=sin(a*8.-zt)*.22+.374-radius;
    float dart=lozenge(q,vec2(.31,.13));
    engrave=teeth*.53+ridge+.87*stroke(dart,.009)+stroke(rosette,.008);
    junction=ray(q,.012)+1.1*stroke(radius-.153,.008);
    shine=.74*flare(radius-.93,.046)+.32*flare(rosette,.041);
    sweep=exp(-radius*9.);
    opaque=.199;
    base=mix(gem,metal,sq(edge));
  }
  #ifdef SEEDED_INLAY
  float count=floor(7.*inlay.y+.5);
  float sweepAngle=count*a+TAU*(inlay.x+.13*zt);
  if(hand==2.||hand==4.)sweepAngle=(hand==2.?8.:6.)*a+inlay.x*TAU;
  if(hand==3.)sweepAngle=panelNo*2.39+inlay.x*TAU+abs(u-.5)*5.;
  float fold=sin(sweepAngle+v*inlay.x*6.);
  float trace=v-.49-.26*fold-.12*sin(2.3*zt+sweepAngle);
  float limb=flare(trace,.083);
  engrave+=.78*stroke(abs(trace)-.027,.007)*tip;
  shine+=.64*limb*tip;
  sweep+=.41*limb*(.5+.5*fold);
  #endif
  if(insignia>0.){
    vec3 glyph=emblem(tile.x,v,p);
    if(insignia==803.||insignia==839.||insignia==850.){
      engrave=glyph.x*tip;junction=glyph.y*tip;shine+=glyph.z*tip;
      sweep*=.17;spark*=.18;
    }else if(insignia==804.){
      engrave=glyph.x;junction=glyph.y;shine=glyph.z;
    }else{
      if(insignia==805.)engrave*=smoothstep(.47,.59,1.-v);
      engrave+=glyph.x;junction+=glyph.y;shine+=glyph.z;
    }
  }
  float back=(gl_FrontFacing!=(hand==5.))?1.:.53;
  vec3 contact=pulse(hitA,phaseA,forceA)+pulse(hitB,phaseB,forceB);
  vec3 light=base*(.058+.045*cloud+.35*glaze+shine);
  light+=lit(.43)*(.65*engrave+1.18*junction+.47*sweep);
  light+=lit(.76)*(.94*spark+.76*pow(edge,10.));
  light+=contact;
  float closure=exp(-sq((p-.373)*50.));
  #ifdef SEEDED_INLAY
  if(hand==3.){
    float petal=.5+.5*cos(sweepAngle+1.93*zt-v*7.);
    light*=.37+.79*petal;
    closure*=.28+.78*petal;
  }
  #endif
  light+=lit(.87)*closure*(.078+2.4*flare(v-.957,.064));
  light=light*mask+lit(.82)*edgeLight*(1.+flash*.45);
  float alpha=sat(.086+opaque+.19*edge+.50*sweep+.27*engrave+.39*glaze)*mask+.52*edgeLight;
  // Subpixel coverage at tangency suppresses stair-stepping against a dark sky.
  float coverage=hand<1.5?smoothstep(-.23,.89,(1.-edge)/max(.001,fwidth(edge)*1.61)):1.;
  gl_FragColor=vec4(light*(stylePower*back),sat(alpha*back))*restore*coverage;
`+finish+`}`

