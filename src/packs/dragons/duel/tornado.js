import {BackSide,BoxGeometry,CustomBlending,Mesh,OneFactor,OneMinusSrcAlphaFactor,Vector4} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {heat} from '../../../core/matter/fire.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {depthSource,sampleParticleDepth} from '../../../engine/particleDepth.js'

// The storm that both of them stir up behind the lake: one funnel from the
// water to the clouds. Cloud, storm and fire wind round it as three bands, each
// 1.618 times as wide as the next, and run into each other at their borders.
// It turns as one body, sways like a rope and is marched through in a space
// where its height is 1.
const TALL=1,WIDE=.62
const vertex=`
varying vec3 vAt,vEye;
varying float vDeep;
void main(){
  vAt=position;vDeep=-(modelViewMatrix*vec4(position,1.)).z;vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const colours=heat.replace('uniform vec3 deep,body,glow;','uniform vec3 deep,body,glow,deep2,body2,glow2;')
const paint=depthSource+grit+colours+`
varying vec3 vAt,vEye;
varying float vDeep;
// Seconds, how far it has come down, how hard it burns, how far it is torn.
uniform vec4 uStorm;
uniform vec4 uFlashIn;
float big,pit,tiny,band,wall,spray,bolt;
float join(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 ropeAt(float y){float t=uStorm.x,w=1.-y;return vec2(.055*sin(y*4.2-t*.62)+.028*sin(y*8.1-t*1.13+1.),.045*cos(y*3.7-t*.55)) *(.35+.65*w);}
// Half its width: narrow above the water, then wider and wider.
float girthOf(float y){return .060+.30*pow(clamp(y,0.,1.),1.7)+.020*sin(y*9.-uStorm.x*1.3)+.018*exp(-y*30.);}
float funnel(vec3 q,float fine){
  float y=q.y,t=uStorm.x;
  vec2 c=q.xz-ropeAt(y);
  float r=length(c),g=girthOf(y),turn=t*2.1+y*5.5,cs=cos(turn),sn=sin(turn);
  vec2 s=vec2(cs*c.x+sn*c.y,cs*c.y-sn*c.x);
  float d=r-g;
  // The spray it tears out of the lake: a ragged wreath of it is flung up and
  // out, thrown about by every gust, and thins out before it falls back.
  spray=0.;
  if(y<.26&&r<.34){
    float t2=t*2.1,c3=cos(t2),n3=sin(t2);vec2 v=vec2(c3*c.x+n3*c.y,c3*c.y-n3*c.x);
    vec4 f=grit(vec3(v*(11.+1.2/max(r,.05)),y*8.-t*1.9)),f2=grit(vec3(v*34.,y*21.-t*3.4)+(f.yzw-.5)*1.7);
    float gust=.50*f.x+.50*f2.x,rim=.100+.050*(f.y-.35)+y*.42,top1=.034+.100*smoothstep(.40,.82,.45*f.x+.25*f.z+.30*f2.y);
    float ring=max(abs(r-rim)-.034-.022*f2.y,y-top1)+.085*(.50-gust);
    spray=smoothstep(.17,.05,y);d=join(d,ring*.7,.030);
  }
  // It ends in the clouds, and comes down from them.
  float foot=1.-uStorm.y*1.04;
  d=max(d,(foot-y)*1.1);
  wall=d;big=pit=tiny=.45;band=0.;
  if(d>.13)return d*.62;
  // Ropes of cloud wind up round it.
  float a=atan(s.y,s.x),k=1./(.30+1.25*g/.30*.30);
  vec3 m=vec3(s/max(r,.02)*(.62+.25*y)+s*3.4,y*4.6-t*.16+r*1.9);
  float twist=y*9.;
  m.xy=mat2(cos(twist*.35),-sin(twist*.35),sin(twist*.35),cos(twist*.35))*m.xy;
  // The great ropes are wound round it, the small billows only turn with it: if
  // they were sheared as well, all of it would look smeared.
  float slow=t*2.1+y*1.3,c2=cos(slow),n2=sin(slow);
  vec3 b=vec3(vec2(c2*c.x+n2*c.y,c2*c.y-n2*c.x)*(3.6+.10/max(r,.03)),y*4.4-t*.30);
  vec4 w=grit(m*1.05),g1=grit(m*vec3(2.1,2.1,1.9)+(w.yzw-.5)*1.1-vec3(0.,0.,t*.22)),h=grit(b*3.9+(g1.yzw-.5)*1.1),e=vec4(.5);
  if(fine>.5)e=mix(grit(b*9.4+(h.yzw-.5)*1.1),grit(b*21.+(h.yzw-.5)*1.6),.40);
  big=min(1.,abs(2.*g1.x-1.)*1.75);pit=min(1.,abs(2.*h.x-1.)*1.75);tiny=min(1.,abs(2.*e.x-1.)*1.75);
  // Three bands wind up it. band runs from 0 to 1 round all of them.
  band=fract((a+y*7.5+1.5*(w.y-.5)+.9*(g1.z-.5))/6.2832);
  // Current runs along the ropes, or its lines would close into rings.
  float wound=a+y*7.5;bolt=grit(vec3(vec2(cos(wound),sin(wound))*2.1+(h.yz-.5)*.55+(e.yz-.5)*.22,y*2.3+floor(t*13.)*.37)).x;
  float size=.030+.060*smoothstep(0.,.9,y),strand=.5+.5*cos(3.*(a+y*7.5)+2.*(w.x-.5));
  return (d-size*(.62*(big-.42)+.34*(pit-.42)+.21*(tiny-.42)+.42*(strand-.5))+uStorm.w*(.02+.30*max(0.,w.z-.38)))*.62;
}
void main(){
  vec3 ray=vAt-vEye;float far=length(ray);vec3 d=ray/far;
  const vec3 LOW=vec3(-${WIDE},0.,-${WIDE}),TOP=vec3(${WIDE},${TALL.toFixed(1)},${WIDE});
  vec3 lo=(LOW-vEye)/d,hi=(TOP-vEye)/d,m0=min(lo,hi),m1=max(lo,hi);
  float from=max(max(m0.x,max(m0.y,m0.z)),0.),to=min(m1.x,min(m1.y,m1.z));
  if(uSoftDistance>0.)to=min(to,particleDistance(texelFetch(uParticleDepth,ivec2(gl_FragCoord.xy),0).r)*far/vDeep);
  if(to<=from)discard;
  float grain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))+uStorm.x*37.7),veil=1.,x=from+.008*grain;
  vec3 light=vec3(0.);
  const vec3 KEY=normalize(vec3(-.42,.62,.66));
  for(int i=0;i<STEPS;i++){
    vec3 q=vEye+d*x;
    float D=funnel(q,1.),fold=big,small=pit,crumb=tiny,own=band,mist=spray,mass=smoothstep(mix(.004,.012,mist),mix(-.014,-.046,mist),D)*mix(1.,.36,mist),current=bolt,pace=D>0.?max(D*.95,.006):.0062+.0125*float(i)/float(STEPS);
    if(mass>.004){
      float slope=clamp((funnel(q+KEY*.022,0.)-D)/.0145,-1.,1.),shade=exp(-max(0.,-funnel(q+KEY*.075,0.))*34.);
      float top=fold*.5+small*.31+crumb*.19,crease=smoothstep(.05,.62,fold)*(.35+.65*small)*(.6+.4*crumb),deepIn=smoothstep(0.,-.05,D);
      // Shares of 1, 1.618 and 2.618: fire, storm and cloud, softly mixed.
      float fire=smoothstep(.0,.075,own)*(1.-smoothstep(.130,.235,own)),storm=smoothstep(.150,.255,own)*(1.-smoothstep(.45,.56,own));
      float up=smoothstep(1.02,.62,q.y);
      vec3 cloud=mix(vec3(.0075,.0092,.0140),vec3(.135,.152,.190),crease*(.30+.70*max(0.,slope)))*(.25+1.9*shade*max(0.,.25+.75*slope));
      float hot=1.20-1.12*top+.25*deepIn;
      vec3 flame=heated(hot*(.70+.30*uStorm.z))*(.55+.75*uStorm.z)*(.65+.6*(1.-crumb));
      float beat=floor(uStorm.x*13.),gap=smoothstep(.44,.60,grit(vec3(own*5.,q.y*4.6,beat*.41)).y),thread=(smoothstep(.030,.0,abs(current-.5))+.16*smoothstep(.11,.0,abs(current-.5)))*gap*(1.-mist);
      vec3 volt=cloud*.8+mix(deep2,body2,.55)*(.10+.95*smoothstep(.55,1.25,hot))*(1.-.7*fold)*(.4+.8*uStorm.z)+vec3(.62,.90,1.30)*thread*1.7*uStorm.z;
      vec3 lit=mix(cloud,flame,fire*up*.92);lit=mix(lit,volt,storm*up);
      // Spray is water: pale, and it takes the light of what burns above it.
      vec3 wet=vec3(.105,.125,.160)*(.35+.9*max(0.,.35+.65*slope))*(.55+.75*shade)*(1.2-.6*top)+(mix(body,glow,.25)*fire*.55+mix(body2,glow2,.3)*storm*.34)*uStorm.z*(1.1-top);
      lit=mix(lit,wet,mist*.92);
      // What burns in it lights the folds beside it, and a flash all of it.
      lit+=cloud*(mix(body,glow,.3)*fire*3.+mix(body2,glow2,.3)*storm*2.2)*uStorm.z;
      vec3 l=uFlashIn.xyz-q;lit+=cloud*mix(vec3(1.,.85,.70),vec3(.75,.88,1.2),step(0.,uFlashIn.x))*uFlashIn.w/(.05+dot(l,l))*max(0.,.2+.8*slope);
      float cut=1.-exp(-mass*pace*150.);
      light+=veil*cut*lit;veil*=1.-cut;
      if(veil<.02)break;
    }
    x+=pace;
    if(x>to)break;
  }
  // Drawn after the deck, or the clouds far behind it would hide it. It melts
  // into the clouds above it,
  // and into the haze before it.
  float high=vEye.y+d.y*x,cover=(1.-veil)*(1.-smoothstep(.60,.77,high));
  if(cover<.004)discard;
  float ratio=cover/max(1e-4,1.-veil);
  gl_FragColor=vec4(light*ratio,cover);
}`
// (t, {at, high, down, burns, torn, flash}): where its foot stands, how high it
// is, 0 to 1 how far it has come down, burns and is torn apart.
export function tornado(group,{uniforms,detail}){
  const depth={value:null},projection={value:new Vector4()},soft={value:0},state=new Vector4(),flash=new Vector4()
  const material=fxMaterial({vertex,fragment:paint,side:BackSide,transparent:true,depthWrite:false,premultipliedAlpha:true,defines:{STEPS:detail.pick(80,42,22)},
    blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,uniforms:{...uniforms,uStorm:{value:state},uFlashIn:{value:flash},uGrit:{value:gritTile()},uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:soft}})
  const mesh=new Mesh(new BoxGeometry(WIDE*2,TALL,WIDE*2).translate(0,TALL/2,0),material)
  material.onBeforeRender=(renderer,scene,camera)=>{soft.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0;material.depthTest=!soft.value}
  mesh.name='Tornado of fire and storm';mesh.frustumCulled=false;mesh.renderOrder=2.1
  group.add(mesh)
  return (t,{at,high,down,burns=1,torn=0,lamp})=>{
    mesh.visible=down>.02&&torn<.98
    if(!mesh.visible)return
    mesh.position.set(at[0],at[1],at[2]);mesh.scale.setScalar(high)
    state.set(t,down,burns,torn)
    if(lamp)flash.set((lamp.x-at[0])/high,(lamp.y-at[1])/high,(lamp.z-at[2])/high,Math.min(12,lamp.w)*.006)
  }
}
