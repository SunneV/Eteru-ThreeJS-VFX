// Moments in seconds, shared by the three parts of the New Year show, their
// tests and the scene that sets them to music. One tick is half a bar at 150
// beats a minute.
export const TICK=.8,TICKS=12
// The clock: it is drawn by light, ticks twelve times, its hands meet, it
// holds its breath, and it breaks.
export const CLOCK={first:1.2,strike:1.2+TICK*TICKS,blow:14,last:19}
export const tickAt=k=>CLOCK.first+TICK*k
// A rocket: it breaks, its stars run to their places in the letters, hold and
// come down as glitter.
export const WISH={blow:.7,written:1.08,fall:2.0,last:4.4}
// The year: a fuse lights it, it burns and pours fire, a last blow opens it.
export const YEAR={light:.6,blow:7,last:11}
// Where they stand: over the ground, all in one place, so that a scene can
// let one grow out of the other.
export const HIGH=4.3,ROUND=3.3
// Words of Fire. Seconds, metres of a line, seconds of a bar of music. All of
// them are only where it starts, a document sets its own.
export const TITLE={text:'Happy\nNew Year',line:1.7,lit:.9,free:5.2,beat:1.6,last:7.6}
