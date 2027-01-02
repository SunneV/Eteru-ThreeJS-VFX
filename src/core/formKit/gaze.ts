import {surface,copiesOf} from './parts.js'

// Eyes of light that look around. An eye hangs at a spot of the kit of
// accents, turned to the viewer, its iris slides behind the lids to the place
// it looks at. rows: {spot, size, shape: pupil 0 slit, 1 round, 2 star, 3 cross}.
// The form gives GLSL `vec3 aimAt(float k,float t)` and `float openAt(float k,float t)`.
export function gaze(group,a,rows,{name='Eye',look,order=5}:{name?:string,look?:string,order?:number}={}){
  const {detail,roll}=a,head=a.at+'uniform float life;\n'+look
  return surface(group,{name,columns:detail.pick(24,16,10),rows:detail.pick(14,10,6),detail,order,transparent:true,uniforms:a.uniforms,
    copies:copiesOf(rows.length,i=>[[rows[i].spot,rows[i].size,rows[i].shape,i],[roll.next(),roll.next(),0,0]]),
    shape:head+`
vec3 surface(vec2 u){
  vec3 c=spot(seat.x,life),f=normalize(eyePoint()-c),x=normalize(cross(vec3(0.,1.,0.),f)+1e-5),y=cross(f,x);
  vec2 q=(u-.5)*2.;
  return c+(x*q.x*1.9+y*q.y*1.25)*seat.y*size+f*(.45-.4*dot(q,q))*seat.y;
}
`,
    paint:head+`
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  vec2 q=(h.uv-.5)*2.*vec2(1.9,1.25);
  float open=openAt(h.seat.w,life),id=h.seat.w*9.+pattern,s=q.x/1.72,side=max(0.,1.-s*s);
  // Lids: the upper one is rounder, the lower one flat.
  float top=(.98*pow(side,.72))*open,low=-(.62*pow(side,.9))*open,dt=top-q.y,db=q.y-low,inside=min(dt,db);
  float torn=.06*(strata(vec3(q*3.,id+life*cycle*.4))-.5),edge=abs(inside+torn),line=exp(-edge*26.)+.45*exp(-edge*7.);
  line*=smoothstep(1.06,.9,abs(s))*step(abs(s),1.06);
  vec3 c=spot(h.seat.x,life),to=normalize(aimAt(h.seat.w,life)-c);
  vec2 iris=q-vec2(to.x*.82,.12+to.y*.42)*vec2(1.,.75);
  float r=length(iris),g=atan(iris.y,iris.x),R=.62;
  float clip=smoothstep(-.01,.05,inside);
  // Fibres of the iris: two layers that flow outwards from the pupil.
  float f1=lattice(vec3(cos(g)*7.,sin(g)*7.,r*2.6-life*cycle*.35+id)),f2=lattice(vec3(cos(g)*19.,sin(g)*19.,r*4.+id));
  float fibre=pow(max(0.,1.-abs(2.*f1-1.)),4.)+.6*pow(max(0.,1.-abs(2.*f2-1.)),3.);
  float wide1=.2+.05*sin(6.2832*(life*3.+h.trait.x))+.14*(1.-open),kind=h.seat.z,hole;
  if(kind<.5)hole=length(iris*vec2(3.2/ (1.+0.*r),.52))-wide1*1.35;
  else if(kind<1.5)hole=r-wide1*1.15;
  else if(kind<2.5)hole=r-wide1*(1.2+.62*cos(g*5.-1.5708*1.));
  else hole=min(length(iris*vec2(3.6,.62)),length(iris*vec2(.62,3.6)))-wide1*1.2;
  float disc=smoothstep(R,R-.05,r),ring=exp(-pow((r-R)*22.,2.))+.7*exp(-pow((r-R*.78)*34.,2.))*step(.45,fract(g*3.8197+life*2.)),lit=smoothstep(.0,.1,hole),halo=exp(-max(0.,hole)*9.);
  vec3 col=mix(deep*.16,deep*.42,strata(vec3(q*2.,id)))*(.6+.6*smoothstep(.5,0.,inside));
  col+=body*.14*pow(max(0.,1.-abs(2.*lattice(vec3(q.x*2.,q.y*9.,id))-1.)),8.);
  col=mix(col,mix(deep*.7,body,.3+.4*fibre)*(.45+.95*fibre)+mix(body,glow,.6)*halo*1.15,disc)+mix(body,glow,.5)*ring*1.2;
  col=mix(vec3(.004,.002,.008),col,mix(1.,lit,disc));
  col+=glow*.9*exp(-90.*dot(iris-vec2(-.2,.24),iris-vec2(-.2,.24)))*disc;
  vec3 rim=mix(body,glow,.55)*line*1.5;
  float a1=clip*step(abs(s),1.)*.94;
  return vec4(col*a1+rim,clamp(a1+line,0.,1.));
}
`})
}
