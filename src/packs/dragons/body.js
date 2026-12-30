import {FrontSide,Group,Mesh} from 'three'
import {fxMaterial} from '../../core/material.js'
import {noise3} from '../../core/formKit/glsl.js'
import {hide,hideTile} from '../../core/matter/hide.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {light} from './light.js'
import {EYE,eyeAt,onHead,onJaw} from './head.js'
import {GAPE,KINDS,TIP,hornOf,skinOf} from './rig.js'

const text=p=>p.map(v=>v.toFixed(4)).join(),less=(a,b)=>a.map((v,k)=>v-b[k]),EYE_AT=eyeAt(1).map(v=>v.toFixed(4))
// The two hollows of the mouth as head.js cuts them: start and way of each.
const cuts=[[onHead([0,-.180,.32]),onHead([0,-.160,.96])],[onJaw(GAPE)([0,-.018,.08]),onJaw(GAPE)([0,-.014,.70])]],THROAT=cuts.flatMap(([a,b])=>[text(a),text(less(b,a))])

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
// Inside of the mouth: how near a place lies to the hollow that was cut out.
float hollow(vec3 p){
  vec3 a=(p-vec3(${THROAT[0]}))/vec3(1.24,1.,1.),b=(p-vec3(${THROAT[2]}))/vec3(1.15,1.,1.);
  const vec3 u=vec3(${THROAT[1]}),w=vec3(${THROAT[3]});
  float s=clamp(dot(a,u)/dot(u,u),0.,1.),t=clamp(dot(b,w)/dot(w,w),0.,1.);
  return min(length(a-u*s)-mix(.1026,.0638,s),length(b-w*t)-mix(.0866,.0410,t));
}
void main(){
  vec3 flat1=normalize(vFlat),v=normalize(vEye-vPos)*.99999;
  vec4 q=normalize(vTurn);
  float id,id2,head=smoothstep(3.5,3.9,vRest.z);
  // What is finer than a pixel is left out, or it would glitter.
  float grain=length(fwidth(vRest)),near=smoothstep(.09,.012,grain),size=mix(.58,1.55,head);
  // The scales stand up from their seams: from the side one looks past them.
  // On the head they are long and lie towards the horns, round the eye small.
  vec3 drawn=mix(vec3(1.),vec3(1.10,1.16,.70),head);
  float round1=head*smoothstep(.30,.11,length((vRest-vec3(sign(vRest.x)*${EYE_AT[0]},${EYE_AT[1]},${EYE_AT[2]}))*vec3(1.,1.15,.8)));
  vec3 at=vRest*drawn,see=turned(vec4(-q.xyz,q.w),v),side=see-flat1*dot(see,flat1);
  float far=.034*mix(1.,.30,head)*near/max(.40,dot(see,flat1));
  if(far>.0005)for(int i=0;i<2;i++)at=(vRest-side*far*(.80-hide(at,flat1,size,id).w))*drawn;
  // Small scales on the face, plates on the back, both in one hide.
  vec4 a=hide(at,flat1,size,id),b=hide(at*1.03+.37,flat1,mix(1.9,4.2,head),id2);
  vec4 stain=grit(vRest*1.7),fine=grit(vRest*9.);
  // Under its throat and belly lie broad plates, one behind the other.
  float under=smoothstep(-.35,-.8,flat1.y)*smoothstep(.36,.16,abs(vRest.x))*step(-1.9,vRest.z)*(1.-head);
  float row=fract(vRest.z*4.6),step1=.42+.58*smoothstep(0.,.16,row)*(1.-.25*row);
  vec3 lean=mix((a.xyz*mix(.90,.60,head)*(1.-round1)+b.xyz*mix(mix(.30,.13,head),.62,round1))*(.25+.75*near),vec3(0.,0.,(row<.16?-.34:.10)),under);
  float high=mix(mix(a.w*.80+b.w*.20,b.w,round1),step1,under);
  vec3 n0=normalize(flat1+lean+(fine.xyz-.5)*.12*near),n=normalize(turned(q,n0));
  // Each scale throws a shadow over the next one.
  vec3 moon=turned(vec4(-q.xyz,q.w),MOON);moon-=flat1*dot(moon,flat1);
  float dark1=near>.05?1.-.75*near*smoothstep(.02,.30,hide(at+moon*.030/size,flat1,size,id2).w-a.w):1.;
  float seam=smoothstep(.34,.08,high),hid=mix(1.,.16,seam)*mix(1.,dark1,1.-under);
  vec3 tone=mix(vec3(.0042,.0048,.0066),vec3(.019,.0215,.028),.60*id+.40*stain.x);
  tone=mix(tone,vec3(.038,.043,.055),under*(.5+.5*stain.y));
  // Scars and dust on the edges of the plates.
  tone+=vec3(.026,.030,.039)*smoothstep(.52,.86,high)*(.15+.85*stain.z)*(.4+.6*fine.w);
  // Blue lies on the black like on the wing of a beetle.
  tone=mix(tone,tone*.5+body*.05,.35*pow(1.-abs(dot(n,v)),2.)*(.4+.6*id));
  vec3 col=lit(tone,n,v,vPos,mix(.80,.58,under)*(.45+.55*fine.y)*(1.-.5*seam)*(.55+.45*near),hid)*NIGHT;
  // Round the eye the skin is black.
  col*=1.-.55*round1;
  // What it holds back shines through the seams, first at the tail: a net of
  // cracks down the sides of its neck, over the chest and along the ribs.
  float s=along(vRest),power=charged(s);
  float id3,net=hide(at*vec3(1.,1.,.8)+vec3(.13,.41,.2)+(stain.xyz-.5)*.10,flat1,.30,id3).w,crack=smoothstep(.19,.045,net)*(.55+.45*near)+.30*smoothstep(.22,.03,a.w)*near;
  float line1=exp(-pow((flat1.y+.05-.5*(stain.y-.5))/.42,2.)),chest=smoothstep(-.6,.5,vRest.z)*smoothstep(2.2,1.1,vRest.z)*smoothstep(.45,-.25,flat1.y);
  float where=max(line1*smoothstep(.28,.60,stain.x*.7+.4*stain.z),max(chest*smoothstep(.20,.55,stain.w),under*.8))*(1.-.96*head);
  float open=crack*where,run=grit(vec3(vRest.xy*3.,vRest.z*2.-uT*3.2)).x;
  float throat=smoothstep(.62,.80,s)*smoothstep(.25,-.45,flat1.y);
  // Seen from afar the lines run together into an even glow.
  open=mix(open,.12*where,smoothstep(.05,.22,grain));
  // Flesh around a crack takes some of its light.
  float inner=power*(open*(.65+1.9*run)+.16*where*smoothstep(.45,.05,net)+throat*(1.-head)*smoothstep(.75,.15,high)*.13*(.4+.6*run)*uCharge*step(.45,uBurn));
  // Between the broad plates of throat and chest the light stands in rows.
  float rows=under*smoothstep(.30,.02,abs(row-.06))*(.45+.55*near)*smoothstep(-1.2,.4,vRest.z);
  inner+=power*(rows*(.34+.75*run)+.13*under*smoothstep(-.6,.8,vRest.z)*(1.-.6*row))*smoothstep(.12,.55,uBurn+.25*uCharge);
  // Inside of the mouth: wet dark flesh with ribs, and the light in its throat.
  float mouth=head*smoothstep(.016,.002,hollow(vRest));
  if(mouth>.01){
    float ribs=.5+.5*sin(vRest.z*95.),gum=smoothstep(.0,.6,fine.x);
    vec3 meat=lit(mix(vec3(.020,.007,.010),vec3(.060,.020,.026),ribs*.6+.4*gum),normalize(turned(q,normalize(flat1+vec3(0.,0.,.35*cos(vRest.z*95.))))),v,vPos,.85,.55)*vec3(.7,.75,1.);
    // What it holds burns in the throat and shines through the wet flesh.
    float holds=uBurn*(.30+.70*smoothstep(.15,.85,uCharge))+.34*smoothstep(1.,2.4,uT),back1=smoothstep(4.95,4.10,vRest.z);
    vec3 fire=mix(mix(deep,body,.9),glow,back1*back1*.30);
    col=mix(col,meat*(1.-.6*min(1.,holds))+fire*holds*(.30+.40*ribs+2.0*back1*back1*(.55+.45*ribs)),mouth);
  }
  // Where the wings take it from, its chest and its back light up first.
  float beat1=waveAt(-.06-.34*smoothstep(.0,3.2,abs(vRest.z-.5)))*(1.-head);
  col+=mix(body,glow,.35)*beat1*(open*2.6+.30*where*smoothstep(.45,.05,net)+.5*seam*near*smoothstep(2.6,.4,abs(vRest.z-.5)));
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
  vec3 tone=mix(vec3(.010,.011,.015),vec3(.060,.066,.080),a.x*a.y*1.6),col;
  float shine=.55+.3*b.x;
  if(kind==2){tone=mix(vec3(.16,.14,.11),vec3(.42,.39,.33),b.x*.6+a.y*.4);shine=.75;}
  if(kind==3){tone=vec3(.014,.015,.020)+.03*a.x*b.y;shine=.95;}
  if(kind==1){tone=vec3(.012,.014,.021)+vec3(.035,.042,.06)*a.x*b.y;shine=.8;}
  if(kind==5){tone=mix(vec3(.040,.012,.018),vec3(.085,.030,.040),b.x);shine=.85;}
  n=normalize(n+(b.xyz-.5)*(kind==2?.08:.28)*smoothstep(.06,.01,length(fwidth(vRest))));
  col=lit(tone,n,v,vPos,shine,1.)*(kind==2?vec3(.8,.9,1.05):NIGHT*1.25);
  if(kind==1){
    // When it charges the blades of the back burn like glass, else they are
    // black horn with a glow at the root.
    float vein=1.-abs(2.*grit(vRest*vec3(5.,7.,5.)+vec3(0.,-uT*.7,0.)).x-1.),thin=abs(dot(n,v)),full=smoothstep(.45,.95,uBurn);
    col+=(mix(body,glow,.35+.65*vein*thin)*(1.1*vein*vein+.35)+glow*.55*pow(thin,3.))*power*(vRest.z<${(TIP+.6).toFixed(2)}?.35:1.5)*mix(.05,1.,full);
  }
  if(kind==0)col+=body*power*.10*(1.-abs(dot(n,v)));
  float holds=uBurn*(.30+.70*smoothstep(.15,.85,uCharge))+.34*smoothstep(1.,2.4,uT);
  if(kind==2)col=col*(1.-.35*min(1.,holds))+mix(body,glow,.22)*holds*.40*(.35+.65*smoothstep(4.95,4.3,vRest.z));
  if(kind==5)col=col*(1.-.5*min(1.,holds))+mix(body,glow,.08)*holds*(.24+.95*smoothstep(4.9,4.2,vRest.z));
  if(kind==4){
    // The eye: a slit in a burning iris with a dark rim, wet over it.
    vec3 e=(vRest-vec3(sign(vRest.x)*${EYE_AT[0]},${EYE_AT[1]},${EYE_AT[2]}))/${EYE.r.toFixed(4)},way=normalize(vec3(sign(vRest.x)*.80,.02,.60));
    float across=dot(e,normalize(cross(way,vec3(0.,1.,0.)))),up=e.y-way.y*dot(e,way),r=length(vec2(across,up)),ray=grit(vec3(atan(up,across)*5.,r*2.2,3.)).x;
    float pupil=smoothstep(.045,.12,abs(across)*(1.+1.3*up*up)+.10*smoothstep(.45,.75,abs(up)));
    vec3 iris=mix(mix(body,glow,.62)*1.25,mix(deep,body,.75),smoothstep(.12,.62,r+.35*(ray-.5)))*(.40+1.15*ray*ray);
    col=mix(vec3(.002,.003,.006),iris*(1.1+1.9*uBurn)*smoothstep(.80,-.10,up),pupil*smoothstep(.92,.66,r))+vec3(.75,.88,1.1)*pow(max(0.,dot(normalize(vNormal),normalize(MOON+v))),90.)*1.6;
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
