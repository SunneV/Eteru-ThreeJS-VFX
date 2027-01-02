// A fixed pair of swept wings. Each row describes the root, bend, tip and
// half width of a feather. Long primaries carry the silhouette. Shorter
// coverts overlap them toward the shoulder, in front of the viewer.
const primaries=[
  [.91,3.54,2.77,3.86,4.08,5.91,.236],
  [1.01,3.44,2.99,3.72,4.59,5.31,.284],
  [1.13,3.31,3.04,3.36,4.72,4.67,.323],
  [1.22,3.19,3.14,3.04,4.62,3.93,.352],
  [1.11,3.11,2.83,2.76,4.43,3.21,.357],
  [1.14,3.05,2.66,2.43,4.08,2.49,.377],
  [1.08,3.08,2.57,2.24,3.65,1.94,.388],
  [.94,3.16,2.22,1.97,3.13,1.46,.394],
  [.85,3.19,1.95,1.84,2.59,1.10,.379],
  [.65,3.16,1.52,1.72,2.04,.87,.377],
  [.47,3.16,1.05,1.69,1.49,.67,.350],
  [.32,3.28,.78,1.52,.98,.53,.346],
  [.09,3.10,.49,1.46,.55,.39,.326],
  [.05,3.15,.10,1.76,.10,.27,.25]
]
const coverts=[
  [.36,3.42,1.41,4.26,3.22,5.09,.243],
  [.51,3.29,1.92,4.09,3.60,4.68,.301],
  [.55,3.28,1.99,3.64,3.69,4.11,.330],
  [.59,3.19,2.10,3.34,3.71,3.57,.333],
  [.66,3.11,2.19,3.04,3.55,3.04,.344],
  [.63,2.99,2.06,2.66,3.29,2.55,.335],
  [.58,3.11,1.90,2.42,2.96,2.12,.348],
  [.46,3.16,1.73,2.37,2.52,1.76,.343],
  [.36,3.21,1.31,2.31,2.07,1.48,.332],
  [.17,3.18,1.19,2.17,1.65,1.26,.331],
  [.13,3.03,.86,2.13,1.18,1.09,.320],
  [.04,3.08,.51,2.12,.73,.96,.315],
  [.02,3.29,.17,2.27,.29,.88,.266]
]
const mantle=[
  [.08,3.24,.75,4.48,2.22,4.80,.226],
  [.06,3.19,.94,4.24,2.54,4.44,.283],
  [.09,3.15,1.12,3.98,2.62,4.01,.285],
  [.02,3.08,1.23,3.63,2.46,3.50,.277],
  [.07,3.04,1.21,3.29,2.29,3.08,.285],
  [.08,3.12,1.22,2.99,2.06,2.68,.289],
  [.04,3.12,1.01,2.82,1.69,2.31,.263],
  [.02,3.13,.77,2.67,1.26,1.97,.264],
  [.03,3.18,.44,2.60,.84,1.76,.258],
  [.01,3.18,.08,2.48,.38,1.58,.246]
]
const feathers=[...primaries,...coverts,...mantle]
export const featherCount=2*feathers.length

export function ravenPoint(u,v,i){
  const k=i%feathers.length,side=i<feathers.length?-1:1
  const [x,y,bx,by,X,Y,width]=feathers[k]
  const layer=k<primaries.length?0:k<primaries.length+coverts.length?1:2
  const dx=(bx-x)*(1-v)+(X-bx)*v,dy=(by-y)*(1-v)+(Y-by)*v
  const tilt=u*2-1
  const arc=Math.sin(Math.PI*v)
  const taper=layer===0?.73:.55
  const gap=.055*Math.sin(53*v+k*17)*Math.abs(tilt)**4
  const vane=width*Math.pow(Math.max(0,arc),taper)*(1.23-.43*v+gap)*tilt*(1+.21*tilt)
  const lateral=vane/Math.max(.001,Math.hypot(dx,dy))
  const a=(1-v)**2,b=2*(1-v)*v,c=v*v
  const px=x*a+bx*b+X*c-dy*lateral
  const py=y*a+by*b+Y*c+dx*lateral
  const bow=.65-.063*px*px-.045*(py-3)**2
  const z=bow+.147*layer+.006*k+arc*(.096-.078*Math.abs(tilt)+.096*tilt)
  return [side*px,py,z]
}
