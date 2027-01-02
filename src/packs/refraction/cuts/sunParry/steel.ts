import {clash,counter,pinch,release,samplesPerSecond,target} from './motion.js'
import {blade,bodies,block,copiesOf,creased,joined,merged,metalSkin,reshaped,turned} from '../../../../core/formKit/index.js'
import {paintKit} from '../cutKit.js'

// Metres from the crossguard, with +y pointing towards the tip.
// The quillons curve up to catch an edge. A brass ferrule covers each end.
function swordBody(detail){
  const round=detail.pick(14,9,6)
  const steel=blade({rows:detail.pick(24,16,8),ridge:.057,fuller:.27,outline:v=>{
    const point=Math.min(1,(1-v)*5.3)
    return (.208-.052*v)*point**.78+.0007
  }}).scale(1,3.12,1)
  const cross=blade({rows:detail.pick(20,12,8),ridge:.078,fuller:.36,
    outline:v=>.048+.065*Math.abs(v-.5)+.031*Math.cos(2*Math.PI*v)**2})
    .translate(0,-.5,0).scale(1,1.52,1).rotateZ(-Math.PI/2)
  reshaped(cross,(x,y,z)=>[x,y+.31*(x/.76)**4,z])
  const centre=block({size:[.39,.39,.29],bevel:.052}).rotateZ(Math.PI/4)
  const finial=[[.065,-.124],[.094,-.093],[.074,-.068],[.108,.04],[.033,.135],[0,.186]]
  const ferrules=[-1,1].map(side=>turned(finial,detail.pick(9,7,5)).rotateZ(-side*.47).translate(side*.734,.29,0))
  const leather=turned([[.091,-.9],[.071,-.71],[.086,-.36],[.099,-.145]],round)
  const knob=turned([[0,-1.13],[.088,-1.07],[.158,-.976],[.129,-.91],[.077,-.88],
    [.105,-.86],[.105,-.815],[.075,-.813]],round)
  const collar=turned([[.076,-.26],[.114,-.246],[.11,-.16],[.162,-.134],[.171,.04]],round)
  const gem=turned([[0,-.216],[.087,-.20],[.137,-.152],[.103,.155],[.087,.2],[0,.216]],6)
    .rotateX(Math.PI/2)
  return joined([creased(steel),merged([creased(cross),centre,...ferrules,knob,collar]),leather,gem])
}


// Table coordinates and the body share the crossguard origin. Preserving
// the right-handed basis matters for the back face when mirroring the action.
export const timing=`
uniform vec4 uFloor,uSkip;
const float clashAt=${clash},unbind=${release},answerAt=${counter};
const vec3 pinch=vec3(${pinch.join(',')}),answer=vec3(${target.join(',')});
float sideOfField(){return -brush_direction;}
vec3 orient(vec3 p){p.x*=sideOfField();return p;}
vec3 scrape(float t){
  float x=unit((t-clashAt)/(unbind-clashAt));
  float wave=sin(x*14.)*exp(-x*3.)*x*(1.-x)*4.;
  float thrust=.71*(1.-pow(1.-x,3.))+.29*smoothstep(.0,1.,x);
  return pinch+orient(vec3(-.55*thrust,-.46*thrust+.094*wave,-.19*thrust));
}
`

export const duel=timing+`
uniform highp sampler2D uBout;
struct Sword{vec3 root;mat3 basis;};
mat3 axes(float a,float pitch,float roll){
  vec3 right=vec3(cos(a),-sin(a),0.);
  vec3 along=vec3(sin(a)*cos(pitch),cos(a)*cos(pitch),sin(pitch));
  vec3 bevel=right*cos(roll)+cross(right,along)*sin(roll);
  return mat3(orient(bevel)*sideOfField(),orient(along),orient(cross(bevel,along)));
}
vec4 readPose(float i,int row){
  int j=min(int(i),textureSize(uBout,0).x-2);
  return mix(texelFetch(uBout,ivec2(j,row),0),texelFetch(uBout,ivec2(j+1,row),0),i-float(j));
}
Sword weapon(float k,float t){
  float i=clamp(t,0.,uDuration)*${samplesPerSecond}.;
  int row=k>.5?2:0;
  vec4 grip=readPose(i,row);
  vec2 slope=readPose(i,row+1).xy;
  return Sword(orient(grip.xyz),axes(grip.w,slope.x,slope.y));
}
vec3 edgeOf(float k,float u,float t){
  Sword arm=weapon(k,t);
  return arm.root+arm.basis*vec3((1.-2.*k)*.149*(1.-u)*sideOfField(),3.12*u,0.);
}
`
const place=paintKit+duel+`
void pose(inout vec3 p,inout vec3 n){
  Sword arm=weapon(seat.x,uT);
  p=arm.root+arm.basis*p;
  n=arm.basis*n;
}
`

const forged=paintKit+timing+metalSkin+`
// Frozen diamonds and split embers are cut into the fuller, not the bevel.
// All distances use the local blade so the lines follow every turn of the steel.
float etch(float x,float y,float k){
  float station=fract((y-.21)*2.27)-.5;
  float ice=abs(station)*2.77+abs(x)*1.87-.83;
  float split=abs(station+.18)-.2+.67*abs(x);
  float tooth=abs(station-.14)-.21+.84*abs(x-.17*sin(5.1*y));
  float fire=min(abs(split),abs(tooth));
  float pattern=mix(ink(ice,.075),ink(fire,.038),k);
  return pattern*live(.16,.33,2.38,2.53,y);
}
vec4 paint(Hit h){
  float k=h.seat.x,dt=uT-answerAt;
  vec3 p=h.rest;
  float volume=(p.y+1.14)/4.3;
  float flaws=lattice(p*vec3(19.,5.,14.)+brush_pattern);
  float tooth=volume+.086*(flaws-.5);
  float arrival=smoothstep(.018,.21,uT-.026*k);
  float vanish=smoothstep(mix(3.92,4.11,k),uDuration-.08,uT);
  float visible=min(arrival*1.14-tooth-.041,1.08-vanish*1.14-tooth);
  if(visible<0.||h.pos.y<.024)discard;
  float hit=live(clashAt-.018,clashAt,unbind,unbind+.13,uT);
  float riposte=live(-.72,-.31,.32,1.14,dt);
  float touch=bell(length(h.pos-scrape(uT))*4.41)*hit;
  float answerHit=bell(length(h.pos-answer)*4.41)*bell(dt*12.);
  float blue=1.-k;
  vec3 frost=vec3(.16,.59,1.13),rust=vec3(1.,.092,.039);
  vec3 enamel=mix(frost,rust,k);
  vec3 charge=mix(enamel,uBody,blue*riposte);
  float wave=bell(3.14*(p.y-3.68*pickUp(uT-clashAt,1.93)));
  vec3 n=h.normal;
  vec3 ray=reflect(-h.view,n);
  float shine=bell(10.13*(ray.y-.36*ray.x-.16));
  float scrape=lattice(vec3(224.*p.x,5.91*p.y,brush_pattern));
  vec3 metal=metalSkin(h,p,brush_pattern,vec3(.73,.82,.97),0.);
  vec3 col;
  if(h.part<.5){
    float halfWidth=(.208-.052*p.y/3.12)*pow(unit((3.12-p.y)*1.7),.78)+.001;
    float x=abs(p.x)/halfWidth;
    float bevel=smoothstep(.72,.93,x),fuller=outAt(.24,.31,x);
    float lines=ink(x-.32,.013)+.79*ink(x-.76,.015);
    float scan=bell((p.y+.86*p.x-3.64*fract(.65*uT+.17*k))*5.);
    float edgeLight=bell((x-.94)*12.);
    float crest=etch(p.x/halfWidth,p.y,k);
    float lip=etch((p.x+.007)/halfWidth,p.y-.007,k);
    float relief=bell(14.*(x-.48-.072*sin(13.*p.y)));
    float scar=bell(33.*(x-.65+.14*sin(23.*p.y)));
    float ridge=dot(n,normalize(vec3(.39,.21,1.)))*.5+.5;
    float band=bell(4.3*(ray.y-.51*ray.x+.14*sin(2.07*p.y)+.38));
    vec3 plate=mix(vec3(.36,.46,.59),vec3(.34,.28,.29),k);
    vec3 surface=plate*(.19+.57*step(0.,p.x))*unit(.44+.37*ray.y+.33*scrape);
    col=surface+metal*.23+plate*(.17*ridge+.56*band+.08*relief+.24*scan);
    col*=1.-.39*scar*scrape;
    col=mix(col,charge*(.077+.18*scrape),fuller);
    col+=charge*(.17*lines+.57*edgeLight+fuller*(.57+.29*flaws));
    col+=uGlow*.49*max(.0,lip-crest);
    col=mix(col,col*.057+metal*.021,crest*.92);
    col+=charge*.26*ink(x-.28,.008);
    col+=vec3(.64,.82,1.)*(.23*shine+.22*bevel+.51*scan*bevel);
    col+=uGlow*(.41*edgeLight+.063*lines+.11*scan+.41*crest*scan);
    col+=uBody*blue*(.81*wave+.39*riposte)*(.26+bevel);
  }else if(h.part<1.5){
    float goldRing=ink(abs(p.x)+abs(p.y)-.19,.011)*step(.137,abs(p.z));
    float polish=.16+.29*keyed(n)+.51*shine+gloss(n,h.view,27.);
    vec3 trim=mix(vec3(.88,.48,.12),vec3(.39,.113,.057),k);
    float groove=outAt(.011,.026,abs(p.y-.31*pow(abs(p.x)/.76,4.)))*smoothstep(.22,.31,abs(p.x));
    col=metal*.21+trim*polish*(.42+.71*flaws)+charge*.17*h.edge;
    col=mix(col,col*.11+charge*.26,groove);
    col+=goldRing*(uGlow*.34+trim*.31);
  }else if(h.part<2.5){
    float coil=fract(10.61*p.y+atan(p.z,p.x)/turn);
    vec3 hide=mix(vec3(.008,.015,.029),vec3(.049,.012,.008),k);
    col=hide*(.42+.86*keyed(n)+.57*scrape)+metal*.051;
    col+=uBody*(.38*ink(coil-.34,.052)+.19*ink(coil-.57,.022));
  }else{
    float star=ink(abs(p.x)+.62*abs(p.y)-.053,.008);
    float rim=bell(81.*(length(p.xy)-.087));
    col=charge*(.24+.81*flaws+.29*shine)+uGlow*(pow(keyed(n),5.)*.46+star*.75+rim*.36);
  }
  float crash=bell((uT-uFloor.w)*16.)*bell(length(h.pos-uFloor.xyz)*2.3);
  float swing=mix(live(1.65,2.13,2.26,2.71,uT),live(.73,1.14,1.19,1.41,uT),k);
  col+=charge*swing*pow(volume,2.)*.63;
  col+=uGlow*(1.31*touch+1.04*answerHit+2.67*crash)*uPower;
  col+=charge*1.24*bell(49.*(visible-.012));
  return vec4(col,1.);
}
`
export function duelists(s){
  const copies=copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])
  return bodies(s.group,{name:'Blades in the bind',geometry:swordBody(s.detail),
    uniforms:s.uniforms,detail:s.detail,copies,pose:place,paint:forged})
}
