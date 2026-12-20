import {instancedPlane} from '../../core/geometry/instanced.js'
import {finish} from './common.js'

// The seven elemental families each materialize a different 3D structure
// from the interior of the wave. Geometry is swept along a continuous spine.
const recoilShape=`
    if(school==1.){
      // Prismatic stalagmites for the frost scripts.
      float radius=(.34+.44*b)*(1.-pow(y,4.))*(.84+.16*step(.22,y));
      float h=(1.87+q*4.68)*t;
      vec2 xz=unit(a)*(1.26+2.71*b+y*h*.46)+unit(phi+a)*radius*t;
      loc=vec3(xz.x,h*y-.13,xz.y);
    }else if(school==2.){
      // Each discharge forks several times with a short return stroke.
      float jitter=floor(zt*16.);
      float fork=hash(vec2(floor(y*17.),k+jitter))-.5;
      float radius=(1.93+4.3*b)*(1.-y*.68)+fork*(1.-y)*1.61;
      a+=.29*sin(7.*y+q*TAU)+.13*fork;
      vec2 xz=unit(a)*radius+unit(a+PI*.5)*x*(.027+.17*q);
      loc=vec3(xz.x,.06+y*(2.5+5.22*q),xz.y);
      vis*=pow(hash(vec2(jitter,k)),2.);
    }else if(school==3.){
      // Rotating accretion lanes around the dark core of an eclipse.
      if(k<.5){
        float rad=(1.18+1.89*t)*sin(y*PI);
        loc=vec3(rad*cos(phi),2.52*t+cos(y*PI)*(1.18+1.89*t),rad*sin(phi));
      }else{
        float theta=a+zt*2.7+TAU*y;
        float rad=(2.84+.94*q+.37*x*sin(PI*y))*t;
        float bank=.64*sin(a*7.+zt*.6);
        loc=vec3(rad*cos(theta),2.52*t+rad*bank*sin(theta),rad*cos(bank)*sin(theta));
      }
    }else if(school==4.){
      // Long translucent petals blossom sequentially and drift open.
      float bend=(.47+q*.43)*pace;
      float rad=(.57+3.33*y+1.2*y*y+1.21*b)*t;
      float broad=sin(y*PI)*(.55+.57*b)*(1.-.33*y);
      vec2 xz=unit(a)*rad+unit(a+PI*.5)*broad*x;
      float h=(.32+3.98*y+1.8*sin(y*PI)-3.4*y*y*bend)*(1.-.69*q);
      loc=vec3(xz.x,t*(h-.25*x*x*broad),xz.y);
    }else if(school==5.){
      // Lancet windows rise from the contact plane, then lose coherence.
      float radius=3.63+.38*floor(k/12.);
      float tx=(a+.24*x*(1.-pow(y,7.)));
      vec2 xz=unit(tx)*radius;
      loc=vec3(xz.x,.12+y*(3.28+2.83*b)*t,xz.y);
    }else if(school==6.){
      // Broad sheets of ejecta with a rough, rapidly collapsing lip.
      float width=(.34+.47*b)*sin(y*PI);
      float rad=1.22+t*y*(2.57+3.62*q);
      vec2 xz=unit(a)*rad+unit(a+PI*.5)*width*x;
      float h=(1.56+4.69*b)*sin(y*2.58)*t;
      loc=vec3(xz.x,max(.03,h*(1.-smoothstep(.4,1.03,d))),xz.y);
      vis*=1.-smoothstep(.63,1.13,d);
    }else{
      // A curling, continuous ring of translucent water with frothy ridges.
      float theta=a+.34*x;
      float curl=sin(y*PI-.27);
      float rad=1.8+3.16*pace+curl*(.74+.75*q);
      vec2 xz=unit(theta)*rad;
      float h=(1.23+1.6*b+.53*sin(theta*9.+zt*4.)+.39*cos(theta*12.-zt))*y*t;
      loc=vec3(xz.x,h*(1.-smoothstep(.47,1.47,d)),xz.y);
      vis*=1.-smoothstep(.84,1.5,d);
    }
`.trim()

const vertex=`
  attribute vec4 organ;
  varying vec2 localUV;
  varying vec3 objectPoint;
  varying float opacity;
  varying float flank;
  void main(){
    float a=organ.x,q=organ.y,b=organ.z,k=organ.w;
    float d=age-.174*b;
    float t=smoothstep(.03,.46+q*.17,d);
    float pace=smoothstep(.13,1.34,d);
    float y=uv.y,x=uv.x*2.-1.,phi=uv.x*TAU;
    localUV=vec2(x,y);
    vec3 loc=vec3(0.);
    float vis=smoothstep(-.012,.11,d)*(1.-smoothstep(.8+b*.49,2.1,d));
    if(vis==0.||afterlight==0.){gl_Position=vec4(0.,0.,2.,1.);return;}
    ${recoilShape}
    loc.xz+=wind*.02*pace*y;
    opacity=vis*afterlight;
    objectPoint=loc;
    flank=k;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(loc,1.);
  }`

const fragment=`
  varying vec2 localUV;
  varying vec3 objectPoint;
  varying float opacity;
  varying float flank;
  void main(){
    vec3 n=normalize(cross(dFdx(objectPoint),dFdy(objectPoint))+vec3(.000001));
    float x=abs(localUV.x),y=localUV.y;
    float vis=opacity;
    if(vis<.001)discard;
    float noise0=noise2(objectPoint.xy*4.7+objectPoint.zy*8.48);
    vec3 col=amber;
    if(school==1.){
      float cuts=abs(fract(localUV.x*3.)-.5);
      float spec=pow(abs(dot(n,normalize(vec3(.39,.21,.93)))),7.);
      float facets=.19+.81*sq(n.y+n.x*.67);
      col=ink*(.16+.42*y)+amber*(.07+.52*facets)+white*(spec*.58+pow(2.*cuts,9.)*.72+noise0*.09);
      vis*=.19+.23*y;
    }else if(school==2.){
      col=ink+white*1.92*exp(-x*8.);
      vis*=(1.-x)*sin(y*PI)*1.46;
    }else if(school==3.){
      if(flank<.5){
        float rim=pow(1.-abs(n.z),2.);
        col=ink*(.11+.77*rim)+amber*rim+.04*white*noise0;
      }else{
        col=amber+white*.47;
        vis*=(1.-x)*sin(PI*y)*(.1+.44*noise0);
      }
    }else if(school==4.){
      float veins=pow(.5+.5*cos(y*72.-x*5.44),9.)*(1.-x);
      col=mix(ink,amber,y)+white*(.42*veins+.93*pow(x,17.)+.51*exp(-x*11.));
      vis*=.41+.38*x;
    }else if(school==5.){
      float arch=abs(length(vec2(x*.36,y-.58))-.37);
      float lattice=exp(-19.*abs(fract((x+y*4.)*2.)-.5));
      col=amber+white*(exp(-arch*157.)+pow(x,23.)+.17*lattice);
      vis*=.13+.56*pow(x,11.)+.57*exp(-arch*151.)+.15*lattice;
    }else if(school==6.){
      float lip=mist(localUV*vec2(2.,6.)-zt*.66);
      col=ink+amber*(.48+lip)+white*.39*sq(lip);
      vis*=smoothstep(.17,.56,lip+.28*(1.-x))*sin(y*PI)*.57;
    }else{
      float rim=pow(y,8.);
      float water=mist(localUV*vec2(3.2,1.77)-zt*1.3);
      col=ink*.34+amber*water+white*rim*(.23+1.36*noise0);
      vis*=(1.-sq(x))*(.29+.29*y);
    }
    gl_FragColor=vec4(grade(col),max(.0,vis));
    ${finish}
  }`

export function aftermath(draw,c,detail,random){
  const n=[0,17,31,11,18,12,23,15][c.school],rows=detail>=2?17:37
  const cols=[0,6,2,48,8,11,6,17][c.school]
  const organs=new Float32Array(n*4)
  for(let i=0;i<n;i++){
    const k=4*i
    organs[k]=2*Math.PI*i/n;organs[k+1]=random(233+i);organs[k+2]=random(17+i);organs[k+3]=i
  }
  const g=instancedPlane({width:1,height:1,segX:cols,segY:rows,count:n,attributes:{organ:[organs,4]}})
  return draw('Elemental recoil',g,vertex,fragment,5)
}
