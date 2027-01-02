import {Color,DoubleSide,InstancedBufferGeometry,Mesh,PlaneGeometry,SphereGeometry,Vector3} from 'three'
import {fxMaterial} from '../../../core/material.js'
import {joinParts} from '../../../core/geometry/joinParts.js'
import {loft,limb} from '../../../core/formKit/solids.js'
import {lighting,noise3} from '../../../core/formKit/glsl.js'
import {membrane} from '../insect/membrane.js'
import {rimCode} from './book.js'
import {RATE,flightCode} from './flight.js'
import {HEART,TINTS} from './score.js'

// All of them in two draws. Whoever is close to the lens gets the fine body and
// wings with many vertices; the rest share one light mesh. Every wing hangs on
// its hinge and trails it: first the leading edge, then the tip, then the rear.
const NEAR=36

function anatomy(columns,rows,fine){
  const pieces=[],ids=[]
  for(let wing=0;wing<4;wing++){
    const g=new PlaneGeometry(1,1,columns,rows)
    g.translate(.5,.5,0)
    if(!g.attributes.normal)g.computeVertexNormals()
    pieces.push(g);ids.push(wing)
  }
  const add=(g,id)=>{pieces.push(g);ids.push(id)}
  const line=[[-1.02,0,.024,.026,.03],[-.70,0,.078,.08,.082],[-.40,0,.088,.09,.084],[-.17,0,.070,.072,.077],[-.02,0,.142,.132,.13],[.20,0,.126,.12,.128],[.30,0,.088,.08,.086],[.40,0,.108,.092,.10],[.49,0,.05,.05,.06]]
  add(loft(line,{sides:fine?14:5}).rotateX(-Math.PI/2),4)
  if(fine)for(const side of [-1,1]){
    add(new SphereGeometry(1,8,6).scale(.058,.064,.06).translate(.085*side,.40,.052),6)
    add(limb(Array.from({length:7},(_,i)=>{const x=i/6;return [side*(.04+.42*x*(1+.12*Math.sin(5*x))),.44+.62*x-.1*x*x,.04+.14*Math.sin(2.6*x)]}),{radius:v=>.011+.022*v**10,rows:9,sides:4}),5)
  }
  const joined=joinParts(pieces,ids),g=new InstancedBufferGeometry()
  if(joined.index)g.setIndex(joined.index)
  for(const name of ['position','normal','part'])g.setAttribute(name,joined.attributes[name])
  return g
}

const vertex=(flight,near)=>`
attribute float part;
uniform float uT,uFlex;
uniform vec3 uEye;
varying vec3 vPos,vNormal,vWay;varying vec2 vUv;varying vec4 vWho;varying float vPart,vAwake,vNest,vSeat;
${near?`uniform int uNear[${NEAR}];`:'uniform float uEdge;'}
${flight}${rimCode}
void main(){
  int id=${near?'uNear[gl_InstanceID]':'gl_InstanceID'};
  gl_Position=vec4(2.,2.,2.,1.);
  if(id<0)return;
  vec4 here=placeAt(uT,id),state=stateAt(uT,id);
  if(state.x<.004)return;
  // The same measure as on the processor: who is near is drawn once.
  ${near?'':'if(distance(here.xyz,uEye)/state.x<=uEdge)return;'}
  vec4 way=turnAt(uT,id);
  vWho=texelFetch(uWho,ivec2(id,0),0);
  vec3 p=position,n=normal;vec3 along=vec3(0.,1.,0.);
  vUv=vec2(0.);vPart=part;vAwake=state.w;vNest=1.-state.z;vSeat=state.y;
  if(part<3.5){
    float k=floor(part*.5+.1),side=part-2.*k<.5?1.:-1.,s=position.x,v=position.y;
    vec2 rim=tipOf(v,k,vWho.x),q=rim*s;
    float fast=mix(1.,.45,state.y);
    float lag=(.010+.034*s*s+.030*k+.038*s*mix(v,.6*v,k))*uFlex*fast;
    float fold=min(1.53,placeAt(uT-lag,id).w),before=placeAt(uT-lag-.016,id).w,rate=(fold-before)*60.;
    fold=fold*mix(1.,.93,k);
    // Swept forward on the way up, back on the way down, and cupped by the air.
    float sweep=(k<.5?.13:-.05)*(fold-.35);
    q=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep))*q;
    float bend=s*(1.-s)*(.20-.028*clamp(rate,-9.,9.)*(1.-.5*k))-.05*k*smoothstep(0.,.2,s),c=cos(fold),a=sin(fold);
    p=vec3(.07+q.x*c-bend*a,q.y+.09-.17*k,q.x*a+bend*c+.03-.05*k);
    n=normalize(vec3(-a,0.,c)+vec3(c,0.,a)*(2.*s-1.)*.12);
    along=normalize(vec3(rim.x*c,rim.y,rim.x*a));
    p.x*=side;n.x*=side;along.x*=side;
    vUv=vec2(s,v);
  }else{
    // The abdomen hangs and swings against the stroke.
    float back=smoothstep(.0,1.,-p.y);
    p.z-=back*back*(.10+.16*(here.w-.35)*(1.-state.y));
    if(part>4.5&&part<5.5)p.z+=.05*sin(uT*9.+vWho.y*20.)*smoothstep(.45,1.,p.y);
  }
  // Its body nods against its wings.
  float nod=.17*(here.w-.4)*state.z*(1.-state.y),cn=cos(nod),sn=sin(nod);
  p.yz=vec2(cn*p.y-sn*p.z,sn*p.y+cn*p.z);n.yz=vec2(cn*n.y-sn*n.z,sn*n.y+cn*n.z);along.yz=vec2(cn*along.y-sn*along.z,sn*along.y+cn*along.z);
  vPos=here.xyz+carried(p,way)*state.x/3.15;
  vNormal=carried(n,way);vWay=carried(along,way);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
}`

const fragment=near=>`
uniform highp sampler2DArray uPages;
uniform vec3 uEye,uLamp,uNest,uTints[${TINTS.length}];
uniform float uLit,uFlash,uT;
varying vec3 vPos,vNormal,vWay;varying vec2 vUv;varying vec4 vWho;varying float vPart,vAwake,vNest,vSeat;
${noise3}${lighting}${membrane}${rimCode}
void main(){
  vec3 view=normalize(uEye-vPos),n=normalize(vNormal);
  float seen=dot(n,view)<0.?-1.:1.;
  vec3 tint=uTints[int(vWho.x+.5)],to=uLamp-vPos;
  // The eye would be blinded right at the lamp: its light is let in gently.
  float d2=dot(to,to),lamp=uLit/(1.+d2*.55);lamp/=1.+.80*lamp;to=normalize(to);
  // Wing over wing: what lies deep in the cluster, or under the next one in the
  // giant, gets less of the sky.
  vec3 deep=(vPos-vec3(${HEART.map(x=>x.toFixed(2)).join(',')}))*uNest;
  float open=mix(1.,.16+.84*smoothstep(.80,1.34,length(deep)),vNest)*mix(1.,.40+.60*smoothstep(.05,.75,vUv.x),vSeat*step(vPart,3.5));
  vec3 c;
  if(vPart>3.5){
    float light=keyed(n);
    vec3 skin=vPart>5.5?vec3(.02):mix(vec3(.030,.018,.022),tint,vPart>4.5?.5:.10+.10*step(.55,fract(vUv.x)));
    c=skin*(.25+1.1*light)+tint*.35*fresnel(n,view,2.6)+tint*lamp*.5*max(0.,dot(n,to))+vec3(.8)*gloss(n,view,60.)*step(5.5,vPart);
  }else{
    float k=floor(vPart*.5+.1),s=vUv.x,v=vUv.y,veins=veinOf(s,v),cell=fract(veins)-.5;
    vec4 page=texture(uPages,vec3(s,v,vWho.x*2.+k));
    // Clear windows let through what is behind them, grain by grain.
    if(page.a<.93&&page.a<fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))))discard;
    vec3 dye=2.*page.rgb*page.rgb;
    dye*=.90+.24*(vec3(vWho.y,vWho.z,vWho.w)-.5);
    // Asleep they show the quiet side: bark, dust and dry leaves.
    vec3 quiet=mix(vec3(dot(dye,vec3(.36,.5,.14)))*vec3(1.15,.68,.42),dye,.22)*(.55+.35*cellular(vec3(floor(vUv*vec2(16.,26.)),vWho.y*9.)));
    vec3 pigment=mix(quiet*.62,seen<0.?quiet:dye,smoothstep(.25,.75,vAwake));
    float fine=1.-smoothstep(.10,.55,fwidth(veins));
    vec2 fold=relief(s,cell);
    ${near?`vec2 p=tipOf(v,k,vWho.x)*s,tile=tiles(p,vWho.y*31.+k);
    n=leant(vPos,n*seen,fold.x*1.05*fine);`:`vec2 tile=vec2(1.,vWho.w);n*=seen;`}
    float light=keyed(n),facing=max(0.,dot(n,view)),rim=1.-facing;
    vec3 halfway=normalize(KEY+view);float lie=dot(normalize(vWay),halfway),silk=pow(max(0.,1.-lie*lie),40.);
    float shade=(.17+.80*light+.16*rim*rim)*(1.-.30*fold.y*fine*(1.-light));
    c=pigment*shade*tile.x*open;
    // Built colour on the upper side only. It flares as the wing turns.
    vec3 play=built(facing,.45+.25*vWho.z)*mix(vec3(1.),dye/max(.05,max(dye.r,max(dye.g,dye.b))),.7);
    c=mix(c,c*(.45+1.3*play)+play*dot(dye,vec3(.3))*.34*(.3+light),seen<0.?0.:.34);
    c+=mix(tint,vec3(1.),.35)*silk*(.10+.22*tile.y)*dot(dye,vec3(.33))*2.;
    // The lamp shines through them: from behind most of all.
    float through=.45+.55*max(0.,-dot(n,to))+.25*max(0.,dot(n,to));
    c+=(dye*.80+dye*dye*.85)*lamp*through*(1.-.45*fold.y*fine)*(.30+.70*open);
    c+=dye*max(0.,-dot(n,KEY))*.38;
    // The sky before them is never black: whoever faces the lens stays full of colour.
    c+=(dye*.24+dye*dye*.10)*facing*vAwake*open;
    // A fringe of light and dark hairs. A flash runs out from the hinge.
    float hair=smoothstep(.972,.985,s)*fine;
    c=mix(c,mix(vec3(.008),mix(tint,vec3(1.),.6)*(.05+.26*light),step(.5,fract(v*52.))),hair*.7);
    c+=mix(dye,tint,.4)*uFlash*(.35+1.3*exp(-pow((s-.62)*4.,2.)));
    float wake=exp(-pow((vAwake-.45-.30*s)*5.,2.))*(1.-smoothstep(.72,1.,vAwake));
    c+=mix(dye,tint,.5)*wake*1.15;
  }
  gl_FragColor=vec4(c,1.);
}`

export function insects(group,{flight,book,rims,uniforms,detail}){
  const near=detail.pick(NEAR,16,0),eye=new Vector3(),shared={uT:uniforms.uT,uTrack:{value:flight.maps.track},uTurns:{value:flight.maps.turns},uWho:{value:flight.maps.who},uRims:{value:rims},uPages:{value:book.pages},
    uEye:{value:eye},uFlex:{value:1},uEdge:{value:0},uNear:{value:new Int32Array(NEAR).fill(-1)},uTints:{value:TINTS.map(([,body,glow])=>new Color(body).lerp(new Color(glow),.35))},uLamp:uniforms.uLamp,uLit:uniforms.uLit,uFlash:uniforms.uFlash,uNest:{value:new Vector3(1/.92,1/1.42,1/.92).divideScalar(Math.cbrt(flight.count/700))}}
  const code=flightCode(flight),make=(name,geometry,count,fine)=>{
    geometry.instanceCount=count
    const mesh=new Mesh(geometry,fxMaterial({vertex:vertex(code,fine),fragment:fragment(fine),uniforms:shared,side:DoubleSide,defines:{OCTAVES:1}}))
    mesh.name=name;mesh.frustumCulled=false;group.add(mesh);return mesh
  }
  const many=make('Butterflies of the storm',anatomy(...detail.pick([4,14],[3,9],[2,6]) as [number,number],false),flight.count,false)
  const close=near?make('Butterflies by the lens',anatomy(...detail.pick([12,52],[8,30],[4,12]) as [number,number],true),near,true):null
  if(close)close.renderOrder=.01
  // Who stands how large in the picture. Read from the flight, not from the card.
  const reach=new Float64Array(flight.count),line=[]
  many.onBeforeRender=(renderer,_scene,camera)=>{
    book.print(renderer)
    many.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
    let edge=-1
    if(close){
      const f=Math.min(flight.frames-1,Math.max(0,Math.round(uniforms.uT.value*RATE))),g=Math.min(flight.slow-1,f>>1),sizes=flight.sizes
      line.length=0
      for(let i=0;i<flight.count;i++){
        const o=(i*flight.frames+f)*4,a=flight.track,size=sizes[i*flight.slow+g]
        reach[i]=size<.004?1e9:Math.hypot(a[o]-eye.x,a[o+1]-eye.y,a[o+2]-eye.z)/size
        if(reach[i]<34)line.push(i)
      }
      line.sort((a,b)=>reach[a]-reach[b])
      const taken=Math.min(near,line.length)
      edge=taken?(taken<line.length?(reach[line[taken-1]]+reach[line[taken]])/2:34):-1
      for(let i=0;i<NEAR;i++)shared.uNear.value[i]=i<taken?line[i]:-1
      close.material.uniformsNeedUpdate=true
    }
    shared.uEdge.value=edge
    many.material.uniformsNeedUpdate=true
  }
  return {show(on){many.visible=on;if(close)close.visible=on}}
}
