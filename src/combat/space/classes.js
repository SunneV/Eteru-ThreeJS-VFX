// Authored sections, weapon sockets and exhaust all use the same local scale.
function frame(name,role,scale,nose,mass,radii,paint){
  return {name,role,scale,nose:nose*scale,mass,radii:radii.map(r=>r*scale),paint}
}
export const classes={
  shrike:frame('Shrike','fighter',.69,2.46,.78,[3.25,1.7,2.92],'#82a9c2'),
  manta:frame('Manta','bomber',.87,1.73,.85,[3.13,1.73,3.82],'#79a6b3'),
  caldera:frame('Caldera','frigate',1.08,2.16,1.55,[3.55,2.38,2.69],'#c5a17b'),
  arbalest:frame('Arbalest','destroyer',1.08,2.76,1.22,[4.12,2.55,2.69],'#91a3bd'),
  vesper:frame('Vesper','cruiser',1,4.14,1.95,[5.24,2.9,3.62],'#c7aa83'),
  rampart:frame('Rampart','battleship',1,5.17,2.63,[6.65,3.48,4.17],'#749cb8'),
  aerie:frame('Aerie','carrier',1,5.63,3.0,[7.42,3.96,5.68],'#ba9274'),
  kestrel:frame('Kestrel','interceptor',.53,2.52,.62,[3.32,1.97,3.13],'#8baebc'),
  meridian:frame('Meridian','mothership',1,5.87,3.1,[7.8,4.75,5.29],'#899eb8'),
  monolith:frame('Monolith','dreadnought',1,3.56,4.2,[5.8,9.3,4.74],'#be9b76'),
  eclipse:frame('Eclipse','carrier',1,.72,3.65,[5.4,3.8,9.7],'#759fb7')
}

export const shipClass=(key,base)=>typeof key==='string'&&Object.hasOwn(classes,key)?key:base

export function lineup(c,attacking){
  const lead=attacking?c.attacker:c.defender
  const escorts=attacking?c.leftWing:c.rightWing
  return [lead,...escorts]
}
