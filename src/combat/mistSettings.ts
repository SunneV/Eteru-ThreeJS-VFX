// Percentages in links, the inspector and MCP. Convert to multipliers
// only at the renderer boundary.
export const mistControls={
  mistDensity:{label:'Density',min:0,max:200},
  mistHeight:{label:'Height',min:40,max:180},
  mistGust:{label:'Gust strength',min:0,max:200},
  mistGlow:{label:'Impact glow',min:0,max:200}
}

export function mistSettings(input:import('./options.js').CombatInput={}){
  const values={mist:![false,0,'0','false','off'].includes(input.mist)} as {mist:boolean}&Record<keyof typeof mistControls,number>
  for(const [key,{min,max}] of Object.entries(mistControls)){
    const raw=input[key]
    values[key]=raw!=null&&raw!==''&&Number.isFinite(+raw)?Math.max(min,Math.min(max,Math.round(+raw))):100
  }
  return values
}
