// Taper measured along the spline. Old boughs and aerial roots can have
// a heavy shoulder, a constricted waist and an elbow of their own.
export function girth(stem,t){
  const {profile,base,tip}=stem
  if(!profile)return base+(tip-base)*t
  const p=t*(profile.length-1)
  const i=Math.min(profile.length-2,Math.max(0,Math.floor(p))),u=p-i
  return profile[i]+(profile[i+1]-profile[i])*u
}
