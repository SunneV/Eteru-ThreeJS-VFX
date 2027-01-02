import {dice} from '../../../../core/formKit/recipe.js'

export const hit=6.7,duration=13.2,start=1.69,finish=9.11
export const webspinner={
  id:5220,form:'webspinner',contactGain:.09,short:'Webspinner · A Room of Silk',element:'Nature',
  colors:['#210d15','#983e22','#ffce7e'],
  name:'A wingless webspinner sweeps her enlarged front feet over her back and along the bark. The crossed threads tighten into a silken gallery and she runs backwards into its shelter.',
  keywords:'antipaluria urichi webspinner embioptera embiid silk weaving tarsi gland shelter retreat lichen gallery nogoprzadka jedwab kora',
  duration,hit,point:[1.091,1.66,.787],previewAt:5.79,
  echoes:[[2.24,.381,[-.611,2.38,.074],'wave'],[9.142,.541,[1.569,1.61,.761],'wave']],
  phases:[[0,'Bloom'],[.76,'Rise'],[start,'Gather'],[4.979,'Charge'],[hit,'Impact'],[finish,'Return'],[12.53,'Dissolve']],
  seed:{count:[11,15],layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.442,mirror:1,
  overview:[[2.311,7.88,7.36],[0,1.92,0],39],
  camera:[
    [0,[1.81,8.64,4.976],[-.356,1.86,.059],39],
    [.09,[2.172,6.32,3.988],[-1.224,1.96,.073],36],
    [.173,[3.07,5.25,3.201],[-.816,1.97,.052],34],
    [.277,[2.592,4.11,4.096],[-.586,1.971,.012],34],
    [.361,[1.614,3.046,4.673],[-.257,1.92,.025],35],
    [.457,[2.174,3.159,4.587],[.045,1.936,.097],35],
    [.516,[3.486,3.98,3.54],[.475,1.977,.099],35],
    [.59,[4.27,3.369,3.335],[.574,1.946,.042],35],
    [.704,[5.524,3.41,2.52],[.823,1.948,.088],34],
    [.778,[5.057,2.584,.496],[.126,1.953,.012],35],
    [.837,[4.141,3.41,2.061],[-.417,1.926,.013],35],
    [.92,[2.32,5.42,4.671],[-.99,1.912,.029],37],
    [1,[1.81,8.64,4.976],[-.356,1.86,.059],39]
  ]
}

export function plan(seed){
  const r=dice(seed,92514)
  return {count:r.int(...webspinner.seed.count as Parameters<typeof r.int>),layout:r.int(0,3),
    direction:r.sign(),size:r.range(.939,1.048),path:r.range(.901,1.109),
    rhythm:r.range(.886,1.104),pattern:r.range(0,40),load:r.range(.911,1.103),
    roof:r.range(.936,1.047),curl:r.range(.81,1.24),shell:r.range(.721,1.071),
    bark:r.range(0,2.033),thread:r.range(.87,1.187)}
}
