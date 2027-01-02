import {bed} from '../../../shared/meadow/level.js'

// Footfalls use seconds, the camera rail uses fractions of the same take.
export const cues={
  emperor:{land:2.05,walk:2.39,stop:3.72,lift:4.94,hit:7.42,end:12.35,bed:1.88},
  demoiselle:{land:1.94,walk:2.63,stop:4.1,lift:6.27,hit:6.27,end:12.9,bed:1.72},
  lacewing:{land:2.24,walk:2.99,stop:4.74,lift:7.7,hit:5.48,end:13.25,bed}
}
function score(record,range){
  const {hit,end}=cues[record.form]
  return {...record,element:'Nature',duration:end,hit,
    seed:{count:range,layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
    // Reserve room in portrait for the long abdomens and antennae.
    sort:{type:'growth',role:'ambient'},fit:record.form==='lacewing'?1.69:1.45,mirror:1,
    camera:record.camera.map(([t,...rest])=>[t/end,...rest])}
}

export const scores=[
  score({
    id:5204,form:'emperor',short:'Emperor Dragonfly · Aerial Hunt',
    colors:['#031627','#1999fa','#bcff79'],previewAt:3.96,
    name:'An emperor dragonfly grips a rush and turns his head to follow a cloud of midges. He launches, hovers and cups his spiny legs beneath his head as the swarm scatters.',
    keywords:'anax imperator emperor dragonfly aeshnidae odonata anisoptera chase midges rush husarz wladca wazka polowanie roj muszki',
    point:[1.14,2.67,.62],echoes:[[2.05,.49,[-.48,1.88,0],'wave'],[4.94,.73,[.08,1.88,0],'wave']],
    phases:[[0,'Bloom'],[.76,'Rise'],[2.05,'Gather'],[4.94,'Flight'],[6.39,'Charge'],[7.42,'Impact'],[7.84,'Flight'],[11.12,'Dissolve']],
    overview:[[1.3,5.41,10.66],[0,2.42,0],43],
    camera:[
      [0,[-1.33,4.87,8.35],[-.44,1.73,0],43],
      [.81,[1.36,5.94,8.74],[-1.08,3.46,-.89],46],
      [1.32,[2.63,6.26,7.84],[-1.19,3.33,-.52],39],
      [2.12,[1.93,5.09,7.16],[-1.04,2.34,0],35],
      [2.94,[1.35,3.45,6.73],[-.82,2.25,0],30],
      [3.95,[1.88,6.44,5.47],[-.64,2.26,0],40],
      [4.93,[-1.01,6.02,8.43],[-.4,2.93,.06],39],
      [5.32,[-1.57,5.78,8.97],[-.4,3.99,.17],39],
      [5.66,[-1.84,5.18,8.82],[-.41,3.96,.19],36],
      [6.45,[-1.66,5.89,8.69],[-.85,3.63,-.44],35],
      [7.08,[1.27,4.52,7.41],[-.64,3.63,-.22],37],
      [7.47,[2.24,4.31,7.49],[.21,3.19,.52],38],
      [7.97,[.94,4.95,8.21],[.88,3.58,.64],37],
      [8.52,[2.15,5.87,9.13],[.62,4.11,.32],39],
      [9.47,[-1.47,6.92,7.58],[-.73,3.47,.35],39],
      [10.33,[-1.54,5.7,8.93],[-.48,3.04,-.43],37],
      [11.45,[1.22,5.26,9.21],[.71,3.68,-.52],45],
      [12.35,[-1.33,4.87,8.35],[-.44,1.73,0],43]
    ]
  },[9,15]),
  score({
    id:5205,form:'demoiselle',short:'Beautiful Demoiselle · Indigo Fan',
    colors:['#080b33','#1552dc','#53ffe9'],previewAt:4.95,
    name:'A beautiful demoiselle steps along a sedge blade with his indigo wings pressed together above his back. He opens them in a brief display and the blade flicks back as he bounds into flight.',
    keywords:'calopteryx virgo beautiful demoiselle damselfly odonata zygoptera display blue indigo sedge switezianka dziewica wazka turzyca wachlarz',
    point:[.25,1.72,0],echoes:[[1.94,.47,[-.46,1.72,0],'wave'],[4.93,.44,[.25,2.37,0],'wave']],
    phases:[[0,'Bloom'],[.82,'Rise'],[1.94,'Gather'],[4.46,'Charge'],[6.27,'Impact'],[6.79,'Flight'],[11.58,'Dissolve']],
    overview:[[1.15,5.56,10.02],[0,2.41,0],43],
    camera:[
      [0,[-1.23,4.29,8.64],[-.38,1.36,0],41],
      [1.08,[1.65,5.25,8.49],[-1.19,3.31,-.34],44],
      [1.99,[.92,4.43,7.61],[-1.12,2.48,0],42],
      [2.69,[.36,3.48,5.89],[-1.24,2.49,.07],32],
      [3.97,[1.45,3.43,6.16],[-.68,2.42,0],33],
      [4.92,[1.51,9.21,3.91],[-.38,2.41,.12],43],
      [5.17,[.38,8.96,4.14],[-.41,2.36,.1],43],
      [5.68,[-.73,4.65,6.48],[-.61,2.49,0],37],
      [6.37,[.79,4.89,8.5],[-.26,2.84,.12],39],
      [7.11,[2.33,4.41,8.28],[.66,3.61,.44],40],
      [8.25,[1.74,5.55,8.68],[.14,3.23,.31],39],
      [9.31,[-.96,5.94,7.76],[-.62,3.61,-.14],40],
      [10.4,[-1.73,5.36,8.86],[-.24,3.38,.26],38],
      [11.6,[1.15,5.15,8.54],[.74,3.14,-.27],44],
      [12.9,[-1.23,4.29,8.64],[-.38,1.36,0],41]
    ]
  },[6,11]),
  score({
    id:5207,form:'lacewing',short:'Green Lacewing · Silken Cradle',
    colors:['#102717','#83d945','#ffe473'],previewAt:4.47,
    name:'A green lacewing folds her clear wings into a tent and tests the leaf with long antennae. She touches the surface with her abdomen, drawing out a silk stalk that holds one pale egg.',
    keywords:'chrysoperla carnea green lacewing neuroptera golden eyes antennae leaf silk egg stalk chrysopidae zlotook pospolity sieciarka jajo nic czulki',
    point:[-.96,bed,.12],echoes:[[2.24,.49,[-.8,bed,0],'wave'],[7.7,.74,[.61,bed,0],'wave']],
    phases:[[0,'Bloom'],[.97,'Rise'],[2.24,'Gather'],[4.74,'Charge'],[5.48,'Impact'],[7.7,'Flight'],[11.96,'Dissolve']],
    overview:[[1.21,4.84,9.62],[0,2.29,0],42],
    camera:[
      [0,[-1.16,4.73,7.91],[-.24,1.37,0],42],
      [1.34,[1.84,4.62,8.47],[-1.03,3.14,-.54],44],
      [2.28,[1.74,4.1,7.17],[-.86,2.21,.04],41],
      [3.26,[2.12,3.63,6.52],[-.37,2.13,.05],34],
      [4.54,[1.83,3.74,6.47],[.62,1.97,.05],33],
      [5.41,[-1.57,3.46,7.04],[.35,1.91,.12],32],
      [6.51,[-.48,3.26,7.18],[.36,1.9,.05],32],
      [7.26,[1.37,3.83,7.16],[.36,2.17,.08],36],
      [7.94,[1.47,4.38,8.47],[.63,2.96,.28],39],
      [8.65,[.25,4.49,8.83],[.44,3.73,.27],39],
      [9.62,[-.94,5.28,8.12],[-.63,3.27,.53],39],
      [10.44,[-1.34,4.62,8.25],[-.74,3.39,-.32],38],
      [11.53,[1.65,4.86,8.34],[.49,3.48,.04],44],
      [12.05,[.97,4.52,7.36],[.12,3.37,.07],45],
      [12.57,[-.44,3.01,6.48],[-.84,2.12,.07],42],
      [13.25,[-1.16,4.73,7.91],[-.24,1.37,0],42]
    ]
  },[3,6])
]
