import {BufferAttribute,BufferGeometry,DoubleSide,ExtrudeGeometry,LatheGeometry,Path,Shape,Vector2} from 'three'
import {bodies,creased} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {gold,works} from './clockTime.js'
import {rolling} from './clockRoll.js'
import {RIM,wheels} from './clockSigns.js'

// Everything of the clock that is a solid piece: hands, stones, points on the
// rim and the wheels behind the glass. One mesh, `part` tells them apart.
const HOUR=0,MINUTE=1,STONE=10,POINT=30,WHEEL=50

// A piece that is the same on both sides, drawn along its right edge from the
// foot to the tip: [half width, height].
function blade(edge,{round=12,holes=[],deep=.05,bevel=.016}){
  const shape=new Shape(),left=edge.slice(1,-1).reverse().map(([x,y])=>[-x,y])
  shape.moveTo(...edge[0] as [number,number])
  for(const [x,y] of [...edge.slice(1),...left])shape.lineTo(x,y)
  shape.closePath()
  for(const [x,y,rx,ry] of holes){const hole=new Path();hole.absellipse(x,y,rx,ry,0,Math.PI*2,true);shape.holes.push(hole)}
  return new ExtrudeGeometry(shape,{depth:deep,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.8,bevelOffset:-bevel*.8,bevelSegments:1,curveSegments:round})
}
// Smooth bows between the marks of an edge, corners where a mark ends in 1.
function bowed(marks,steps){
  const out=[[marks[0][0],marks[0][1]]]
  for(let i=1;i<marks.length;i++){
    const [a,b]=[marks[i-1],marks[i]],[before,after]=[marks[i-2]??a,marks[i+1]??b],m0=a[2]?[b[0]-a[0],b[1]-a[1]]:[(b[0]-before[0])/2,(b[1]-before[1])/2],m1=b[2]?[b[0]-a[0],b[1]-a[1]]:[(after[0]-a[0])/2,(after[1]-a[1])/2]
    for(let n=1;n<=steps;n++){const u=n/steps,u2=u*u,u3=u2*u;out.push([0,1].map(j=>(2*u3-3*u2+1)*a[j]+(u3-2*u2+u)*m0[j]+(3*u2-2*u3)*b[j]+(u3-u2)*m1[j]))}
  }
  return out
}
// A long lance with an open lens, and at its foot a crescent as a weight.
const minuteHand=(fine,round)=>blade(bowed([[0,-.98,1],[.055,-.90],[.15,-.76],[.13,-.63],[.045,-.55],[.040,-.2],[.075,0],[.045,.25],[.030,.95],[.055,1.10],[.135,1.27],[.060,1.44],[.034,1.52,1],[.105,1.60,1],[.045,1.86],[0,2.32,1]],fine),{round,holes:[[0,1.27,.062,.105],[0,-.75,.075,.075]]})
const hourHand=(fine,round)=>blade(bowed([[0,-.62,1],[.10,-.54],[.12,-.42],[.055,-.31],[.055,-.1],[.10,0],[.060,.22],[.045,.55],[.12,.66],[.235,.86],[.13,1.04],[.050,1.12,1],[.165,1.20,1],[.070,1.36],[0,1.64,1]],fine),{round,holes:[[.085,.84,.052,.115],[-.085,.84,.052,.115],[0,-.44,.055,.055]],deep:.06,bevel:.02})
const great=(fine,round)=>blade(bowed([[0,0,1],[.20,.0,1],[.17,.08],[.27,.15],[.24,.25],[.13,.19],[.085,.27],[.105,.36],[0,.66,1]],fine),{round,holes:[[0,.17,.045,.062]],deep:.07,bevel:.024})
const small=fine=>blade(bowed([[0,0,1],[.115,0,1],[.095,.06],[.125,.12],[.055,.19],[0,.36,1]],fine),{deep:.06,bevel:.02})
function stone(){
  const g=new LatheGeometry([[.0,.115],[.062,.108],[.112,.035],[.113,.0],[.118,.055],[.150,.045],[.158,-.03]].map(([x,y])=>new Vector2(x,y)),8).toNonIndexed().rotateX(Math.PI/2)
  g.computeVertexNormals()
  return g
}
function wheel(teeth,radius,spokes){
  const shape=new Shape(),n=teeth*4,inner=radius-.17
  for(let i=0;i<=n;i++){const a=i/n*2*Math.PI-Math.PI/n,r=radius+(i%4<2?.030:-.030);shape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  for(let i=0;i<spokes;i++){
    const hole=new Path(),half=Math.PI/spokes,at=(r,k,wide)=>{const a=(i+.5)*2*half+k*(half-wide/r)-.35*(r-.2)/radius;return [Math.cos(a)*r,Math.sin(a)*r]}
    const way=[...[-1,-.6,-.2,.2,.6,1].map(k=>at(inner,k,.026)),...[1,0,-1].map(k=>at(.17+.02,k,.05))]
    way.forEach((p,j)=>hole[j?'lineTo':'moveTo'](...p as [number,number]));hole.closePath();shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false,curveSegments:8})
}
// Twins share one body: [body, numbers of its parts].
function together(pieces){
  const out={position:[],normal:[],rim:[],part:[]}
  for(const [source,parts] of pieces){
    // Only stones draw their facets, a blade has its bevel.
    const cut=parts[0]===STONE,g=cut?creased(source):source,n=g.attributes.position.count
    for(const part of parts){
      for(const name of ['position','normal'])for(const x of g.attributes[name].array)out[name].push(x)
      for(let i=0;i<n*3;i++)out.rim.push(cut?g.attributes.rim.array[i]:1)
      for(let i=0;i<n;i++)out.part.push(part)
    }
    g.dispose()
  }
  const g=new BufferGeometry()
  for(const [name,data] of Object.entries(out))g.setAttribute(name,new BufferAttribute(new Float32Array(data),name==='part'?1:3))
  return g
}

const place=works+'uniform vec4 gears[4];\n'+rolling+gl`
varying float vPiece;varying vec3 vAlong,vFace;
void turned(inout vec3 p,vec3 k,float a){p=mix(k*dot(k,p),p,cos(a))+sin(a)*cross(k,p);}
void pose(inout vec3 p,inout vec3 n){
  float t=now(),s=t-BLOW;
  vec3 c=vec3(0.),r=cellular3(vec3(part*1.7,3.,pattern));
  float a=0.;
  vPiece=part;vAlong=vec3(1.,0.,0.);vFace=n;
  if(part<1.5){
    // The hands shoot out of the middle and swing into their place.
    float grown=t-.62-.10*part,o=grown<=0.?0.:1.-exp(-7.*grown)*cos(13.*grown);
    if(o<=0.){p=vec3(0.);return;}
    p.xy*=vec2(min(1.,o*1.4),o);
    a=(part<.5?core.w:beat.w)-(1.-min(1.,o))*1.4;c.z=part<.5?.10:.21;
  }else if(part<29.){
    a=(part-9.)*.5235988;c=vec3(sin(a),cos(a),0.)*${RIM-.035}+vec3(0.,0.,.10);
  }else if(part<49.){
    a=(part-29.)*.5235988;c=vec3(sin(a),cos(a),0.)*${RIM+.215}+vec3(0.,0.,-.02);
  }else{
    vec4 g=gears[int(part-49.5)];
    // Until the glass is gone they are drawn in its depth.
    if(s<=0.){p=vec3(0.,-9.,0.);return;}
    int i=int(part-49.5);
    vec4 m=rolls[i];
    vec3 go=headingOf(i),at=rolledAt(i,s);
    // Out of the plane of the dial it turns into its way. When its run is
    // lost it lies down, faster and faster, on an edge that runs round.
    float way1=go.x>0.?1.:-1.,e=max(0.,s-m.w),lean=1.50*(1.-pow(max(0.,1.-e/1.1),1.6))+.09*sin(e*(13.+9.*e))*smoothstep(0.,.2,e)*smoothstep(1.1,.7,e);
    a=-g.w+way1*ranAt(i,s)/g.z;
    vec3 x=normalize(mix(stand*vec3(1.,0.,0.),go*way1,smoothstep(0.,.55,s))),z=normalize(cross(x,normalize(mix(stand*vec3(0.,1.,0.),vec3(0.,1.,0.),smoothstep(0.,.45,s))))),y=cross(z,x);
    vec3 y1=y*cos(lean)-z*sin(lean),z1=cross(x,y1);
    p.xy=spun(-a)*p.xy;n.xy=spun(-a)*n.xy;
    vAlong=y1*p.x-x*p.y;
    p=at+x*p.x+y1*p.y+z1*p.z;n=x*n.x+y1*n.y+z1*n.z;
    p.y-=g.z*(1.-cos(lean))-.03*sin(lean);
    p.y=max(p.y,.02);
    return;
  }
  if(part>9.&&t-drawnAt(fract(a/6.2831853+1.))<.03&&part<49.){p=vec3(0.);return;}
  if(part>9.&&part<49.)p*=1.+.55*exp(-6.*max(0.,t-drawnAt(fract(a/6.2831853+1.))-.03));
  p.xy=spun(-a)*p.xy;n.xy=spun(-a)*n.xy;
  if(s>0.){
    // Heavy pieces leave more slowly than the glass and turn as they go.
    float q=(1.-exp(-1.7*s))/1.7;
    vec3 k=normalize(r-.5+vec3(1e-3)),v=part<1.5?vec3((part-.5)*3.4*turn,1.3+.8*r.x,4.6-1.5*part):vec3(normalize(c.xy+1e-4)*(2.2+3.6*r.x),(r.y-.35)*5.);
    float b=(part<1.5?4.4:3.+7.*r.z)*q*(r.x>.5?1.:-1.);
    turned(p,k,b);turned(n,k,b);
    p*=1.-smoothstep(1.5,2.5,s+.9*r.z);
    c+=v*q*force;
  }
  p=hung(c+p);n=stand*n;
  if(s>0.)p.y-=2.0*s*s/(1.+.25*s);
}
`
const solid=works+gold+wheels+gl`
varying float vPiece;varying vec3 vAlong,vFace;
vec4 paint(Hit h){
  float t=now(),s=t-BLOW,hit=exp(-6.*beat.y),rung=s>0.?0.:stir.y;
  vec3 n=h.normal,warm1=mix(body,glow,.20),v=h.view,col;
  // The bevel of a blade carries light.
  float slope=smoothstep(.10,.35,1.-abs(normalize(vFace).z));
  if(vPiece>9.&&vPiece<29.){
    float r=length(h.rest.xy),since=sinceTick(vPiece-10.),lit=smoothstep(0.,.06,since),flash=lit*exp(-2.2*max(0.,since));
    if(r<.1125&&h.rest.z>.0){
      // A cut stone: fire inside, sharp mirrors outside. It wakes with its tick.
      int k=int(vPiece-9.5);
      float seen=lit*(1.-.75*mood.z),sparkle=pow(max(0.,dot(n,normalize(v+vec3(.3*sin(t*1.3+vPiece),.5,.2)))),30.);
      vec3 stone1=mix(deep*.80+vec3(.05,.03,.02),hue[k]*(.75+.35*sin(t*2.6+vPiece*2.)),max(seen,rung));
      col=(stone1*(.35+.9*pow(max(0.,dot(n,v)),2.))+mirrored(reflect(-v,n))*.35+mix(glow,hot[k],seen)*(1.4*sparkle+.40*h.edge))*(.25+.75*mood.x)+hot[k]*(2.2*flash+2.4*rung);
    }else col=gilded(n,v)*(.45+.6*mood.x)+hue[int(vPiece-9.5)]*flash*.6;
  }else if(vPiece<1.5){
    // Both sides fall away from a ridge, the edge carries light.
    float side=h.rest.x>0.?1.:-1.,front=step(.6,abs(normalize(vFace).z));
    if(s<0.&&front>.5){float a=vPiece<.5?core.w:beat.w;n=normalize(n+stand*vec3(cos(a),-sin(a),0.)*side*.42);}
    float along1=h.rest.y,wave=exp(-pow(along1-fract(t*.55+.3*vPiece)*3.6+.6,2.)*7.);
    // They are the purest gold of the clock, and the last to go dark.
    float shone=.80+.20*mood.x;
    col=(gilded(n,v)*1.10+mix(body,glow,.55)*.42)*shone+mix(body,glow,.55)*(slope*(.55+.9*hit+.7*wave)+.16*wave+.10*hit)*shone*(1.-.35*stir.w);
    // What stands over the bright heart is lit from it.
    col+=warm1*(s<0.?core.y*(.30+.35*mood.z):0.)*exp(-(2.2-1.1*mood.z)*length(h.rest.xy));
    col+=mix(body,glow,.7)*.95*rung;
    // Torn off, they still glow from the fire they stood in.
    if(s>0.)col=(col+body*.30+mix(body,glow,.5)*(slope*1.5+.35*exp(-2.5*length(h.rest.xy))))*(.35+.65*exp(-.55*s));
  }else if(vPiece<49.){
    // The points of the rim have a ridge like the hands.
    float a=(vPiece-29.)*.5235988;
    if(s<0.&&abs(dot(n,stand*vec3(0.,0.,1.)))>.6)n=normalize(n+stand*vec3(cos(a),-sin(a),0.)*(h.rest.x>0.?.45:-.45)+stand*vec3(sin(a),cos(a),0.)*.25*sin(h.rest.y*14.));
    col=gilded(n,v)*(.50+.6*mood.x)+warm1*slope*.16*mood.x;
  }else{
    // The wheels come out of the blow with red hot teeth and cool as they run.
    int i=int(vPiece-49.5);
    float r=length(h.rest.xy),heat=exp(-.62*max(0.,s)),rim1=gears[i].z+.03-r,ember=.55+.9*lattice(h.rest*9.+t*.4),px=length(fwidth(h.rest.xy))*.7,cool1=1.-smoothstep(3.2,4.5,s);

    // Dark bronze, turned on a lathe, with a line of light on every edge, as
    // it was seen in the depth of the glass.
    float groove=.7+.3*sin(r*150.)*smoothstep(.02,.006,px);
    col=(gilded(n,v)*.34+turnedLight(normalize(vAlong+1e-5),v)*.55)*groove*(.30+.70*exp(-.45*s));
    if(abs(h.rest.z-.0175)>.016)col+=mix(mix(deep*.2+body*.8,body,.5),glow,.30*heat)*wheelOf(h.rest.xy,i,px)*(.16+.78*heat)*cool1;
    col+=mix(deep*.15+body*.75,mix(body,glow,.5),heat*heat)*ember*(1.25*exp(-max(0.,rim1)*13.)+.08)*heat*cool1;
    vec3 heart1=normalize(vec3(0.,HIGH,.6)-h.pos);
    col+=mix(body,glow,.35)*(.8*pow(max(0.,dot(n,heart1)),2.)+1.1*pow(max(0.,dot(reflect(-v,n),heart1)),12.))*exp(-1.0*s);
    return vec4(col*(1.-smoothstep(4.1,4.95,s)),1.);
  }
  col+=mix(body,glow,.5)*mood.w*h.edge*.8*(s>0.?exp(-2.*s):1.);
  if(s>0.){vec3 heart1=normalize(vec3(0.,HIGH,.6)-h.pos);col=col*(.75*exp(-.45*s)+.25)+warm1*(1.9*exp(-2.4*s)*pow(max(0.,dot(n,heart1)),2.)+1.2*exp(-1.2*s)*pow(max(0.,dot(reflect(-v,n),heart1)),12.)+h.edge*.40*exp(-1.4*s));}
  return vec4(max(vec3(0.),col),1.);
}
`
export function hands(group,{w,base,train}){
  const fine=w.detail.pick(4,3,1),round=w.detail.pick(12,8,4),hours=Array.from({length:12},(_,i)=>i),pieces=[[hourHand(fine,round),[HOUR]],[minuteHand(fine,round),[MINUTE]],[stone(),hours.map(i=>STONE+i)],
    [great(fine,round),hours.filter(i=>(i+1)%3===0).map(i=>POINT+i)],[small(fine),hours.filter(i=>(i+1)%3).map(i=>POINT+i)],
    ...train.teeth.map((n,i)=>[wheel(n,train.radii[i],i?5:6),[WHEEL+i]])]
  bodies(group,{name:'Hands and stones',geometry:together(pieces),...base,uniforms:{...base.uniforms,...train.uniforms},pose:w.H+place,paint:w.H+solid,side:DoubleSide})
}
