import {fieldSpace,plates,shellVertex} from '../shell.js'
import {cell} from '../light.js'

// The six veiled shields share a shell that carries the breath of a sleeping
// field and the light of the contact. What wakes up is up to each of them.
export const openSpace=`
  // x how far a part at this place has opened, y its first bright moment,
  // z the seconds since the wake got here. The far side folds up first.
  vec3 openAt(vec3 dir,float pace,float jitter,float rise){
    vec3 best=vec3(0.,0.,-1.);
    for(int i=0;i<6;i++){
      float s=wakes[i].w,live=min(1.,.25+.85*wakeForce[i]);
      if(s<0.)break;
      float arc=wakeArc(dir,wakes[i].xyz),q=s-arc*pace-jitter;
      float ebb=1.-smoothstep(0.,.42,s-.55-linger-.4*(1.-arc*.3183)-jitter);
      float open=live*smoothstep(0.,rise,q)*mix(ebb,1.,ruptured);
      best=vec3(max(best.x,open),max(best.y,live*step(0.,q)*exp(-6.5*q)),max(best.z,q*step(.001,open)));
    }
    return best;
  }
  // A raised field grows out of the contact and draws back to it.
  float raised(vec3 dir){float g=extent*1.2;return 1.-smoothstep(g-.12,g,wakeArc(dir,site)*.3183);}
`
const pixel=(head,body)=>fieldSpace+openSpace+head+`
  void main(){
    vec3 dir=normalize(vDir);
    vec3 look=normalize(vGaze);
    float edgeLight=1.-abs(dot(normalize(vNormal),normalize(vEye)));
    float rim=pow(max(0.,edgeLight),3.);
    float hold=1.-bare,f=0.,white=0.;
    vec3 color=mix(ink,hue,.7);
    vec3 wake=wakeAt(dir,0.);
    ${body}
    float sway=dot(dir,normalize(vec3(sin(cycle),.55*cos(cycle*2.),cos(cycle))))-1.5*cos(cycle+seed);
    f+=.012*rim+.06*rim*rim+.03*ridge(sway,30.)*rim+.75*wake.z;
    white=sat(white+wake.z);
    float t=max(0.,age);
    float opening=1.-ruptured*smoothstep(.015,.1,t-.6*stand)*(1.-smoothstep(.019,.14,length(dir-site)));
    float split=min(vEdge.x,min(vEdge.y,vEdge.z));
    f+=ruptured*smoothstep(0.,.1,t-stand-.3*length(dir-site))*(1.-smoothstep(.02,.06,split))*.3;
    float back=gl_FrontFacing?1.:.5;
    gl_FragColor=vec4(mix(color,pearl,white),min(1.,f)*back*strength*raised(dir)*smoothstep(0.,.18,extent)*opening*fragmentAlpha);
  }`

export function skin(fx,name,{head='',body='',bump='',fine=false}={}){
  const {lod,quality}=fx.options,simple=lod>=2||quality==='eco'
  return fx.add(name,plates(simple?(fine?10:7):lod===1?(fine?15:10):fine?22:13),shellVertex(bump),pixel(head,body),8)
}

// Even places on a sphere, turned by the seed. A row is xyz and its size.
export function seats(count,rng,jitter=0){
  const rows=[],turn=rng()*6.283,golden=2.39996323
  for(let i=0;i<count;i++){
    const y=1-2*(i+.5)/count,a=i*golden+turn+jitter*(rng()-.5)
    const h=Math.max(-.995,Math.min(.995,y+jitter*(rng()-.5)*2/Math.sqrt(count))),r=Math.sqrt(1-h*h)
    rows.push([r*Math.cos(a),h,r*Math.sin(a)])
  }
  return rows
}
export const frame=(uniforms,values)=>{for(const [key,value] of Object.entries(values))uniforms[key]=cell(value)}
