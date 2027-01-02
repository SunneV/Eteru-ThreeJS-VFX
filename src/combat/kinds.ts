// One special carries the caster through the air. The other is summoned and,
// like a meteor, comes down as one body on everybody below it.
export const isAngelic=c=>c.type==='special'&&c.variant==='angelic'
export const isPhoenix=c=>c.type==='special'&&c.variant==='phoenix'
export const fromSky=c=>c.type==='meteor'||isPhoenix(c)
