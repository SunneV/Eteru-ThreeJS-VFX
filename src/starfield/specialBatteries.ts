// Keep the original catalogue order for stored armory and replay IDs.
// Both marks retain the same emitter. Each row specifies the total damage
// per trigger, including both halves of a shield/armor tandem discharge.
//
// family, payload, name, size, contracts, price, effect, arc, min, max,
// energy, cycle, shield, hull, speed, rounds, interval
type Battery=[family:string,payload:string,name:string,size:string,contracts:number,price:number,effect:number,
  arc:number,min:number,max:number,energy:number,cycle:number,shield:number,hull:number,speed:number,rounds:number,interval:number]
export const specialBatteries:Battery[]=[
  ['pulse','tandem','Flicker','S',0,145,5044,128,0,31,9,2.1,14,9,39,2,.16],
  ['beam','bore','Lark','S',1,235,5030,36,3,58,14,2.9,14,17,118,1,0],
  ['rail','bore','Stiletto','S',3,355,5041,20,12,94,19,4.4,8,42,110,1,0],
  ['ion','quench','Nimbus','S',4,395,5031,87,0,43,18,4.2,38,7,57,2,.28],
  ['torpedo','crusher','Ember','S',6,520,5036,135,6,57,22,5.4,14,48,21,1,0],

  ['beam','tandem','Sextant','M',7,760,5032,72,0,51,25,3.8,31,34,128,2,.23],
  ['rail','bore','Auger','M',10,1060,5034,26,14,104,30,5.8,17,74,93,1,0],
  ['pulse','quench','Stratus','M',13,1260,5042,116,2,56,29,3.9,43,20,41,3,.14],
  ['broadside','crusher','Gale','M',14,1510,5037,122,0,42,30,4.15,32,49,39,2,.21],
  ['torpedo','jet','Borer','M',19,1790,5038,64,15,97,37,6.65,26,88,26,1,0],

  ['ion','quench','Quasar','L',17,3420,5043,51,8,81,45,5.3,103,23,85,1,0],
  ['torpedo','jet','Typhon','L',31,4450,5039,90,14,110,53,8.4,43,134,29,3,.26],
  ['beam','tandem','Prism','L',53,6090,5032,58,2,80,51,5.4,75,79,132,2,.17],
  ['rail','crusher','Fault','L',67,7590,5041,49,7,80,55,6.8,44,143,84,1,0],
  ['broadside','bore','Scythe','L',103,11750,5042,76,9,98,59,6.7,69,120,59,2,.18],

  ['ion','quench','Magnetar','XL',26,19700,5043,66,13,104,66,8.3,218,50,81,3,.22],
  ['pulse','tandem','Halation','XL',57,24700,5040,106,0,63,64,6.75,118,128,47,2,.29],
  ['beam','bore','Zenith','XL',99,27600,5033,17,30,173,82,11.55,91,251,174,1,0],
  ['torpedo','jet','Calyx','XL',172,30800,5036,60,25,148,91,12.5,91,326,23,1,0],
  ['broadside','crusher','Maelstrom','XL',251,42600,5037,116,5,76,87,9.3,155,228,40,3,.24]
]
