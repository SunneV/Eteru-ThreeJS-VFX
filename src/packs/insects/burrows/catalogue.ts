// Camera keys are authored in seconds. Only the public rail consumes fractions.
export function study(spec,keys){
  const {duration:end}=spec
  const rest=[[1.24,5.51,9.12],[0,1.96,0],41]
  return {...spec,element:'Nature',sort:{type:'growth',role:'ambient'},fit:1.32,mirror:1,
    seed:{count:spec.count,layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
    overview:rest,camera:[[0,...rest],...keys.map(([t,...k])=>[t/end,...k]),[1,...rest]]}
}
