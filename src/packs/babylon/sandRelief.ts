import * as T from 'three'
import {instancedFromOwned} from '../../core/geometry/index.js'

// Local UVs stay on the stone while wind combs the exposed bands of sand.
// A deep cornice catches the first glint even at a grazing camera angle.
const reliefVertex=`
  attribute vec4 footing,course,carving;
  varying vec2 face;
  varying vec4 relief,design;
  varying float altitude;
  void main(){
    float h=position.y+.5,pier=course.w;
    float taper=1.-.16*h-.34*smoothstep(.86,1.,h);
    float ledge=.09*smoothstep(.72,.81,h)*(1.-smoothstep(.85,.91,h));
    vec3 local=vec3(position.x,h,position.z)*course.xyz;
    local.xz*=mix(1.-.055*h,taper+ledge,pier);
    vec3 p=local+footing.xyz;
    p.xz=footing.xz+rotateBy(local.xz,footing.w);
    face=uv;
    altitude=p.y;
    relief=vec4(pier,normal.y,abs(normal.x),course.y);
    design=carving;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`
const reliefFragment=`
  varying vec2 face;
  varying vec4 relief,design;
  varying float altitude;
  float gild(float d,float w){
    float px=max(.001,fwidth(d)*.56);
    return 1.-smoothstep(w-px,w+px,abs(d));
  }
  void main(){
    float pier=relief.x,roof=abs(relief.y),side=relief.z;
    float glow=design.x,rnd=design.y,fade=strength*design.z;
    float tall=design.w;
    if(fade<.014||relief.w<.012)discard;
    vec2 p=face;
    float x=abs(p.x-.5)*2.,y=p.y;
    float wave=.044*sin(6.*x+7.*rnd+altitude*2.+t*1.7);
    vec2 grain=vec2(4.*p.x+3.*rnd,altitude*4.+wave*11.+t*.73);
    float sand=field(grain)+.38*field(grain*3.);
    float grit=hash(floor(vec2(p.x*126.,altitude*91.)+rnd*53.));
    float dune=.5+.5*sin(26.*(altitude+wave)+2.*sand+4.*rnd);
    float shine=.25+.53*sand+.35*dune+.16*grit;
    float inner=1.-smoothstep(.62,.72,x);
    float marble=.57+.35*sand+.65*grit;
    vec3 rock=ink*marble+ray*(.035+.026*grit);
    float channel=inner*(.035+.82*pier)*(1.-.97*tall);
    vec3 dust=mix(ray,star,.19+.34*dune)*shine;
    vec3 color=mix(rock,dust,channel);
    float height=max(.43,relief.w);
    float lip=(1.-y)*height;
    float trim=gild(x-.92,.043)+.39*gild(x-.74,.022);
    trim+=gild(lip-.034,.023)+.68*gild(lip-.126,.013);
    trim+=pier*(gild(y-.82,.009)+.41*gild(y-.79,.004)+.58*gild(y-.137,.009));
    float mark=abs(x*.79+abs(y-.61)*3.94-.48);
    float rune=gild(mark,.035)+.74*gild(mark-.13,.014);
    rune+=gild(x,.051)*smoothstep(.18,.28,y)*(1.-smoothstep(.43,.48,y));
    rune+=1.-smoothstep(.09,.15,x+abs(y-.61)*5.);
    trim+=pier*rune*(.44+.56*tall);
    float band=fract((altitude-.077)*2.271);
    float chisel=gild(abs(band-.46)+x*.37-.32,.026);
    float seal=gild(x-.17,.04)*gild(band-.48,.073);
    float stone=gild(abs(band-.5)-.43,.017);
    trim+=(1.-pier)*(.32*stone+.57*chisel+.84*seal);
    color*=mix(.53+.31*grit,.93,channel);
    float tread=gild(abs(face.x-.5)-.43,.018)+gild(abs(face.y-.5)-.46,.01);
    color=mix(color,mix(ray,star,.21+.23*grit),roof);
    color*=.78+.22*grit-.33*side+.63*roof;
    trim=mix(trim,tread,roof);
    if(mode==3.)color=floor(color*8.)/8.;
    float lit=.84+glow*(.69+.87*inner);
    color+=star*(.53+.47*shine)*trim*lit+glow*mix(ray,star,.64)*(.15+.45*inner);
    color+=pier*star*.38*pow(y,8.)*(1.+glow);
    gl_FragColor=vec4(color,fade);
  }
`
export function createRelief(draw,total){
  const buffer=()=>[new Float32Array(total*4),4,true]
  const g=instancedFromOwned(new T.BoxGeometry(1,1,1,1,12,1),total,{
    footing:buffer(),course:buffer(),carving:buffer()
  })
  const stone=draw(g,reliefVertex,reliefFragment,5,T.NormalBlending)
  stone.name='Sand Stair · gilded relief'
  stone.material.side=T.FrontSide
  stone.material.depthWrite=true
  const {footing,course,carving}=g.attributes
  return {
    block(i,x,y,z,yaw,w,h,d,pier,glow,phase,opacity,tall){
      footing.setXYZW(i,x,y,z,yaw)
      course.setXYZW(i,w,h,d,pier)
      carving.setXYZW(i,glow,phase,opacity,tall)
    },
    upload(){footing.needsUpdate=course.needsUpdate=carving.needsUpdate=true}
  }
}
