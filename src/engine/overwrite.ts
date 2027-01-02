// The next draw covers the whole target. A tiled GPU, as in every phone,
// would otherwise read the old picture back from memory before drawing.
const color=[0x8ce0]
export function overwrite(renderer){
  const gl=renderer.getContext?.()
  gl?.invalidateFramebuffer?.(gl.FRAMEBUFFER,color)
}
