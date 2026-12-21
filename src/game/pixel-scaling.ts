export function calculateIntegerScale(
  viewportWidth: number,
  viewportHeight: number,
  baseWidth = 320,
  baseHeight = 180,
): number {
  const widthScale = Math.floor(viewportWidth / baseWidth)
  const heightScale = Math.floor(viewportHeight / baseHeight)
  return Math.max(1, Math.min(widthScale, heightScale))
}

export function applyIntegerPixelScale(
  canvas: HTMLCanvasElement,
  viewportWidth: number,
  viewportHeight: number,
): number {
  const scale = calculateIntegerScale(viewportWidth, viewportHeight)
  canvas.style.width = `${320 * scale}px`
  canvas.style.height = `${180 * scale}px`
  canvas.style.imageRendering = 'pixelated'
  return scale
}
