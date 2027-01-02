// The studio owns the active game and the animation loop. Each game owns
// its own world, input and save data. No game code runs in the chooser.
export const games=[
  {key:'survival',title:'Eteru Survival',summary:'workspace.survivalSummary',
    load:()=>import('../survival/studio.js'),start:'startSurvival'},
  {key:'starfield',title:'Eteru Starfield Command',summary:'workspace.starfieldSummary',
    load:()=>import('../starfield/studio.js'),start:'startStarfield'}
]

export const activeGame=session=>session.survival??session.starfield
export const gameRoute=query=>games.find(game=>query.has(game.key))?.key??(query.has('games')?'games':null)
