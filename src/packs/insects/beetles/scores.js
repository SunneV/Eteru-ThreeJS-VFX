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
  const camera=[[0,...close],...keys.map(([t,...k])=>[t/end,...k]),[1,...close]]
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
    [.94,[-1.83,4.86,8.34],[-1.19,2.91,0],44],
    [1.52,[-1.54,4.86,7.37],[-1.07,2.25,0],41],
    [2.41,[-2.27,5.11,5.71],[-1,1.94,.04],39],
    [3.23,[-.76,3.34,5.31],[-.59,1.83,.08],38],
    [4.23,[1.78,5.58,4.62],[-.04,1.92,.025],35],
    [4.84,[1.13,4.68,4.98],[.02,1.86,.05],36],
    [5.51,[-1.51,4.14,6.14],[-.32,1.99,.01],38],
    [6.36,[-1.84,5.11,7.4],[-.25,2.23,.02],42],
    [6.97,[.64,5.64,8.14],[.61,3.44,.22],44],
    [7.77,[1.46,5.72,8.29],[.46,3.46,.63],45],
    [8.52,[-.04,4.53,7.41],[-.62,3.1,.22],43],
    [9.28,[-2.01,5.71,8.34],[-.52,3.68,-.46],42],
    [10.26,[-.06,5.95,8.04],[.52,3.29,-.28],43]
  ]),
  score({
    id:5199,form:'stagbeetle',short:'Stag Beetle · Amber Oak',
    colors:['#120d21','#9d3921','#ffb54d'],previewAt:5.93,
    name:'A stag beetle braces on oak bark and spreads its antler-like jaws. It snaps them shut and climbs steeply over drops of amber sap.',
    keywords:'lucanus cervus stag beetle antlers mandibles oak bark amber sap jelonek rogacz poroze zuwaczki kora dab chrzaszcz'
  },[
    [1.21,[.46,4.82,9.04],[-1.24,2.99,0],43],
    [1.89,[.76,4.57,7.44],[-1.05,2.24,0],41],
    [2.85,[-1.67,4.82,6.88],[-.98,1.98,.08],38],
    [3.74,[-1.38,3.02,6.51],[-.87,1.97,.06],38],
    [4.72,[1.47,3.77,6.08],[.02,1.96,.06],37],
    [5.44,[2.82,5.69,5.01],[.46,2.03,0],36],
    [6.08,[2.43,6.53,4.01],[.49,2.26,0],36],
    [6.67,[.69,5.76,5.72],[.24,2.24,.04],38],
    [7.52,[-1.58,5.16,7.21],[-.14,2.18,.01],42],
    [8.83,[1.49,4.09,8.29],[.12,2.35,.04],45],
    [9.58,[1.17,4.54,8.65],[.43,3.24,.22],45],
    [10.62,[.53,5.72,9.03],[.34,3.85,.61],44],
    [11.58,[-1.06,4.57,8.35],[-.73,3.55,.18],44],
    [12.78,[-.71,5.06,8.76],[.41,3.78,-.31],44]
  ]),
  score({
    id:5200,form:'rhinoceros',short:'Rhinoceros Beetle · Bark Lever',
    colors:['#160d20','#823623','#ffac46'],previewAt:6.29,
    name:'A rhinoceros beetle lowers its horn beneath a loose chip of bark and flips it away. Its hind feet press into the branch as the wings open for a low banking flight.',
    keywords:'oryctes nasicornis rhinoceros beetle scarab horn bark wood chip rohatyniec nosorozec rog kora drzazga chrzaszcz'
  },[
    [1.19,[-1.74,4.88,8.93],[-1.36,3.19,0],45],
    [1.93,[-1.01,4.16,7.63],[-1.01,2.13,0],41],
    [3.03,[-2.31,5.73,5.99],[-1.1,2.01,.04],39],
    [3.97,[-.36,3.18,5.89],[-.81,1.92,.05],38],
    [4.96,[1.74,3.86,5.44],[.12,1.94,.09],37],
    [5.81,[.89,3.07,5.38],[.47,1.98,.08],36],
    [6.39,[.17,3.76,6.02],[.66,2.41,.03],38],
    [7.14,[1.58,5.03,6.31],[.12,2.13,0],39],
    [7.93,[-1.54,5.34,7.29],[-.21,2.31,0],41],
    [9.19,[-.39,4.96,8.46],[-.06,2.39,.06],43],
    [9.91,[1.29,4.68,8.67],[.74,3.1,.24],45],
    [10.84,[1.84,5.92,9.19],[.71,3.44,.78],45],
    [11.61,[.12,4.82,8.46],[-.43,3.38,.34],44],
    [12.31,[-1.79,4.73,8.15],[-.8,3.16,-.36],44],
    [13.23,[-.21,5.76,8.76],[.57,3.68,-.26],44]
  ]),
  score({
    id:5206,form:'firefly',short:'Firefly · Dusk Signal',
    colors:['#101432','#e8562a','#c1ff47'],previewAt:5.23,
    name:'A male firefly walks along a leaf at dusk and lights its veins with a pulse from his abdomen. He sweeps low and hooks upward with a second flash.',
    keywords:'photinus pyralis male firefly lightning bug lampyridae beetle glow pulse lantern dusk swietlik blask zmierzch swiatlo chrzaszcz'
  },[
    [1.13,[-1.76,4.12,7.46],[-1.32,2.8,0],43],
    [1.77,[-2.36,4.53,6.46],[-1.29,2.03,0],40],
    [2.88,[-1.19,4.96,5.18],[-1.21,1.87,.06],37],
    [3.79,[.64,3.57,4.86],[-.82,1.83,.04],36],
    [4.62,[-.49,2.7,5.07],[-.28,1.8,.05],35],
    [5.31,[-2.29,3.32,4.53],[-.33,1.84,.06],35],
    [5.92,[-1.39,5.34,5.66],[-.27,2.01,0],37],
    [6.78,[1.06,5.61,6.26],[-.22,2.05,.05],39],
    [7.47,[1.38,4.11,7.03],[-.03,2.21,.06],42],
    [8.39,[.74,4.38,7.34],[.61,2.92,.42],42],
    [9.21,[.37,4.23,7.36],[.14,3.72,.35],43],
    [10.18,[-.93,4.46,7.39],[-.83,3.13,-.18],43],
    [11.06,[-1.47,4.84,7.36],[-.46,2.92,.16],42],
    [11.81,[.16,5.13,7.84],[.45,3.73,.18],43]
  ])
]
