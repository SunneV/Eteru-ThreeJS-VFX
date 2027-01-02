import * as T from 'three'
import {seats,skin} from './skin.js'
import {detail,partLook,partSpace,sheets} from './parts.js'

// Night Garden: buds asleep on a net of stems. Light climbs the stems from
// the hit, every bud it reaches throws its petals open, and they close again
// one after another when the garden falls asleep.
const petalVertex=partSpace+`
  attribute vec4 seat,dice;
  void main(){
    vec3 n=seat.xyz;
    vec3 x=normalize(cross(abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),n)),y=cross(n,x);
    float ring=floor(dice.w),luck=fract(dice.w);
    vec3 part=openAt(n,.085,.02+.07*luck+.03*ring,.22);
    float open=max(max(part.x,rouse*(.93+.07*sin(cycle*2.+luck*9.))),bare)*raised(n);
    float spring=part.z<0.?0.:exp(-5.*part.z)*sin(part.z*17.)*.22;
    float away=loose(n,luck),loss=smoothstep(0.,1.3,away);
    float a=dice.x+.5*(1.-open)+away*(1.5+luck*3.);
    vec3 outward=x*cos(a)+y*sin(a),side=cross(n,outward);
    // From a closed bud to a bowl. The inner ring stays steeper.
    float pitch=mix(1.5,.2+.42*ring,smoothstep(.05,1.,open))-spring;
    float v=position.y,w=dice.y*sin(3.14159*pow(v*.94+.05,.72))*(.55+.45*open);
    float size=seat.w*(1.-.33*ring)*(.24+.76*smoothstep(0.,.8,open));
    float bend=pitch+.85*v*v*(.3-open*.75)+.25*v;
    vec3 dirOut=outward*cos(bend)+n*sin(bend),face=n*cos(bend)-outward*sin(bend);
    vec3 p=n*1.012+(dirOut*(v+.05)+side*position.x*w+face*.16*position.x*position.x*w)*size;
    p+=thrown(n,away,luck)*.75+(side*sin(away*7.+dice.x)+n*.2)*away*.35;
    place(p,face);
    sheet=vec4(position.xy,dice.z,ring);
    state=vec4(smoothstep(0.,.3,open)*(1.-loss),part.y,dot(normalMatrix*(n/radii),vEye)<0.?1.:.4,luck);
  }
`
const petalPixel=partLook+`
  void main(){
    float view=abs(dot(normalize(vNormal),normalize(vEye)));
    float x=abs(sheet.x),v=sheet.y;
    float rimLine=max(smoothstep(.74,1.,x),smoothstep(.9,1.,v));
    float vein=ridge(sheet.x,9.)+.5*pow(abs(cos(sheet.x*7.+v*2.)),14.)*v;
    float heart=exp(-7.*v);
    vec3 color=mix(hue,pearl,sat(.55*heart+.38*rimLine+.3*(1.-view)*sheet.z));
    // A dozen petals lie over each other at the heart, so each of them gives only a little light there.
    float f=.15+.2*(1.-view)+.44*rimLine+.13*vein+.17*heart+.06*sheet.w;
    float flash=state.y*(.07+.55*rimLine+.12*heart);
    color=mix(color,pearl,sat(flash*.8));
    gl_FragColor=vec4(color,min(1.,f*state.x*.86+flash*state.x)*state.z*strength);
  }
`
const stemVertex=partSpace+`
  attribute vec4 root,tip;
  void main(){
    float v=position.y,span=distance(root.xyz,tip.xyz);
    vec3 n=normalize(mix(root.xyz,tip.xyz,v)),ahead=normalize(tip.xyz-root.xyz),side=normalize(cross(n,ahead));
    n=normalize(n+side*span*(.2*sin(v*6.2831853+root.w)+.09*sin(v*12.566+tip.w))*sin(3.14159*v));
    vec3 part=openAt(n,.08,0.,.04);
    float open=max(max(part.x,rouse),bare)*raised(n);
    float away=loose(n,fract(root.w));
    vec3 p=n*1.004+side*position.x*(.012+.012*part.y)*(1.-.5*abs(v-.5))+thrown(n,away,.3)*.5;
    place(p,n);
    sheet=vec4(position.xy,root.w,span);
    state=vec4(open*(1.-smoothstep(0.,.7,away)),part.y,dot(normalMatrix*(n/radii),vEye)<0.?1.:.4,0.);
  }
`
const stemPixel=partLook+`
  void main(){
    float core=ridge(sheet.x,4.)+.25*(1.-abs(sheet.x));
    float sap=pow(.5+.5*sin(sheet.y*9.-cycle*6.+sheet.z),8.);
    vec3 color=mix(ink,hue,.35*sap);
    gl_FragColor=vec4(mix(color,pearl,sat(state.y*1.2+.25*sap)),min(1.,core*(1.+.5*sap)*state.x+core*state.y)*state.z*strength);
  }
`
export function garden(fx,rng){
  const level=detail(fx),count=Math.round([74,46,26][level]*(.78+.44*rng()))
  const places=seats(count,rng,.75),size=1.85/Math.sqrt(count)
  const petals=5+Math.floor(rng()*4),inner=level===2?0:3+Math.floor(rng()*3),shape=.27+.2*rng()
  const seat=[],dice=[],root=[],tip=[]
  for(const place of places){
    const scale=size*(.62+.72*rng()),turn=rng()*6.283,luck=rng()*.98,tone=rng()
    for(let i=0;i<petals+inner;i++){
      const ring=i<petals?0:1,a=turn+(ring?.4+(i-petals)/inner:i/petals)*6.283
      seat.push([...place,scale])
      dice.push([a,shape*(ring?1.15:1),tone,ring+luck])
    }
  }
  // Stems join every bud with its two nearest neighbours.
  const apart=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
  const seen=new Set()
  places.forEach((a,i)=>places.map((b,j)=>[apart(a,b),j]).sort((p,q)=>p[0]-q[0]).slice(1,level===2?3:4).forEach(([,j])=>{
    const key=Math.min(i,j)*999+Math.max(i,j)
    if(seen.has(key))return
    seen.add(key)
    root.push([...a,rng()*6.283]);tip.push([...places[j],rng()*6.283])
  }))
  const flowers=fx.add('Petals',sheets(2,level===2?3:5,{seat,dice}),petalVertex,petalPixel,10)
  const stems=fx.add('Stems',sheets(1,level===2?6:12,{root,tip}),stemVertex,stemPixel,9)
  skin(fx,'Sleeping garden')
  return [flowers,stems]
}
