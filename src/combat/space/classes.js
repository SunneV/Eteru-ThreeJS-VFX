import {styles} from './styles.js'

// Authored sections, weapon sockets and exhaust all use the same local scale.
function frame(name,role,scale,nose,mass,radii,paint){
  return {name,role,scale,nose:nose*scale,mass,radii:radii.map(r=>r*scale),paint,style:'steel'}
}
// A hull of one of the styles in styles.js wears the paint of its fleet.
function styled(style,name,role,scale,nose,mass,radii){
  return {...frame(name,role,scale,nose,mass,radii,styles[style].paint),style}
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
  eclipse:frame('Eclipse','carrier',1,.72,3.65,[5.4,3.8,9.7],'#759fb7'),
  heron:styled('solar','Heron','fighter',.72,3.5,.74,[4.2,1.95,3.5]),
  solstice:styled('solar','Solstice','cruiser',1,5.7,2.05,[7,4.9,4.6]),
  aureole:styled('solar','Aureole','mothership',1,9.4,3.8,[11.4,6.6,6.6]),
  rivet:styled('forge','Rivet','fighter',.72,2.78,.93,[3.5,1.8,2.3]),
  anvil:styled('forge','Anvil','cruiser',1,4.9,2.4,[6.4,4,4.8]),
  crucible:styled('forge','Crucible','dreadnought',1,8.2,4.4,[10.8,6.4,6.8]),
  lamprey:styled('living','Lamprey','fighter',.8,2.9,.82,[4.6,2.4,4.1]),
  thresher:styled('living','Thresher','cruiser',1,4.6,1.95,[7.3,5.1,5.3]),
  leviathan:styled('living','Leviathan','dreadnought',1,7.4,3.9,[10.5,7.4,7.4]),
  splinter:styled('prism','Splinter','interceptor',.85,3.1,.7,[4.2,2.2,3.8]),
  prisma:styled('prism','Prisma','cruiser',1,5,1.9,[6.4,4.2,4.2]),
  cathedra:styled('prism','Cathedra','mothership',1,6.2,4,[7.4,9.4,5.8])
}

export const shipClass=(key,base)=>typeof key==='string'&&Object.hasOwn(classes,key)?key:base

export function lineup(c,attacking){
  const lead=attacking?c.attacker:c.defender
  const escorts=attacking?c.leftWing:c.rightWing
  return [lead,...escorts]
}
