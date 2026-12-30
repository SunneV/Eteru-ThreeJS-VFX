import {dice} from '../../../core/formKit/recipe.js'
import {variationPlan} from '../../../core/choreography/variation.js'
import {records as species} from '../list.js'

// When what happens, in seconds. A cluster of sleeping butterflies hangs in the
// air around a light, wing against wing like the scales of a cone. They open
// from the top down, burst apart, whirl as one storm, find their places in a
// single giant and drive its wings down together. Then each goes its own way, and
// one of them stays.
export const STORM={take:17.4,wakes:1.15,bursts:3.1,gathers:7.2,stands:9.35,raises:9.8,beats:10.49,again:11.41,leaves:12.34,gone:14.75,stays:14.18,melts:16.35}
export const HEART=[0,2.75,0],PERCH=[0,2.5,2.5],GIANT=[0,4.85,-.4],SPREAD=2.02
export const TINTS=species.map(({colors})=>colors)
const at=name=>species.findIndex(({form})=>form===name)
const shades={
  blue:['morpho','morpho','oakleaf','jay'],green:['malachite','birdwing'],mint:['luna','swordtail'],fire:['monarch','admiral','peacock','atlas'],
  gold:['comet','owl','atlas'],pale:['frost','glasswing','swordtail'],rainbow:['sunset','sunset','morpho']
}
export const SHADES=Object.fromEntries(Object.entries(shades).map(([key,list])=>[key,list.map(at)]))
// The picture on the wings of the giant: at the hinge, the band, the rim and
// the four eyes. Whoever wears the colour takes the place.
export const PICTURES=[['blue','mint','fire','gold'],['fire','gold','blue','pale'],['green','gold','rainbow','blue'],['rainbow','pale','blue','fire'],['gold','fire','green','mint']]
// Whose outline the giant borrows. Only wings that read from far away.
export const SHAPES=['morpho','monarch','birdwing','jay','peacock','swordtail','comet']

export const stormRecord={
  form:'storm',short:'Butterfly Storm',element:'Light',scale:'epic',colors:['#102a66','#36a8ff','#ffd98a'],
  name:'Hundreds of butterflies of sixteen species sleep around a light, wing against wing. They wake, burst apart and whirl as one storm. Then they gather into a single giant that beats its wings, and in the end one of them stays with you.',
  keywords:'swarm storm flock hundreds giant wings morpho monarch cocoon burst whirl formation spring magic companion',
  hit:STORM.beats,duration:STORM.take,point:[0,GIANT[1],0],previewAt:10.1,
  echoes:[[STORM.bursts,.9,[...HEART],'wave'],[STORM.again,.6,[0,1.6,0],'wave']],
  phases:[[0,'Gather'],[STORM.wakes,'Bloom'],[STORM.bursts,'Release'],[STORM.gathers,'Charge'],[STORM.beats,'Impact'],[STORM.leaves,'Dissolve']],
  seed:{count:[720,980],layout:3,direction:true,size:true,pattern:true,path:true},sort:{type:'aura',role:'ambient'},
  fit:1.4,overview:[[.4,4.3,19.5],[0,4.5,0],47],mirror:1,
  camera:[[0,[-2.6,2.4,6.6],[0,2.7,0],44],[STORM.wakes/STORM.take,[-1.7,2.5,5.9],[0,2.75,0],44],[STORM.bursts/STORM.take,[.6,2.7,6.6],[0,2.8,0],47],
    [4.4/STORM.take,[2.6,3.2,10.4],[0,3.5,0],52],[6.2/STORM.take,[4.2,3.6,12.2],[0,3.9,0],51],[8.6/STORM.take,[1.4,4.2,15.2],[0,4.6,0],50],[STORM.beats/STORM.take,[-.2,3.9,14.6],[0,4.8,0],50],
    [11.6/STORM.take,[-1.2,4.2,15.4],[0,4.9,0],50],[STORM.leaves/STORM.take,[-1.0,4.0,14.8],[0,4.7,0],50],[STORM.stays/STORM.take,[-.4,2.9,8.0],[0,2.55,2.2],44],[1,[.5,2.7,7.2],[0,2.5,2.4],43]]
}

const base=variationPlan(stormRecord.seed,617,{size:[.92,1.10],path:[.8,1.25]})
export function stormPlan(seed){
  const own=base(seed),roll=dice(seed,618)
  return {...own,shape:roll.int(0,SHAPES.length-1),picture:roll.int(0,PICTURES.length-1)}
}
