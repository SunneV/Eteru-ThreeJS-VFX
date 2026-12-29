import {FrontSide,Group,Mesh} from 'three'
import {fxMaterial} from '../../core/material.js'
import {noise3} from '../../core/formKit/glsl.js'
import {hide,hideTile} from '../../core/matter/hide.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {light} from './light.js'
import {KINDS,TIP,hornOf,skinOf} from './rig.js'

// The body of the dragon: one skin that its bones bend, and the horn on it.

// Reads the flight: `boneOf` gives the turn and the shift of a bone, `jointOf`
// a joint of a wing with the air that stands in its skin.
export const rigged=`
uniform highp sampler2D uPose;
uniform float uFrame;
vec4 poseAt(int row){
  int i=int(uFrame);
  return mix(texelFetch(uPose,ivec2(i,row),0),texelFetch(uPose,ivec2(i+1,row),0),uFrame-float(i));
}
vec3 turned(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
vec3 boneAt(int bone,vec3 p){return turned(normalize(poseAt(bone*2)),p)+poseAt(bone*2+1).xyz;}
`
const skinned=rigged+`
attribute vec3 bone,weight;
varying vec3 vPos,vRest,vFlat,vEye;
varying vec4 vTurn;
void main(){
  vec4 first=poseAt(int(bone.x)*2),q=first*weight.x;
  vec3 p=(turned(normalize(first),position)+poseAt(int(bone.x)*2+1).xyz)*weight.x;
  if(weight.y>.004){vec4 b=poseAt(int(bone.y)*2);p+=(turned(normalize(b),position)+poseAt(int(bone.y)*2+1).xyz)*weight.y;q+=b*weight.y*(dot(b,first)<0.?-1.:1.);}
  if(weight.z>.004){vec4 b=poseAt(int(bone.z)*2);p+=(turned(normalize(b),position)+poseAt(int(bone.z)*2+1).xyz)*weight.z;q+=b*weight.z*(dot(b,first)<0.?-1.:1.);}
  vTurn=normalize(q);vPos=p;vRest=position;vFlat=normal;
  vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
// How far along the body a place lies: 0 the end of the tail, 1 the mouth.
const along=`float along(vec3 p){return clamp((p.z+${(-TIP).toFixed(2)})/${(5-TIP).toFixed(2)},0.,1.);}
// The light that climbs through it: a bright front and what it leaves behind.
float charged(float s){
  float d=uCharge*1.16-s;
  return uBurn*smoothstep(0.,.05,d)*(.55+1.5*exp(-d*d*90.)+.6*smoothstep(.72,1.,s)*uCharge);
}
`
const skinPaint=`
varying vec3 vPos,vRest,vFlat,vEye;
varying vec4 vTurn;
vec3 turned(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
`+light+hide+grit+along+`
void main(){
  vec3 flat1=normalize(vFlat),v=normalize(vEye-vPos)*.99999;
  vec4 q=normalize(vTurn);
  float id,id2,head=smoothstep(3.5,3.9,vRest.z);
  // Small scales on the face, plates on the back, both in one hide.
  vec4 a=hide(vRest,flat1,mix(.62,1.35,head),id),b=hide(vRest*1.03+.37,flat1,mix(1.9,3.1,head),id2);
  vec4 stain=grit(vRest*1.7),fine=grit(vRest*9.);
  // What is finer than a pixel is left out, or it would glitter.
  float grain=length(fwidth(vRest)),near=smoothstep(.09,.012,grain);
  // Under its throat and belly lie broad plates, one behind the other.
  float under=smoothstep(-.35,-.8,flat1.y)*smoothstep(.36,.16,abs(vRest.x))*step(-1.9,vRest.z)*(1.-.7*head);
  float row=fract(vRest.z*4.6),step1=smoothstep(0.,.16,row)*(1.-.35*row);
  vec3 lean=mix((a.xyz*.85+b.xyz*.38)*(.25+.75*near),vec3(0.,0.,(row<.16?-1.1:.28)),under);
  float high=mix(a.w*.75+b.w*.25,step1,under);
  vec3 n0=normalize(flat1+lean+(fine.xyz-.5)*.10*near),n=normalize(turned(q,n0));
  float seam=smoothstep(.44,.16,high),hid=mix(1.,.28,seam);
  vec3 tone=mix(vec3(.0050,.0062,.0105),vec3(.0125,.0165,.029),.55*id+.45*stain.x);
  tone=mix(tone,vec3(.026,.032,.047),under*(.5+.5*stain.y));
  // Scars and dust on the edges of the plates.
  tone+=vec3(.012,.015,.021)*smoothstep(.62,.86,high)*(.3+.7*stain.z);
  // Blue lies on the black like on the wing of a beetle.
  tone=mix(tone,tone*.5+body*.05,.35*pow(1.-abs(dot(n,v)),2.)*(.4+.6*id));
  vec3 col=lit(tone,n,v,vPos,mix(.62,.40,under)*(.55+.45*id)*(1.-.5*seam)*(.55+.45*near),hid)*NIGHT;
  // What it holds back shines through the seams, first at the tail.
  float s=along(vRest),power=charged(s),open=mix(smoothstep(.50,.16,high),smoothstep(.12,.0,abs(row-.06)),under);
  float throat=smoothstep(.62,.80,s)*smoothstep(.25,-.45,flat1.y),run=grit(vec3(vRest.xy*3.,vRest.z*2.-uT*3.2)).x;
  // Seen from afar the lines run together into an even glow.
  open=mix(open,.16,smoothstep(.10,.34,length(vec2(dFdx(vRest.z),dFdy(vRest.z)))*4.6)*max(under,.7));
  float inner=power*(open*(.35+1.5*run)*(.5+.5*smoothstep(.55,-.3,flat1.y)+.3*under)+throat*.32*(.4+.6*run)*uCharge);
  // A little of it is always there, along the belly and the throat.
  inner+=.10*open*(.3+run)*smoothstep(.1,-.6,flat1.y)*smoothstep(.12,.5,s);
  // Inside of the mouth.
  float mouth=smoothstep(4.02,4.2,vRest.z)*smoothstep(.13,.06,abs(vRest.x))*smoothstep(.12,.45,abs(flat1.y))*step(vRest.y,.0);
  col=mix(col,col*.6+vec3(.028,.012,.018),mouth*.6);
  col+=mix(body,glow,clamp(inner*.62,0.,1.))*inner*1.75+mix(deep,body,.5)*power*.02;
  gl_FragColor=vec4(col,1.);
}`

const hornShape=rigged+`
attribute float part;
varying vec3 vPos,vRest,vNormal,vEye;
varying float vKind;
void main(){
  float id=floor(part/${KINDS}.+.001);
  vec4 q=normalize(poseAt(int(id)*2));
  vec3 p=turned(q,position)+poseAt(int(id)*2+1).xyz;
  vKind=part-id*${KINDS}.;vPos=p;vRest=position;vNormal=turned(q,normal);
  vEye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const hornPaint=`
varying vec3 vPos,vRest,vNormal,vEye;
varying float vKind;
`+light+grit+along+`
void main(){
  vec3 v=normalize(vEye-vPos)*.99999,n=normalize(vNormal);
  int kind=int(vKind+.5);
  vec4 a=grit(vRest*vec3(9.,9.,3.)),b=grit(vRest*22.);
  float s=along(vRest),power=charged(s);
  vec3 tone=mix(vec3(.012,.016,.026),vec3(.040,.052,.084),a.x*a.y*1.6),col;
  float shine=.55+.3*b.x;
  if(kind==2){tone=mix(vec3(.30,.27,.22),vec3(.55,.52,.46),b.x);shine=.7;}
  if(kind==3){tone=vec3(.014,.015,.020)+.03*a.x*b.y;shine=.95;}
  if(kind==1){tone=vec3(.012,.014,.021)+vec3(.035,.042,.06)*a.x*b.y;shine=.8;}
  n=normalize(n+(b.xyz-.5)*(kind==2?.08:.28)*smoothstep(.06,.01,length(fwidth(vRest))));
  col=lit(tone,n,v,vPos,shine,1.)*(kind==2?vec3(.8,.9,1.05):NIGHT*1.25);
  if(kind==1){
    // The blades of the back are lit through like glass, from their middle.
    float vein=1.-abs(2.*grit(vRest*vec3(5.,7.,5.)+vec3(0.,-uT*.7,0.)).x-1.),thin=abs(dot(n,v));
    col+=(mix(body,glow,.35+.65*vein*thin)*(1.1*vein*vein+.35)+glow*.55*pow(thin,3.))*power*(vRest.z<${(TIP+.6).toFixed(2)}?.45:1.7);
  }
  if(kind==0)col+=body*power*.10*(1.-abs(dot(n,v)));
  if(kind==2)col+=mix(body,glow,.5)*uBurn*smoothstep(.85,1.,uCharge)*.35;
  if(kind==4){
    // The eye: a slit in light.
    vec3 q=(vRest-vec3(sign(vRest.x)*.132,.098,4.37))/.036;
    float slit=smoothstep(.10,.24,abs(q.z+.25*q.y*0.))+smoothstep(.55,.9,abs(q.y));
    col=mix(vec3(.004,.006,.012),mix(body,glow,.55)*(1.5+2.2*uBurn),clamp(slit,0.,1.))*(.35+.65*smoothstep(1.02,.55,length(q.yz)))+pow(max(0.,dot(n,normalize(MOON+v))),60.)*1.5;
  }
  gl_FragColor=vec4(col,1.);
}`

export function dragonBody(group,{uniforms,detail}){
  const root=new Group(),own={...uniforms,uHide:{value:hideTile()},uGrit:{value:gritTile()}}
  root.name='Body of the dragon'
  group.add(root)
  const put=(name,geometry,vertex,fragment)=>{
    const mesh=new Mesh(geometry,fxMaterial({vertex,fragment:noise3.slice(0,0)+fragment,uniforms:own,side:FrontSide}))
    mesh.name=name;mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  }
  skinOf(detail.level).forEach((g,i)=>put(i?'Head':'Hide',g,skinned,skinPaint))
  put('Horn',hornOf(detail.level),hornShape,hornPaint)
  return root
}
