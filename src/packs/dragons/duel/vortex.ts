import {DataTexture,FloatType,NearestFilter,RGBAFormat} from 'three'

// The air of a great whirl and what it does with everything it gets hold of.
// Water, embers and stones are drawn in over the lake, are caught at the foot,
// climb round the core and are thrown out under the clouds. None of that is
// drawn by hand: each way is the answer to one equation of motion, with the
// drag of its own kind, worked out once and lent to the graphics card as a
// table. Metres and seconds. The whirl turns so that the angle grows smaller.
export const CLOUDS=72,KINDS=3,WAYS=8,SAMPLES=96
const G=9.81,STEP=1/480
// Half the width of the funnel over the height: a foot, a waist, a wide mouth.
export const girth=y=>4.6+20*Math.max(0,Math.min(1.15,y/CLOUDS))**1.9
export const girthCode=`float girth(float y){return 4.6+20.*pow(clamp(y/${CLOUDS}.,0.,1.15),1.9);}`
// The air at a distance from the axis and a height: outwards, round, upwards.
export function airAt(r,y,out){
  const a=girth(y)*.86,k=r/a,ring=2*k/(1+k*k),slope=(girth(y+.5)-girth(y-.5))*.86,low=Math.exp(-y/6),mouth=Math.max(0,Math.min(1,(y-54)/16)),w=(31+9*Math.exp(-(((y-24)/16)**2)))*Math.exp(-.5*(k/(1.35+1.1*low))**2)*(1-Math.exp(-(y+.25)/3.2))*(1-.55*mouth*mouth)
  out[0]=-19*ring*low+w*slope*Math.min(k,1.3)-3.2*Math.max(0,k-1.05)*(1-low)*(1-mouth)+17*mouth*mouth*Math.min(1,k)
  out[1]=-(26+16*low)*ring;out[2]=w
  return out
}
// How fast each kind falls through still air: spray and embers, drops and torn
// feathers, stones. That alone decides who rides the air and who is flung out.
// How they begin: the nearest start, what each further way adds to it, and how
// fast the lake throws them up.
const FALLS=[.5,5,14],BEGINS=[[7,2.6,0,0],[4,.75,9,2.2],[3.4,.55,17,2.6]]
// One way: [{r, y, a}] in even steps and how long it takes.
function wayOf(kind,number){
  const fall=FALLS[kind],[near,wider,up,harder]=BEGINS[kind],lag=fall/G,air=[0,0,0],track=[]
  let r=near+wider*number,y=.25,a=0,vr=0,va=0,vy=up+harder*((number*5)%8)
  const put=()=>track.push(r,y,a)
  put()
  for(let i=1;i<480*9;i++){
    airAt(r,y,air)
    // The drag is stiff for what is light: solved for the end of the step.
    const k=STEP/lag,held=1/(1+k),round=va
    vr=(vr+k*air[0]+STEP*round*round/r)*held;va=(va+k*air[1]-STEP*vr*round/r)*held;vy=(vy+k*air[2]-STEP*G)*held
    // What is light rides over the lake while it is drawn in.
    if(kind===0&&y<=.25&&vy<0)vy=0
    r=Math.max(.6,r+vr*STEP);y+=vy*STEP;a+=va/r*STEP
    if(i%4===0)put()
    if(y>CLOUDS+6||r>95||y<0)break
  }
  return {track,lasts:(track.length/3-1)*STEP*4}
}
// Rows: kind by kind, from the nearest start to the farthest. A texel holds the
// distance from the axis, the height, the angle and the seconds of its whole way.
export function vortexTable(){
  const data=new Float32Array(SAMPLES*KINDS*WAYS*4)
  for(let kind=0;kind<KINDS;kind++)for(let k=0;k<WAYS;k++){
    const {track,lasts}=wayOf(kind,k),n=track.length/3-1
    for(let i=0;i<SAMPLES;i++){
      const at=i/(SAMPLES-1)*n,j=Math.min(n-1,Math.floor(at)),u=at-j,o=((kind*WAYS+k)*SAMPLES+i)*4
      for(let c=0;c<3;c++)data[o+c]=track[j*3+c]+(track[j*3+3+c]-track[j*3+c])*u
      data[o+3]=lasts
    }
  }
  const map=new DataTexture(data,SAMPLES,KINDS*WAYS,RGBAFormat,FloatType)
  map.minFilter=map.magFilter=NearestFilter;map.needsUpdate=true
  return map
}
// GLSL. `carried(row, share, turned)`: where something is after that share of
// its way, in metres round the foot of the axis, which sways like a rope. Needs
// the seconds `uT`.
export const ropeOf=(uT='uT',name='rope')=>`vec2 ${name}(float y){float h=y/${CLOUDS}.,w=.35+.65*clamp(1.-h,0.,1.);return vec2(5.6*sin(h*2.9-${uT}*.62)+2.6*sin(h*5.6-${uT}*1.13+1.),4.6*cos(h*2.5-${uT}*.55))*w;}`
export const vortexCode=girthCode+`
uniform highp sampler2D uWays;
${ropeOf()}
vec4 wayAt(float row,float u){
  float x=clamp(u,0.,1.)*${(SAMPLES-1).toFixed(1)};int i=int(min(floor(x),${(SAMPLES-2).toFixed(1)}));
  return mix(texelFetch(uWays,ivec2(i,int(row)),0),texelFetch(uWays,ivec2(i+1,int(row)),0),x-float(i));
}
vec3 carried(float row,float u,float turned){
  vec4 w=wayAt(row,u);vec2 c=rope(w.y);
  return vec3(c.x+w.x*cos(w.z+turned),w.y,c.y+w.x*sin(w.z+turned));
}
`
