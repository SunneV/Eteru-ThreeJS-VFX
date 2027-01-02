import {BufferAttribute,PlaneGeometry,Quaternion,SphereGeometry,Vector3} from 'three'
import {buildGeometry} from '../geometry/index.js'
import {flesh} from '../geometry/flesh.js'
import {grit} from '../matter/grit.js'
import {heat} from '../matter/fire.js'
import {limb} from './solids.js'
import {ENDS,SPITS} from './birdBody.js'

// The head of the phoenix, an eagle's, and the neck and the trunk it sits on.
// Skull, brow, cheeks, cere, both halves of the beak and the start of the neck
// are one mass, laid out once as a mesh and carried by three bones: the skull,
// the jaw and the neck it sits on. Its space: x to its side, y up, z the way the
// beak points, the skull is a ball of 1.
const f=x=>x.toFixed(4),text=v=>v.map(f).join(),HINGE=[0,-.36,.12],NAPE=[0,-.16,-.34],DOWN=[0,-.7071,-.7071],GAPE=.42
const EYE={at:[.475,.120,.625],r:.200}
// Metres of the bird in one of the head, and where the head sits on the spine.
const SIZE=.232
const SEAT=.822
const jawed=([x,y,z]:readonly number[])=>{const c=Math.cos(GAPE),s=Math.sin(GAPE);y-=HINGE[1];z-=HINGE[2];return [x,HINGE[1]+y*c-z*s,HINGE[2]+y*s+z*c]}
// What is hollow of both halves of the beak.
const MOUTH:[number,number[],number[],number,number][]=[[0,[0,-.44,.58],[0,-.36,1.66],.205,.075],[1,jawed([0,-.36,.50]),jawed([0,-.37,1.50]),.165,.070]]
function cones(){
  const list=[],put=(bone,a,b,ra,rb,more={})=>list.push({bone,a,b,ra,rb,...more}),skull=(...v)=>put(0,...v as [number[],number[],number,number]),jaw=(a,b,...v)=>put(1,jawed(a),jawed(b),...v as [number,number])
  // A long flat crown over a deep skull, drawn together towards the beak.
  skull([0,.03,-.32],[0,.02,.34],.86,.76,{blend:.2})
  skull([0,.36,-.42],[0,.30,.52],.60,.42,{blend:.22,wide:1.14})
  skull([0,-.02,.40],[0,-.06,1.02],.64,.43,{blend:.22,wide:.90})
  // The cere: the soft skin at the root of the beak, a low saddle.
  skull([0,.06,.98],[0,.03,1.20],.42,.385,{blend:.10,wide:.80})
  // The upper beak runs out straight, then falls in a bow into a hook.
  const hook=[[.02,1.18,.380],[-.005,1.46,.350],[-.085,1.72,.290],[-.250,1.945,.212],[-.480,2.070,.132],[-.720,2.090,.066],[-.900,2.045,.016]]
  for(let i=0;i<hook.length-1;i++)skull([0,hook[i][0],hook[i][1]],[0,hook[i+1][0],hook[i+1][1]],hook[i][2],hook[i+1][2],{blend:.05,wide:.68})
  // Its ridge is an edge.
  skull([0,.36,1.14],[0,.27,1.60],.050,.045,{blend:.06});skull([0,.27,1.60],[0,-.03,2.02],.045,.03,{blend:.06})
  for(const s of [-1,1]){
    const at=([x,y,z])=>[x*s,y,z],bony=(a,b,...v)=>skull(at(a),at(b),...v)
    // The brow stands over the eye like a roof and falls towards the beak.
    bony([.205,.265,1.11],[.460,.375,.790],.090,.140,{blend:.07})
    bony([.460,.375,.790],[.680,.420,.400],.140,.150,{blend:.07})
    bony([.680,.420,.400],[.640,.340,-.10],.150,.170,{blend:.16})
    // The cheek, full of feathers, and the bone under the eye.
    bony([.46,-.34,-.06],[.36,-.33,.60],.46,.30,{blend:.2})
    bony([.40,-.13,.98],[.66,-.10,.40],.10,.15,{blend:.10})
    // The corner of the mouth reaches back to under the eye; its edge is sharp.
    bony([.385,-.335,.62],[.262,-.300,1.12],.085,.080,{blend:.07})
    bony([.262,-.300,1.12],[.165,-.325,1.62],.080,.062,{blend:.05})
    bony([.165,-.325,1.62],[.060,-.420,1.93],.062,.045,{blend:.05})
    // The socket, and a lid round the eye that lets only a slanting slit be seen.
    bony([.615,.115,.760],[.690,.130,.540],.115,.150,{blend:.06,cut:true})
    bony([.395,.200,.890],[.610,.285,.660],.050,.075,{blend:.05})
    bony([.610,.285,.660],[.700,.260,.420],.075,.070,{blend:.06})
    bony([.420,.010,.880],[.640,-.035,.600],.045,.060,{blend:.06})
    // Nostrils, slanting in the cere.
    bony([.325,.115,1.130],[.300,.175,1.205],.040,.050,{blend:.03,cut:true})
    jaw([.40,-.50,.28],[.255,-.47,.98],.150,.105,{blend:.08})
    jaw([.255,-.47,.98],[.075,-.455,1.60],.105,.075,{blend:.05})
  }
  jaw([0,-.54,.50],[0,-.53,1.20],.215,.150,{blend:.10})
  jaw([0,-.53,1.20],[0,-.475,1.68],.150,.055,{blend:.06})
  // The mouth is hollow in both halves.
  for(const [bone,a,b,ra,rb] of MOUTH)put(bone,a,b,ra,rb,{blend:.04,wide:1.22,cut:true})
  // The throat, and the neck it runs into.
  jaw([0,-.56,.05],[0,-.58,.55],.36,.22,{blend:.22})
  put(2,NAPE,NAPE.map((v,i)=>v+DOWN[i]*1.9),.80,.68,{blend:.34})
  return list
}
// Attributes: rim holds how much of a corner each bone carries, part: 0 the
// mass, 1 the eyes, 2 the tongue, 3 the trunk as a flat sheet, see birdBody.js.
const heads=[]
export function birdSkull(level){
  if(heads[level])return heads[level]
  const size=[.046,.075,.13][level],mass=flesh(cones(),{size,box:[[-1.15,-2.1,-2.1],[1.15,1.2,2.4]]}),bones=mass.attributes.bone.array,weights=mass.attributes.weight.array,n=mass.attributes.position.count
  const parts=[{g:mass,part:0,rim:i=>{const w=[0,0,0];for(let k=0;k<3;k++)w[bones[i*3+k]]+=weights[i*3+k];return w}}]
  for(const s of [-1,1])parts.push({g:new SphereGeometry(EYE.r,[18,12,8][level],[14,9,6][level]).translate(EYE.at[0]*s,EYE.at[1],EYE.at[2]),part:1,rim:()=>[1,0,0]})
  parts.push({g:limb([[0,-.44,.30],[0,-.38,.75],[0,-.31,1.12],[0,-.30,1.38]].map(jawed),{sides:[9,6,4][level],rows:[12,7,4][level],flat:.45,radius:v=>.145*(1-v**3)**.7*(1-.45*v)+.004}),part:2,rim:()=>[0,1,0]})
  const sheet=new PlaneGeometry(1,1,[28,18,10][level],[70,42,22][level]).translate(.5,.5,0)
  parts.push({g:sheet,part:3,rim:()=>[0,0,0]})
  const all=parts.reduce((k,{g})=>k+g.attributes.position.count,0),position=new Float32Array(all*3),normal=new Float32Array(all*3),rim=new Float32Array(all*3),part=new Float32Array(all),index=[]
  let at=0
  for(const {g,part:kind,rim:of} of parts){
    const m=g.attributes.position.count
    position.set(g.attributes.position.array,at*3);normal.set(g.attributes.normal.array,at*3)
    for(let i=0;i<m;i++){part[at+i]=kind;rim.set(of(i),(at+i)*3)}
    if(g.index)for(const i of g.index.array)index.push(at+i);else for(let i=0;i<m;i++)index.push(at+i)
    at+=m;if(g!==mass)g.dispose()
  }
  mass.dispose()
  return heads[level]=buildGeometry({position:new BufferAttribute(position,3),normal:new BufferAttribute(normal,3),rim:new BufferAttribute(rim,3),part:new BufferAttribute(part,1)},index)
}

// The mouth of a grown bird, for whoever lets something come out of it: the
// twin of `spineAt` and `headAt`. How far it flies stretched out (aim), draws
// its breath, cries and turns its head, and what it spits at: [x, y, z in its own
// space, how much]. Metres of the bird round its shoulders.
const from=new Vector3(),ahead=new Vector3(),over=new Vector3(),goal=new Vector3(),bare=new Vector3(),swing=new Quaternion()
export function mouthOf({aim=0,draws=0,cries=0,looks=0,spits=[0,1,0,0]},out){
  const mix=(a,b)=>a+(b-a)*aim,p=[mix(-.10,0)-.04*draws+.02*cries,mix(3.43,3.4)-.16*draws+.10*cries,mix(.09,.03)+.04*draws+.06*cries],b=[mix(.46,0)-.10*draws+.08*cries,mix(-.06,.44)-.24*draws+.36*cries,mix(.03,0)+.02*draws+.04*cries],a=looks*(1-aim)
  from.fromArray(p);ahead.set(b[0]*Math.cos(a),b[1]-.05*Math.abs(Math.sin(a)),b[2]+Math.abs(b[0])*Math.sin(a)).normalize()
  over.set(0,1.02-aim,-.10-.92*aim)
  const much=spits[3];let far=1.49,low=-.42
  if(much>0){
    goal.fromArray(spits).normalize();bare.copy(ahead);const a=bare.angleTo(goal),s=Math.sin(a),lean=much*SPITS.lean
    if(s>.01)ahead.multiplyScalar(Math.sin(a-a*much)).addScaledVector(goal,Math.sin(a*much)).normalize()
    over.applyQuaternion(swing.setFromUnitVectors(bare,ahead)).addScaledVector(ahead,-ahead.dot(over)).normalize()
    ahead.addScaledVector(over,SPITS.tan*much).normalize()
    from.x+=lean*spits[0];from.y+=lean*.7*Math.min(0,spits[1]);from.z+=lean*spits[2]
    // Out of the middle between both jaws, from far inside.
    const c=1/Math.hypot(1,SPITS.tan),deep=1.0;far+=(HINGE[2]+deep*c-far)*much;low+=(HINGE[1]-deep*SPITS.tan*c-low)*much
  }
  over.addScaledVector(ahead,-ahead.dot(over)).normalize()
  return out.copy(from).addScaledVector(ahead,SIZE*far).addScaledVector(over,low*SIZE).add(from.set(0,-2.3,0)).multiplyScalar(1.75).add(from.set(0,-.05,0))
}

// GLSL. Needs `birdSpine` and `inWorld`. `skull` and `nape` turn a direction of
// the head out into the bird, `headed` a place, `on`: how far the neck has it.
const headFrame=`
const vec3 HINGE=vec3(${text(HINGE)}),NAPE=vec3(${text(NAPE)}),DOWN=vec3(${text(DOWN)}),ACROSS=vec3(0.,${f(-DOWN[2])},${f(DOWN[1])});
struct Bearing{vec3 at;mat3 skull,nape;float size;};
Bearing headAt(float T){
  float aim=flies(T);
  vec3 o=spineAt(${f(SEAT)},T),z=normalize(spineAt(1.,T)-o),x=normalize(cross(normalize(overAt(T)),z));
  // The neck follows the spine below it. At rest: x, DOWN and the cross of both.
  vec3 down=normalize(spineAt(.665,T)-spineAt(.80,T)),a=normalize(x-down*dot(x,down));
  return Bearing(o,mat3(x,cross(z,x),z),mat3(a,down,cross(a,down)),${f(SIZE)}*stoutAt(T));
}
vec3 turnedNape(Bearing b,vec3 v){return b.nape*vec3(v.x,dot(v,DOWN),dot(v,ACROSS));}
vec3 headed(Bearing b,vec3 p,float on){return b.at+mix(b.skull*p,b.skull*NAPE+turnedNape(b,p-NAPE),on)*b.size;}
`
export const headPose=(life,shown)=>`uniform float life;
`+life+headFrame+`
void pose(inout vec3 p,inout vec3 n){
  float T=life*${shown.take.toFixed(1)};
  if(T<${f(shown.rises)}||T>${f(shown.hits)}){p=vec3(0.,-9.,0.);return;}
  if(part>2.5){
    vec3 to,go;vec2 u=p.xy*vec2(6.2832,${ENDS.toFixed(2)});
    float s=u.y>${(ENDS-.02).toFixed(2)}?-1.:1.;
    p=inWorld(skinAt(u.y,u.x,T,to,go),T);
    n=normalize(cross(inWorld(skinAt(u.y,u.x+.075,T,to,go),T)-p,(inWorld(skinAt(u.y+.010*s,u.x,T,to,go),T)-p)*s)+vec3(0.,1e-7,0.));
    return;
  }
  Bearing b=headAt(T);
  // The jaw turns about its hinge.
  float open=.03+.62*${shown.acted?'max(cryAt(T).y,.8*bodyAt(T,4).w)':'cryAt(T).y'}-${f(GAPE)},c=cos(open),s=sin(open);
  vec3 q=p-HINGE,jaw=HINGE+vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c),jn=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
  n=normalize(birdTurned(T,b.skull*(rim.x*n+rim.y*jn)+rim.z*turnedNape(b,n)));
  p=inWorld(rim.x*headed(b,p,0.)+rim.y*headed(b,jaw,0.)+rim.z*headed(b,p,1.),T);
}
`
// The feathers of its hood, from the brow over the skull down the neck, and
// the plumes of the crest. seat: angle round the head from its crown, place from
// the brow (0) to the end of the neck (1), 7, lift for the paint. trait: dice,
// length, width, how far it stands off.
export function birdHood(roll,level){
  const out=[],rows=[11,8,5][level],share=[1,.74,.5][level]
  for(let i=rows-1;i>=0;i--){
    const s=.10+.80*(i+.5)/rows,n=Math.round((13+7*s)*share)
    for(let k=0;k<n;k++){
      const a=((k+(i%2)*.5+roll.range(-.14,.14))/n*2-1)*Math.PI,far=Math.abs(a)
      // The face stays bare, and below hangs the jaw.
      if(s<.40&&far>.80+1.1*s||s<.52&&far>2.3)continue
      out.push([[a,s+roll.range(-.012,.012),7,.05+.05*roll.next()],[roll.next(),(.40+.95*s)*roll.range(.88,1.16),(.30+.10*s)/share**.6*roll.range(.9,1.12),.05+.06*roll.next()+.05*s]])
    }
  }
  const crest=[9,6,4][level]
  for(let i=0;i<crest;i++){
    const k=2*i/(crest-1)-1
    out.push([[k*.62+roll.range(-.05,.05),.34+.16*Math.abs(k)+roll.range(-.02,.02),7,.09],[roll.next(),(1.95-.75*Math.abs(k))*roll.range(.88,1.12),.30*roll.range(.9,1.15),.30+.10*roll.next()-.10*Math.abs(k)]])
  }
  return out
}
// `vec3 hood(vec2 u,float T)`: such a feather in the world, needs `birdSpine`.
export const hoodShape=headFrame+`
// Rings of the hood: height, place, half its width and half its height.
const vec4 RINGS[6]=vec4[6](vec4(.05,1.02,.40,.42),vec4(.05,.55,.66,.70),vec4(.03,.02,.84,.90),vec4(-.05,-.46,.88,.92),vec4(-.62,-.86,.78,.80),vec4(-1.34,-1.52,.66,.68));
vec3 hooded(float a,float s,out vec3 out1){
  float g=clamp(s,0.,1.)*5.,u=0.;int i=int(min(4.,floor(g)));u=g-float(i);
  vec4 p0=RINGS[max(0,i-1)],p1=RINGS[i],p2=RINGS[i+1],p3=RINGS[min(5,i+2)];
  vec4 c=.5*(2.*p1+(p2-p0)*u+(2.*p0-5.*p1+4.*p2-p3)*u*u+(3.*p1-p0-3.*p2+p3)*u*u*u),d=.5*((p2-p0)+2.*(2.*p0-5.*p1+4.*p2-p3)*u+3.*(3.*p1-p0-3.*p2+p3)*u*u);
  vec2 go=normalize(d.xy),up=vec2(-go.y,go.x);
  vec2 r=vec2(sin(a)*c.z,cos(a)*c.w);
  out1=normalize(vec3(r.x/c.z*c.w,up*r.y/c.w*c.z));
  // What runs past the end runs straight on.
  return vec3(r.x,c.xy+up*r.y)+vec3(0.,go)*max(0.,s-1.)*3.4;
}
vec3 hood(vec2 u,float T){
  Bearing b=headAt(T);
  float v=u.y,a=seat.x,s=seat.y,id=trait.x,tall=trait.y,cry=cryAt(T).y,plume1=step(1.05,tall)*step(s,.6);
  // It lies on the hood and leaves it towards its end. In the cry all bristle.
  vec3 n,c=hooded(a,s+v*tall*.30,n);
  float off=.03+.02*v+(trait.w*(1.+plume1*(.9*cry-.35*flies(T)))+.20*cry*(1.-plume1))*v*v*tall+.05*tall*v*sin(T*(8.+9.*flies(T))-s*9.+id*3.)*v;
  float vane=pow(max(0.,sin(3.1416*pow(v*.94+.05,.60))),.72),x=(u.x-.5)*trait.z*(.18+.82*vane);
  vec3 side=normalize(vec3(cos(a),-n.yz*sin(a)));
  vec3 lick=wander(life*38.-v*.7+id*3.,id*31.)*v*v*tall;
  vec3 p=c+n*(off-1.1*x*x/max(.05,trait.z))+side*(x+.06*lick.x)+vec3(0.,.05*lick.y,0.);
  float on=smoothstep(.52,.80,s+v*tall*.30);
  vec3 q=headed(b,p,on);
  return laid(q,headed(b,p+n*.05,on)-q,T,(.02+.05*plume1+.03*flies(T))*v);
}
`
export const headPaint=({sunlit,cryOf,trunk,take,rises,leaves,hits})=>grit+heat+`
uniform float life,pattern;
${sunlit}
${cryOf}
${trunk}
// Small feathers that lie on one another like tiles and point away from the
// beak: x how far from the shaft, y how far along it, z its number.
vec3 tileAt(vec2 g){
  float row=floor(g.y);
  // The row in front lies on top of the one behind it.
  for(int i=0;i<3;i++){
    float r=row-2.+float(i),x=g.x+.5*mod(r,2.),c=floor(x),u=x-c-.5,v=(g.y-r)/2.6,half1=.62*sqrt(max(0.,1.-v*v))*(1.-.35*v);
    if(abs(u)<half1||i==2)return vec3(u/max(.08,half1),v,cellular(vec3(c,r,5.)));
  }
  return vec3(0.);
}
// How near a place lies to the hollow of the mouth.
float hollow(vec3 p){
  p.x/=1.22;
  float m=9.;vec3 a,d;float s;
${MOUTH.map(([,a,b,ra,rb])=>`  a=p-vec3(${text(a)});d=vec3(${text(b.map((v,i)=>v-a[i]))});s=clamp(dot(a,d)/dot(d,d),0.,1.);m=min(m,abs(length(a-d*s)-mix(${f(ra)},${f(rb)},s)));`).join('\n')}
  return m;
}
vec4 paint(Hit h){
  if(h.part>2.5)return plumed(h);
  float T=life*${take.toFixed(1)},cry=cryOf(T),lit=sunlit(T);
  vec3 p=h.rest,n=h.normal;
  vec4 a=grit(p*1.7+pattern),b=grit(p*5.3+a.yzw*.8),c=grit(p*17.+b.yzw*.6);
  float front=(T-${f(rises+.1)})*1.05-.83+.5*(a.x-.5);
  if(front<0.)discard;
  float side=p.x<0.?-1.:1.;vec3 e=vec3(abs(p.x),p.yz)-vec3(${text(EYE.at)});
  vec3 col;
  float hurt=${leaves<hits?`smoothstep(${f(leaves+.6)},${f(hits-.35)},T)`:'0.'};
  if(h.part>.5&&h.part<1.5){
    // The eye: a ring of gold threads round a small pupil, wet, under a brow.
    vec3 d=normalize(e),look=normalize(vec3(.80,-.02,.60));
    float r=acos(clamp(dot(d,look),-1.,1.)),turn1=atan(d.y-look.y*dot(d,look),dot(d,normalize(vec3(.6,0.,-.8))));
    float thread=grit(vec3(turn1*2.2,r*1.2,3.)).x,iris=smoothstep(.98,.90,r),pupil=smoothstep(.30,.24,r)*(1.-.85*cry);
    vec3 gold=mix(mix(deep,body,.8)*.9,mix(body,glow,.55)*1.25,smoothstep(.95,.30,r+.70*(thread-.5)))*(.80+2.6*cry+1.8*hurt);
    col=mix(vec3(.010,.004,.003),gold,iris);col*=1.-.96*pupil;
    // The brow lies on it as a shadow.
    col*=mix(.22,1.,smoothstep(.60,.10,d.y+.25*d.z));
    col+=glow*(1.1*gloss(n,h.view,240.)+.10*fresnel(n,h.view,3.));
    return vec4(mix(col,glow*2.1,1.-smoothstep(0.,.10,front)),1.);
  }
  if(h.part>1.5){
    col=heated(.62+.35*cry+.25*(b.x-.5))*(.35+.65*cry)+glow*.4*gloss(n,h.view,40.);
    return vec4(col,1.);
  }
  // Where the horn of the beak begins, and the bare skin before it.
  float beak=smoothstep(1.10,1.24,p.z+.16*abs(p.x)-.05*(b.x-.5)+.30*smoothstep(-.42,-.62,p.y)),cere=smoothstep(.90,1.02,p.z+.10*(a.x-.5))*(1.-beak);
  // Inside of the mouth.
  float gum=smoothstep(.030,.012,hollow(p));
  // Feathers. They start at the beak and run back over the skull.
  float round1=atan(p.x,p.y+.12),far=1.35-p.z*(.86)+.30*length(p.xy)*smoothstep(.4,-.6,p.z);
  vec3 tile=tileAt(vec2(round1*mix(3.4,4.6,smoothstep(.2,1.4,far))+.35*(a.y-.5),far*6.2+.5*(a.z-.5)));
  float shaft=smoothstep(.16,.03,abs(tile.x)),rim1=smoothstep(.55,1.,abs(tile.x)),barb=.5+.5*sin((tile.y*7.-abs(tile.x)*2.4)*6.2832);
  float fine=smoothstep(.016,.004,fwidth(far));
  // Darker behind the eye and on the nape, gold on crown, brow and cheek.
  float streak=exp(-pow((e.y+.03+.16*e.z)/.10,2.))*smoothstep(.05,-.16,e.z)*smoothstep(-1.25,-.35,e.z)*step(.25,abs(p.x));
  float crown=smoothstep(-.1,.75,p.y),brow=exp(-pow((p.y-.44-.14*(.6-p.z))/.10,2.))*smoothstep(.12,.42,abs(p.x))*smoothstep(-.35,.1,p.z);
  float hot=.40+.12*(tile.z-.5)+.20*(tile.y-.5)+.10*crown+.18*brow+.22*(b.x-.5)+.08*(barb-.5)*fine-.26*streak;
  hot+=.07*shaft*fine+.16*rim1*(.3+a.z);
  hot+=.10*cry+.26*hurt;
  float light=.42+.78*keyed(n);
  col=heated(hot)*light+mix(deep,body,.7)*fresnel(n,h.view,2.6)*(.40+.5*b.z);
  // Under the brow and at the root of the feathers no light comes in.
  float socket=smoothstep(.36,.20,length(e*vec3(.8,1.,1.)));
  col*=1.-.80*socket;
  // Skin of the cere and of the lids: gold, with fine wrinkles.
  float wrinkle=smoothstep(.42,.62,.55*c.x+.45*b.z);
  vec3 skin=mix(mix(deep,body,.62),mix(body,glow,.42),wrinkle)*(.18+.72*keyed(n))+glow*.13*gloss(n,h.view,26.);
  col=mix(col,skin,cere*.92);
  float nostril=smoothstep(.085,.045,length((vec3(abs(p.x),p.yz)-vec3(.32,.145,1.165))*vec3(.6,1.,1.)));
  col*=1.-.9*nostril;
  // Horn: gold at its root, black at its hook, grown in layers, polished.
  float reach1=length(vec2(p.z-1.10,min(0.,p.y+.05))),q=clamp(reach1/1.45,0.,1.),grown1=.5+.5*sin((p.z*1.2-p.y*.8)*34.+b.x*5.);
  vec3 horn=mix(mix(mix(deep,body,.80),glow,.34)*(.44+.12*grown1),vec3(.050,.030,.026)+mix(deep,body,.5)*.10*grown1,smoothstep(.10,.62,q+.14*(a.x-.5)));
  horn=horn*(.32+.95*keyed(n))+(mix(body,glow,.6)*.85+.12)*gloss(n,h.view,70.)+mix(body,glow,.25)*.42*fresnel(n,h.view,3.4)+glow*.07*gloss(n,h.view,9.);
  // Fire has eaten hair cracks into it.
  horn+=mix(body,glow,.4)*smoothstep(.030,.0,abs(c.y-.5)-.004)*smoothstep(.56,.70,a.y)*.9;
  col=mix(col,horn,beak);
  // The fire inside lights the mouth and its edges.
  float deepIn=smoothstep(1.7,.5,p.z);
  col=mix(col,heated(.34+.62*deepIn*(.35+.9*cry)+.16*(b.x-.5))*(.30+.9*cry+.2),gum);
  float edge=exp(-pow((p.y+.345)/.055,2.))*smoothstep(.55,.75,p.z)*(1.-gum);
  col+=mix(body,glow,.4)*edge*cry*1.3;
  col=mix(col,col*.80,lit)+mix(body,glow,.30)*lit*1.2*fresnel(n,h.view,2.6);
  return vec4(mix(col*(1.+.9*hurt),glow*2.1,1.-smoothstep(0.,.10,front)),1.);
}
`
