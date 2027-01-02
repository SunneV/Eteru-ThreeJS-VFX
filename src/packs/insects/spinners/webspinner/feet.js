import {model} from '../../model.js'

// The swollen basitarsus is the first article of the forefoot. Its field
// of spigots sits at the distal end, at the same point as the thread head.
function comb(m,d){
  m.oval(2.31,[0,.662,0],[.103,.561,.087],-.009,0,d.pick(29,15,9))
  m.oval(2.41,[.009,.862,.027],[.084,.294,.063],.063,0,d.pick(21,13,7))
  const n=d.pick(28,14,7)
  for(let i=0;i<n;i++){
    const a=2.39996*i,r=Math.sqrt(i/n)
    const x=Math.cos(a)*r,z=Math.sin(a)*r
    m.line(2.54,[[.054*x,.764,.046*z],[.067*x,.946,.054*z],
      [.076*x,1.119+.067*r,.063*z]],t=>.008-.006*t,d.pick(4,3,2),4)
  }
}

export function legs(d,front){
  const m=model(d)
  for(let i=0;i<4;i++){
    const r=[.083,.042,.032,.019][i],bend=[-.04,.019,-.008,.011][i]
    m.line(i,[[0,0,0],[bend,.439,.009],[bend*.931,.628,.006],[0,1,0]],
      q=>r*(.512+.488*Math.sin(Math.PI*q)+.179*q),d.pick(16,11,6),d.pick(13,8,6))
    m.oval(i+.07,[0,.038,0],[r*.867,.141,r*.836],.001,0,d.pick(14,10,6))
    if(i>1)continue
    for(const z of [-1,1]){
      const n=d.pick(14,8,4)
      for(let j=0;j<n;j++){
        const a=.1+.814*j/n,x=bend*Math.sin(3.21*a)
        const w=z*r*(.481+.45*Math.sin(Math.PI*a))
        m.line(i+.14,[[x,a,w*.59],[x-.014,a+.053,w*1.14],
          [x-.026,a+.1,w+z*.051]],t=>.005-.0045*t,3,4)
      }
    }
  }
  if(front)comb(m,d)
  else for(const z of [-1,1])m.oval(2.14,[0,.631,.022*z],[.027,.239,.026])
  for(const z of [-1,1])m.line(3.23,[[0,.573,0],[.008,.889,.023*z],
    [-.009,1.021,.028*z]],t=>.011-.009*t,5)
  return m.finish()
}

export const feet=`
uniform vec3 uBones[30];
void pose(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 start=uBones[i],arm=uBones[i+1]-start;
  vec3 y=normalize(arm),guide=vec3(.513,.381,.762);
  vec3 x=normalize(cross(guide,y)+vec3(0.,.00001,0.));
  vec3 z=cross(x,y);
  if(seat.x>3.5&&part<1.){
    p.xz*=1.619;
    n.xz/=1.619;
  }
  p=start+x*p.x+arm*p.y+z*p.z;
  n=normalize(mat3(x,y/max(.063,length(arm)),z)*n);
  carry(p,n);
}
`
