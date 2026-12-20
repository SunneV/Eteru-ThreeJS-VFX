// Shared track, handle and diagnostic colours in sRGB.
export const colors = {
  cyan:0x38d9ff,
  amber:0xf59e0b,
  green:0x34d399,
  rose:0xf43f5e,
  orange:0xf97316,
  origin:0xffaa33,
  selected:0xfbbf24,
  control:0xffd577,
  drag:0xffcf47,
  hover:0xffffff,
  knot:0xb394ff,
  axisX:0xff4d6d,
  guide:0xc9d6ff,
  grid:0x2a3b42,
  debugGrid:0x4c6266
}
export const trackColors = [
  colors.amber, colors.cyan, 0xa855f7, colors.green,
  colors.rose, 0xeab308, 0x2dd4bf, 0xfb923c
]
export const trackStyles = trackColors.map(value => '#'+value.toString(16).padStart(6,'0'))
