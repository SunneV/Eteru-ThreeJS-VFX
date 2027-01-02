import {BufferAttribute,InstancedBufferAttribute,InstancedBufferGeometry} from 'three'

// A bough has many overlapping cutout cards, all carrying the same whorl,
// angle and growth id. Restore the shared axis before the LOD selects it.
function axes(source,count){
  const {seat,trait}=source.attributes,branches=new Map()
  for(let i=0;i<count;i++){
    const h=seat.getX(i),a=seat.getY(i),v=seat.getZ(i),id=trait.getX(i)
    const key=h+'/'+a+'/'+id
    let row=branches.get(key)
    if(!row){
      row=[[h,a,v,seat.getW(i)],[id,trait.getY(i),trait.getZ(i),-1]]
      branches.set(key,row)
    }
    // Preserve the outermost clump of snow on this exact branch.
    if(Math.floor(trait.getY(i))===4)row[1][3]=Math.max(v,row[1][3])
  }
  return [...branches.values()]
}

// Staggered cross-sections give each spray a hanging underside, ridge and
// two sloping sides. The end caps share their tip with the neighbouring faces.
function shell(rows){
  const xyz=[0,0,0],faces=[]
  for(const [v,r] of [[.22,.72],[.53,1],[.81,.61]]){
    xyz.push(v+.07,r,-.12*r,v-.04,0,.49*r,v+.04,-r,-.15*r,v+.025,0,-.88*r)
  }
  xyz.push(1.05,0,.04)
  for(let i=1;i<=4;i++){
    const j=i%4+1
    faces.push(0,j,i,13,i+8,j+8)
    for(const k of [0,4])faces.push(i+k,j+k,i+k+4,j+k,j+k+4,i+k+4)
  }
  const g=new InstancedBufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3))
  for(const [i,name] of ['seat','trait'].entries())
    g.setAttribute(name,new InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r[i])),4))
  g.instanceCount=rows.length
  return g.setIndex(faces)
}

export function fir(g,vs,fs,count){
  const start=vs.indexOf('vec3 surface(vec2 u)')
  const frost=fs.match(/float frostOf\(float t\)\{[^}]+\}/)?.[0]
  if(start<0||!frost||!vs.includes('vec3 boughAt(')||!vs.includes('float leftOf('))return null
  const rows=axes(g,count)
  const vertex=vs.slice(0,start)+`
    varying vec4 rbFlux;
    uniform vec3 body,glow;
    ${frost}
    void main(){
      float t=now(),h=seat.x,a=seat.y,id=trait.x,own=fract(trait.y);
      float v=position.x,along=v*(id<0.?.8:1.),s=t-(h<0.?1.42:bornAt(h,id));
      rbFlux=vec4(0.);
      if(s<=0.)return;
      float age=sprung(1.1*(s-.30*along)),radius;
      vec3 p,across=vec3(-sin(a),0.,cos(a)),outward=vec3(cos(a),0.,sin(a));
      if(h<0.){
        float y=tipOf(t)-.05-.42*seat.z;
        radius=seat.w*.34*age;
        vec3 axis1=normalize(vec3(0.,1.,0.)+outward*trait.z);
        p=stemAt(y,t)+vec3(0.,y,0.)+age*seat.w*v*(axis1+outward*(.14*v+.05*sin(live(t)*3.+own*30.-v*2.)));
      }else{
        p=boughAt(h,a,id,along,t);
        vec3 axis1=boughAt(h,a,id,along+.025,t)-p;
        across=normalize(vec3(-axis1.z,0.,axis1.x)+.0001*across);
        float long1=lengthOf(h,id)*(id<0.?.8:1.);
        radius=(.24+.4*pow(long1*.5,.7))*age*(.58+.22*own);
      }
      p+=radius*(across*position.y+vec3(0.,position.z,0.));
      float grain=lattice(p*9.+pattern),outer=smoothstep(.04,1.,v);
      float left=leftOf(p.y,grain,t);
      vec3 n=normalize(outward*(.26+.43*outer)+across*position.y+vec3(0.,position.z*2.,0.));
      float light=.48+.52*dot(n,normalize(vec3(-.4,.8,.53)));
      float fresh=exp(-2.4*max(0.,s-.32*along-.25));
      vec3 col=mix(vec3(.002,.021,.017),vec3(.055,.38,.067),light*light*(.15+.85*outer));
      col+=vec3(.092,.166,.018)*grain*outer*outer+mix(vec3(.12,.36,.07),glow,.47)*fresh*outer*outer;
      float snow=frostOf(t)*smoothstep(.08,.26,position.z)*(1.-smoothstep(.08,.25,abs(along-trait.w)));
      col=mix(col,vec3(.22,.31,.40)+vec3(.32,.33,.41)*light,snow);
      col+=(.5+.5*outer)*(col+.03)*(body*.85*lampsOn(p,t)+glow*1.35*starOn(p,t));
      col+=glow*max(0.,1.-abs(left)*14.);
      // A branch and its last airborne ember share one visibility island.
      float ash=leftOf(h<0.?tipOf(t):rootOf(h),own,t);
      if(ash<.19){
        float burn=1.-smoothstep(-.055,.16,ash),u=clamp(-ash*2.7,0.,1.);
        vec3 c=h<0.?stemAt(tipOf(t),t)+vec3(0.,tipOf(t),0.):boughAt(h,a,id,.71,t);
        vec2 drift=windOf(t)*.32*u;
        c+=vec3(drift.x,.22*u+.31*u*u,drift.y)+.42*u*across+.16*u*outward;
        p=mix(p,c,burn*(.94+.06*u));
        col=mix(col,vec3(1.,.28+.47*grain,.046)*(.92+.4*v),burn);
      }
      rbFlux=vec4(col,step(-.37,ash));
      gl_Position=modelMatrix*vec4(p*size,1.);
    }`
  return {geometry:shell(rows),vertex,instances:rows.length,importance:7.7}
}
