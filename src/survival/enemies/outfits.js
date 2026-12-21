export const outfits={
  bat:{size:.58,bat:true,wing:0x493469,span:1.04},
  zombie:{size:.92},
  slime:{size:.71,slime:true},
  mini_slime:{size:.49,slime:true},
  skeleton:{size:.98,weapon:'sword'},
  cultist:{size:1,weapon:'crescent_staff',cloak:true,spell:true},
  elite_skeleton:{size:1.33,weapon:'axe',cloak:true},
  elite_gargoyle:{size:1.38,weapon:'hammer',cloak:true,wing:0x363442,span:1.15},
  elite_oracle:{size:1.33,weapon:'crystal_staff',cloak:true,spell:true},
  boss_count:{size:1.60,weapon:'scythe',cloak:true}
}

export function enemyHeight(def){
  const spec=outfits[def.archetype]
  const factor=spec.slime?1.31:spec.spell?2.72:def.isElite?2.29:spec.bat?2.2:2.04
  return spec.size*factor
}
