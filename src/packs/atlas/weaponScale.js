// Scale the model, its attached plume and its edge streaks around the
// moving contact point. The world path and the eventual blast stay intact.
export function weaponScale(f,x,y,z,k){
  const local=Object.create(f)
  const X=v=>x+(v-x)*k,Y=v=>y+(v-y)*k,Z=v=>z+(v-z)*k
  local.gem=(a,b,c,w,h,d,...rest)=>f.gem(X(a),Y(b),Z(c),w*k,h*k,d*k,...rest)
  local.fog=(a,b,c,w,h,d,...rest)=>f.fog(X(a),Y(b),Z(c),w*k,h*k,d*k,...rest)
  local.line=(a,b,c,p,q,r,w,...rest)=>f.line(X(a),Y(b),Z(c),X(p),Y(q),Z(r),w*k,...rest)
  local.ring=(a,b,c,r,w,...rest)=>f.ring(X(a),Y(b),Z(c),r*k,w*k,...rest)
  return local
}
