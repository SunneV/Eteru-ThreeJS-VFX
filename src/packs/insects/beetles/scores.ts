import {bed} from '../../../shared/meadow/level.js'

// Seconds on the authored clock. The contact, camera and the spring solver
// use the same markers, even when the editor stretches the take.
export const cues={
  rosechafer:{land:1.41,walk:2.41,stop:4.29,act:4.61,open:4.95,fan:5.15,lift:6.42,end:11.71,run:1.07},
  stagbeetle:{land:1.73,walk:3.26,stop:5.28,act:6.14,open:6.59,fan:7.25,lift:8.83,end:14.34,run:1.18},
  rhinoceros:{land:1.81,walk:3.32,stop:5.52,act:6.12,open:6.93,fan:7.71,lift:9.33,end:14.68,run:1.08},
  firefly:{land:1.64,walk:2.97,stop:4.82,act:5.21,open:5.64,fan:6.16,lift:7.41,end:13.12,run:1.24}
}

function score(spec,keys){
  const {land,open,lift,end,run}=cues[spec.form]
  const close=[[-1.4,4.98,8.52],[-.41,1.56,0],43]
  const horizon=[1-.51/end,[-.34,5.14,8.47],[.41,3.83,-.49],46]
  const camera=[[0,...close],...keys.map(([t,...k])=>[t/end,...k]),horizon,[1,...close]]
  return {
    ...spec,element:'Nature',duration:end,hit:lift,point:[0,bed,0],
    echoes:[[land,.73,[-run,bed,0],'wave'],[open,.29,[0,bed+.65,0],'wave']],
    phases:[[0,'Bloom'],[.76,'Rise'],[land,'Gather'],[open,'Charge'],[lift,'Impact'],[lift+.53,'Flight'],[end-1.22,'Dissolve']],
    seed:{count:[15,27],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
    sort:{type:'growth',role:'ambient'},fit:1.31,mirror:1,
    overview:[[1.14,5.51,9.79],[0,2.38,0],41],camera
  }
}

export const scores=[
  score({
    id:5198,form:'rosechafer',short:'Rose Chafer · Gilded Flight',
    colors:['#0c1826','#079660','#ffcd57'],previewAt:4.21,
    name:'A rose chafer walks across a leaf strewn with rose petals. Its wings slip through side notches under the closed green cases and the first downstroke scatters the petals.',
    keywords:'cetonia aurata rose chafer scarab beetle green gold iridescence elytra petals kruszczyca zlotawka roza platki chrzaszcz'
  },[
    [.94,[-1.83,4.86,7.63],[-1.19,2.91,0],41],
    [1.52,[-1.54,4.86,6.34],[-1.07,2.25,0],39],
    [2.41,[-2.27,5.11,4.91],[-1.1,1.94,.04],36],
    [3.23,[-.76,3.34,4.89],[-.59,1.88,.08],36],
    [4.23,[1.78,5.17,4.17],[-.04,1.92,.025],35],
    [4.84,[1.13,4.21,4.53],[.02,1.86,.05],35],
    [5.51,[-1.53,4.79,4.92],[-.32,2.07,.01],37],
    [6.36,[-1.93,5.12,5.79],[-.25,2.17,.02],39],
    [6.97,[.64,5.64,6.53],[.61,3.44,.22],41],
    [7.77,[1.46,5.72,6.94],[.46,3.46,.63],41],
    [8.52,[-.04,4.53,6.28],[-.62,3.1,.22],40],
    [9.28,[-2.01,5.71,6.58],[-.52,3.68,-.46],41],
    [10.26,[-.06,5.95,6.41],[.52,3.29,-.28],41]
  ]),
  score({
    id:5199,form:'stagbeetle',short:'Stag Beetle · Amber Oak',
    colors:['#120d21','#9d3921','#ffb54d'],previewAt:5.93,
    name:'A stag beetle braces on oak bark and spreads its antler-like jaws. It snaps them shut and climbs steeply over drops of amber sap.',
    keywords:'lucanus cervus stag beetle antlers mandibles oak bark amber sap jelonek rogacz poroze zuwaczki kora dab chrzaszcz'
  },[
    [1.21,[.46,4.82,8.07],[-1.24,2.99,0],41],
    [1.89,[.76,4.57,6.96],[-1.05,2.24,0],40],
    [2.85,[-1.67,4.82,5.93],[-.98,1.98,.08],36],
    [3.74,[-1.38,3.02,5.89],[-.87,1.97,.06],37],
    [4.72,[1.47,3.77,5.51],[.02,1.96,.06],36],
    [5.44,[2.82,5.42,4.1],[.55,2.18,0],35],
    [6.08,[2.43,6.02,3.19],[.59,2.37,0],35],
    [6.67,[.69,5.76,4.93],[.24,2.24,.04],37],
    [7.52,[-1.58,5.31,6.14],[-.14,2.24,.01],40],
    [8.83,[1.49,4.09,7.11],[.12,2.46,.04],43],
    [9.58,[1.17,4.54,7.36],[.43,3.49,.22],43],
    [10.62,[.53,5.72,7.74],[.34,4.05,.61],42],
    [11.58,[-1.06,4.57,7.23],[-.73,3.74,.18],42],
    [12.78,[-.71,5.06,7.6],[.41,3.88,-.31],42]
  ]),
  score({
    id:5200,form:'rhinoceros',short:'Rhinoceros Beetle · Bark Lever',
    colors:['#160d20','#823623','#ffac46'],previewAt:6.29,
    name:'A rhinoceros beetle lowers its horn beneath a loose chip of bark and flips it away. Its hind feet press into the branch as the wings open for a low banking flight.',
    keywords:'oryctes nasicornis rhinoceros beetle scarab horn bark wood chip rohatyniec nosorozec rog kora drzazga chrzaszcz'
  },[
    [1.19,[-1.74,4.88,7.91],[-1.36,3.19,0],43],
    [1.93,[-1.01,4.16,6.71],[-1.01,2.13,0],39],
    [3.03,[-2.31,5.73,5.42],[-1.1,2.01,.04],36],
    [3.97,[-.36,3.18,5.26],[-.81,2.14,.05],37],
    [4.96,[1.74,3.86,4.93],[.12,2.14,.09],36],
    [5.81,[.89,3.19,5.22],[.47,2.03,.08],35],
    [6.39,[.17,3.76,5.89],[.72,2.64,.03],38],
    [7.14,[1.58,5.03,5.54],[.12,2.16,0],37],
    [7.93,[-1.54,5.34,5.97],[-.21,2.36,0],39],
    [9.19,[-.39,4.96,6.95],[-.06,2.45,.06],41],
    [9.91,[1.29,4.68,7.26],[.74,3.31,.24],42],
    [10.84,[1.84,5.92,7.6],[.71,3.49,.78],43],
    [11.61,[.12,4.82,7.21],[-.43,3.48,.34],42],
    [12.31,[-1.79,4.73,7.21],[-.8,3.25,-.36],42],
    [13.23,[-.21,5.76,7.46],[.57,3.77,-.26],43]
  ]),
  score({
    id:5206,form:'firefly',short:'Firefly · Dusk Signal',
    colors:['#101432','#e8562a','#c1ff47'],previewAt:5.23,
    name:'A male firefly walks along a leaf at dusk and lights its veins with a pulse from his abdomen. He sweeps low and hooks upward with a second flash.',
    keywords:'photinus pyralis male firefly lightning bug lampyridae beetle glow pulse lantern dusk swietlik blask zmierzch swiatlo chrzaszcz'
  },[
    [1.13,[-1.76,4.12,6.7],[-1.32,2.8,0],41],
    [1.77,[-2.36,4.53,5.66],[-1.29,2.03,0],38],
    [2.88,[-1.19,4.96,4.74],[-1.21,1.87,.06],35],
    [3.79,[.64,3.57,4.57],[-.82,1.83,.04],36],
    [4.62,[-.49,2.7,5.07],[-.28,1.8,.05],35],
    [5.31,[-2.19,3.42,4.49],[-.44,1.84,.06],35],
    [5.92,[-1.39,5.24,4.87],[-.27,2.01,0],36],
    [6.78,[1.06,5.63,5.11],[-.22,2.05,.05],37],
    [7.47,[1.38,4.11,5.99],[-.03,2.21,.06],39],
    [8.39,[.74,4.38,5.91],[.61,3.06,.42],40],
    [9.21,[.37,4.23,6.36],[.14,3.94,.35],41],
    [10.18,[-.93,4.46,6.15],[-.83,3.13,-.18],40],
    [11.06,[-1.47,4.84,5.91],[-.46,2.92,.16],41],
    [11.81,[.16,5.13,6.54],[.45,3.89,.18],43]
  ])
]
